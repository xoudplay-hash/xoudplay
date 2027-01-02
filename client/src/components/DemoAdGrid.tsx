import { ArrowUpRight, Sparkles } from "lucide-react";
import { publicAsset } from "@/lib/publicAsset";
import { Link } from "wouter";

const demoAds = [
  { title: "Wooting 60HE+", category: "TECLADO MECÂNICO", maker: "WOOTING", image: publicAsset("/ads/wooting-60he-plus.jpeg"), url: "https://wooting.io/wooting-60he", tone: "wine" },
  { title: "G PRO X SUPERLIGHT 2", category: "MOUSE GAMER", maker: "LOGITECH G", image: publicAsset("/ads/logitech-g-pro-x-superlight-2.jpeg"), url: "https://www.logitechg.com/en-us/products/gaming-mice/pro-x-superlight-2.html", tone: "crimson" },
  { title: "Cloud III Wireless", category: "HEADSET GAMER", maker: "HYPERX", image: publicAsset("/ads/hyperx-cloud-iii-wireless.jpeg"), url: "https://hyperx.com/products/hyperx-cloud-iii-wireless-gaming-headset", tone: "scarlet" },
  { title: "Odyssey OLED G8", category: "MONITOR GAMER", maker: "SAMSUNG", image: publicAsset("/ads/samsung-odyssey-oled-g8.jpeg"), url: "https://www.samsung.com/us/computing/monitors/gaming/", tone: "graphite" },
  { title: "GeForce RTX 4090", category: "PLACA DE VÍDEO", maker: "NVIDIA", image: publicAsset("/ads/nvidia-geforce-rtx-4090.jpeg"), url: "https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4090/", tone: "wine" },
  { title: "QuadCast S", category: "MICROFONE USB", maker: "HYPERX", image: publicAsset("/ads/hyperx-quadcast-s.jpeg"), url: "https://hyperx.com/products/hyperx-quadcast-s-usb-microphone", tone: "crimson" },
  { title: "TITAN Evo", category: "CADEIRA GAMER", maker: "SECRET LAB", image: publicAsset("/ads/secretlab-titan-evo.jpeg"), url: "https://secretlab.co/products/titan-evo-2022", tone: "scarlet" },
  { title: "Facecam Pro", category: "WEBCAM 4K", maker: "ELGATO", image: publicAsset("/ads/elgato-facecam-pro.jpeg"), url: "https://www.elgato.com/us/en/p/facecam-pro", tone: "graphite" },
  { title: "Stream Deck MK.2", category: "CONTROLE DE STREAM", maker: "ELGATO", image: publicAsset("/ads/elgato-stream-deck-mk2.jpeg"), url: "https://www.elgato.com/us/en/p/stream-deck-mk2", tone: "wine" },
  { title: "PlayStation 5 Pro", category: "CONSOLE", maker: "PLAYSTATION", image: publicAsset("/ads/playstation-5-pro.jpeg"), url: "https://www.playstation.com/en-us/ps5/ps5-pro/", tone: "crimson" },
];

const featureProduct = {
  image: "https://cdn.awsli.com.br/800x800/1318/1318167/produto/380096567/984247fc3b9db19f352f63ba311bd687-es2mpwfvpo.png",
};

export function DemoAdBanner() {
  return <section className="demo-banner" aria-label="Anúncio de demonstração XOUD PLAY">
    <img src={featureProduct.image} alt="Controle gamer Redragon Sempiten G712" />
    <div className="demo-banner-shade" />
    <div className="demo-banner-content"><span className="demo-ad-tag"><Sparkles size={12} /> CAMPANHA XOUD PLAY</span><p>REDRAGON SEMPITEN G712</p><h2>Precisão para<br />entrar no jogo.</h2><span className="demo-banner-subtitle">Um conceito de campanha para a vitrine XOUD PLAY.</span><Link className="button button-white" href="/marketplace">Ver catálogo <ArrowUpRight size={16} /></Link></div>
    <span className="demo-banner-mark">XP<span>×</span></span>
  </section>;
}

export function DemoAdGrid({ limit }: { limit?: number } = {}) {
  return <><div className="demo-ad-grid">{demoAds.slice(0, limit ?? demoAds.length).map((ad, index) => <article className={`demo-ad-card demo-ad-${ad.tone}`} key={ad.title}>
    <div className="demo-ad-image"><img src={ad.image} alt={`Arte de campanha XOUD PLAY para ${ad.title}`} loading="lazy" /><span className="demo-ad-number">{String(index + 1).padStart(2, "0")}</span></div>
    <div className="demo-ad-copy"><div><span>{ad.maker} · {ad.category}</span><h3>{ad.title}</h3></div><strong>Preço a consultar</strong></div>
    <div className="demo-ad-footer"><span>ARTE DEMONSTRATIVA</span></div>
  </article>)}</div><p className="demo-image-credit">Artes de campanha fornecidas por você. Modelos exibidos como referência visual; estoque, preço e especificações devem ser confirmados com cada fabricante ou vendedor.</p></>;
}
