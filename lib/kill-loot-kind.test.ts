import assert from "node:assert/strict";
import test from "node:test";
import { LootKind, lootKindName, parseLootKind } from "./kill-loot-kind.ts";

test("deployed family MAFIA loot is accepted and labeled, while later unknown kinds fail", () => {
  assert.equal(parseLootKind(10), LootKind.FamilyMafia);
  assert.equal(lootKindName(LootKind.FamilyMafia), "Family MAFIA balance");
  assert.throws(() => parseLootKind(11), /Unknown loot kind 11/);
});
