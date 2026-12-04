import assert from "node:assert/strict";
import test from "node:test";
import { parseAbi, type Address, type Hash, type PublicClient } from "viem";
import { submitAttackTransaction } from "./attack-transaction.ts";

const account = "0x0000000000000000000000000000000000000001" as Address;
const initiator = "0x0000000000000000000000000000000000000002" as Address;
const victim = "0x0000000000000000000000000000000000000003" as Address;
const hash = "0x1234" as Hash;
const standardAbi = parseAbi(["function initiateAttack(address victim,uint256 bulletAmount,string message) returns (uint256 attackId)"]);

test("standard attack writes the standard method and waits for its receipt", async () => {
  const calls: string[] = [];
  const written: Array<{ functionName: string; args: readonly unknown[]; value?: bigint }> = [];
  const client = {
    simulateContract: async () => { calls.push("simulate"); },
    waitForTransactionReceipt: async ({ hash: received }: { hash: Hash }) => {
      assert.equal(received, hash);
      calls.push("receipt");
      return { status: "success" };
    },
  } as unknown as PublicClient;
  const submitted = await submitAttackTransaction({
    client, account, initiator, standardAbi, victim, bullets: 5n, message: "standard",
    write: async (request) => { calls.push("write"); written.push(request); return hash; },
  });
  assert.equal(submitted.hash, hash);
  assert.deepEqual(calls, ["write", "receipt"]);
  assert.equal(written[0]?.functionName, "initiateAttack");
  assert.deepEqual(written[0]?.args, [victim, 5n, "standard"]);
  assert.equal(written[0]?.value, undefined);
});

test("premium attack simulates then writes exact token and native payment", async () => {
  const calls: string[] = [];
  const simulated: Record<string, unknown>[] = [];
  const written: Array<{ functionName: string; args: readonly unknown[]; value?: bigint }> = [];
  const client = {
    simulateContract: async (request: Record<string, unknown>) => { calls.push("simulate"); simulated.push(request); },
    waitForTransactionReceipt: async () => { calls.push("receipt"); return { status: "success" }; },
  } as unknown as PublicClient;
  await submitAttackTransaction({
    client, account, initiator, standardAbi, victim, bullets: 9n, message: "premium",
    premium: { tokenId: 2n, maxPayAmount: 1_234n, value: 1_234n },
    write: async (request) => { calls.push("write"); written.push(request); return hash; },
  });
  assert.deepEqual(calls, ["simulate", "write", "receipt"]);
  assert.equal(simulated[0]?.account, account);
  assert.equal(simulated[0]?.functionName, "initiatePremiumAttack");
  assert.deepEqual(simulated[0]?.args, [victim, 9n, "premium", 2n, 1_234n]);
  assert.equal(simulated[0]?.value, 1_234n);
  assert.equal(written[0]?.functionName, "initiatePremiumAttack");
  assert.deepEqual(written[0]?.args, simulated[0]?.args);
  assert.equal(written[0]?.value, 1_234n);
});

test("reverted attack receipt is never treated as a confirmed attack", async () => {
  const client = {
    simulateContract: async () => undefined,
    waitForTransactionReceipt: async () => ({ status: "reverted" }),
  } as unknown as PublicClient;
  await assert.rejects(submitAttackTransaction({
    client, account, initiator, standardAbi, victim, bullets: 1n, message: "",
    write: async () => hash,
  }), /Attack transaction reverted/);
});
