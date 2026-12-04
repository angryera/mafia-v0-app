import assert from "node:assert/strict";
import test from "node:test";
import { isBankContractAdmin, quoteNativeWithdrawal } from "./family-bank-math.ts";

test("native withdrawal quote floors the fee in wei", () => {
  assert.deepEqual(quoteNativeWithdrawal(1000000000000000001n, 2000n), {
    debit: 1000000000000000001n,
    fee: 200000000000000000n,
    payout: 800000000000000001n,
  });
  assert.deepEqual(quoteNativeWithdrawal(1n, 0n), { debit: 1n, fee: 0n, payout: 1n });
  assert.throws(() => quoteNativeWithdrawal(1n, 10001n));
});

test("admin deposits use the bank contract owner address", () => {
  const owner = "0x72aa316F5De10DB40C3524bDfd45Bac8672eE9dc";
  assert.equal(isBankContractAdmin(owner, owner.toLowerCase()), true);
  assert.equal(isBankContractAdmin(owner, undefined), false);
  assert.equal(isBankContractAdmin(owner, "0x0000000000000000000000000000000000000001"), false);
});
