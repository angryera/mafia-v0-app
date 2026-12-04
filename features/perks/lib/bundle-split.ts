export type BoxItem = { itemId: number; categoryId: number; typeId: number; owner: string };

export function classifyPerkBoxes(items: BoxItem[], account: string, boxAmounts: Record<number, number>) {
  const owned = items.filter((item) => item.categoryId === 17 && item.owner.toLowerCase() === account.toLowerCase() && Number.isSafeInteger(item.itemId) && item.itemId >= 0);
  return {
    singles: owned.filter((item) => item.typeId === 0),
    bundles: owned.filter((item) => item.typeId > 0).map((item) => ({ ...item, boxCount: boxAmounts[item.typeId] ?? 0, supported: Number.isSafeInteger(boxAmounts[item.typeId]) && boxAmounts[item.typeId] > 1 })),
  };
}

export function assertSplittable(item: BoxItem, account: string, amount: number) {
  if (item.owner.toLowerCase() !== account.toLowerCase()) throw new Error("This bundle is no longer in your wallet. Refresh and try again.");
  if (item.categoryId !== 17 || !Number.isSafeInteger(item.typeId) || item.typeId <= 0) throw new Error("This item is no longer a perk box bundle.");
  if (!Number.isSafeInteger(amount) || amount <= 1) throw new Error("The current contract cannot split this bundle.");
}

export function reconcileCompletedSplits(ids: number[], visibleItems: BoxItem[]): number[] {
  return ids.filter((id) => visibleItems.some((item) => item.itemId === id && item.categoryId === 17 && item.typeId > 0));
}

export function canOfferBundleSplit(itemId: number, supported: boolean, idle: boolean, busy: boolean, uncertain: boolean, completedIds: number[]): boolean {
  return supported && idle && !busy && !uncertain && !completedIds.includes(itemId);
}

export type BundleSplitVerification =
  | { status: "confirmed"; refreshError: Error | null }
  | { status: "reverted" }
  | { status: "bundle-visible" }
  | { status: "uncertain" };

/** Keep retry locked until both the receipt and original item are checked on chain. */
export async function verifyBundleSplit(
  account: string,
  operations: {
    readReceipt: () => Promise<{ status: string }>;
    readOriginalItem: () => Promise<BoxItem>;
    refreshInventory: () => Promise<unknown>;
  },
): Promise<BundleSplitVerification> {
  let receipt: { status: string };
  try {
    receipt = await operations.readReceipt();
  } catch {
    return { status: "uncertain" };
  }
  if (receipt.status === "reverted") return { status: "reverted" };
  if (receipt.status !== "success") return { status: "uncertain" };

  let original: BoxItem;
  try {
    original = await operations.readOriginalItem();
  } catch {
    return { status: "uncertain" };
  }
  if (original.categoryId === 17 && original.typeId > 0 && original.owner.toLowerCase() === account.toLowerCase()) {
    return { status: "bundle-visible" };
  }

  // A failed inventory refresh cannot undo a confirmed split or permit retry.
  try {
    await operations.refreshInventory();
    return { status: "confirmed", refreshError: null };
  } catch (error) {
    return { status: "confirmed", refreshError: error instanceof Error ? error : new Error(String(error)) };
  }
}
