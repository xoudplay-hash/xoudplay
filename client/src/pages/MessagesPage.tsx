import { useEffect, useState } from "react";
import { ArrowLeft, Check, MessageCircle, Send, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "wouter";
import SiteHeader from "@/components/SiteHeader";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function MessagesPage() {
  const { isAuthenticated, loading } = useAuth();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [newRecipientId, setNewRecipientId] = useState<number | null>(null);
  const [body, setBody] = useState("");
  const conversations = trpc.messages.conversations.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const selectedConversation = trpc.messages.conversation.useQuery(
    { conversationId: selectedId ?? 0 },
    { enabled: isAuthenticated && Boolean(selectedId), retry: false },
  );
  const productId = Number(new URLSearchParams(window.location.search).get("product"));
  const productContext = trpc.catalog.get.useQuery({ id: productId }, { enabled: Number.isInteger(productId) && productId > 0 });
  const utils = trpc.useUtils();
  const send = trpc.messages.send.useMutation({
    onSuccess: result => {
      setBody("");
      setNewRecipientId(null);
      setSelectedId(result.conversationId);
      void utils.messages.conversations.invalidate();
      void utils.messages.conversation.invalidate({ conversationId: result.conversationId });
    },
    onError: error => toast.error(error.message),
  });

  useEffect(() => {
    const recipient = Number(new URLSearchParams(window.location.search).get("user"));
    if (Number.isInteger(recipient) && recipient > 0) setNewRecipientId(recipient);
  }, []);

  useEffect(() => {
    if (newRecipientId && productContext.data && !body) setBody(`Olá! Tenho interesse no anúncio “${productContext.data.name}”. Você pode confirmar a disponibilidade e os detalhes?`);
  }, [body, newRecipientId, productContext.data]);

  useEffect(() => {
    if (!selectedId && conversations.data?.[0]) setSelectedId(conversations.data[0].id);
  }, [selectedId, conversations.data]);

  if (loading) return <div className="page-loading"><div className="loading-spinner" /></div>;
  if (!isAuthenticated) return <div className="app-shell"><SiteHeader /><main className="access-page"><div className="access-card"><div className="access-icon"><MessageCircle size={26} /></div><h1>Converse com segurança.</h1><p>Entre para falar com vendedores verificados e pessoas que seguem você de volta.</p><button className="button button-primary" onClick={startLogin}>Entrar ou criar conta</button></div></main></div>;

  const activeConversation = conversations.data?.find(item => item.id === selectedId);
  const recipientId = activeConversation?.recipient.id ?? newRecipientId;
  const recipientName = activeConversation?.recipient.name ?? (newRecipientId ? "Novo contato" : "Selecione uma conversa");
  const messages = selectedConversation.data ?? [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!recipientId || !body.trim() || send.isPending) return;
    send.mutate({ recipientId, body: body.trim() });
  };

  return <div className="app-shell"><SiteHeader /><main className="messages-page"><div className="container messages-shell"><div className="messages-heading"><div><p className="section-kicker">Comunidade XOUD PLAY</p><h1>Mensagens</h1><p>Converse apenas com conexões de follow mútuo.</p></div><Link href="/feed" className="button button-secondary"><ArrowLeft size={15} /> Voltar ao Feed</Link></div><div className="messages-layout"><aside className="conversation-panel"><div className="conversation-panel-heading"><strong>Conversas</strong><span>{conversations.data?.length ?? 0}</span></div>{conversations.isLoading ? <div className="messages-loading">Carregando conversas...</div> : conversations.data?.length ? conversations.data.map(conversation => <button key={conversation.id} className={`conversation-item ${selectedId === conversation.id ? "active" : ""}`} onClick={() => { setSelectedId(conversation.id); setNewRecipientId(null); }}><span className="avatar avatar-small">{conversation.recipient.avatarUrl ? <img src={conversation.recipient.avatarUrl} alt="" /> : <UserRound size={16} />}</span><span><strong>{conversation.recipient.name ?? "Membro XOUD PLAY"}</strong><small>{conversation.latest?.body ?? "Sem mensagens"}</small></span>{conversation.latest && <Check size={14} />}</button>) : <div className="conversation-empty"><MessageCircle size={21} /><p>Nenhuma conversa ainda.</p><small>Quando o follow for mútuo, você poderá iniciar uma conversa pelo perfil da pessoa.</small></div>}</aside><section className="conversation-view">{recipientId ? <><header className="conversation-header"><span className="avatar avatar-small"><UserRound size={16} /></span><div><strong>{recipientName}</strong><small><ShieldCheck size={12} /> Follow mútuo habilitado</small></div></header><div className="message-list">{selectedConversation.isLoading ? <div className="messages-loading">Carregando mensagens...</div> : messages.length ? messages.map(message => <div key={message.id} className={`message-bubble ${message.senderId === recipientId ? "incoming" : "outgoing"}`}><p>{message.body}</p><small>{new Date(message.createdAt).toLocaleString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</small></div>) : <div className="conversation-empty"><MessageCircle size={23} /><p>Comece a conversa</p><small>Seja respeitoso e não compartilhe dados sensíveis.</small></div>}</div><form className="message-composer" onSubmit={submit}><input value={body} onChange={event => setBody(event.target.value)} maxLength={2000} placeholder="Escreva uma mensagem..." aria-label="Mensagem" /><button className="button button-primary" disabled={!body.trim() || send.isPending}><Send size={15} /> {send.isPending ? "Enviando..." : "Enviar"}</button></form></> : <div className="conversation-empty conversation-empty-large"><div className="empty-icon"><MessageCircle size={23} /></div><h2>Suas conversas aparecerão aqui.</h2><p>Abra um perfil e siga a pessoa. Quando ela seguir você de volta, o botão de mensagem será liberado.</p></div>}</section></div></div></main></div>;
}
