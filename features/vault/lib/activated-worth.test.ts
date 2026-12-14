import assert from "node:assert/strict";
import test from "node:test";
import { parseActivatedWorth, rankFamilyPayouts } from "./activated-worth.ts";

test("validates and normalizes activated worth responses", () => {
  assert.deepEqual(parseActivatedWorth({ items: [
    { name: "  The Family ", totalPoints: 200 },
    { name: "", totalPoints: 1 },
    { name: "Invalid", totalPoints: -1 },
  ] }), [{ name: "The Family", totalPoints: 200 }]);
  assert.throws(() => parseActivatedWorth({}), /Invalid activated worth response/);
});

test("ranks active families by activated worth and allocates the 10% pool", () => {
  const families = [
    { familyId: 1, name: "Lower", memberCount: 3, isDead: false },
    { familyId: 2, name: "Top", memberCount: 4, isDead: false },
    { familyId: 3, name: "Dead", memberCount: 8, isDead: true },
  ];
  const points = [
    { name: "lower", totalPoints: 10 },
    { name: " TOP ", totalPoints: 20 },
    { name: "Dead", totalPoints: 100 },
  ];
  const ranked = rankFamilyPayouts(families, points, 1000n);
  assert.deepEqual(ranked.map(({ family, payoutWei }) => [family.name, payoutWei]), [
    ["Top", 54n], ["Lower", 45n],
  ]);
});
