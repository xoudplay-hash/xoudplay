export type CoinAward = { coins: number; eligibleCents: number };

/** Converts a completed eligible purchase into coins while preserving sub-R$100 carry-over. */
export function calculateKobbiCoinAward(previousEligibleCents: number, purchaseCents: number): CoinAward {
  if (!Number.isInteger(previousEligibleCents) || previousEligibleCents < 0) throw new Error("Saldo elegível inválido");
  if (!Number.isInteger(purchaseCents) || purchaseCents < 0) throw new Error("Compra elegível inválida");
  const total = previousEligibleCents + purchaseCents;
  const wholeHundreds = Math.floor(total / 10_000);
  return { coins: wholeHundreds * 10, eligibleCents: total % 10_000 };
}

export function getSellerLevel(xp: number) {
  if (!Number.isFinite(xp) || xp < 0) throw new Error("XP inválido");
  const level = Math.min(100, Math.max(1, Math.floor(xp / 100) + 1));
  const title = level === 100 ? "XOUD PLAY Master" : level >= 91 ? "Supremo XOUD PLAY" : level >= 81 ? "Imperial XOUD PLAY" : level >= 71 ? "Mítico XOUD PLAY" : level >= 61 ? "Lendário XOUD PLAY" : level >= 51 ? "Campeão XOUD PLAY" : level === 50 ? "XOUD PLAY Elite" : level >= 41 ? "Mestre XOUD PLAY" : level >= 31 ? "Elite XOUD PLAY" : level >= 21 ? "Explorador XOUD PLAY" : level >= 11 ? "Aprendiz XOUD PLAY" : "Novato XOUD PLAY";
  return { level, title, commissionPercent: getCommissionPercent(level) };
}

export function getCommissionPercent(level: number) {
  if (!Number.isInteger(level) || level < 1 || level > 100) throw new Error("Nível inválido");
  const anchors = [[1, 20], [10, 18], [20, 16], [30, 14], [40, 12], [50, 10], [60, 9], [70, 8], [80, 7], [90, 6], [100, 5]] as const;
  for (let index = 0; index < anchors.length - 1; index += 1) {
    const [leftLevel, leftRate] = anchors[index]; const [rightLevel, rightRate] = anchors[index + 1];
    if (level <= rightLevel) {
      const ratio = (level - leftLevel) / (rightLevel - leftLevel);
      return Math.round((leftRate + (rightRate - leftRate) * ratio) * 100) / 100;
    }
  }
  return 5;
}

export function canChangeDisplayName(nextAllowedAt: Date | null, now = new Date()) {
  return !nextAllowedAt || nextAllowedAt.getTime() <= now.getTime();
}
