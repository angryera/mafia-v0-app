import assert from "node:assert/strict";
import test from "node:test";
import { assertSplittable, canOfferBundleSplit, classifyPerkBoxes, reconcileCompletedSplits, verifyBundleSplit } from "./bundle-split.ts";

const owner = "0x0000000000000000000000000000000000000001";
test("classifies singles and supported bundles from chain item types", () => {
  const result = classifyPerkBoxes([{ itemId: 1, categoryId: 17, typeId: 0, owner }, { itemId: 2, categoryId: 17, typeId: 1, owner }, { itemId: 3, categoryId: 17, typeId: 9, owner }, { itemId: 4, categoryId: 18, typeId: 1, owner }], owner, { 1: 3, 9: 0 });
  assert.equal(result.singles.length, 1);
  assert.deepEqual(result.bundles.map((item) => [item.boxCount, item.supported]), [[3, true], [0, false]]);
});
test("rejects stale ownership, wrong types, and unsupported bundles", () => {
  assert.throws(() => assertSplittable({ itemId: 2, categoryId: 17, typeId: 1, owner: "0x2" }, owner, 3));
  assert.throws(() => assertSplittable({ itemId: 2, categoryId: 17, typeId: 0, owner }, owner, 3));
  assert.throws(() => assertSplittable({ itemId: 2, categoryId: 17, typeId: 1, owner }, owner, 1));
});
test("uncertain confirmations and stale inventory cannot offer a duplicate split", () => {
  assert.equal(canOfferBundleSplit(2, true, true, false, true, []), false);
  assert.equal(canOfferBundleSplit(2, true, true, false, false, [2]), false);
  assert.deepEqual(reconcileCompletedSplits([2], [{ itemId: 2, categoryId: 17, typeId: 1, owner }]), [2]);
  assert.deepEqual(reconcileCompletedSplits([2], [{ itemId: 5, categoryId: 17, typeId: 0, owner }]), []);
  assert.equal(canOfferBundleSplit(2, true, true, false, false, []), true);
});

test("confirmed split verifies the original item on chain before refreshing singles", async () => {
  const calls: string[] = [];
  let refreshedItems: { itemId: number; categoryId: number; typeId: number; owner: string }[] = [];
  const result = await verifyBundleSplit(owner, {
    readReceipt: async () => { calls.push("receipt"); return { status: "success" }; },
    readOriginalItem: async () => { calls.push("original"); return { itemId: 2, categoryId: 0, typeId: 0, owner }; },
    refreshInventory: async () => {
      calls.push("refresh");
      refreshedItems = [{ itemId: 5, categoryId: 17, typeId: 0, owner }];
    },
  });
  assert.deepEqual(result, { status: "confirmed", refreshError: null });
  assert.deepEqual(calls, ["receipt", "original", "refresh"]);
  assert.deepEqual(classifyPerkBoxes(refreshedItems, owner, {}).singles.map((item) => item.itemId), [5]);
});

test("reverted and uncertain receipts cannot refresh inventory or offer a retry", async () => {
  let itemReads = 0;
  let refreshes = 0;
  const operations = {
    readReceipt: async () => ({ status: "reverted" }),
    readOriginalItem: async () => { itemReads++; return { itemId: 2, categoryId: 17, typeId: 1, owner }; },
    refreshInventory: async () => { refreshes++; },
  };
  assert.deepEqual(await verifyBundleSplit(owner, operations), { status: "reverted" });
  assert.equal(itemReads, 0);
  assert.equal(refreshes, 0);

  assert.deepEqual(await verifyBundleSplit(owner, { ...operations, readReceipt: async () => { throw new Error("timeout"); } }), { status: "uncertain" });
  assert.equal(itemReads, 0);
  assert.equal(refreshes, 0);
  assert.equal(canOfferBundleSplit(2, true, true, false, true, []), false);
});

test("visible original bundle and failed on-chain read keep split status uncertain", async () => {
  let refreshes = 0;
  const receipt = async () => ({ status: "success" });
  const refreshInventory = async () => { refreshes++; };
  assert.deepEqual(await verifyBundleSplit(owner, {
    readReceipt: receipt,
    readOriginalItem: async () => ({ itemId: 2, categoryId: 17, typeId: 1, owner }),
    refreshInventory,
  }), { status: "bundle-visible" });
  assert.deepEqual(await verifyBundleSplit(owner, {
    readReceipt: receipt,
    readOriginalItem: async () => { throw new Error("RPC unavailable"); },
    refreshInventory,
  }), { status: "uncertain" });
  assert.equal(refreshes, 0);
});

test("confirmed split remains final if the inventory refresh fails", async () => {
  const result = await verifyBundleSplit(owner, {
    readReceipt: async () => ({ status: "success" }),
    readOriginalItem: async () => ({ itemId: 2, categoryId: 17, typeId: 1, owner: "0x0000000000000000000000000000000000000003" }),
    refreshInventory: async () => { throw new Error("indexer unavailable"); },
  });
  assert.equal(result.status, "confirmed");
  if (result.status === "confirmed") assert.match(result.refreshError?.message ?? "", /indexer unavailable/);
});
