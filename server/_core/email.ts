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
  const actionHtml = code ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:28px 0 14px"><tr><td align="center" style="padding:22px 16px;border:1px solid #f0d7da;border-radius:14px;background:#fff8f8"><div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#777;font-weight:700">Seu código de segurança</div><div style="margin-top:10px;font-size:32px;line-height:1.2;letter-spacing:9px;font-weight:800;color:#AC1D2B;font-family:Arial,sans-serif">${code}</div></td></tr></table><p style="margin:0 0 18px;font-size:13px;line-height:1.6;color:#686868">Este código expira e só pode ser usado uma vez.</p>${actionUrl ? `<p style="margin:0 0 24px"><a href="${actionUrl}" style="display:inline-block;padding:14px 22px;background:#AC1D2B;color:#fff;text-decoration:none;border-radius:9px;font-weight:700">${buttonLabel}</a></p>` : ""}` : `<p style="margin:26px 0"><a href="${actionUrl}" style="display:inline-block;padding:14px 22px;background:#AC1D2B;color:#fff;text-decoration:none;border-radius:9px;font-weight:700">${buttonLabel}</a></p>`;
  const actionText = code ? `\n\nSeu código: ${input.code}${input.actionUrl ? `\nAbra a página: ${input.actionUrl}` : ""}` : `\n\n${input.buttonLabel}: ${input.actionUrl}`;
  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;padding:0;background:#54080D;font-family:Arial,Helvetica,sans-serif;color:#171717"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#54080D"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #d98d92;border-radius:16px;overflow:hidden"><tr><td style="height:8px;background:#DD2D31"></td></tr><tr><td style="padding:30px 34px 34px"><div style="font-size:18px;letter-spacing:3px;font-weight:800;color:#171717">XOUD <span style="color:#AC1D2B">PLAY</span></div><div style="width:38px;height:3px;margin:18px 0 20px;background:#DD2D31;border-radius:3px"></div><h1 style="margin:0 0 12px;font-size:25px;line-height:1.25;color:#171717">${heading}</h1><p style="margin:0 0 8px;font-size:15px;line-height:1.7;color:#4a4a4a">${explanation}</p>${actionHtml}<div style="height:1px;background:#ededee;margin:24px 0 16px"></div><p style="margin:0;font-size:12px;line-height:1.6;color:#777">Se você não solicitou esta ação, ignore este email. Não compartilhe seu código com ninguém.</p></td></tr><tr><td style="padding:15px 34px;background:#171717;color:#d4d4d8;font-size:11px;letter-spacing:.4px">Segurança da sua conta · XOUD PLAY</td></tr></table></td></tr></table></body></html>`;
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
