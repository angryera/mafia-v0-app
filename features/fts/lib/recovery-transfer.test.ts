import assert from "node:assert/strict";
import test from "node:test";
import { type Address, type Hash } from "viem";
import { executeRecoveryTransfer, recoveryTransferError } from "./recovery-transfer.ts";

const owner = "0x0000000000000000000000000000000000000001";
const recipient = "0x0000000000000000000000000000000000000002";
const hash = `0x${"a".repeat(64)}` as Hash;

test("recovery transfer rejects missing wallet, bad recipient, self transfer and invalid amounts", () => {
  assert.equal(recoveryTransferError({ owner: undefined, recipient, amount: 1n }), "Connect your wallet.");
  assert.equal(recoveryTransferError({ owner, recipient: "bad", amount: 1n }), "Enter a valid recipient wallet.");
  assert.equal(recoveryTransferError({ owner, recipient: "0x0000000000000000000000000000000000000000", amount: 1n }), "Enter a valid recipient wallet.");
  assert.equal(recoveryTransferError({ owner, recipient: owner.toUpperCase(), amount: 1n }), "Enter a valid recipient wallet.");
  assert.equal(recoveryTransferError({ owner, recipient: owner, amount: 1n }), "You cannot transfer founder shares to yourself.");
  assert.equal(recoveryTransferError({ owner, recipient, amount: 0n }), "Enter an amount greater than zero.");
  assert.equal(recoveryTransferError({ owner, recipient, amount: 2n }, 1n), "Liquid founder-share balance changed. Review the transfer again.");
});

test("recovery transfer rechecks liquid balance and refreshes only after a confirmed receipt", async () => {
  const calls: string[] = [];
  const result = await executeRecoveryTransfer(
    { owner, recipient, amount: 3n },
    {
      readBalance: async () => { calls.push("balance"); return 4n; },
      write: async (to: Address, amount: bigint) => { calls.push(`write:${to}:${amount}`); return hash; },
      waitForReceipt: async (submitted: Hash) => { calls.push(`receipt:${submitted}`); return { status: "success" }; },
      refresh: async () => { calls.push("refresh"); },
    },
  );
  assert.deepEqual(result, { hash, refreshError: null });
  assert.deepEqual(calls, ["balance", `write:${recipient}:3`, `receipt:${hash}`, "refresh"]);
});

test("recovery transfer never submits an amount above fresh balance or refreshes a failed receipt", async () => {
  let writes = 0;
  let refreshes = 0;
  const operations = {
    readBalance: async () => 2n,
    write: async () => { writes++; return hash; },
    waitForReceipt: async () => ({ status: "reverted" }),
    refresh: async () => { refreshes++; },
  };
  await assert.rejects(executeRecoveryTransfer({ owner, recipient, amount: 3n }, operations), /balance changed/);
  assert.equal(writes, 0);
  await assert.rejects(executeRecoveryTransfer({ owner, recipient, amount: 2n }, operations), /reverted/);
  assert.equal(writes, 1);
  assert.equal(refreshes, 0);
});

test("a confirmed transfer stays successful when balance refresh fails", async () => {
  const result = await executeRecoveryTransfer(
    { owner, recipient, amount: 1n },
    {
      readBalance: async () => 1n,
      write: async () => hash,
      waitForReceipt: async () => ({ status: "success" }),
      refresh: async () => { throw new Error("RPC unavailable"); },
    },
  );
  assert.equal(result.hash, hash);
  assert.match(result.refreshError?.message ?? "", /RPC unavailable/);
});
