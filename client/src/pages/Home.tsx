import { useEffect, useState } from "react";
import { publicAsset } from "@/lib/publicAsset";
import { Link } from "wouter";
import { ArrowLeft, ArrowRight, BadgeCheck, Heart, MessageCircle, Play, ShieldCheck, ShoppingBag, UsersRound } from "lucide-react";
import { trpc } from "@/lib/trpc";
import SiteHeader from "@/components/SiteHeader";
import { DemoAdGrid } from "@/components/DemoAdGrid";

const communityLinks = [
  { title: "Feed", text: "Compartilhe suas partidas e acompanhe a comunidade.", icon: <MessageCircle size={19} />, href: "/feed" },
  { title: "Reels", text: "Clipes rápidos, novidades e momentos de jogo.", icon: <Play size={19} />, href: "/reels" },
  { title: "Jogadores", text: "Encontre pessoas que jogam os mesmos mundos.", icon: <UsersRound size={19} />, href: "/feed" },
];

const homeBanners = [
  { src: publicAsset("/brand/home-banner-01-keyboards.jpeg"), alt: "XOUD PLAY — precisão mecânica no seu setup" },
  { src: publicAsset("/brand/home-banner-02-mouse-headset.jpeg"), alt: "XOUD PLAY — velocidade e áudio de elite" },
  { src: publicAsset("/brand/home-banner-03-dualsense-rtx.jpeg"), alt: "XOUD PLAY — hardware real para quem joga sério" },
];

export default function Home() {
  const { data: products = [], isLoading } = trpc.catalog.list.useQuery({ limit: 3, offset: 0 });

  return <div className="app-shell"><SiteHeader /><main className="home-page">
    <HomeBannerCarousel />

    <section className="container home-intro">
      <div className="home-intro-copy"><p className="section-kicker">O universo gamer, conectado</p><h1>Seu próximo drop começa <span>aqui.</span></h1><p>Descubra produtos, converse com vendedores verificados e compartilhe o que acontece dentro e fora da partida.</p><div className="home-intro-actions"><Link href="/marketplace" className="button button-primary button-large">Explorar marketplace <ArrowRight size={17} /></Link><Link href="/feed" className="home-text-link">Conhecer a comunidade <ArrowRight size={15} /></Link></div></div>
      <aside className="home-trust-panel" aria-label="Recursos da XOUD PLAY"><div className="home-trust-heading"><span><ShieldCheck size={18} /></span><div><small>Uma experiência com mais contexto</small><strong>Jogue, descubra e negocie.</strong></div></div><div className="home-trust-row"><BadgeCheck size={18} /><span><strong>Vendedores verificados</strong><small>Perfis profissionais e anúncios revisados</small></span></div><div className="home-trust-row"><MessageCircle size={18} /><span><strong>Contato direto</strong><small>Tire dúvidas com o vendedor pelo chat</small></span></div><div className="home-trust-row"><ShoppingBag size={18} /><span><strong>Sua vitrine gamer</strong><small>Produtos e experiências em um só lugar</small></span></div></aside>
    </section>

    <section className="container home-marketplace">
      <div className="home-section-heading"><div><p className="section-kicker">Vitrine XOUD PLAY</p><h2>Encontre seu próximo favorito.</h2><p>Explore anúncios de vendedores autorizados e veja os detalhes antes de decidir.</p></div><Link href="/marketplace" className="button button-secondary">Ver marketplace <ArrowRight size={16} /></Link></div>
      {isLoading ? <div className="product-grid">{[1, 2, 3].map(item => <div className="skeleton-card" key={item} />)}</div> : products.length ? <div className="product-grid">{products.map(product => <ProductCard key={product.id} product={product} />)}</div> : <><DemoAdGrid limit={4} /><p className="home-demo-note">Artes demonstrativas. Estoque, preço e disponibilidade são confirmados pelo vendedor.</p></>}
    </section>

    <section className="container home-community"><div className="home-community-copy"><p className="home-community-eyebrow">Além da vitrine</p><h2>O jogo também acontece com a comunidade.</h2><p>Publique seus momentos, descubra novos criadores e encontre gente para jogar.</p><Link href="/feed" className="button button-white">Entrar na comunidade <ArrowRight size={16} /></Link></div><div className="home-community-links">{communityLinks.map(item => <Link href={item.href} className="home-community-card" key={item.title}><span>{item.icon}</span><div><strong>{item.title}</strong><small>{item.text}</small></div><ArrowRight size={15} /></Link>)}</div></section>
  </main><footer className="site-footer"><div className="container footer-inner"><div><div className="footer-brand-lockup"><img className="brand-logo brand-logo-footer" src={publicAsset("/brand/xoudplay-logo-red.png")} alt="" /><div className="brand-name footer-brand">XOUD <span>PLAY</span></div></div><p>Seu próximo universo gamer começa aqui.</p></div><div className="footer-links"><Link href="/marketplace">Marketplace</Link><Link href="/feed">Comunidade</Link><Link href="/terms">Termos</Link><Link href="/privacy">Privacidade</Link></div><span className="footer-legal">© 2026 XOUD PLAY</span></div></footer></div>;
}

function HomeBannerCarousel() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setActive(index => (index + 1) % homeBanners.length), 6500);
    return () => window.clearInterval(timer);
  }, []);
  const move = (direction: -1 | 1) => setActive(index => (index + direction + homeBanners.length) % homeBanners.length);
  const banner = homeBanners[active]!;
  return <section className="home-banner" aria-label={`Campanhas XOUD PLAY, ${active + 1} de ${homeBanners.length}`}>
    <Link href="/marketplace" className="home-banner-link"><img key={banner.src} src={banner.src} alt={banner.alt} fetchPriority={active === 0 ? "high" : "auto"} /></Link>
    <button className="home-banner-arrow previous" onClick={() => move(-1)} aria-label="Banner anterior"><ArrowLeft size={18} /></button>
    <button className="home-banner-arrow next" onClick={() => move(1)} aria-label="Próximo banner"><ArrowRight size={18} /></button>
    <div className="home-banner-dots" aria-label="Escolher banner">{homeBanners.map((item, index) => <button key={item.src} className={index === active ? "active" : ""} onClick={() => setActive(index)} aria-label={`Mostrar banner ${index + 1}`} aria-current={index === active ? "true" : undefined} />)}</div>
  </section>;
}

function ProductCard({ product }: { product: any }) {
  return <Link href={`/product/${product.id}`} className="product-card"><div className="product-art" style={product.coverUrl ? { backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(84,8,13,.54)), url("${product.coverUrl}")` } : undefined}><span>{product.category === "Pets" ? "✦" : "◈"}</span><small>{product.rarity ?? "Colecionável"}</small></div><div className="product-meta"><div><span className="product-game">{product.game}</span><h3>{product.name}</h3></div><Heart size={17} /></div><div className="product-footer"><strong>R$ {Number(product.price).toFixed(2).replace(".", ",")}</strong><span><BadgeCheck size={13} /> Vendedor verificado</span></div></Link>;
}
