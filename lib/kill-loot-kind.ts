/** Ordinals returned by MafiaKillLootLens. */
export const LootKind = {
  Token: 0, Items: 1, Listings: 2, EquippedItems: 3,
  EquipmentStake: 4, JackpotEntries: 5, LotteryEntries: 6,
  ActiveStake: 7, FamilyCash: 8, FamilyNative: 9, FamilyMafia: 10,
} as const;

const names = [
  "Token", "Inventory items", "Listings", "Equipped items", "Equipment stake",
  "Jackpot entries", "Lottery entries", "Active stake", "Family cash",
  "Family native balance", "Family MAFIA balance",
] as const;

export function parseLootKind(kind: number): number {
  if (!Number.isSafeInteger(kind) || kind < LootKind.Token || kind > LootKind.FamilyMafia) {
    throw new Error(`Unknown loot kind ${kind}`);
  }
  return kind;
}

export function lootKindName(kind: number): string {
  return names[kind] ?? `Asset group ${kind}`;
}
