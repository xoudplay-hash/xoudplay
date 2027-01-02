import { publicAsset } from "@/lib/publicAsset";

type CrownTier = {
  name: string;
  minLevel: number;
  maxLevel: number;
  image: string;
};

const crownTiers: CrownTier[] = [
  { name: "Cristal", minLevel: 0, maxLevel: 25, image: publicAsset("/frames/crown-crystal.gif") },
  { name: "Diamante", minLevel: 26, maxLevel: 50, image: publicAsset("/frames/crown-diamond.gif") },
  { name: "Trovão", minLevel: 51, maxLevel: 75, image: publicAsset("/frames/crown-thunder.gif") },
  { name: "Imperial", minLevel: 76, maxLevel: 100, image: publicAsset("/frames/crown-imperial.gif") },
];

export function getSellerCrownTier(level: number | null | undefined) {
  const safeLevel = Math.min(100, Math.max(0, Math.floor(Number(level) || 0)));
  return crownTiers.find(tier => safeLevel <= tier.maxLevel) ?? crownTiers[crownTiers.length - 1]!;
}

export default function SellerLevelCrown({ level, size = 24, className = "" }: { level?: number | null; size?: number; className?: string }) {
  const tier = getSellerCrownTier(level);
  const description = `Coroa ${tier.name} · nível ${tier.minLevel}–${tier.maxLevel}`;

  return <span className={`seller-crown-badge ${className}`.trim()} title={description} aria-label={description} style={{ width: size, height: size }}>
    <img src={tier.image} alt="" aria-hidden="true" />
  </span>;
}
