import { useMemo, useState } from "react";
import { Bell, Check, MessageCircle, Repeat2, ShieldCheck, Sparkles, UserPlus } from "lucide-react";
import { Link } from "wouter";
import { toast } from "sonner";
import SiteHeader from "@/components/SiteHeader";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

const icons: Record<string, React.ReactNode> = { comment: <MessageCircle size={17} />, comment_like: <Check size={17} />, like: <Check size={17} />, reaction: <Sparkles size={17} />, share: <Repeat2 size={17} />, follow: <UserPlus size={17} />, message: <MessageCircle size={17} />, system: <ShieldCheck size={17} /> };
const categories = ["Todas", "Interações", "Seguidores", "Sistema"] as const;
type Category = typeof categories[number];

export default function NotificationsPage() {
  const { isAuthenticated, loading } = useAuth();
  const [category, setCategory] = useState<Category>("Todas");
  const { data: notifications = [], isLoading } = trpc.notifications.list.useQuery(undefined, { enabled: isAuthenticated, refetchInterval: isAuthenticated ? 15000 : false });
  const utils = trpc.useUtils();
  const markAllRead = trpc.notifications.markAllRead.useMutation({ onSuccess: () => { void utils.notifications.list.invalidate(); toast.success("Notificações marcadas como lidas."); }, onError: error => toast.error(error.message) });
  const visibleNotifications = useMemo(() => notifications.filter((notification: any) => {
    if (category === "Todas") return true;
    if (category === "Seguidores") return notification.type === "follow";
    if (category === "Sistema") return ["system", "message"].includes(notification.type);
    return !["follow", "system", "message"].includes(notification.type);
  }), [category, notifications]);
  if (loading) return <div className="page-loading"><div className="loading-spinner" /></div>;
  if (!isAuthenticated) return <div className="app-shell"><SiteHeader /><main className="access-page"><div className="access-card"><div className="access-icon"><Bell size={25} /></div><h1>Suas notificações ficam aqui.</h1><p>Entre para acompanhar interações, seguidores, mensagens e atualizações da sua conta.</p><button className="button button-primary" onClick={startLogin}>Entrar ou criar conta</button></div></main></div>;
  return <div className="app-shell"><SiteHeader /><main className="notifications-page"><div className="container notifications-shell"><div className="notifications-heading"><div><p className="section-kicker">Central de atividades</p><h1>Notificações</h1><p>Veja as atividades que realmente importam para sua experiência na XOUD PLAY.</p></div><div className="notification-heading-actions"><button className="button button-secondary" onClick={() => markAllRead.mutate()} disabled={markAllRead.isPending || !notifications.some((item: any) => !item.readAt)}>{markAllRead.isPending ? "Atualizando..." : "Marcar como lidas"}</button><Link href="/feed" className="button button-secondary">Voltar ao Feed</Link></div></div><div className="notification-tabs">{categories.map(item => <button key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div><section className="notification-list">{isLoading ? <div className="feed-loading"><span className="loading-dot" /><span className="loading-dot" /><span className="loading-dot" /></div> : visibleNotifications.length === 0 ? <div className="notifications-empty"><div className="empty-icon"><Sparkles size={22} /></div><h2>Nenhuma atividade nesta categoria</h2><p>Quando houver novidades, elas aparecerão aqui.</p></div> : visibleNotifications.map((notification: any) => <article className={`notification-item ${notification.readAt ? "read" : "unread"}`} key={notification.id}><div className="notification-icon">{icons[notification.type] ?? <Bell size={17} />}</div><div><strong>{notification.title}</strong><p>{notification.body}</p><small>{new Date(notification.createdAt).toLocaleString("pt-BR")}</small></div>{!notification.readAt && <span className="notification-unread"><Check size={11} /></span>}</article>)}</section></div></main></div>;
}
