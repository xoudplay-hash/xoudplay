import crypto from "node:crypto";
import type { Request, Response } from "express";
import { and, desc, eq } from "drizzle-orm";
import { membershipPlans, paymentEvents, subscriptions } from "../drizzle/schema";
import { requireDb } from "./db";

function stripeSecret() {
  return process.env.STRIPE_SECRET_KEY || "";
}

function browserOrigin(req: Request) {
  const origin = req.get("origin");
  if (origin) return origin.replace(/\/$/, "");
  const forwardedProto = req.get("x-forwarded-proto")?.split(",")[0] || req.protocol;
  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0] || req.get("host");
  return `${forwardedProto}://${forwardedHost}`.replace(/\/$/, "");
}

async function stripeRequest(path: string, body: URLSearchParams) {
  const secret = stripeSecret();
  if (!secret) throw new Error("Stripe não está configurado no servidor");
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await response.json() as { id?: string; url?: string; error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || "Stripe recusou a solicitação");
  return data;
}

async function stripeUpdateSubscription(subscriptionId: string, body: URLSearchParams) {
  const secret = stripeSecret();
  if (!secret) throw new Error("Stripe não está configurado no servidor");
  const response = await fetch(`https://api.stripe.com/v1/subscriptions/${subscriptionId}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await response.json() as { error?: { message?: string } };
  if (!response.ok) throw new Error(data.error?.message || "Stripe recusou o cancelamento");
}

export async function createMembershipCheckout(req: Request, user: { id: number; name?: string | null; email?: string | null }, planId: number) {
  const db = await requireDb();
  const planRows = await db.select().from(membershipPlans).where(and(eq(membershipPlans.id, planId), eq(membershipPlans.isActive, true))).limit(1);
  const plan = planRows[0];
  if (!plan) throw new Error("Plano não encontrado ou desativado");
  if (plan.price === null) throw new Error("Este plano ainda não possui preço configurado pelo administrador");
  const amount = Math.round(Number(plan.price) * 100);
  if (!Number.isInteger(amount) || amount < 50) throw new Error("O preço configurado precisa respeitar o mínimo do provedor");

  const body = new URLSearchParams();
  body.set("mode", "subscription");
  body.set("success_url", `${browserOrigin(req)}/membership?checkout=success`);
  body.set("cancel_url", `${browserOrigin(req)}/membership?checkout=cancelled`);
  body.set("allow_promotion_codes", "true");
  body.set("client_reference_id", String(user.id));
  if (user.email) body.set("customer_email", user.email);
  body.set("metadata[user_id]", String(user.id));
  body.set("metadata[plan_id]", String(plan.id));
  body.set("metadata[customer_email]", user.email || "");
  body.set("metadata[customer_name]", user.name || "");
  body.set("subscription_data[metadata][user_id]", String(user.id));
  body.set("subscription_data[metadata][plan_id]", String(plan.id));
  body.set("line_items[0][price_data][currency]", plan.currency.toLowerCase());
  body.set("line_items[0][price_data][unit_amount]", String(amount));
  body.set("line_items[0][price_data][recurring][interval]", plan.billingInterval === "annual" ? "year" : "month");
  body.set("line_items[0][price_data][product_data][name]", plan.name);
  body.set("line_items[0][price_data][product_data][description]", plan.description);
  body.set("line_items[0][quantity]", "1");

  const session = await stripeRequest("checkout/sessions", body);
  if (!session.url || !session.id) throw new Error("Stripe não retornou uma URL de Checkout válida");
  await db.insert(subscriptions).values({ userId: user.id, planId: plan.id, status: "pending", checkoutSessionId: session.id });
  return { url: session.url };
}

export async function cancelMembershipSubscription(userId: number) {
  const db = await requireDb();
  const rows = await db.select().from(subscriptions).where(and(eq(subscriptions.userId, userId), eq(subscriptions.status, "active"))).orderBy(desc(subscriptions.createdAt)).limit(1);
  const subscription = rows[0];
  if (!subscription?.providerSubscriptionId) throw new Error("Nenhuma assinatura ativa com provedor confirmado");
  await stripeUpdateSubscription(subscription.providerSubscriptionId, new URLSearchParams({ cancel_at_period_end: "true" }));
  await db.update(subscriptions).set({ cancelAtPeriodEnd: true }).where(eq(subscriptions.id, subscription.id));
  return { success: true, currentPeriodEnd: subscription.currentPeriodEnd };
}

function verifyStripeSignature(rawBody: Buffer, signature: string | undefined, secret: string) {
  if (!signature || !secret) return false;
  const timestamp = signature.match(/(?:^|,)t=(\d+)/)?.[1];
  const signatures = signature.split(",").filter(part => part.startsWith("v1=")).map(part => part.slice(3));
  if (!timestamp || !signatures.length) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
  const signedPayload = `${timestamp}.${rawBody.toString("utf8")}`;
  const expected = crypto.createHmac("sha256", secret).update(signedPayload).digest("hex");
  return signatures.some(candidate => candidate.length === expected.length && crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(expected)));
}

function mapSubscriptionStatus(status: string) {
  if (status === "active" || status === "trialing") return "active" as const;
  if (status === "canceled" || status === "unpaid") return "canceled" as const;
  if (status === "past_due" || status === "incomplete_expired") return "payment_failed" as const;
  return "pending" as const;
}

export async function handleStripeWebhook(req: Request, res: Response) {
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from("");
  if (!verifyStripeSignature(rawBody, req.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET || "")) {
    return res.status(400).json({ error: "Assinatura Stripe inválida" });
  }
  let event: any;
  try { event = JSON.parse(rawBody.toString("utf8")); } catch { return res.status(400).json({ error: "Payload Stripe inválido" }); }
  if (!event?.id || !event?.type) return res.status(400).json({ error: "Evento Stripe incompleto" });

  const db = await requireDb();
  const seen = await db.select().from(paymentEvents).where(eq(paymentEvents.providerEventId, event.id)).limit(1);
  if (seen[0]) return res.json({ received: true, duplicate: true });
  await db.insert(paymentEvents).values({ provider: "stripe", providerEventId: event.id, eventType: event.type });

  const object = event.data?.object || {};
  if (event.type === "checkout.session.completed") {
    const userId = Number(object.metadata?.user_id || object.client_reference_id);
    const planId = Number(object.metadata?.plan_id);
    if (userId && planId && object.subscription) {
      await db.update(subscriptions).set({ status: "active", providerCustomerId: object.customer || null, providerSubscriptionId: object.subscription, checkoutSessionId: object.id, startedAt: new Date() }).where(and(eq(subscriptions.userId, userId), eq(subscriptions.planId, planId), eq(subscriptions.status, "pending")));
    }
  }
  if (event.type.startsWith("customer.subscription.")) {
    const userId = Number(object.metadata?.user_id);
    const planId = Number(object.metadata?.plan_id);
    const status = mapSubscriptionStatus(object.status);
    const periodEnd = object.current_period_end ? new Date(Number(object.current_period_end) * 1000) : null;
    const updated = await db.update(subscriptions).set({ status, providerCustomerId: object.customer || null, currentPeriodEnd: periodEnd, canceledAt: status === "canceled" ? new Date() : null }).where(object.id ? eq(subscriptions.providerSubscriptionId, object.id) : and(eq(subscriptions.userId, userId), eq(subscriptions.planId, planId))).returning({ id: subscriptions.id });
    if (!updated.length && userId && planId && object.id) {
      await db.insert(subscriptions).values({ userId, planId, status, providerCustomerId: object.customer || null, providerSubscriptionId: object.id, startedAt: new Date(), currentPeriodEnd: periodEnd });
    }
  }
  return res.json({ received: true });
}
