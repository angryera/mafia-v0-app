import assert from "node:assert/strict";
import test from "node:test";
import { formatMafiaTax, isTaxSnapshotCurrent, taxSnapshotKey } from "./mafia-tax.ts";

test("MAFIA tax contract units are tenths of a percent", () => {
  assert.equal(formatMafiaTax(166n), "16.6%");
  assert.equal(formatMafiaTax(0n), "0%");
  assert.equal(formatMafiaTax(1000n), "100%");
});
test("a previous chain's tax snapshot cannot display", () => {
  const bnbSnapshot = taxSnapshotKey("bnb", "0xABC");
  assert.equal(isTaxSnapshotCurrent(bnbSnapshot, "bnb", "0xABC"), true);
  assert.equal(isTaxSnapshotCurrent(bnbSnapshot, "pls", "0xABC"), false);
});
test("refresh hides the prior tax snapshot until the new request resolves", () => {
  const previous = taxSnapshotKey("bnb", "0xABC", 0);
  assert.equal(isTaxSnapshotCurrent(previous, "bnb", "0xABC", 1), false);
  assert.equal(isTaxSnapshotCurrent(taxSnapshotKey("bnb", "0xABC", 1), "bnb", "0xABC", 1), true);
});
