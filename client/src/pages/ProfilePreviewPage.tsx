import { useState } from "react";
import { Check, Eye, Sparkles } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import { coverFrameOverlayByToken, frameOverlayByToken } from "@/lib/frameAssets";

const previewFrames = [
  { token: "frame-anime-naruto-kurama", name: "Naruto · Modo Kurama" },
  { token: "frame-anime-kakashi-raikiri", name: "Kakashi · Raikiri" },
  { token: "frame-anime-gaara-iron-sand", name: "Gaara · Areia de Ferro" },
  { token: "frame-anime-sasuke-rinnegan", name: "Sasuke · Rinnegan" },
  { token: "frame-anime-minato-yellow-flash", name: "Minato · Relâmpago Amarelo" },
  { token: "frame-anime-itachi-akatsuki", name: "Itachi · Corvos da Akatsuki" },
  { token: "frame-anime-madara-susanoo", name: "Madara · Susanoo" },
];

export default function ProfilePreviewPage() {
  const [selectedToken, setSelectedToken] = useState(previewFrames[5].token);
  const frame = previewFrames.find(item => item.token === selectedToken) ?? previewFrames[0];
  const avatarOverlay = frameOverlayByToken[frame.token];
  const coverOverlay = coverFrameOverlayByToken[frame.token];

  return <div className="app-shell"><SiteHeader /><main className="profile-page profile-preview-page">
    <div className="container profile-preview-heading"><div><p className="section-kicker"><Eye size={13} /> Prévia de demonstração</p><h1>Perfil e molduras</h1><p>Escolha uma moldura para ver como aparece na foto e na capa do perfil.</p></div><span className="profile-preview-note"><Sparkles size={14} /> A prévia não salva alterações na conta</span></div>

    <section className={`profile-cover ${frame.token}`} style={{ backgroundImage: "radial-gradient(circle at 50% 20%, rgba(221,45,49,.34), transparent 45%), linear-gradient(125deg, #171717, #54080D 56%, #AC1D2B)" }}>
      <div className="profile-cover-grid" /><div className="profile-cover-aura" />
      {coverOverlay && <div className="profile-cover-frame-overlay" style={{ backgroundImage: `url(${coverOverlay})` }} aria-hidden="true" />}
    </section>

    <div className="container profile-shell"><section className="profile-hero-card">
      <div className="profile-avatar-wrap"><div className={`identity-avatar large ${frame.token}`}><div className="identity-avatar-image profile-preview-avatar"><span>J</span></div>{avatarOverlay && <img className="identity-frame-overlay" src={avatarOverlay} alt="" aria-hidden="true" />}</div></div>
      <div className="profile-primary"><div className="profile-name-line"><h2>Jogador de Teste</h2><span className="kobbi-verified-badge" title="Vendedor verificado"><Check size={11} strokeWidth={3} /></span></div><p className="profile-handle">@jogadorxoud</p><p className="profile-bio">Perfil gamer XOUD PLAY com moldura animada aplicada ao avatar e à capa.</p><div className="profile-stats"><span><strong>24</strong><small>publicações</small></span><span><strong>186</strong><small>seguidores</small></span><span><strong>92</strong><small>seguindo</small></span></div></div>
      <div className="profile-actions"><span className="button button-secondary"><Sparkles size={15} /> {frame.name}</span></div>
    </section>

    <section className="profile-preview-picker"><div className="profile-preview-picker-heading"><div><p className="section-kicker">Personalização</p><h2>Escolha uma moldura</h2><p>Clique em uma opção para atualizar o perfil de demonstração acima.</p></div><span className="profile-preview-active">Ativa: {frame.name}</span></div><div className="profile-preview-frame-grid">{previewFrames.map(item => {
      const active = item.token === selectedToken;
      const overlay = frameOverlayByToken[item.token];
      const cover = coverFrameOverlayByToken[item.token];
      return <button type="button" key={item.token} onClick={() => setSelectedToken(item.token)} className={`profile-preview-frame-card ${active ? "active" : ""}`} aria-pressed={active}>
        <span className={`frame-preview ${item.token}`}><span className="frame-preview-cover"><span>{cover && <img src={cover} alt="" aria-hidden="true" />}</span></span><span className="frame-preview-ring"><span className="frame-preview-avatar"><span>J</span>{overlay && <img className="catalog-frame-overlay" src={overlay} alt="" aria-hidden="true" />}</span></span><span className="frame-motion-label"><Sparkles size={11} /> animada</span></span>
        <span className="profile-preview-frame-caption"><strong>{item.name}</strong><span>{active ? <><Check size={13} /> Prévia ativa</> : "Ver no perfil"}</span></span>
      </button>;
    })}</div></section></div>
  </main></div>;
}
