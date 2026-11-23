import { and, asc, desc, eq, gte, like, lte, or, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  comments, conversations, favorites, follows, listings, messages, notifications,
  postLikes, posts, profiles, users, xpEvents, membershipPlans,
  type InsertUser,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try { _db = drizzle(postgres(process.env.DATABASE_URL, { max: 10, prepare: false })); }
    catch (error) { console.warn("[Database] Failed to connect:", error); _db = null; }
  }
  return _db;
}

export async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db;
}

export async function upsertUser(user: Omit<InsertUser, "authUserId"> & { authUserId?: string }): Promise<void> {
  if (!user.openId) throw new Error("User identity is required for upsert");
  const db = await requireDb();
  const updateSet: Record<string, unknown> = {};
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) updateSet[field] = user[field] ?? null;
  }
  if (user.lastSignedIn !== undefined) updateSet.lastSignedIn = user.lastSignedIn;
  if (user.role !== undefined) updateSet.role = user.role;
  else if (user.openId === ENV.ownerOpenId) updateSet.role = "admin";
  if (!Object.keys(updateSet).length) updateSet.lastSignedIn = new Date();

  if (!user.authUserId) {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.openId, user.openId)).limit(1);
    if (!existing[0]) throw new Error("Supabase user identity is required for new accounts");
    await db.update(users).set(updateSet).where(eq(users.openId, user.openId));
    return;
  }

  const values: InsertUser = { openId: user.openId, authUserId: user.authUserId };
  for (const field of ["name", "email", "loginMethod"] as const) {
    if (user[field] !== undefined) values[field] = user[field] ?? null;
  }
  if (user.lastSignedIn !== undefined) values.lastSignedIn = user.lastSignedIn;
  if (user.role !== undefined) values.role = user.role;
  else if (user.openId === ENV.ownerOpenId) values.role = "admin";
  if (!values.lastSignedIn) values.lastSignedIn = new Date();
  await db.insert(users).values(values).onConflictDoUpdate({ target: users.authUserId, set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserByAuthUserId(authUserId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.authUserId, authUserId)).limit(1);
  return result[0];
}

export async function ensureProfile(userId: number, name?: string | null) {
  const db = await requireDb();
  const found = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  if (found[0]) return found[0];
  const base = (name || "player").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 20) || "player";
  const username = `${base}${userId}`.slice(0, 32);
  await db.insert(profiles).values({ userId, username, bio: "Explorando o universo gamer.", xp: 120 }).onConflictDoNothing();
  const created = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return created[0];
}

export async function createNotification(recipientId: number, type: string, title: string, body: string, href?: string) {
  const db = await requireDb();
  await db.insert(notifications).values({ recipientId, type, title, body, href: href ?? null });
}

export async function awardXp(userId: number, source: string, amount: number) {
  const db = await requireDb();
  const profile = await ensureProfile(userId);
  await db.insert(xpEvents).values({ userId, source, amount });
  const total = (profile?.xp ?? 0) + amount;
  const level = total >= 2000 ? "MASTER" : total >= 800 ? "ELITE" : "PRO";
  await db.update(profiles).set({ xp: total, level }).where(eq(profiles.userId, userId));
}

const membershipSeed = [
  { slug: "prime-monthly", name: "XOUD PRIME", planType: "prime" as const, billingInterval: "monthly" as const, description: "Experiência e personalização para levar seu perfil além.", benefits: JSON.stringify(["Molduras exclusivas para perfil", "Emblemas especiais", "Personalização avançada", "Itens cosméticos exclusivos"]), sortOrder: 1 },
  { slug: "prime-annual", name: "XOUD PRIME", planType: "prime" as const, billingInterval: "annual" as const, description: "A experiência PRIME em ciclo anual, quando habilitada pelo admin.", benefits: JSON.stringify(["Molduras exclusivas para perfil", "Emblemas especiais", "Personalização avançada", "Itens cosméticos exclusivos"]), sortOrder: 2 },
  { slug: "wepluss-monthly", name: "WEPLUSS", planType: "wepluss" as const, billingInterval: "monthly" as const, description: "Ferramentas comerciais para vendedores e lojas da comunidade.", benefits: JSON.stringify(["Mais anúncios ativos", "Estatísticas de desempenho", "Gerenciamento avançado", "Descontos em anúncios destacados"]), sortOrder: 3 },
  { slug: "wepluss-annual", name: "WEPLUSS", planType: "wepluss" as const, billingInterval: "annual" as const, description: "Recursos comerciais em ciclo anual, quando habilitado pelo admin.", benefits: JSON.stringify(["Mais anúncios ativos", "Estatísticas de desempenho", "Gerenciamento avançado", "Descontos em anúncios destacados"]), sortOrder: 4 },
];

export async function ensureMembershipPlans() {
  const db = await requireDb();
  const existing = await db.select().from(membershipPlans).limit(1);
  if (existing.length) return;
  await db.insert(membershipPlans).values(membershipSeed.map(plan => ({ ...plan, price: null, currency: "BRL", isActive: true })));
}

export async function countComments(postId: number) {
  const db = await requireDb();
  const result = await db.select({ count: sql<number>`count(*)` }).from(comments).where(eq(comments.postId, postId));
  return Number(result[0]?.count ?? 0);
}

export { asc, desc, eq, and, gte, lte, like, or, sql, users, profiles, listings, favorites, posts, postLikes, comments, follows, conversations, messages, notifications, membershipPlans };
