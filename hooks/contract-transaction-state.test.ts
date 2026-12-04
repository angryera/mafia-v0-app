import assert from "node:assert/strict";
import test from "node:test";
import { receiptOutcome } from "./contract-transaction-state.ts";

test("a loaded reverted receipt does not count as a confirmed transaction", () => {
  assert.equal(receiptOutcome(false, undefined), "pending");
  assert.equal(receiptOutcome(true, "success"), "confirmed");
  assert.equal(receiptOutcome(true, "reverted"), "reverted");
  assert.equal(receiptOutcome(true, undefined), "reverted");
});
