import { useState } from "react";
import { Check, Crown, LockKeyhole, Sparkles, Trophy, WandSparkles } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import SiteHeader from "@/components/SiteHeader";
import { getCoverFrameOverlay, getFrameOverlay } from "@/lib/frameAssets";

const rarityLabels: Record<string, string> = { common: "Comum", rare: "Rara", epic: "Épica", legendary: "Lendária", exclusive: "Exclusiva" };

export default function FramesPage() {
  const { isAuthenticated, loading } = useAuth();
  const { data: frames = [], isLoading } = trpc.identity.frames.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const utils = trpc.useUtils();
  const equipMutation = trpc.identity.equipFrame.useMutation({ onSuccess: () => { void utils.identity.frames.invalidate(); void utils.profile.mine.invalidate(); toast.success("Moldura aplicada ao avatar e à capa."); }, onError: error => toast.error(error.message) });
  const [selected, setSelected] = useState<number | null>(null);
  if (loading) return <div className="page-loading"><div className="loading-spinner" /></div>;
  if (!isAuthenticated) return <div className="app-shell"><SiteHeader /><main className="access-page"><div className="access-card"><div className="access-icon"><Crown size={26} /></div><h1>Personalize seu perfil.</h1><p>Entre para acompanhar seu nível e desbloquear molduras para avatar e capa.</p><button className="button button-primary" onClick={startLogin}>Entrar ou criar conta</button></div></main></div>;
  const equip = async (frameId: number) => { setSelected(frameId); try { await equipMutation.mutateAsync({ frameId }); } finally { setSelected(null); } };
  const unlockedCount = frames.filter(frame => frame.unlocked).length;
  return <div className="app-shell"><SiteHeader /><main className="frames-page"><div className="container"><div className="page-title-row"><div><p className="section-kicker">Identidade XOUD PLAY</p><h1>Molduras de perfil</h1><p>Veja o catálogo completo, aplique molduras animadas no avatar e na capa e acompanhe os requisitos de cada recompensa.</p></div><Link href="/ranking" className="button button-secondary"><Trophy size={15} /> Ver ranking</Link></div><section className="frames-progress-banner"><div className="frames-progress-icon"><WandSparkles size={21} /></div><div><span>Seu catálogo</span><strong>{unlockedCount} de {frames.length} disponíveis</strong><small>XP e posições do ranking são calculados com atividades concluídas neste mês.</small></div><Link href="/dashboard" className="frames-progress-link">Ver meu nível</Link></section><div className="frames-legend"><span><i className="legend-dot gold" /> Recompensas de nível</span><span><i className="legend-dot rainbow" /> Molduras animadas para avatar + capa</span><span><Trophy size={13} /> Top comprador e vendedor</span></div>{isLoading ? <div className="frames-grid">{[1, 2, 3].map(item => <div className="skeleton-card frame-skeleton" key={item} />)}</div> : <div className="frames-grid">{frames.map(frame => <FrameCard key={frame.id} frame={frame} busy={equipMutation.isPending && selected === frame.id} onEquip={() => equip(frame.id)} />)}</div>}{!isLoading && frames.length === 0 && <div className="marketplace-home-empty"><div className="empty-icon"><Sparkles size={22} /></div><div><h3>Catálogo em preparação.</h3><p>As molduras aparecerão aqui assim que o catálogo carregar.</p></div></div>}</div></main></div>;
}

function FrameCard({ frame, busy, onEquip }: { frame: any; busy: boolean; onEquip: () => void }) {
  const rarity = frame.rarity ?? "common";
  const rankFrame = String(frame.key).startsWith("monthly-");
  const categoryLabel = rankFrame ? "Ranking mensal" : frame.category === "seller" ? "Nível vendedor" : frame.category === "subscriber" ? "Assinante" : frame.category === "influencer" ? "Criador" : "Comunidade";
  const avatarOverlay = getFrameOverlay(frame.cssToken);
  const coverOverlay = getCoverFrameOverlay(frame.cssToken);
  return <article className={`frame-card ${frame.unlocked ? "unlocked" : "locked"} rarity-card-${rarity}`}><div className={`frame-preview animated-frame ${frame.cssToken}`}><div className="frame-preview-cover"><span>{coverOverlay && <img src={coverOverlay} alt="" aria-hidden="true" />}</span></div><div className="frame-preview-ring"><div className="frame-preview-avatar"><span>K</span>{avatarOverlay && <img className="catalog-frame-overlay" src={avatarOverlay} alt="" aria-hidden="true" />}</div></div><span className={`frame-rarity-pill rarity-${rarity}`}>{rarityLabels[rarity]}</span><span className="frame-motion-label"><Sparkles size={11} /> animada</span></div><div className="frame-card-body"><div className="frame-card-title"><div><span className="frame-category">{categoryLabel} · avatar + capa</span><h2>{frame.name}</h2></div>{frame.equipped && <span className="equipped-label"><Check size={13} /> Em uso</span>}</div><p>{frame.description}</p><div className={`frame-unlock ${frame.unlocked ? "frame-eligible" : "frame-ineligible"}`}>{frame.unlocked ? <><Check size={14} /> Elegível agora{frame.currentRank ? ` · posição ${frame.currentRank}` : frame.requiredLevel ? ` · nível ${frame.currentLevel}/${frame.requiredLevel}` : ""}</> : <><LockKeyhole size={14} /> {frame.eligibilityMessage || `Você não está elegível para esta moldura${frame.requiredLevel ? ` · nível ${frame.requiredLevel}` : ""}`}</>}</div><button className={`button ${frame.unlocked ? "button-secondary" : "button-locked"} frame-equip-button`} disabled={!frame.unlocked || Boolean(busy)} onClick={onEquip}>{busy ? "Aplicando..." : frame.equipped ? "Aplicar novamente" : frame.unlocked ? "Aplicar no meu perfil" : "Ainda bloqueada"}</button></div></article>;
}
