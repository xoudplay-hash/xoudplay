import { Link, useLocation } from "wouter";
import { publicAsset } from "@/lib/publicAsset";
import { Bell, ChevronDown, Coins, Heart, HelpCircle, LockKeyhole, Menu, MessageCircle, Moon, Palette, Search, Settings2, ShieldCheck, ShoppingBag, Sparkles, Sun, UserRound, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import SellerLevelCrown from "@/components/SellerLevelCrown";
import { useTheme } from "@/contexts/ThemeContext";

const navItems = [
  { label: "Início", href: "/" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Feed", href: "/feed" },
  { label: "Reels", href: "/reels" },
  { label: "Ofertas", href: "/marketplace?view=offers" },
  { label: "Ranking", href: "/ranking" },
];

export default function SiteHeader() {
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const { data: coinWallet } = trpc.wallet.summary.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const { data: cartItems = [] } = trpc.marketplace.cart.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const { data: profile } = trpc.profile.mine.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const profileData: any = profile?.profile;
  const sellerVerified = Boolean((profile?.seller as any)?.profile?.isVerified && (profile?.seller as any)?.profile?.verificationStatus === "approved");
  const sellerLevel = (profile?.seller as any)?.progression?.level ?? 1;
  const verified = Boolean(sellerVerified || profileData?.sellerVerified || profileData?.influencer || profileData?.badges?.some((badge: any) => badge.category === "company"));

  const submitSearch = (event: React.FormEvent) => { event.preventDefault(); const trimmed = search.trim(); setLocation(trimmed ? `/marketplace?search=${encodeURIComponent(trimmed)}` : "/marketplace"); setMobileOpen(false); };
  const handleLogout = async () => { await logout(); setLocation("/"); };
  const closeMobile = () => setMobileOpen(false);
  const profileHref = profileData?.username ? `/profile/${profileData.username}` : "/profile/kobbiplayer";
  const accountAvatar = profileData?.avatarUrl ? <img src={profileData.avatarUrl} alt="" /> : (profileData?.displayName ?? user?.name ?? "K").slice(0, 1).toUpperCase();

  return <header className="site-header"><div className="container header-inner"><button className="mobile-menu-button" aria-label="Abrir menu" onClick={() => setMobileOpen(value => !value)}>{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button><Link href="/" className="brand-mark" aria-label="XOUD PLAY início"><img className="brand-logo" src={publicAsset("/brand/xoudplay-logo-red.png")} alt="" /><span className="brand-name"><span className="brand-word-kobbi">XOUD</span><span className="brand-word-box">PLAY</span></span></Link><nav className={`main-nav ${mobileOpen ? "is-open" : ""}`} aria-label="Navegação principal">{navItems.map(item => <Link key={item.href} href={item.href} className={location === item.href ? "active" : ""} onClick={closeMobile}>{item.label}</Link>)}{isAuthenticated && <><Link href="/messages" className={location === "/messages" ? "active" : ""} onClick={closeMobile}>Mensagens</Link><Link href="/seller/dashboard" className={location.startsWith("/seller") ? "active" : ""} onClick={closeMobile}>Vender</Link></>}</nav><form className="header-search" onSubmit={submitSearch}><Search size={17} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Buscar pessoas, posts e itens" aria-label="Buscar na XOUD PLAY" /></form><div className="header-actions">{toggleTheme && <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label={theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro vermelho"} title={theme === "dark" ? "Tema claro" : "Tema escuro vermelho"}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>}{isAuthenticated ? <><Link href="/wallet/kobbi-coins" className="coin-pill" aria-label="Abrir carteira Xoud Coins"><Coins size={15} /><span>{coinWallet?.balance ?? 0}</span></Link><Link href="/cart" className="icon-button" aria-label={`Carrinho${cartCount ? `, ${cartCount} itens` : ""}`}><ShoppingBag size={19} />{cartCount > 0 && <span className="cart-count-badge">{cartCount > 99 ? "99+" : cartCount}</span>}</Link><Link href="/notifications" className="icon-button" aria-label="Notificações"><Bell size={19} /><span className="notification-dot" /></Link><Link href="/favorites" className="icon-button desktop-only" aria-label="Salvos"><Heart size={19} /></Link><div className="account-menu"><button className="account-trigger" aria-label="Abrir conta"><span className="avatar avatar-small">{accountAvatar}</span>{sellerVerified ? <SellerLevelCrown level={sellerLevel} size={22} className="header-crown" /> : verified && <span className="header-verified"><ShieldCheck size={11} /></span>}<ChevronDown size={14} /></button><div className="account-popover"><div className="account-popover-profile"><span className="avatar avatar-medium">{accountAvatar}</span><div><strong>{profileData?.displayName ?? user?.name ?? "Sua conta"} {sellerVerified ? <SellerLevelCrown level={sellerLevel} size={18} className="menu-crown" /> : verified && <ShieldCheck size={13} className="menu-verified" />}</strong><span>@{profileData?.username ?? "kobbiplayer"}</span><small>{user?.email ?? "Conta conectada"}</small></div></div><div className="account-menu-section"><Link href={profileHref} onClick={closeMobile}><UserRound size={15} /> Meu perfil</Link><Link href="/dashboard" onClick={closeMobile}><Sparkles size={15} /> Meu painel</Link><Link href="/messages" onClick={closeMobile}><MessageCircle size={15} /> Mensagens</Link></div><div className="account-menu-section"><Link href="/settings" onClick={closeMobile}><Settings2 size={15} /> Configurações</Link><Link href="/settings#privacy" onClick={closeMobile}><LockKeyhole size={15} /> Privacidade</Link><Link href="/settings#security" onClick={closeMobile}><ShieldCheck size={15} /> Segurança</Link><Link href="/settings#notifications" onClick={closeMobile}><Bell size={15} /> Notificações</Link><Link href="/settings#appearance" onClick={closeMobile}><Palette size={15} /> Aparência</Link></div><div className="account-menu-section"><Link href="/help" onClick={closeMobile}><HelpCircle size={15} /> Ajuda</Link><button onClick={handleLogout}><ShoppingBag size={15} /> Sair</button></div></div></div></> : <><Link href="/login" className="text-button desktop-only">Entrar</Link><Link href="/register" className="button button-primary button-small"><UserRound size={16} /> Criar conta</Link></>}</div></div><div className="trust-strip"><div className="container trust-strip-inner"><span><Sparkles size={14} /> Curadoria da comunidade</span><span><ShoppingBag size={14} /> Pagamentos protegidos após integração do gateway</span><span className="desktop-only">Verificação de vendedores em configuração</span></div></div></header>;
}
