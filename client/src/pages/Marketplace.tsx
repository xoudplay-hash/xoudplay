import { useEffect, useMemo, useState } from "react";
import { publicAsset } from "@/lib/publicAsset";
import { Link, useLocation } from "wouter";
import { ArrowDownUp, ArrowRight, BadgeCheck, ChevronDown, Filter, Gamepad2, Heart, MessageCircle, Search, ShieldCheck, SlidersHorizontal, Sparkles, Store, X } from "lucide-react";
import { toast } from "sonner";
import SiteHeader from "@/components/SiteHeader";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { DemoAdGrid } from "@/components/DemoAdGrid";

const games = ["Todas as plataformas", "PC Gamer", "PlayStation", "Xbox", "Nintendo Switch", "Roblox"];
const categories = ["Todas as categorias", "Teclados", "Mouses", "Headsets", "Monitores", "Consoles", "Controles", "Acessórios", "Itens digitais", "Pets", "Experiências"];
const sortOptions = ["Mais recentes", "Mais vendidos", "Menor preço", "Maior preço"];

export default function Marketplace() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const params = new URLSearchParams(location.split("?")[1] ?? "");
  const isOffers = params.get("view") === "offers";
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [game, setGame] = useState(params.get("game") ?? games[0]!);
  const [category, setCategory] = useState(params.get("category") ?? categories[0]!);
  const [sort, setSort] = useState(isOffers ? "Menor preço" : "Mais recentes");
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const input = useMemo(() => ({
    search: search.trim() || undefined,
    game: game === games[0] ? undefined : game,
    category: category === categories[0] ? undefined : category,
    limit: 24,
    offset: 0,
  }), [category, game, search]);
  const { data: products = [], isLoading, isError, refetch } = trpc.catalog.list.useQuery(input);
  const visibleProducts = useMemo(() => {
    const filtered = onlyVerified ? products.filter(product => product.sellerVerified) : [...products];
    return filtered.sort((a, b) => {
      if (sort === "Menor preço") return Number(a.price) - Number(b.price);
      if (sort === "Maior preço") return Number(b.price) - Number(a.price);
      if (sort === "Mais vendidos") return Number((b as any).salesCount ?? 0) - Number((a as any).salesCount ?? 0);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [onlyVerified, products, sort]);
  const favoriteMutation = trpc.marketplace.favorite.useMutation({ onSuccess: result => toast.success(result.saved ? "Salvo nos seus favoritos." : "Removido dos favoritos.") });
  const filterCount = Number(game !== games[0]) + Number(category !== categories[0]) + Number(onlyVerified);

  useEffect(() => setSort(isOffers ? "Menor preço" : "Mais recentes"), [isOffers]);

  const applySearch = (event: React.FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams();
    if (search.trim()) next.set("search", search.trim());
    if (game !== games[0]) next.set("game", game);
    if (category !== categories[0]) next.set("category", category);
    if (isOffers) next.set("view", "offers");
    setLocation(`/marketplace${next.size ? `?${next.toString()}` : ""}`);
  };
  const clearFilters = () => {
    setSearch(""); setGame(games[0]!); setCategory(categories[0]!); setOnlyVerified(false); setSort(isOffers ? "Menor preço" : sortOptions[0]!);
    setLocation(isOffers ? "/marketplace?view=offers" : "/marketplace");
  };
  const toggleFavorite = (event: React.MouseEvent, productId: number) => {
    event.preventDefault(); event.stopPropagation();
    if (!isAuthenticated) { startLogin(); return; }
    favoriteMutation.mutate({ productId });
  };

  return <div className="app-shell"><SiteHeader /><main className={`marketplace-page ${isOffers ? "marketplace-offers-page" : ""}`}>
    <section className="marketplace-banner"><img src={publicAsset("/brand/marketplace-top-banner.jpeg")} alt="XOUD PLAY — tudo para o seu setup gamer" fetchPriority="high" /></section>

    <section className={`marketplace-hero ${isOffers ? "offers-hero" : ""}`}><div className="container">
      <div className="breadcrumb"><Link href="/">Início</Link><span>/</span>{isOffers ? <><Link href="/marketplace">Marketplace</Link><span>/</span><strong>Ofertas</strong></> : <strong>Marketplace</strong>}</div>
      <div className="marketplace-hero-layout"><div className="marketplace-hero-copy"><p className="section-kicker"><Gamepad2 size={14} /> {isOffers ? "DROPS E DESCOBERTAS XOUD PLAY" : "A VITRINE GAMER DA XOUD PLAY"}</p><h1>{isOffers ? <>Ofertas para<br /><span>seu setup.</span></> : <>Seu setup.<br /><span>Seu próximo nível.</span></>}</h1><p>{isOffers ? "Explore anúncios em destaque, compare os preços informados e fale com vendedores verificados antes de decidir." : "Encontre hardware, periféricos e itens para jogar. Compare anúncios, confira o perfil e converse com o vendedor antes de fechar."}</p><div className="marketplace-trust-pills"><span><BadgeCheck size={15} /> Vendedores verificados</span><span><MessageCircle size={15} /> Chat direto</span>{isOffers && <span><ArrowDownUp size={14} /> Menor preço primeiro</span>}</div></div>
        {isOffers ? <aside className="marketplace-seller-callout offers-callout"><span className="marketplace-callout-icon"><Sparkles size={19} /></span><div><small>SELEÇÃO XOUD PLAY</small><strong>Descubra um bom drop.</strong><p>Veja o valor anunciado e confirme os detalhes com o vendedor.</p><Link href="/marketplace">Explorar todos os produtos <ArrowRight size={14} /></Link></div></aside> : <aside className="marketplace-seller-callout"><span className="marketplace-callout-icon"><Store size={19} /></span><div><small>VENDE NA XOUD PLAY?</small><strong>Monte sua loja gamer.</strong><p>Crie seu perfil profissional e anuncie depois da aprovação.</p><Link href="/seller/dashboard">Área do vendedor <ArrowRight size={14} /></Link></div></aside>}
      </div>
      <form className="marketplace-search marketplace-search-premium" onSubmit={applySearch}><Search size={20} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder={isOffers ? "Busque ofertas de teclados, headsets e mais" : "Busque teclados, headsets, consoles e mais"} aria-label={isOffers ? "Buscar ofertas gamer" : "Buscar produtos gamer"} /><button className="button button-primary">Buscar produtos <ArrowRight size={15} /></button></form>
      <nav className="marketplace-view-switch" aria-label="Tipo de vitrine"><Link href="/marketplace" className={!isOffers ? "active" : ""}>Todos os anúncios</Link><Link href="/marketplace?view=offers" className={isOffers ? "active" : ""}><Sparkles size={14} /> Ofertas</Link></nav>
    </div></section>

    <section className="container marketplace-content marketplace-content-premium">
      <div className="marketplace-mobile-toolbar"><button className="filter-trigger" onClick={() => setFiltersOpen(value => !value)}><SlidersHorizontal size={16} /> Filtrar <span>{filterCount}</span></button><div className="marketplace-mobile-sort"><ArrowDownUp size={15} /><select value={sort} onChange={event => setSort(event.target.value)} aria-label="Ordenar produtos">{sortOptions.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} /></div></div>
      <aside className={`filter-panel marketplace-filter-panel ${filtersOpen ? "is-open" : ""}`}><div className="filter-head"><span><Filter size={17} /> Refine sua busca</span><button className="filter-close" aria-label="Fechar filtros" onClick={() => setFiltersOpen(false)}><X size={17} /></button></div><FilterSelect label="Plataforma" value={game} options={games} onChange={setGame} /><FilterSelect label="Categoria" value={category} options={categories} onChange={setCategory} /><div className="filter-group"><label>Ordenar por</label><div className="select-wrap"><select value={sort} onChange={event => setSort(event.target.value)}>{sortOptions.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={15} /></div></div><label className="check-row"><input type="checkbox" checked={onlyVerified} onChange={event => setOnlyVerified(event.target.checked)} /><span className="fake-check" /> Apenas vendedores verificados</label><button className="clear-filters" onClick={clearFilters}>Limpar filtros</button></aside>

      <div className={`marketplace-results marketplace-results-premium ${isOffers ? "offers-results" : ""}`}><div className="results-head results-head-premium"><div><span className="results-count">{visibleProducts.length ? `${visibleProducts.length} ${visibleProducts.length === 1 ? "anúncio" : "anúncios"}` : isOffers ? "OFERTAS XOUD PLAY" : "VITRINE XOUD PLAY"}</span><h2>{search.trim() ? `Resultados para “${search.trim()}”` : isOffers ? "Ofertas gamer" : "Explore o gear"}</h2><p>{isOffers ? "Explore os valores publicados e encontre o próximo drop para seu setup." : "Hardware e itens selecionados para sua próxima partida."}</p></div><div className="desktop-sort"><ArrowDownUp size={15} /><select value={sort} onChange={event => setSort(event.target.value)} aria-label="Ordenar produtos">{sortOptions.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={14} /></div></div>
        {isLoading ? <div className="product-grid" aria-label="Carregando produtos">{[1, 2, 3, 4, 5, 6].map(item => <div className="skeleton-card" key={item} />)}</div> : isError ? <div className="marketplace-empty" role="alert"><div className="empty-icon"><Search size={25} /></div><h3>Não foi possível carregar os anúncios</h3><p>Confira sua conexão e tente novamente. Seus filtros continuam salvos.</p><button className="button button-primary" onClick={() => void refetch()}>Tentar novamente</button></div> : visibleProducts.length ? <div className={`product-grid ${isOffers ? "offers-product-grid" : ""}`}>{visibleProducts.map(product => <Link href={`/product/${product.id}`} className="product-card" key={product.id}><div className="product-art" style={product.coverUrl ? { backgroundImage: `linear-gradient(180deg, transparent 50%, rgba(84,8,13,.54)), url("${product.coverUrl}")` } : undefined}><span>{product.category === "Pets" ? "✦" : "◈"}</span><small>{product.rarity ?? "Colecionável"}</small><button className="favorite-button" aria-label={`Salvar ${product.name}`} onClick={event => toggleFavorite(event, product.id)}><Heart size={16} /></button></div><div className="product-meta"><div><span className="product-game">{product.game} · {product.category}</span><h3>{product.name}</h3></div></div><div className="product-footer"><strong>R$ {Number(product.price).toFixed(2).replace(".", ",")}</strong><span><ShieldCheck size={13} /> Vendedor verificado</span></div></Link>)}</div> : isOffers ? <div className="offers-empty"><div className="empty-icon"><Sparkles size={23} /></div><span className="marketplace-empty-kicker">DROPS XOUD PLAY</span><h3>{products.length ? "Nenhuma oferta corresponde a esses filtros." : "As próximas ofertas estão a caminho."}</h3><p>{products.length ? "Limpe os filtros para ver todos os anúncios em destaque." : "Ainda não há produtos publicados nesta seleção. Explore a vitrine completa enquanto isso."}</p><button className="button button-secondary" onClick={clearFilters}>{products.length ? "Limpar filtros" : "Ver todos os anúncios"}</button></div> : <div className="marketplace-empty marketplace-empty-demo"><div className="empty-icon"><Store size={24} /></div><span className="marketplace-empty-kicker">XOUD PLAY · GEAR E COMUNIDADE</span><h3>{products.length ? "Nenhum anúncio encontrado com esses filtros." : "A vitrine está pronta para novos drops."}</h3><p>{products.length ? "Experimente outra plataforma, categoria ou termo de busca." : "Veja algumas artes de campanha enquanto os vendedores publicam os primeiros produtos."}</p>{!products.length && <><DemoAdGrid limit={6} /><p className="demo-disclaimer"><Sparkles size={13} /> Artes demonstrativas. Preço, estoque e especificações devem ser confirmados com o vendedor.</p></>}{products.length > 0 && <button className="button button-secondary" onClick={clearFilters}>Limpar filtros</button>}</div>}
      </div>
    </section>
  </main></div>;
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return <div className="filter-group"><label>{label}</label><div className="select-wrap"><select value={value} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select><ChevronDown size={15} /></div></div>;
}
