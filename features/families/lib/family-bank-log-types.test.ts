import assert from "node:assert/strict";
import test from "node:test";
import { BANK_LOG_TYPES, bankLogIsMafia, bankLogIsNative, bankLogTypeLabel } from "./family-bank-log-types.ts";

test("new family log ordinals map to the correct treasury units", () => {
  assert.equal(bankLogTypeLabel(BANK_LOG_TYPES.NativeWithdrawMafia), "Native → MAFIA withdraw");
  assert.equal(bankLogIsNative(BANK_LOG_TYPES.NativeWithdrawMafia), true);
  assert.equal(bankLogIsMafia(BANK_LOG_TYPES.NativeWithdrawMafia), false);
  assert.equal(bankLogIsMafia(BANK_LOG_TYPES.MafiaWithdraw), true);
  assert.equal(bankLogIsNative(BANK_LOG_TYPES.AdminNativeDeposit), true);
  assert.equal(bankLogTypeLabel(99), "Type 99");
});
