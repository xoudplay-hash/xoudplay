import { useState } from "react";
import { publicAsset } from "@/lib/publicAsset";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Eye, EyeOff, Fingerprint, LockKeyhole, Moon, ScanFace, ShieldCheck, Sparkles, Sun } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { getAuthErrorMessage } from "@/lib/authError";
import { useTheme } from "@/contexts/ThemeContext";

function safeDestination(value: string | null, fallback: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

export default function AuthPage() {
  const { theme, toggleTheme } = useTheme();
  const [location, setLocation] = useLocation();
  const params = new URLSearchParams(location.split("?")[1] ?? "");
  const loginOnlyMode = false;
  const sellerMode = !loginOnlyMode && params.get("mode") === "seller";
  const isRegister = !loginOnlyMode && (location.split("?")[0] === "/register" || sellerMode);
  const destination = safeDestination(params.get("next"), sellerMode ? "/seller/dashboard" : "/");
  const [fullName, setFullName] = useState("");
  const [profileName, setProfileName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [registrationSent, setRegistrationSent] = useState(false);
  const isMinor = Boolean(birthDate && new Date(`${birthDate}T00:00:00`).getTime() > (() => { const today = new Date(); return new Date(today.getFullYear() - 18, today.getMonth(), today.getDate()).getTime(); })());
  const [formError, setFormError] = useState("");
  const utils = trpc.useUtils();
  const authConfiguration = trpc.auth.configuration.useQuery(undefined, { retry: false });

  const completeLogin = () => {
    toast.success(isRegister ? "Sua conta XOUD PLAY foi criada." : "Login realizado.");
    void utils.auth.me.invalidate();
    setLocation(destination);
  };
  const login = trpc.auth.login.useMutation({ onSuccess: completeLogin });
  const register = trpc.auth.register.useMutation({ onSuccess: () => setRegistrationSent(true) });
  const resend = trpc.auth.resendVerification.useMutation({ onSuccess: () => toast.success("Se houver uma conta pendente, enviamos novos códigos.") });
  const isPending = login.isPending || register.isPending || resend.isPending;
  const errorMessage = getAuthErrorMessage(formError || login.error?.message || register.error?.message);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setFormError("");
    if (isRegister) {
      if (password !== confirmation) {
        setFormError("As senhas não coincidem.");
        return;
      }
      if (!birthDate) { setFormError("Informe sua data de nascimento."); return; }
      if (isMinor && !guardianEmail.trim()) { setFormError("Informe o email de um responsável."); return; }
      register.mutate({ name: fullName.trim(), displayName: profileName.trim(), email: email.trim(), password, birthDate, ...(isMinor ? { guardianEmail: guardianEmail.trim() } : {}) });
    } else {
      login.mutate({ email: email.trim(), password });
    }
  };

  const switchMode = (path: string) => {
    setFormError("");
    login.reset();
    register.reset();
    setLocation(`${path}?next=${encodeURIComponent(destination)}`);
  };

  return <div className="auth-page"><div className="auth-visual"><img className="auth-login-art" src={publicAsset("/brand/login-gamer-visual.jpeg")} alt="XOUD PLAY — entre para jogar do seu jeito, com equipamentos gamer" fetchPriority="high" /><p className="auth-disclaimer">XOUD PLAY não é afiliada nem endossada pela Roblox Corporation.</p></div><div className="auth-panel"><div className="auth-panel-top"><Link href="/" className="back-link"><ArrowLeft size={16} /> Voltar para a home</Link>{toggleTheme && <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema vermelho"} title={theme === "dark" ? "Tema escuro vermelho" : "Tema claro"}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>}</div><div className="auth-panel-copy"><p className="section-kicker">{sellerMode ? "Cadastro de vendedor" : "Bem-vindo à XOUD PLAY"}</p><h2>{isRegister ? "Crie sua conta" : "Entre na sua conta"}</h2><p>{isRegister ? "Seu acesso à comunidade gamer começa aqui. Use seus dados reais para proteger sua conta." : "Acesse sua comunidade, suas conversas e suas compras com segurança."}</p></div>{!loginOnlyMode && <div className="auth-mode-switch" aria-label="Escolha entrar ou criar conta"><button type="button" className={!isRegister ? "active" : ""} onClick={() => switchMode("/login")}>Entrar</button><button type="button" className={isRegister ? "active" : ""} onClick={() => switchMode("/register")}>Criar conta</button></div>}{registrationSent ? <div className="auth-local-form"><p className="auth-security"><ShieldCheck size={16} /> Conta criada. Enviamos códigos de confirmação para o email informado{isMinor ? " e para o email do responsável" : ""}. Informe-os nas telas de confirmação para ativar a conta.</p><Link className="button button-primary auth-submit" href="/verify-email">Informar código do email</Link>{isMinor && <Link className="button auth-submit" href="/parental-consent">Informar código do responsável</Link>}<Link href="/login">Voltar para entrar</Link></div> : <form className="auth-local-form" onSubmit={submit}>
      {isRegister && <><label>Nome completo<input type="text" value={fullName} onChange={event => setFullName(event.target.value)} autoComplete="name" minLength={2} maxLength={120} required placeholder="Seu nome completo" /></label><label>Nome de perfil<input type="text" value={profileName} onChange={event => setProfileName(event.target.value)} autoComplete="nickname" minLength={2} maxLength={120} required placeholder="Nome visivel no perfil" /><small>Este nome e publico; o nome completo fica restrito a conta.</small></label></>}
      <label>Email<input type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" maxLength={320} required placeholder="voce@exemplo.com" /></label>
      {isRegister && <label>Data de nascimento<input type="date" value={birthDate} onChange={event => setBirthDate(event.target.value)} required /></label>}
      {isRegister && isMinor && <label>Email do responsável<input type="email" value={guardianEmail} onChange={event => setGuardianEmail(event.target.value)} autoComplete="email" maxLength={320} required placeholder="responsavel@exemplo.com" /></label>}
      <label>Senha<div className="auth-password-wrap"><input type={showPassword ? "text" : "password"} value={password} onChange={event => setPassword(event.target.value)} autoComplete={isRegister ? "new-password" : "current-password"} minLength={isRegister ? 12 : 1} maxLength={128} required placeholder={isRegister ? "Pelo menos 12 caracteres" : "Sua senha"} /><button className="auth-password-toggle" type="button" aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{isRegister && <small>Use pelo menos 12 caracteres. Toque no olho para conferir.</small>}</label>
      {isRegister && <label>Confirme a senha<div className="auth-password-wrap"><input type={showConfirmation ? "text" : "password"} value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" minLength={12} maxLength={128} required placeholder="Digite a senha novamente" /><button className="auth-password-toggle" type="button" aria-label={showConfirmation ? "Ocultar confirmação da senha" : "Mostrar confirmação da senha"} aria-pressed={showConfirmation} onClick={() => setShowConfirmation(value => !value)}>{showConfirmation ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{password && confirmation && <small className={password === confirmation ? "auth-password-match" : "auth-password-mismatch"}>{password === confirmation ? "As senhas conferem." : "As senhas ainda não conferem."}</small>}</label>}
      {isRegister && authConfiguration.data?.emailDeliveryReady === false && <p className="auth-form-error" role="alert">Cadastro temporariamente indisponível: o servidor ainda não está configurado para enviar o código de confirmação por email. O login de contas já confirmadas continua disponível.</p>}
      {errorMessage && <p className="auth-form-error" role="alert">{errorMessage}</p>}
      <button className="button button-primary auth-submit" disabled={isPending || (isRegister && authConfiguration.data?.emailDeliveryReady === false)}>{isPending ? "Aguarde..." : <><Sparkles size={18} /> {isRegister ? "Criar conta" : "Entrar"}</>}</button>
    </form>}{!isRegister && <><div className="auth-local-note auth-biometric"><div className="auth-biometric-heading"><span className="auth-biometric-icon"><Fingerprint size={19} /></span><span><strong>Entre com uma passkey</strong><small>Face ID, Windows Hello ou leitor digital</small></span><span className="auth-soon">Em breve</span></div><p>O recurso será ativado quando a autenticação segura do servidor estiver conectada. A XOUD PLAY não recebe nem armazena seus dados biométricos.</p><div className="auth-biometric-platforms" aria-hidden="true"><span><ScanFace size={14} /> Reconhecimento do aparelho</span><span><Fingerprint size={14} /> Impressão digital</span></div></div><div className="auth-local-note"><Link href="/forgot-password">Esqueci minha senha</Link>{!loginOnlyMode && <><br /><button type="button" className="auth-link-button" disabled={resend.isPending || !email.trim()} onClick={() => resend.mutate({ email: email.trim() })}>Reenviar código de confirmação</button></>}</div></>}<div className="auth-security"><span><LockKeyhole size={15} /> Senha protegida</span>{!loginOnlyMode && <span><ShieldCheck size={15} /> Aviso por email em cada acesso</span>}</div>{isRegister && <p className="auth-local-note">Use uma senha forte. A conta só é ativada depois da confirmação de email e, para menores de 18 anos, da autorização do responsável.</p>}<p className="auth-terms">Ao continuar, você aceita os <Link href="/terms">Termos de Uso</Link> e a <Link href="/privacy">Política de Privacidade</Link>.</p></div></div>;
}
