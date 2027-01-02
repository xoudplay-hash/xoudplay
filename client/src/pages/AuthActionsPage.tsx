import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Moon, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { getAuthErrorMessage } from "@/lib/authError";
import { useTheme } from "@/contexts/ThemeContext";

export default function AuthActionsPage() {
  const { theme, toggleTheme } = useTheme();
  const [location, setLocation] = useLocation();
  const path = location.split("?")[0];
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isForgot = path === "/forgot-password";
  const isVerify = path === "/verify-email";
  const isGuardian = path === "/parental-consent";
  const isReset = path === "/reset-password";
  const verifyEmail = trpc.auth.verifyEmail.useMutation({ onSuccess: result => setMessage(result.accountReady ? "Email confirmado. Sua conta está pronta para entrar." : "Email confirmado. Falta a autorização do responsável.") });
  const confirmGuardian = trpc.auth.confirmGuardian.useMutation({ onSuccess: result => setMessage(result.accountReady ? "Autorização confirmada. A conta está pronta para entrar." : "Autorização confirmada. Falta confirmar o email da conta.") });
  const requestReset = trpc.auth.requestPasswordReset.useMutation({ onSuccess: () => setMessage("Se houver uma conta confirmada com esse email, enviamos um código de recuperação.") });
  const resetPassword = trpc.auth.resetPassword.useMutation({ onSuccess: () => setMessage("Senha alterada. Você já pode entrar com a nova senha.") });
  const resendVerification = trpc.auth.resendVerification.useMutation({ onSuccess: () => setMessage("Se a conta estiver cadastrada, enviamos os códigos válidos para os emails correspondentes.") });
  const pending = verifyEmail.isPending || confirmGuardian.isPending || requestReset.isPending || resetPassword.isPending || resendVerification.isPending;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(""); setMessage("");
    if (isForgot) { requestReset.mutate({ email: email.trim() }); return; }
    if (!/^\d{8}$/.test(code)) { setError("Informe o código de 8 dígitos recebido por email."); return; }
    if (isVerify) { verifyEmail.mutate({ token: code }); return; }
    if (isGuardian) { confirmGuardian.mutate({ token: code }); return; }
    if (password !== confirmation) { setError("As senhas não coincidem."); return; }
    resetPassword.mutate({ token: code, password });
  };
  const mutationError = getAuthErrorMessage(verifyEmail.error?.message || confirmGuardian.error?.message || requestReset.error?.message || resetPassword.error?.message || resendVerification.error?.message);
  const title = isForgot ? "Recuperar conta" : isVerify ? "Confirmar seu email" : isGuardian ? "Autorizar conta infantil" : "Criar nova senha";
  const description = isForgot ? "Informe seu email. Enviaremos um código para redefinir sua senha." : isVerify ? "Digite o código de 8 dígitos enviado para o email cadastrado." : isGuardian ? "O responsável deve informar o código enviado ao email dele para autorizar a conta." : "Informe o código recebido e escolha uma nova senha.";

  return <main className="auth-page"><section className="auth-panel auth-action-panel"><div className="auth-panel-top"><Link href="/login" className="back-link"><ArrowLeft size={16} /> Voltar para entrar</Link>{toggleTheme && <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema vermelho"} title={theme === "dark" ? "Tema escuro vermelho" : "Tema claro"}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>}</div><div className="auth-panel-copy"><p className="section-kicker">Segurança XOUD PLAY</p><h2>{title}</h2><p>{description}</p></div><form className="auth-local-form" onSubmit={submit}>
    {isForgot ? <label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required maxLength={320} placeholder="voce@exemplo.com" /></label> : <label>Código de confirmação<input type="text" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{8}" maxLength={8} required placeholder="00000000" /></label>}
    {isReset && <><label>Nova senha<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required placeholder="Pelo menos 12 caracteres" /></label><label>Confirme a nova senha<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required placeholder="Digite a senha novamente" /></label></>}
    {(error || mutationError) && <p className="auth-form-error" role="alert">{error || mutationError}</p>}{message && <p className="auth-security" role="status"><ShieldCheck size={17} /> {message}</p>}
    <button className="button button-primary auth-submit" disabled={pending}>{pending ? "Aguarde..." : <><Sparkles size={17} /> {isForgot ? "Enviar código" : isVerify ? "Confirmar email" : isGuardian ? "Confirmar autorização" : "Redefinir senha"}</>}</button>
  </form>{(isVerify || isGuardian) && <div className="auth-resend-box"><div><strong>Não recebeu o código?</strong><span>Informe o email usado no cadastro e enviaremos uma nova confirmação.</span></div><label className="auth-resend-email" htmlFor="resend-email">Email da conta</label><div className="auth-resend-row"><input id="resend-email" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={320} placeholder="voce@exemplo.com" /><button type="button" className="auth-resend-button" disabled={pending || !email.trim()} onClick={() => { setError(""); setMessage(""); resendVerification.mutate({ email: email.trim() }); }}>{resendVerification.isPending ? "Enviando…" : "Reenviar códigos"}</button></div></div>}{!isForgot && <p className="auth-local-note">Os códigos são de uso único. Para contas de menores, a ativação também depende da autorização do responsável.</p>}<p className="auth-terms"><Link href="/login">Ir para o login</Link></p></section></main>;
}
