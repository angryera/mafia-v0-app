import assert from "node:assert/strict";
import test from "node:test";
import { canPremiumUnstake, premiumUnstakePreview, premiumUnstakeTransactionCallbacks } from "./premium-unstake.ts";

test("premium unstake uses integer basis-point math on the exact stake", () => {
  assert.deepEqual(premiumUnstakePreview(101n, 500n, true), { total: 101n, feeBps: 500n, fee: 5n, net: 96n });
  assert.equal(premiumUnstakePreview(99n, 0n, true)?.net, 99n);
});
test("premium unstake disables unknown, unsupported, empty, and pending actions", () => {
  assert.equal(premiumUnstakePreview(1n, null, true), null);
  assert.equal(premiumUnstakePreview(1n, 10_001n, true), null);
  assert.equal(canPremiumUnstake(1n, 500n, false, false), false);
  assert.equal(canPremiumUnstake(0n, 500n, true, false), false);
  assert.equal(canPremiumUnstake(1n, 500n, true, true), false);
  assert.equal(canPremiumUnstake(1n, 500n, true, false), true);
});

test("confirmed premium unstake clears confirmation and refreshes stake, wallet, and cooldown", () => {
  let confirmationOpen = true;
  let refreshes = 0;
  let successShown = false;
  const callbacks = premiumUnstakeTransactionCallbacks({
    clearConfirmation: () => { confirmationOpen = false; },
    refreshStakeAndWallet: () => { refreshes++; },
    announceSuccess: () => { successShown = true; },
  });
  callbacks.onSuccess();
  assert.equal(confirmationOpen, false);
  assert.equal(refreshes, 1);
  assert.equal(successShown, true);
});

test("failed premium unstake clears confirmation without announcing success or refreshing", () => {
  let confirmationOpen = true;
  let refreshes = 0;
  let successShown = false;
  const callbacks = premiumUnstakeTransactionCallbacks({
    clearConfirmation: () => { confirmationOpen = false; },
    refreshStakeAndWallet: () => { refreshes++; },
    announceSuccess: () => { successShown = true; },
  });
  callbacks.onError();
  assert.equal(confirmationOpen, false);
  assert.equal(refreshes, 0);
  assert.equal(successShown, false);
});
