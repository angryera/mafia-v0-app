export type ActivatedWorthItem = { name: string; totalPoints: number };

export function familyNameKey(name: string): string {
  return name.trim().toLowerCase();
}

export function parseActivatedWorth(response: unknown): ActivatedWorthItem[] {
  if (!response || typeof response !== "object" || !Array.isArray((response as { items?: unknown }).items)) {
    throw new Error("Invalid activated worth response");
  }

  const items = (response as { items: unknown[] }).items;
  return items.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const { name, totalPoints } = item as { name?: unknown; totalPoints?: unknown };
    if (typeof name !== "string" || !familyNameKey(name) ||
        typeof totalPoints !== "number" || !Number.isFinite(totalPoints) || totalPoints < 0) return [];
    return [{ name: name.trim(), totalPoints }];
  });
}

export type StandingFamily = {
  familyId: number;
  name: string;
  memberCount: number;
  isDead: boolean;
};

export type FamilyPayout = {
  family: StandingFamily;
  activatedWorth: number;
  payoutWei: bigint;
};

const RANK_WEIGHTS = [30, 25, 20, 15, 10] as const;

export function rankFamilyPayouts(
  families: StandingFamily[],
  points: ActivatedWorthItem[],
  vaultBalanceWei: bigint,
): FamilyPayout[] {
  const worthByName = new Map(points.map(({ name, totalPoints }) => [familyNameKey(name), totalPoints]));
  const leaders = families
    .filter((family) => !family.isDead && Number.isSafeInteger(family.familyId) && family.familyId > 0)
    .map((family) => ({ family, activatedWorth: worthByName.get(familyNameKey(family.name)) ?? 0 }))
    .filter(({ activatedWorth }) => activatedWorth > 0)
    .sort((a, b) => b.activatedWorth - a.activatedWorth || a.family.familyId - b.family.familyId)
    .slice(0, RANK_WEIGHTS.length);
  const totalWeight = RANK_WEIGHTS.slice(0, leaders.length).reduce((sum, weight) => sum + weight, 0);
  const payoutPoolWei = vaultBalanceWei / 10n;

  return leaders.map(({ family, activatedWorth }, index) => ({
    family,
    activatedWorth,
    payoutWei: payoutPoolWei * BigInt(RANK_WEIGHTS[index]) / BigInt(totalWeight),
  }));
}
