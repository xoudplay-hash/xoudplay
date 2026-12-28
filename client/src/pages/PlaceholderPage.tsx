import { ArrowLeft, Bell, Bookmark, FileText, Heart, LockKeyhole, MessageCircle, Play, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "@/components/SiteHeader";

type PlaceholderProps = { eyebrow: string; title: string; description: string; icon: string };
export default function PlaceholderPage({ eyebrow, title, description, icon }: PlaceholderProps) {
  const Icon = icon === "reels" ? Play : icon === "favorites" ? Bookmark : icon === "notifications" ? Bell : icon === "messages" ? MessageCircle : icon === "profile" || icon === "seller" ? UserRound : icon === "legal" ? FileText : icon === "privacy" ? LockKeyhole : Sparkles;
  return <div className="app-shell"><SiteHeader /><main className="access-page"><div className="access-card"><div className="access-icon"><Icon size={26} /></div><p className="section-kicker">{eyebrow}</p><h1>{title}</h1><p>{description}</p><div className="placeholder-note"><ShieldCheck size={16} /><span>Estrutura preparada para conectar a próxima integração real.</span></div><Link className="button button-primary" href="/"><ArrowLeft size={16} /> Voltar para a home</Link></div></main></div>;
}
