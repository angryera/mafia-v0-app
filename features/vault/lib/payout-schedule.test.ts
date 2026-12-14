import assert from "node:assert/strict";
import test from "node:test";
import { nextVaultPayoutDate, payoutTimeRemaining } from "./payout-schedule.ts";

test("uses the published 30-day UTC payout cycle", () => {
  const first = Date.parse("2026-12-05T22:00:00Z");
  assert.equal(nextVaultPayoutDate(first - 1000).toISOString(), "2026-12-05T22:00:00.000Z");
  assert.equal(nextVaultPayoutDate(first).toISOString(), "2027-01-04T22:00:00.000Z");
  assert.deepEqual(payoutTimeRemaining(first - 1000), [0, 0, 0, 1]);
});
