import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight, Bell, Bookmark, Box, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronLeft, CircleUserRound, Clock3,
  Compass, CreditCard, Crown, Edit3, Eye, EyeOff, Gamepad2, Heart, Home as HomeIcon, ImagePlus, LayoutDashboard, LockKeyhole, MapPin,
  MessageCircle, MoreHorizontal, Package, Plus, Rocket, Search, Send, Settings, ShieldCheck,
  ShoppingBag, SlidersHorizontal, Sparkles, Star, Tag, TrendingUp, Trophy, UserPlus, Users,
  WalletCards, X, Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { trpc } from "@/lib/trpc";

const marketCategories = ["Todas", "PC Gamer", "Placas de vídeo", "Processadores", "Memória RAM", "SSD e HD", "Consoles", "Controles", "Monitores", "Periféricos", "Acessórios", "Cadeiras gamer", "Colecionáveis"];
const feedCategories = ["Todos", "Geral", "PC Gamer", "PlayStation", "Xbox", "Nintendo", "GTA/FiveM", "Esports", "Lançamentos", "Hardware", "Setup Gamer", "Dúvidas"];
const conditions = ["Todas", "Novo", "Seminovo", "Usado", "Para peças"];
const navItems = [
  { href: "/", label: "Início", icon: HomeIcon },
  { href: "/market", label: "XOUD Market", icon: ShoppingBag },
  { href: "/feed", label: "XOUD Feed", icon: Compass },
  { href: "/sell", label: "Anunciar", icon: Plus },
  { href: "/chat", label: "Chat", icon: MessageCircle },
  { href: "/profile", label: "Meu XOUD", icon: CircleUserRound },
];

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" });

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "agora";
  return date.format(new Date(value));
}

function Avatar({ name, level, small = false }: { name?: string | null; level?: string | null; small?: boolean }) {
  const initials = (name || "XOUD").split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase();
  return <div className={`avatar ${small ? "avatar-small" : ""}`}><span>{initials}</span>{level === "MASTER" && <span className="avatar-glow" />}</div>;
}

function LevelBadge({ level = "PRO" }: { level?: string | null }) {
  const label = level === "MASTER" ? "MASTER" : level === "ELITE" ? "ELITE" : "PRO";
  return <span className={`level-badge level-${label.toLowerCase()}`}><Zap size={11} fill="currentColor" /> {label}</span>;
}

function Brand() {
  return <div className="brand-mark"><span className="brand-x">X</span><span><b>XOUD</b><small>PLAY</small></span></div>;
}

function Loading({ label = "Carregando" }: { label?: string }) {
  return <div className="loading-state"><div className="spinner" /><span>{label}...</span></div>;
}

