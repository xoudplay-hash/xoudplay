import { ENV } from "./env";

export const isEmailDeliveryConfigured = () => Boolean(ENV.resendApiKey && ENV.emailFrom && ENV.appBaseUrl);

export function accountActionPageUrl(path: "/verify-email" | "/parental-consent" | "/reset-password" | "/forgot-password") {
  if (!ENV.appBaseUrl) throw new Error("APP_BASE_URL não está configurado.");
  return new URL(path, ENV.appBaseUrl).toString();
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}

export async function sendAccountEmail(input: { to: string; subject: string; heading: string; explanation: string; buttonLabel?: string; actionUrl?: string; code?: string }) {
  if (!isEmailDeliveryConfigured()) throw new Error("Configure RESEND_API_KEY, EMAIL_FROM e APP_BASE_URL para enviar emails.");
  const heading = escapeHtml(input.heading);
  const explanation = escapeHtml(input.explanation);
  const buttonLabel = input.buttonLabel ? escapeHtml(input.buttonLabel) : "";
  const actionUrl = input.actionUrl ? escapeHtml(input.actionUrl) : "";
  const code = input.code ? escapeHtml(input.code) : "";
  const actionHtml = code ? `<p style="margin:28px 0;padding:18px;text-align:center;background:#fff4f4;border:1px solid #f2d2d4;border-radius:12px;font-size:30px;letter-spacing:8px;font-weight:700;color:#AC1D2B">${code}</p><p style="font-size:12px;color:#777">Este código expira e só pode ser usado uma vez.</p>${actionUrl ? `<p><a href="${actionUrl}" style="display:inline-block;padding:13px 20px;background:linear-gradient(135deg,#AC1D2B,#DD2D31);color:#fff;text-decoration:none;border-radius:10px;font-weight:700">${buttonLabel}</a></p>` : ""}` : `<p style="margin:28px 0"><a href="${actionUrl}" style="display:inline-block;padding:13px 20px;background:linear-gradient(135deg,#AC1D2B,#DD2D31);color:#fff;text-decoration:none;border-radius:10px;font-weight:700">${buttonLabel}</a></p>`;
  const actionText = code ? `\n\nSeu código: ${input.code}${input.actionUrl ? `\nAbra a página: ${input.actionUrl}` : ""}` : `\n\n${input.buttonLabel}: ${input.actionUrl}`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#fff5f5;font-family:Arial,sans-serif;color:#171717"><main style="max-width:560px;margin:32px auto;padding:32px;background:#fff;border:1px solid #f1dadd;border-radius:16px"><div style="height:5px;margin:-32px -32px 26px;background:linear-gradient(90deg,#54080D,#AC1D2B,#DD2D31);border-radius:16px 16px 0 0"></div><p style="color:#AC1D2B;font-weight:700;letter-spacing:1px">XOUD PLAY</p><h1 style="font-size:22px;color:#171717">${heading}</h1><p style="line-height:1.6;color:#343434">${explanation}</p>${actionHtml}<p style="font-size:12px;color:#777">Se você não solicitou esta ação, ignore este email.</p></main></body></html>`;
  const text = `${input.heading}\n\n${input.explanation}${actionText}\n\nSe você não solicitou esta ação, ignore este email.`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${ENV.resendApiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ from: ENV.emailFrom, to: [input.to], subject: input.subject, html, text }),
  });
  if (!response.ok) {
    console.warn(`[Email] Resend rejected a message with status ${response.status}.`);
    throw new Error("O provedor de email não aceitou o envio.");
  }
}
