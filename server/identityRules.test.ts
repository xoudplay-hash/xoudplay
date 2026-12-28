import { describe, expect, it } from "vitest";
import { calculateKobbiCoinAward, canChangeDisplayName, getCommissionPercent, getSellerLevel } from "./identityRules";

describe("Xoud Coins rules", () => {
  it("accumulates partial eligible purchase values", () => {
    expect(calculateKobbiCoinAward(0, 7000)).toEqual({ coins: 0, eligibleCents: 7000 });
    expect(calculateKobbiCoinAward(7000, 3000)).toEqual({ coins: 10, eligibleCents: 0 });
    expect(calculateKobbiCoinAward(5000, 10000)).toEqual({ coins: 10, eligibleCents: 5000 });
  });

  it("rejects invalid purchase values", () => {
    expect(() => calculateKobbiCoinAward(-1, 100)).toThrow();
    expect(() => calculateKobbiCoinAward(0, 10.5)).toThrow();
  });
});

describe("Seller progression rules", () => {
  it("keeps commission anchors and interpolates safely", () => {
    expect(getCommissionPercent(1)).toBe(20);
    expect(getCommissionPercent(50)).toBe(10);
    expect(getCommissionPercent(100)).toBe(5);
    expect(getCommissionPercent(55)).toBe(9.5);
  });

  it("maps XP to levels 1 through 100", () => {
    expect(getSellerLevel(0)).toMatchObject({ level: 1, title: "Novato XOUD PLAY" });
    expect(getSellerLevel(4900)).toMatchObject({ level: 50, title: "XOUD PLAY Elite" });
    expect(getSellerLevel(999999)).toMatchObject({ level: 100, title: "XOUD PLAY Master" });
  });
});

describe("Profile cooldown rules", () => {
  it("allows immediately when there is no previous name change", () => {
    expect(canChangeDisplayName(null)).toBe(true);
  });

  it("blocks changes before nextAllowedAt", () => {
    const now = new Date("2026-01-01T00:00:00Z");
    expect(canChangeDisplayName(new Date("2026-01-15T00:00:00Z"), now)).toBe(false);
    expect(canChangeDisplayName(new Date("2025-12-31T00:00:00Z"), now)).toBe(true);
  });
});