function EmptyState({ icon: Icon = Box, title, body, action }: { icon?: typeof Box; title: string; body: string; action?: React.ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><Icon size={23} /></div><h3>{title}</h3><p>{body}</p>{action}</div>;
}

function AuthGate({ title = "Entre no XOUD PLAY", body = "Crie sua identidade gamer para liberar esta ação." }: { title?: string; body?: string }) {
  return <div className="auth-gate"><div className="auth-gate-icon"><ShieldCheck size={23} /></div><h3>{title}</h3><p>{body}</p><Button onClick={() => window.location.href = "/login"}><Rocket size={16} /> Entrar com XOUD ID</Button></div>;
}

export function LoginView() {
  const auth = trpc.auth.me.useQuery();
  const [showAccess, setShowAccess] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (event === "PASSWORD_RECOVERY") setRecoveryMode(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      if (!isSupabaseConfigured) throw new Error("O login ainda precisa das chaves públicas do Supabase no ambiente do app.");
      if (recoveryMode) {
        const { error: updateError } = await supabase.auth.updateUser({ password });
        if (updateError) throw updateError;
        await supabase.auth.signOut();
        setRecoveryMode(false); setPassword("");
        setNotice("Senha atualizada. Entre com sua nova senha.");
        return;
      }
      const result = isSignUp
        ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { name: email.split("@")[0] } } })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (isSignUp && !result.data.session) setNotice("Conta criada. Confirme seu e-mail pelo link enviado para entrar.");
      else {
        const target = new URLSearchParams(window.location.search).get("redirect");
        window.location.assign(target?.startsWith("/") && !target.startsWith("//") ? target : "/");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar. Tente novamente.");
    } finally { setBusy(false); }
  };

  const resetPassword = async () => {
    setError(""); setNotice("");
    if (!email.trim()) { setError("Informe seu e-mail para receber o link de recuperação."); return; }
    if (!isSupabaseConfigured) { setError("O login ainda precisa das chaves públicas do Supabase no ambiente do app."); return; }
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/login?recovery=1` });
    if (resetError) setError(resetError.message);
    else setNotice("Enviamos um link de recuperação para seu e-mail.");
  };

  if (auth.data && !recoveryMode) return <div className="login-page"><div className="login-shell"><Brand /><div className="login-success"><CheckCircle2 size={32} /><h1>Você já está conectado.</h1><p>Seu XOUD ID está ativo nesta sessão. Volte para continuar sua jornada gamer.</p><Button onClick={() => window.location.assign("/")}>Entrar no XOUD PLAY <ArrowRight size={16} /></Button></div></div></div>;

  return <div className="login-page"><div className="login-visual"><div className="login-visual-grid" /><Brand /><span className="login-kicker"><Sparkles size={14} /> sua identidade gamer</span><h1>Jogue.<br /><span>Conecte.</span><br />Evolua.</h1><p>Um espaço para encontrar seu próximo upgrade, mostrar seu setup e construir reputação com quem joga de verdade.</p><div className="login-proof"><span><ShieldCheck size={15} /> Sessão segura</span><span><Users size={15} /> Comunidade real</span></div></div><div className="login-panel"><div className="login-panel-inner"><div className="login-mobile-brand"><Brand /></div><span className="section-kicker">XOUD ID · SUPABASE AUTH</span><h2>{recoveryMode ? "Escolha uma nova senha." : isSignUp ? "Crie sua conta." : "Entre no seu universo."}</h2><p className="login-intro">Acesse seu perfil, suas negociações e suas mensagens com autenticação segura.</p><form className="login-form" onSubmit={submit}><label htmlFor="login-email">E-mail</label><input id="login-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="voce@exemplo.com" disabled={recoveryMode} /><label htmlFor="login-password">{recoveryMode ? "Nova senha" : "Senha"}</label><input id="login-password" type="password" autoComplete={isSignUp || recoveryMode ? "new-password" : "current-password"} minLength={8} required value={password} onChange={event => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" />{error && <p role="alert" className="login-feedback login-error">{error}</p>}{notice && <p role="status" className="login-feedback">{notice}</p>}{!isSupabaseConfigured && <p role="alert" className="login-feedback login-error">Configure as chaves públicas Supabase no ambiente do app.</p>}<Button type="submit" className="login-primary" disabled={!isSupabaseConfigured || busy || auth.isLoading}><Rocket size={17} /> {busy ? "Aguarde..." : recoveryMode ? "Salvar nova senha" : isSignUp ? "Criar conta" : "Entrar com e-mail"} <ArrowRight size={16} /></Button></form><div className="login-divider"><span>ou</span></div>{!recoveryMode && <button className="login-secondary" onClick={() => { setIsSignUp(value => !value); setError(""); setNotice(""); }}>{isSignUp ? "Já tem uma conta? Entrar" : "Ainda não tem conta? Criar XOUD ID"} <ChevronDown size={15} /></button>}{!isSignUp && !recoveryMode && <button className="login-secondary" onClick={resetPassword}>Esqueci minha senha</button>}<button className="login-secondary" onClick={() => setShowAccess(value => !value)}>{showAccess ? "Ocultar detalhes de acesso" : "Como funciona o acesso?"} <ChevronDown size={15} /></button>{showAccess && <div className="login-helper"><strong>Sessão gerenciada pelo Supabase Auth.</strong><p>Suas credenciais são validadas pelo Supabase. O XOUD PLAY só recebe um token de sessão e mantém os dados do perfil no banco do projeto.</p></div>}<p className="login-legal">Ao continuar, você concorda com os termos de uso do XOUD PLAY. Sua senha não é armazenada por esta aplicação.</p><div className="login-membership-link"><span>Quer personalizar sua jornada?</span><a href="/membership">Conheça o XOUD Membership <ArrowRight size={13} /></a></div></div></div></div>;
}
function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return <button className="logout-link" disabled={busy} onClick={async () => { setBusy(true); await supabase.auth.signOut(); window.location.assign("/login"); }}>{busy ? "Saindo..." : "Sair"}</button>;
}

function ProductArt({ category, image }: { category?: string; image?: string | null }) {
  if (image) return <img className="product-image" src={image} alt="Imagem do anúncio" />;
  return <div className="product-art"><Gamepad2 size={44} /><span>{category || "Gamer gear"}</span></div>;
}

function ListingCard({ item, onOpen }: { item: any; onOpen: () => void }) {
  const favorite = trpc.market.toggleFavorite.useMutation();
  const utils = trpc.useUtils();
  return <article className="listing-card" onClick={onOpen}>
    <div className="listing-visual"><ProductArt category={item.category} image={item.coverImageUrl} /><button className="favorite-btn" aria-label="Favoritar anúncio" onClick={event => { event.stopPropagation(); favorite.mutate({ id: item.id }, { onSuccess: () => utils.market.list.invalidate() }); }}><Heart size={17} fill={favorite.isSuccess ? "currentColor" : "none"} /></button><span className="condition-chip">{item.condition}</span></div>
    <div className="listing-body"><div className="eyebrow">{item.category}</div><h3>{item.title}</h3><strong>{money.format(Number(item.price))}</strong><div className="listing-meta"><span><MapPin size={13} /> {item.city}, {item.state}</span><span>{formatDate(item.createdAt)}</span></div><div className="seller-row"><Avatar name={item.seller?.name} level={item.seller?.level} small /><span>{item.seller?.username || "vendedor"}</span><span className="seller-rating"><Star size={12} fill="currentColor" /> —</span></div></div>
  </article>;
}

function FeedPost({ post, onRefresh }: { post: any; onRefresh: () => void }) {
  const [comment, setComment] = useState("");
  const like = trpc.feed.toggleLike.useMutation({ onSuccess: onRefresh });
  const addComment = trpc.feed.comment.useMutation({ onSuccess: () => { setComment(""); onRefresh(); } });
  return <article className="feed-post">
    <div className="post-head"><Avatar name={post.author?.name} level={post.author?.level} small /><div><strong>{post.author?.name || "Jogador XOUD"} {post.author?.level === "MASTER" && <ShieldCheck size={14} className="verified" />}</strong><div className="post-sub"><span>@{post.author?.username}</span><span>·</span><span>{formatDate(post.createdAt)}</span><span>·</span><span>{post.category}</span></div></div><button className="icon-btn"><MoreHorizontal size={19} /></button></div>
    <p className="post-content">{post.content}</p>
    <div className="post-actions"><button className={post.liked ? "post-action active" : "post-action"} onClick={() => like.mutate({ id: post.id })}><Heart size={17} fill={post.liked ? "currentColor" : "none"} /> {post.likes}</button><button className="post-action"><MessageCircle size={17} /> {post.comments}</button><button className="post-action"><Bookmark size={17} /> Salvar</button><button className="post-action post-share"><Send size={16} /> Compartilhar</button></div>
    <form className="comment-box" onSubmit={event => { event.preventDefault(); if (comment.trim()) addComment.mutate({ postId: post.id, content: comment.trim() }); }}><Avatar name="Você" small /><input value={comment} onChange={event => setComment(event.target.value)} placeholder="Comente algo gamer..." /><button aria-label="Enviar comentário" disabled={!comment.trim()}><ArrowRight size={16} /></button></form>
  </article>;
}

function HomeDashboard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const auth = trpc.auth.me.useQuery();
  const profile = trpc.profile.me.useQuery(undefined, { enabled: !!auth.data });
  const market = trpc.market.list.useQuery({ limit: 4, sort: "recent" });
  const feed = trpc.feed.list.useQuery({ limit: 2 });
  const firstName = auth.data?.name?.split(" ")[0] || "jogador";
  return <div className="page-stack">
    <section className="welcome-hero"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-copy"><span className="hero-kicker"><Sparkles size={14} /> O universo gamer, do seu jeito</span><h1>Olá, {firstName}!<br /><span>Pronto para evoluir?</span></h1><p>Encontre seu próximo upgrade, compartilhe seu setup e construa sua reputação no XOUD.</p><div className="hero-actions"><Button onClick={() => onNavigate("/market")}><Search size={16} /> Explorar o Market</Button><Button variant="outline" onClick={() => onNavigate("/feed")}>Ver comunidade <ArrowRight size={16} /></Button></div></div><div className="hero-level"><div className="level-orb"><Trophy size={34} /></div><span>SEU NÍVEL</span><strong>{profile.data?.profile.level || "PRO"}</strong><div className="xp-line"><i style={{ width: `${Math.min(100, ((profile.data?.profile.xp || 0) % 800) / 8)}%` }} /></div><small>{profile.data?.profile.xp || 0} XP <em>/ 800 XP</em></small></div></section>
    <section className="section-heading"><div><span className="section-kicker">Atalhos inteligentes</span><h2>O que você quer fazer?</h2></div></section>
    <section className="quick-grid"><button className="quick-card quick-market" onClick={() => onNavigate("/market")}><div><span>XOUD MARKET</span><strong>Encontre seu próximo upgrade</strong><small>Peças, consoles e setups de players da comunidade.</small></div><ShoppingBag size={28} /></button><button className="quick-card quick-feed" onClick={() => onNavigate("/feed")}><div><span>XOUD FEED</span><strong>Compartilhe sua gameplay</strong><small>Ideias, dúvidas e setups em uma comunidade que entende.</small></div><Compass size={28} /></button><button className="quick-card quick-sell" onClick={() => onNavigate("/sell")}><div><span>ANUNCIAR</span><strong>Libere espaço no setup</strong><small>Publique um anúncio com transparência e segurança.</small></div><Plus size={28} /></button></section>
    <section className="content-grid"><div className="content-column"><div className="section-heading"><div><span className="section-kicker">Market</span><h2>Chegando agora</h2></div><button className="text-link" onClick={() => onNavigate("/market")}>Ver tudo <ArrowRight size={15} /></button></div>{market.isLoading ? <Loading /> : market.data?.length ? <div className="listing-grid compact">{market.data.map(item => <ListingCard key={item.id} item={item} onOpen={() => onNavigate(`/market/${item.id}`)} />)}</div> : <EmptyState icon={Package} title="O Market está começando" body="Ainda não existem anúncios publicados. Seja o primeiro a anunciar seu próximo upgrade." action={<Button size="sm" onClick={() => onNavigate("/sell")}><Plus size={14} /> Criar anúncio</Button>} />}</div><aside className="side-column"><div className="section-heading"><div><span className="section-kicker">Comunidade</span><h2>Da sua rede</h2></div><button className="text-link" onClick={() => onNavigate("/feed")}>Abrir Feed <ArrowRight size={15} /></button></div>{feed.isLoading ? <Loading /> : feed.data?.length ? feed.data.map(post => <FeedPost key={post.id} post={post} onRefresh={() => feed.refetch()} />) : <EmptyState icon={Users} title="Sua comunidade começa aqui" body="Entre no Feed para compartilhar o primeiro post." action={<Button size="sm" onClick={() => onNavigate("/feed")}><Compass size={14} /> Abrir Feed</Button>} />}</aside></section>
  </div>;
}

function MarketView({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [search, setSearch] = useState(""); const [query, setQuery] = useState(""); const [category, setCategory] = useState("Todas"); const [condition, setCondition] = useState("Todas"); const [sort, setSort] = useState<"recent" | "price_asc" | "price_desc">("recent");
  const market = trpc.market.list.useQuery({ search: query || undefined, category, condition, sort, limit: 24 });
  return <div className="page-stack"><div className="page-title-row"><div><span className="section-kicker">Compra e venda entre gamers</span><h1>XOUD <span>Market</span></h1><p>Seu próximo upgrade está mais perto do que você imagina.</p></div><Button onClick={() => onNavigate("/sell")}><Plus size={16} /> Anunciar produto</Button></div><div className="market-toolbar"><form className="search-box" onSubmit={event => { event.preventDefault(); setQuery(search); }}><Search size={18} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar por produto, marca ou modelo" /><button type="submit"><ArrowRight size={16} /></button></form><div className="filter-row"><select value={category} onChange={event => setCategory(event.target.value)}>{marketCategories.map(item => <option key={item}>{item}</option>)}</select><select value={condition} onChange={event => setCondition(event.target.value)}>{conditions.map(item => <option key={item}>{item}</option>)}</select><select value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="recent">Mais recentes</option><option value="price_asc">Menor preço</option><option value="price_desc">Maior preço</option></select><button className="filter-button"><SlidersHorizontal size={16} /> Filtros</button></div></div>{market.isLoading ? <Loading label="Buscando anúncios" /> : market.data?.length ? <div className="listing-grid">{market.data.map(item => <ListingCard key={item.id} item={item} onOpen={() => onNavigate(`/market/${item.id}`)} />)}</div> : <EmptyState icon={Search} title="Nenhum anúncio encontrado" body={query || category !== "Todas" || condition !== "Todas" ? "Tente ajustar sua busca ou os filtros." : "O Market ainda não tem anúncios publicados. Crie o primeiro."} action={<Button onClick={() => onNavigate("/sell")}><Plus size={16} /> Criar anúncio</Button>} />}</div>;
}

function ListingDetail({ id, onNavigate }: { id: number; onNavigate: (path: string) => void }) {
  const listing = trpc.market.get.useQuery({ id });
  const auth = trpc.auth.me.useQuery();
  const conversation = trpc.chat.start.useMutation({ onSuccess: data => onNavigate(`/chat?conversation=${data.id}`) });
  if (listing.isLoading) return <Loading label="Abrindo anúncio" />;
  if (listing.error || !listing.data) return <EmptyState icon={Package} title="Anúncio não encontrado" body="Este anúncio pode ter sido removido ou ainda não está disponível." action={<Button onClick={() => onNavigate("/market")}><ChevronLeft size={16} /> Voltar ao Market</Button>} />;
  const item = listing.data;
  return <div className="page-stack"><button className="back-link" onClick={() => onNavigate("/market")}><ChevronLeft size={16} /> Voltar ao Market</button><div className="detail-grid"><div className="detail-visual"><ProductArt category={item.category} image={item.coverImageUrl} /><span className="protected-label"><Clock3 size={14} /> Proteção de compra: indisponível nesta versão</span></div><div className="detail-copy"><span className="eyebrow">{item.category} · {item.condition}</span><h1>{item.title}</h1><div className="detail-price">{money.format(Number(item.price))}</div><p>{item.description}</p><div className="detail-facts"><span><MapPin size={15} /> {item.city}, {item.state}</span><span><Tag size={15} /> {item.deliveryType}</span><span><Clock3 size={15} /> Publicado em {formatDate(item.createdAt)}</span></div><div className="seller-card"><Avatar name={item.seller?.name} level={item.seller?.level} /><div><strong>{item.seller?.name || "Vendedor XOUD"}</strong><span>@{item.seller?.username} · identidade pública limitada</span></div><LevelBadge level={item.seller?.level} /></div><div className="detail-actions"><Button disabled={!auth.data} onClick={() => conversation.mutate({ sellerId: item.seller.id, listingId: item.id })}><MessageCircle size={16} /> {auth.data ? "Conversar com vendedor" : "Entre para conversar"}</Button><Button variant="outline"><Heart size={16} /> Favoritar</Button></div><small className="honest-note">Pagamentos, custódia e envio ainda não estão ativos. A liberação dependerá de um parceiro financeiro/logístico real e de webhooks autenticados.</small></div></div></div>;
}

function SellView({ onNavigate }: { onNavigate: (path: string) => void }) {
  const auth = trpc.auth.me.useQuery(); const create = trpc.market.create.useMutation({ onSuccess: () => onNavigate("/market") });
  const [form, setForm] = useState({ title: "", description: "", category: "PC Gamer", brand: "", model: "", condition: "Usado", price: "", city: "", state: "", deliveryType: "Entrega ou retirada", warranty: "", invoice: false, coverImageUrl: "" });
  if (!auth.data) return <AuthGate title="Anuncie com seu XOUD ID" body="A publicação fica vinculada à sua identidade e ao histórico de reputação." />;
  const update = (key: string, value: string | boolean) => setForm(current => ({ ...current, [key]: value }));
  return <div className="page-stack narrow-page"><div className="page-title-row"><div><span className="section-kicker">Marketplace</span><h1>Publicar <span>anúncio</span></h1><p>Seja claro, descreva bem e conecte seu item ao player certo.</p></div><div className="step-indicator"><span className="active">1</span><i /><span>2</span><i /><span>3</span><small>Detalhes · Revisão · Publicado</small></div></div><form className="sell-form" onSubmit={event => { event.preventDefault(); create.mutate({ ...form, price: Number(form.price), state: form.state.toUpperCase(), brand: form.brand || undefined, model: form.model || undefined, warranty: form.warranty || undefined, coverImageUrl: form.coverImageUrl || undefined, condition: form.condition as any, deliveryType: form.deliveryType as any }); }}><div className="form-section"><div className="form-section-title"><span>01</span><div><h2>O que você está anunciando?</h2><p>Comece pelo essencial para aparecer nas buscas.</p></div></div><div className="form-grid"><label className="full">Título do anúncio<input required minLength={5} value={form.title} onChange={event => update("title", event.target.value)} placeholder="Ex.: RTX 4060 8GB em ótimo estado" /></label><label>Categoria<select value={form.category} onChange={event => update("category", event.target.value)}>{marketCategories.slice(1).map(item => <option key={item}>{item}</option>)}</select></label><label>Condição<select value={form.condition} onChange={event => update("condition", event.target.value)}>{conditions.slice(1).map(item => <option key={item}>{item}</option>)}</select></label><label className="full">Descrição<textarea required minLength={20} rows={5} value={form.description} onChange={event => update("description", event.target.value)} placeholder="Conte o que acompanha, tempo de uso e qualquer detalhe importante." /></label></div></div><div className="form-section"><div className="form-section-title"><span>02</span><div><h2>Detalhes da oferta</h2><p>Informações objetivas aumentam a confiança.</p></div></div><div className="form-grid"><label>Preço<input required type="number" min="1" step="0.01" value={form.price} onChange={event => update("price", event.target.value)} placeholder="0,00" /></label><label>Marca<input value={form.brand} onChange={event => update("brand", event.target.value)} placeholder="Ex.: NVIDIA" /></label><label>Modelo<input value={form.model} onChange={event => update("model", event.target.value)} placeholder="Ex.: RTX 4060" /></label><label>Entrega<select value={form.deliveryType} onChange={event => update("deliveryType", event.target.value)}><option>Entrega ou retirada</option><option>Entrega</option><option>Retirada</option></select></label><label>Cidade<input required value={form.city} onChange={event => update("city", event.target.value)} placeholder="Ex.: São Paulo" /></label><label>UF<input required maxLength={2} value={form.state} onChange={event => update("state", event.target.value)} placeholder="SP" /></label><label>Garantia <span className="optional">opcional</span><input value={form.warranty} onChange={event => update("warranty", event.target.value)} placeholder="Ex.: até jun/2027" /></label><label className="checkbox-label"><input type="checkbox" checked={form.invoice} onChange={event => update("invoice", event.target.checked)} /> Possui nota fiscal</label><label className="full">URL pública da capa <span className="optional">opcional</span><input type="url" value={form.coverImageUrl} onChange={event => update("coverImageUrl", event.target.value)} placeholder="Uploads seguros entram com a integração Storage; não inventamos um upload local." /></label></div></div>{create.error && <div className="error-banner"><X size={16} /> {create.error.message}</div>}<div className="form-footer"><span><ShieldCheck size={16} /> Seus dados pessoais não aparecem no anúncio.</span><Button type="submit" disabled={create.isPending}>{create.isPending ? "Publicando..." : "Publicar anúncio"} <ArrowRight size={16} /></Button></div></form></div>;
}

function FeedView() {
  const auth = trpc.auth.me.useQuery(); const [category, setCategory] = useState("Todos"); const feed = trpc.feed.list.useQuery({ category, limit: 30 }); const create = trpc.feed.create.useMutation({ onSuccess: () => { setContent(""); feed.refetch(); } }); const [content, setContent] = useState("");
  return <div className="page-stack feed-page"><div className="page-title-row"><div><span className="section-kicker">Comunidade gamer</span><h1>XOUD <span>Feed</span></h1><p>Conversa boa é aquela que faz seu setup evoluir.</p></div><div className="feed-stats"><span><TrendingUp size={16} /> Conteúdo da comunidade</span></div></div><div className="feed-tabs">{feedCategories.map(item => <button className={category === item ? "active" : ""} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>{auth.data ? <form className="composer-card" onSubmit={event => { event.preventDefault(); if (content.trim()) create.mutate({ category: category === "Todos" ? "Geral" : category, content: content.trim() }); }}><div className="composer-head"><Avatar name={auth.data.name} /><div><strong>Compartilhe com a comunidade</strong><span>Post público · sem classificados</span></div></div><textarea value={content} onChange={event => setContent(event.target.value)} placeholder="O que está rolando no seu universo gamer?" rows={3} /><div className="composer-footer"><span><ImagePlus size={16} /> Mídia via Storage em breve</span><Button type="submit" size="sm" disabled={!content.trim() || create.isPending}>{create.isPending ? "Publicando" : "Publicar"} <Send size={14} /></Button></div></form> : <AuthGate title="Entre na conversa" body="Publique, curta e comente usando seu XOUD ID." />}{feed.isLoading ? <Loading label="Carregando Feed" /> : feed.data?.length ? <div className="feed-list">{feed.data.map(post => <FeedPost key={post.id} post={post} onRefresh={() => feed.refetch()} />)}</div> : <EmptyState icon={Compass} title="Ainda não há publicações" body="A comunidade está esperando o primeiro post. Compartilhe uma dúvida, um setup ou uma conquista." />}</div>;
}

function ChatView() {
  const auth = trpc.auth.me.useQuery(); const utils = trpc.useUtils(); const conversations = trpc.chat.list.useQuery(undefined, { enabled: !!auth.data }); const [selected, setSelected] = useState<number | null>(null); const messagesQuery = trpc.chat.messages.useQuery({ id: selected || 0 }, { enabled: !!selected }); const send = trpc.chat.send.useMutation({ onSuccess: () => { setMessage(""); void messagesQuery.refetch(); void conversations.refetch(); } }); const [message, setMessage] = useState("");
  useEffect(() => {
    if (!auth.data || !selected) return;
    const channel = supabase.channel(`chat-${selected}`).on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `conversationId=eq.${selected}` }, () => {
      void utils.chat.messages.invalidate({ id: selected });
      void utils.chat.list.invalidate();
    }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [auth.data?.id, selected, utils]);
  if (!auth.data) return <AuthGate title="Seu chat fica aqui" body="Converse com vendedores e players da comunidade em um espaço persistente." />;
  const active = conversations.data?.find(item => item.id === selected);
  const currentUser = auth.data;
  return <div className="page-stack"><div className="page-title-row"><div><span className="section-kicker">Negocie com respeito</span><h1>XOUD <span>Chat</span></h1><p>Mensagens persistentes entre contas diferentes. Atualização automática ativa.</p></div><span className="online-pill"><i /> sincronizado</span></div><div className="chat-shell"><aside className="conversation-list"><div className="chat-search"><Search size={15} /><input placeholder="Buscar conversa" /></div>{conversations.isLoading ? <Loading /> : conversations.data?.length ? conversations.data.map(item => <button className={selected === item.id ? "conversation active" : "conversation"} key={item.id} onClick={() => setSelected(item.id)}><Avatar name={item.other?.name} level={item.other?.level} small /><div><strong>{item.other?.name || "Player XOUD"}</strong><span>{item.latest?.body || "Nova conversa"}</span></div><small>{formatDate(item.updatedAt)}</small></button>) : <EmptyState icon={MessageCircle} title="Sem conversas" body="Abra um anúncio e inicie uma negociação." />}</aside><section className="chat-window">{active ? <><div className="chat-head"><Avatar name={active.other?.name} level={active.other?.level} /><div><strong>{active.other?.name}</strong><span>@{active.other?.username} · conversa segura</span></div><button className="icon-btn"><MoreHorizontal size={18} /></button></div><div className="messages">{messagesQuery.isLoading ? <Loading label="Carregando mensagens" /> : messagesQuery.data?.length ? messagesQuery.data.map(item => <div className={item.message.senderId === currentUser.id ? "message mine" : "message"} key={item.message.id}><span>{item.message.body}</span><small>{formatDate(item.message.createdAt)} {item.message.senderId === currentUser.id && <Check size={12} />}</small></div>) : <div className="message-empty"><MessageCircle size={23} /><p>Essa conversa ainda está vazia.<br />Seja cordial e objetivo.</p></div>}</div><form className="message-form" onSubmit={event => { event.preventDefault(); if (message.trim()) send.mutate({ conversationId: active.id, body: message.trim() }); }}><button type="button" className="icon-btn"><Plus size={18} /></button><input value={message} onChange={event => setMessage(event.target.value)} placeholder="Escreva uma mensagem..." /><Button type="submit" size="icon" disabled={!message.trim()}><Send size={16} /></Button></form></> : <div className="chat-placeholder"><MessageCircle size={37} /><h2>Escolha uma conversa</h2><p>Suas negociações e mensagens aparecem aqui.</p></div>}</section></div></div>;
}

function MyListings() {
  const mine = trpc.market.mine.useQuery();
  const updateStatus = trpc.market.setStatus.useMutation({ onSuccess: () => mine.refetch() });
  const remove = trpc.market.remove.useMutation({ onSuccess: () => mine.refetch() });
  if (mine.isLoading) return <Loading label="Carregando seus anúncios" />;
  if (!mine.data?.length) return <EmptyState icon={Package} title="Você ainda não anunciou" body="Publique seu primeiro item e acompanhe tudo por aqui." />;
  return <div className="my-listings">{mine.data.map(item => <div className="my-listing-row" key={item.id}><ProductArt category={item.category} image={item.coverImageUrl} /><div className="my-listing-copy"><strong>{item.title}</strong><span>{money.format(Number(item.price))} · {item.city}, {item.state}</span><small className={`status-${item.status}`}>{item.status === "published" ? "Publicado" : item.status === "paused" ? "Pausado" : item.status === "sold" ? "Vendido" : item.status}</small></div><div className="my-listing-actions">{item.status === "published" ? <Button size="sm" variant="outline" onClick={() => updateStatus.mutate({ id: item.id, status: "paused" })}>Pausar</Button> : item.status === "paused" ? <Button size="sm" onClick={() => updateStatus.mutate({ id: item.id, status: "published" })}>Reativar</Button> : null}<Button size="icon-sm" variant="ghost" onClick={() => { if (window.confirm("Excluir este anúncio?")) remove.mutate({ id: item.id }); }}><X size={15} /></Button></div></div>)}</div>;
}

function MembershipView() {
  const auth = trpc.auth.me.useQuery();
  const plans = trpc.membership.plans.useQuery();
  const current = trpc.membership.current.useQuery(undefined, { enabled: !!auth.data });
  const history = trpc.membership.history.useQuery(undefined, { enabled: !!auth.data });
  const checkout = trpc.membership.startCheckout.useMutation({ onSuccess: data => window.open(data.url, "_blank", "noopener,noreferrer") });
  const [interval, setInterval] = useState<"monthly" | "annual">("monthly");
  const visiblePlans = plans.data?.filter(plan => plan.billingInterval === interval) || [];
  const benefits = (type: string) => type === "prime" ? ["Molduras e emblemas exclusivos", "Personalização avançada do perfil", "Itens cosméticos especiais", "Identidade visual diferenciada"] : ["Mais anúncios ativos", "Estatísticas de desempenho", "Ferramentas comerciais avançadas", "Descontos em anúncios destacados"];
  return <div className="page-stack membership-page">
    <section className="membership-hero"><div><span className="hero-kicker"><Crown size={14} /> XOUD MEMBERSHIP</span><h1>ELEVE SUA EXPERIÊNCIA <span>XOUD PLAY.</span></h1><p>Descubra benefícios exclusivos, personalize seu perfil e desbloqueie novas possibilidades dentro da comunidade gamer.</p></div><div className="membership-hero-mark"><Crown size={42} /><span>PLAY<br /><b>BEYOND</b></span></div></section>
    <div className="membership-switcher"><div><span className="section-kicker">Escolha seu ciclo</span><strong>Planos flexíveis, benefícios claros.</strong></div><div className="billing-toggle"><button className={interval === "monthly" ? "active" : ""} onClick={() => setInterval("monthly")}>Mensal</button><button className={interval === "annual" ? "active" : ""} onClick={() => setInterval("annual")}>Anual <em>quando habilitado</em></button></div></div>
    {plans.isLoading ? <Loading label="Carregando planos" /> : <div className="membership-grid">{visiblePlans.map(plan => {
      const PlanIcon = plan.planType === "prime" ? Crown : ShoppingBag;
      return <article className={`membership-card ${plan.planType === "prime" ? "prime" : "wepluss"}`} key={plan.id}>
        <div className="membership-card-top"><span className="membership-badge">{plan.planType === "prime" ? <><Sparkles size={13} /> PARA PLAYERS</> : <><ShoppingBag size={13} /> PARA VENDEDORES</>}</span><span className="membership-status">{current.data?.planId === plan.id ? "Seu plano atual" : ""}</span></div>
        <div className="membership-icon"><PlanIcon /></div><h2>{plan.name}</h2><p>{plan.description}</p>
        <div className="membership-price">{plan.price === null ? <><strong>Preço em configuração</strong><small>Definido pelo administrador</small></> : <><strong>{money.format(Number(plan.price))}</strong><small>/{plan.billingInterval === "monthly" ? "mês" : "ano"}</small></>}</div>
        <ul>{benefits(plan.planType).map(item => <li key={item}><CheckCircle2 size={16} /> {item}</li>)}</ul>
        {plan.planType === "wepluss" && <small className="commercial-note">Plano comercial. Não representa verificação de confiança.</small>}
        <Button className="membership-cta" disabled={!auth.data || plan.price === null || checkout.isPending} onClick={() => checkout.mutate({ planId: plan.id })}>{!auth.data ? "Entre para assinar" : plan.price === null ? "Aguardando configuração" : "Assinar agora"} <ArrowRight size={16} /></Button>
        {checkout.error && <span className="membership-error">{checkout.error.message}</span>}
      </article>;
    })}</div>}
    {!visiblePlans.length && !plans.isLoading && <EmptyState icon={Crown} title="Planos em configuração" body="O catálogo existe no backend, mas os valores precisam ser publicados pelo administrador antes de qualquer contratação." />}
    <section className="membership-compare"><div className="section-heading"><div><span className="section-kicker">Compare rapidamente</span><h2>Qual experiência combina com você?</h2></div><CreditCard size={21} /></div><div className="comparison-table"><div className="comparison-row comparison-head"><strong>Benefício</strong><span>XOUD PRIME</span><span>WEPLUSS</span></div>{[["Personalização de perfil", "Incluído", "—"], ["Itens cosméticos", "Incluído", "—"], ["Mais anúncios ativos", "—", "Incluído"], ["Estatísticas comerciais", "—", "Incluído"], ["Confiança e reputação", "Construída por ações reais", "Construída por ações reais"]].map(row => <div className="comparison-row" key={row[0]}><strong>{row[0]}</strong><span>{row[1]}</span><span>{row[2]}</span></div>)}</div></section>
    {auth.data && <section className="membership-history"><div className="section-heading"><div><span className="section-kicker">Minha assinatura</span><h2>Histórico e status</h2></div><CalendarDays size={19} /></div>{current.data ? <div className="active-subscription"><div className="subscription-status"><CheckCircle2 size={20} /><div><strong>{current.data.plan.name}</strong><span>{current.data.status === "active" ? "Ativa" : "Aguardando pagamento"} · {current.data.plan.billingInterval === "monthly" ? "ciclo mensal" : "ciclo anual"}</span></div></div><span className={`subscription-pill subscription-${current.data.status}`}>{current.data.status}</span></div> : <div className="subscription-empty"><LockKeyhole size={18} /><span>Você ainda não possui uma assinatura ativa. Nenhum benefício é liberado antes da confirmação do provedor.</span></div>}{history.data?.length ? <div className="payment-history">{history.data.map(item => <div key={item.id}><span>{item.plan.name}</span><small>{item.status} · {formatDate(item.createdAt)}</small></div>)}</div> : null}</section>}
  </div>;
}

function SubscriptionPanel() {
  const current = trpc.membership.current.useQuery();
  const history = trpc.membership.history.useQuery();
  const cancel = trpc.membership.cancel.useMutation({ onSuccess: () => current.refetch() });
  return <div className="subscription-panel"><div className="section-heading"><div><span className="section-kicker">Minha assinatura</span><h2>Seu Membership</h2></div><Crown size={19} /></div>{current.data ? <div className="subscription-summary"><div className="subscription-status"><CheckCircle2 size={20} /><div><strong>{current.data.plan.name}</strong><span>{current.data.cancelAtPeriodEnd ? "Cancelamento agendado" : current.data.status === "active" ? "Ativa" : "Aguardando pagamento"}</span></div></div><div className="subscription-summary-actions"><span className={`subscription-pill subscription-${current.data.status}`}>{current.data.status}</span>{current.data.status === "active" && !current.data.cancelAtPeriodEnd && <Button size="sm" variant="outline" disabled={cancel.isPending} onClick={() => { if (window.confirm("Cancelar a renovação desta assinatura?")) cancel.mutate(); }}>{cancel.isPending ? "Cancelando..." : "Cancelar renovação"}</Button>}</div></div> : <div className="subscription-empty"><LockKeyhole size={18} /><span>Nenhuma assinatura ativa. Explore o XOUD Membership para conhecer os planos.</span><a href="/membership">Ver planos <ArrowRight size={14} /></a></div>}<div className="subscription-facts"><span><CalendarDays size={15} /><b>Contratação</b> {current.data?.startedAt ? formatDate(current.data.startedAt) : "—"}</span><span><CalendarDays size={15} /><b>Próxima cobrança</b> {current.data?.currentPeriodEnd ? formatDate(current.data.currentPeriodEnd) : "—"}</span></div><h3>Histórico de pagamentos</h3>{history.isLoading ? <Loading /> : history.data?.length ? <div className="payment-history">{history.data.map(item => <div key={item.id}><span>{item.plan.name}</span><small>{item.status} · {formatDate(item.createdAt)}</small></div>)}</div> : <p className="muted-copy">Nenhum pagamento confirmado. Esta área só será preenchida após webhook autenticado.</p>}</div>;
}

function ProfileView() {
  const auth = trpc.auth.me.useQuery(); const profile = trpc.profile.me.useQuery(undefined, { enabled: !!auth.data }); const [tab, setTab] = useState("Visão geral");
  if (!auth.data) return <AuthGate title="Monte seu Meu XOUD" body="Seu nível, reputação, anúncios e publicações ficam em um só lugar." />;
  if (profile.isLoading || !profile.data) return <Loading label="Carregando perfil" />;
  const data = profile.data; const xpProgress = Math.min(100, ((data.profile.xp || 0) % 800) / 8);
  return <div className="page-stack"><section className="profile-cover"><div className="cover-pattern" /><div className="profile-main"><Avatar name={data.user.name} level={data.profile.level} /><div><div className="profile-name-row"><h1>{data.user.name || "Jogador XOUD"}</h1><ShieldCheck size={17} className="verified" /></div><span>@{data.profile.username} · no XOUD desde {formatDate(data.profile.createdAt)}</span><p>{data.profile.bio || "Adicione uma bio para mostrar seu estilo gamer."}</p></div><Button variant="outline"><Edit3 size={15} /> Editar perfil</Button></div></section><div className="profile-level-card"><div className="level-orb small"><Trophy size={23} /></div><div><span>Seu nível atual</span><strong>{data.profile.level}</strong></div><div className="profile-xp"><div className="xp-line"><i style={{ width: `${xpProgress}%` }} /></div><small>{data.profile.xp} XP <em>/ próximo nível</em></small></div><div className="profile-stats"><span><strong>{data.stats.posts}</strong> posts</span><span><strong>{data.stats.listings}</strong> anúncios</span><span><strong>{data.stats.followers}</strong> seguidores</span></div></div><div className="profile-tabs">{["Visão geral", "Minha assinatura", "Publicações", "Anúncios", "Compras", "Vendas", "Favoritos", "Avaliações", "Configurações"].map(item => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</div>{tab === "Visão geral" ? <div className="profile-overview"><div className="profile-panel"><div className="section-heading"><div><span className="section-kicker">Progressão</span><h2>Seu caminho</h2></div><Trophy size={19} /></div><div className="milestone-row"><span className="milestone done"><Check size={15} /></span><div><strong>Perfil criado</strong><small>Você já faz parte da comunidade.</small></div><b>+40 XP</b></div><div className="milestone-row"><span className="milestone"><ShoppingBag size={15} /></span><div><strong>Primeiro anúncio</strong><small>Publique um item no Market.</small></div><b>+40 XP</b></div><div className="milestone-row"><span className="milestone"><MessageCircle size={15} /></span><div><strong>Primeira conversa</strong><small>Conecte-se com outro player.</small></div><b>+20 XP</b></div></div><div className="profile-panel reputation-panel"><span className="section-kicker">Reputação</span><h2>Construa confiança</h2><div className="reputation-score"><span>—</span><div><div className="stars"><Star /><Star /><Star /><Star /><Star /></div><small>Avaliações após transações elegíveis</small></div></div><p>A reputação não pode ser comprada e será vinculada a transações elegíveis quando o fluxo de compra protegida estiver configurado.</p></div></div> : tab === "Minha assinatura" ? <SubscriptionPanel /> : tab === "Anúncios" ? <MyListings /> : <EmptyState icon={Settings} title={`${tab} em construção responsável`} body="A aba está prevista na arquitetura, mas ainda não há registros reais para exibir aqui." />}</div>;
}

function AdminMembershipPlans() {
  const plans = trpc.admin.membershipPlans.useQuery();
  const update = trpc.admin.updateMembershipPlan.useMutation({ onSuccess: () => plans.refetch() });
  return <section className="admin-panel admin-membership-panel"><div className="section-heading"><div><span className="section-kicker">Membership</span><h2>Preços e disponibilidade</h2></div><CreditCard size={18} /></div><p className="admin-helper">Defina o preço em BRL e publique o ciclo somente quando o Checkout Stripe estiver pronto. Benefícios só são ativados por webhook.</p>{plans.isLoading ? <Loading /> : plans.data?.map(plan => <div className="plan-config-row" key={plan.id}><div><strong>{plan.name} · {plan.billingInterval === "monthly" ? "mensal" : "anual"}</strong><span>{plan.planType === "prime" ? "Experiência e personalização" : "Plano comercial para vendedores"}</span></div><input aria-label={`Preço ${plan.name} ${plan.billingInterval}`} type="number" min="0.50" step="0.01" defaultValue={plan.price === null ? "" : plan.price} placeholder="Preço BRL" onBlur={event => { const raw = event.target.value.trim(); update.mutate({ id: plan.id, price: raw ? Number(raw) : null, isActive: plan.isActive }); }} /><button className={plan.isActive ? "plan-active" : "plan-inactive"} onClick={() => update.mutate({ id: plan.id, price: plan.price === null ? null : Number(plan.price), isActive: !plan.isActive })}>{plan.isActive ? "Ativo" : "Inativo"}</button></div>)}</section>;
}

function AdminView() {
  const auth = trpc.auth.me.useQuery(); const summary = trpc.admin.summary.useQuery(undefined, { enabled: auth.data?.role === "admin" }); const pending = trpc.admin.pendingListings.useQuery(undefined, { enabled: auth.data?.role === "admin" }); const review = trpc.admin.reviewListing.useMutation({ onSuccess: () => { pending.refetch(); summary.refetch(); } });
  if (!auth.data) return <AuthGate title="Área administrativa" body="Somente usuários autorizados podem acessar a moderação." />;
  if (auth.data.role !== "admin") return <EmptyState icon={ShieldCheck} title="Acesso restrito" body="Sua conta não possui permissão administrativa." />;
  return <div className="page-stack"><div className="page-title-row"><div><span className="section-kicker">Controle seguro</span><h1>Painel <span>admin</span></h1><p>Dados reais do sistema, sem atalhos no frontend.</p></div><span className="admin-chip"><ShieldCheck size={15} /> admin</span></div>{summary.isLoading ? <Loading /> : <div className="admin-grid"><div className="admin-stat"><Users size={20} /><span>Usuários</span><strong>{summary.data?.users || 0}</strong></div><div className="admin-stat"><ShoppingBag size={20} /><span>Anúncios</span><strong>{summary.data?.listings || 0}</strong></div><div className="admin-stat"><Compass size={20} /><span>Publicações</span><strong>{summary.data?.posts || 0}</strong></div><div className="admin-stat highlight"><ShieldCheck size={20} /><span>Pendentes</span><strong>{summary.data?.pending || 0}</strong></div></div>}<div className="admin-panel"><div className="section-heading"><div><span className="section-kicker">Fila de moderação</span><h2>Anúncios aguardando revisão</h2></div><ShieldCheck size={18} /></div>{pending.isLoading ? <Loading /> : pending.data?.length ? pending.data.map(item => <div className="moderation-row" key={item.id}><div><strong>{item.title}</strong><span>{item.seller?.username} · {item.category} · {money.format(Number(item.price))}</span></div><div><Button size="sm" onClick={() => review.mutate({ id: item.id, status: "published" })}><Check size={14} /> Aprovar</Button><Button size="sm" variant="outline" onClick={() => review.mutate({ id: item.id, status: "rejected" })}><X size={14} /> Recusar</Button></div></div>) : <EmptyState icon={Check} title="Fila limpa" body="Não há anúncios pendentes de revisão." />}</div><AdminMembershipPlans /><div className="admin-note"><ShieldCheck size={18} /><div><strong>Moderação responsável</strong><p>A role é validada no backend. Denúncias, suspensão, disputas, pagamentos e logs de auditoria continuam previstos para a próxima fase, sem serem simulados aqui.</p></div></div></div>;
}

export default function Home({ view = "home", listingId }: { view?: string; listingId?: number }) {
  const [, navigate] = useLocation(); const auth = trpc.auth.me.useQuery(); const notifications = trpc.notifications.list.useQuery(undefined, { enabled: !!auth.data, refetchInterval: 15000 }); const unread = notifications.data?.filter(item => !item.isRead).length || 0;
  const activePath = view === "home" ? "/" : view === "membership" ? "/membership" : `/${view}`;
  const go = (path: string) => navigate(path);
  const content = view === "home" ? <HomeDashboard onNavigate={go} /> : view === "market" ? <MarketView onNavigate={go} /> : view === "market-detail" && listingId ? <ListingDetail id={listingId} onNavigate={go} /> : view === "sell" ? <SellView onNavigate={go} /> : view === "feed" ? <FeedView /> : view === "chat" ? <ChatView /> : view === "profile" ? <ProfileView /> : view === "membership" ? <MembershipView /> : view === "admin" ? <AdminView /> : <HomeDashboard onNavigate={go} />;
  return <div className="app-shell"><aside className="sidebar"><div className="sidebar-top"><Brand /><button className="collapse-btn"><MoreHorizontal size={17} /></button></div><div className="sidebar-user" onClick={() => go("/profile")}><Avatar name={auth.data?.name || "Visitante"} level={auth.data ? "PRO" : undefined} small /><div><strong>{auth.data?.name?.split(" ")[0] || "Visitante"}</strong><span>{auth.data ? "XOUD ID conectado" : "Entre para acessar"}</span></div><ChevronDown size={15} /></div><nav className="main-nav">{navItems.map(item => { const Icon = item.icon; const isActive = activePath === item.href || (item.href === "/market" && view === "market-detail"); return <button key={item.href} className={isActive ? "nav-item active" : "nav-item"} onClick={() => go(item.href)}><Icon size={18} /><span>{item.label}</span>{item.href === "/chat" && unread > 0 && <i className="nav-count">{unread}</i>}</button>; })}</nav><div className="sidebar-bottom"><button className="prime-card" onClick={() => go("/membership")}><div className="prime-icon"><Sparkles size={17} /></div><div><strong>XOUD MEMBERSHIP</strong><span>Prime e WePluss</span></div><ArrowRight size={15} /></button><button className="nav-item"><Settings size={18} /><span>Configurações</span></button>{auth.data ? <LogoutButton /> : <Button size="sm" onClick={() => window.location.href = "/login"}><Rocket size={14} /> Entrar</Button>}</div></aside><main className="main-content"><header className="topbar"><div className="mobile-brand"><Brand /></div><div className="breadcrumbs"><span>XOUD PLAY</span><ChevronLeft size={13} /><strong>{view === "home" ? "Início" : view === "market" || view === "market-detail" ? "XOUD Market" : view === "sell" ? "Anunciar" : view === "feed" ? "XOUD Feed" : view === "chat" ? "Chat" : view === "profile" ? "Meu XOUD" : view === "membership" ? "Membership" : "Admin"}</strong></div><div className="topbar-actions"><button className="icon-btn notification-btn" aria-label="Notificações"><Bell size={18} />{unread > 0 && <i />}</button><div className="topbar-avatar" onClick={() => go("/profile")}><Avatar name={auth.data?.name || "Visitante"} level={auth.data ? "PRO" : undefined} small /></div></div></header><div className="content-wrap">{content}</div></main><nav className="mobile-nav">{navItems.slice(0, 5).map(item => { const Icon = item.icon; return <button key={item.href} className={activePath === item.href ? "active" : ""} onClick={() => go(item.href)}><Icon size={19} /><span>{item.label.replace("XOUD ", "")}</span></button>; })}<button className={activePath === "/membership" ? "active" : ""} onClick={() => go("/membership")}><Crown size={19} /><span>Plans</span></button></nav></div>;
}
