import assert from "node:assert/strict";
import test from "node:test";
import { settleBookmakerWalletReads } from "./bookmaker-wallet.ts";

test("a rejected private balance read preserves successful slip and MAFIA reads", async () => {
  const slips = [{ id: 9n }] as Awaited<Parameters<typeof settleBookmakerWalletReads>[0]>;
  const wallet = await settleBookmakerWalletReads(
    Promise.resolve(slips),
    Promise.resolve(7n),
    Promise.reject(new Error("Cash signature expired")),
  );
  assert.deepEqual(wallet.slips, slips);
  assert.equal(wallet.mafia, 7n);
  assert.equal(wallet.cash, null);
  assert.equal(wallet.cashError, "Cash signature expired");
  assert.equal(wallet.slipsError, null);
});

test("a rejected slip read is reported rather than shown as an empty history", async () => {
  const wallet = await settleBookmakerWalletReads(
    Promise.reject(new Error("Slips RPC failed")),
    Promise.resolve(2n),
    Promise.resolve(null),
  );
  assert.deepEqual(wallet.slips, []);
  assert.equal(wallet.slipsError, "Slips RPC failed");
  assert.equal(wallet.mafia, 2n);
});
