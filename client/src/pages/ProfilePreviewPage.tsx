import { useState } from "react";
import { Check, Eye, Sparkles } from "lucide-react";
import SiteHeader from "@/components/SiteHeader";
import SellerLevelCrown from "@/components/SellerLevelCrown";
import { frameOverlayByToken } from "@/lib/frameAssets";

const previewFrames = [
  { token: "frame-anime-naruto-kurama", name: "Naruto · Modo Kurama" },
  { token: "frame-anime-kakashi-raikiri", name: "Kakashi · Raikiri" },
  { token: "frame-anime-gaara-iron-sand", name: "Gaara · Areia de Ferro" },
  { token: "frame-anime-sasuke-rinnegan", name: "Sasuke · Rinnegan" },
  { token: "frame-anime-minato-yellow-flash", name: "Minato · Relâmpago Amarelo" },
  { token: "frame-anime-itachi-akatsuki", name: "Itachi · Corvos da Akatsuki" },
  { token: "frame-anime-madara-susanoo", name: "Madara · Susanoo" },
  { token: "frame-ranger-red-ruby", name: "Ranger Vermelho · Morfagem Rubra" },
  { token: "frame-ranger-blue-triceratops", name: "Ranger Azul · Triceratops Elétrico" },
  { token: "frame-ranger-white-tiger", name: "Ranger Branco · Tigre Branco" },
];

export default function ProfilePreviewPage() {
  const [selectedToken, setSelectedToken] = useState(() => {
    const requestedToken = new URLSearchParams(window.location.search).get("frame");
    return previewFrames.some(item => item.token === requestedToken) ? requestedToken! : previewFrames[5].token;
  });
  const frame = previewFrames.find(item => item.token === selectedToken) ?? previewFrames[0];
  const avatarOverlay = frameOverlayByToken[frame.token];

  return <div className="app-shell"><SiteHeader /><main className="profile-page profile-preview-page">
    <div className="container profile-preview-heading"><div><p className="section-kicker"><Eye size={13} /> Prévia de demonstração</p><h1>Perfil e molduras</h1><p>Veja a moldura circular aplicada ao avatar.</p></div><span className="profile-preview-note"><Sparkles size={14} /> A prévia não salva alterações na conta</span></div>

    <div className={`profile-preview-layout-stage ${frame.token}`}>
    <div className={`profile-cover-stage ${frame.token}`}>
      <section className={`profile-cover ${frame.token}`} style={{ backgroundImage: "radial-gradient(circle at 50% 20%, rgba(221,45,49,.34), transparent 45%), linear-gradient(125deg, #171717, #54080D 56%, #AC1D2B)" }}>
        <div className="profile-cover-grid" /><div className="profile-cover-aura" />
      </section>
    </div>

    <div className="container profile-shell"><section className="profile-hero-card">
      <div className="profile-avatar-wrap"><div className={`identity-avatar large ${frame.token}`}><div className="identity-avatar-image profile-preview-avatar"><span>J</span></div>{avatarOverlay && <img className="identity-frame-overlay" src={avatarOverlay} alt="" aria-hidden="true" />}</div></div>
      <div className="profile-primary"><div className="profile-name-line"><h2>Jogador de Teste</h2><SellerLevelCrown level={38} /></div><p className="profile-handle">@jogadorxoud</p><p className="profile-bio">Aro animado aplicado à foto de perfil.</p><div className="profile-stats"><span><strong>24</strong><small>publicações</small></span><span><strong>186</strong><small>seguidores</small></span><span><strong>92</strong><small>seguindo</small></span></div></div>
      <div className="profile-actions"><span className="button button-secondary"><Sparkles size={15} /> {frame.name}</span></div>
    </section></div></div>

    <div className="container"><section className="profile-preview-picker"><div className="profile-preview-picker-heading"><div><p className="section-kicker">Personalização</p><h2>Escolha uma moldura</h2><p>Clique em uma opção para atualizar o perfil de demonstração acima.</p></div><span className="profile-preview-active">Ativa: {frame.name}</span></div><div className="profile-preview-frame-grid">{previewFrames.map(item => {
      const active = item.token === selectedToken;
      const overlay = frameOverlayByToken[item.token];
      return <button type="button" key={item.token} onClick={() => setSelectedToken(item.token)} className={`profile-preview-frame-card ${active ? "active" : ""}`} aria-pressed={active}>
        <span className={`frame-preview ${item.token}`}><span className="frame-preview-ring"><span className="frame-preview-avatar"><span>J</span>{overlay && <img className="catalog-frame-overlay" src={overlay} alt="" aria-hidden="true" />}</span></span><span className="frame-motion-label"><Sparkles size={11} /> animada</span></span>
        <span className="profile-preview-frame-caption"><strong>{item.name}</strong><span>{active ? <><Check size={13} /> Prévia ativa</> : "Ver no perfil"}</span></span>
      </button>;
    })}</div></section></div>
  </main></div>;
}
