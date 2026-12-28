import { useState } from "react";
import { ChevronRight, Crown, Medal, ShieldCheck, ShoppingBag, Sparkles, Trophy, UserRound } from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import { trpc } from "@/lib/trpc";

type RankedMember = { userId: number; username: string; displayName: string | null; avatarUrl: string | null; rank: number; xp: number; level: number; purchaseCount?: number; completedUnits?: number };

export default function RankingPage() {
  const [kind, setKind] = useState<"buyers" | "sellers">("buyers");
  const { data, isLoading, isError } = trpc.identity.rankings.useQuery(undefined, { retry: false });
  const rows = (kind === "buyers" ? data?.buyers : data?.sellers) as RankedMember[] | undefined;
  const title = kind === "buyers" ? "Top compradores" : "Top vendedores";
  return <div className="app-shell"><SiteHeader /><main className="ranking-page"><div className="container ranking-shell"><div className="ranking-heading"><div><p className="section-kicker"><Trophy size={14} /> Ranking da comunidade</p><h1>Quem está no topo?</h1><p>Reconhecimento mensal por compras concluídas e vendas entregues na XOUD PLAY.</p></div><Link href="/profile/frames" className="button button-secondary"><Sparkles size={15} /> Recompensas e molduras</Link></div><section className="ranking-hero"><div className="ranking-hero-copy"><span className="ranking-season"><span /> TEMPORADA ATIVA · {data?.period ?? "MÊS ATUAL"}</span><h2>Jogue, compre e venda.<br /><em>Suba no ranking.</em></h2><p>Os resultados são atualizados com pedidos concluídos. Entre no Top 3 para liberar molduras especiais do mês.</p><div className="ranking-rules"><span><ShoppingBag size={14} /> Comprador: 1 XP por R$ 1 em pedidos concluídos</span><span><ShieldCheck size={14} /> Vendedor: 25 XP por unidade entregue</span></div></div><div className="ranking-trophy-art"><div className="ranking-trophy-glow" /><Trophy size={94} strokeWidth={1.25} /><span>TOP 3</span></div></section><div className="ranking-tabs" role="tablist" aria-label="Tipo de ranking"><button role="tab" aria-selected={kind === "buyers"} className={kind === "buyers" ? "active" : ""} onClick={() => setKind("buyers")}><ShoppingBag size={16} /> Compradores</button><button role="tab" aria-selected={kind === "sellers"} className={kind === "sellers" ? "active" : ""} onClick={() => setKind("sellers")}><ShieldCheck size={16} /> Vendedores verificados</button></div><section className="ranking-board"><div className="ranking-board-heading"><div><p className="section-kicker">{data?.period ?? "Mês atual"}</p><h2>{title}</h2></div><Link href="/profile/frames">Ver molduras elegíveis <ChevronRight size={15} /></Link></div>{isLoading ? <div className="ranking-loading">Carregando posições...</div> : isError ? <div className="ranking-empty"><Trophy size={25} /><strong>O ranking não carregou agora.</strong><span>Tente novamente em instantes.</span></div> : rows?.length ? <><div className="ranking-podium">{[1, 0, 2].map(index => rows[index] && <PodiumMember key={rows[index].userId} member={rows[index]} position={index + 1} />)}</div><div className="ranking-list">{rows.map(member => <RankRow key={member.userId} member={member} kind={kind} />)}</div></> : <div className="ranking-empty"><Trophy size={25} /><strong>A temporada começou.</strong><span>As primeiras posições aparecem depois que pedidos forem concluídos neste mês.</span></div>}</section><p className="ranking-footnote">O ranking reinicia no primeiro dia de cada mês. Molduras de temporada ficam disponíveis enquanto a conta mantiver a elegibilidade atual. Vendedores aparecem após verificação e pedidos concluídos.</p></div></main></div>;
}

function PodiumMember({ member, position }: { member: RankedMember; position: number }) {
  const medal = position === 1 ? "gold" : position === 2 ? "silver" : "bronze";
  return <Link href={`/profile/${member.username}`} className={`ranking-podium-card ${medal}`}><span className="podium-medal">{position === 1 ? <Crown size={17} /> : <Medal size={17} />} <b>#{position}</b></span><RankAvatar member={member} large /><strong>{member.displayName || member.username}</strong><small>@{member.username}</small><span className="podium-xp"><Sparkles size={13} /> {member.xp.toLocaleString("pt-BR")} XP</span><span className="podium-level">NÍVEL {member.level}</span></Link>;
}

function RankRow({ member, kind }: { member: RankedMember; kind: "buyers" | "sellers" }) {
  return <Link href={`/profile/${member.username}`} className="ranking-row"><b className={`rank-number ${member.rank <= 3 ? `rank-${member.rank}` : ""}`}>{String(member.rank).padStart(2, "0")}</b><RankAvatar member={member} /><span className="rank-member-copy"><strong>{member.displayName || member.username}{kind === "sellers" && <ShieldCheck size={14} />}</strong><small>@{member.username}</small></span><span className="rank-member-level">Nível {member.level}</span><span className="rank-member-xp"><Sparkles size={13} /> {member.xp.toLocaleString("pt-BR")} XP</span><ChevronRight className="rank-chevron" size={16} /></Link>;
}

function RankAvatar({ member, large = false }: { member: RankedMember; large?: boolean }) {
  return <span className={`ranking-avatar ${large ? "large" : ""}`}>{member.avatarUrl ? <img src={member.avatarUrl} alt="" /> : <UserRound size={large ? 23 : 18} />}</span>;
}
