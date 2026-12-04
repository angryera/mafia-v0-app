import assert from "node:assert/strict";
import test from "node:test";
import { VAULT_SCHEDULE_PATH, combinedVaultBalance, runVaultConversion, vaultBalanceText, vaultCanConvert } from "./vault.ts";

test("vault cards aggregate both addresses in exact token units and have a payout destination", () => {
  assert.equal(combinedVaultBalance(1000000000000000000n, 230000000000000000n), 1230000000000000000n);
  assert.equal(combinedVaultBalance(1000000000000000000n, null), null);
  assert.equal(vaultBalanceText(1230000000000000000n), "1.23");
  assert.equal(VAULT_SCHEDULE_PATH, "/vault/countdown");
});
test("conversion requires a known deployed router, wallet, and idle transaction", () => {
  assert.equal(vaultCanConvert(null, true, false), false);
  assert.equal(vaultCanConvert(false, true, false), false);
  assert.equal(vaultCanConvert(true, false, false), false);
  assert.equal(vaultCanConvert(true, true, true), false);
  assert.equal(vaultCanConvert(true, true, false), true);
});

test("conversion confirms and refreshes only after the source-chain receipt succeeds", async () => {
  const steps: string[] = [];
  const hash = `0x${"a".repeat(64)}` as const;
  let resolveReceipt!: (status: "success" | "reverted") => void;
  const receipt = new Promise<"success" | "reverted">((resolve) => { resolveReceipt = resolve; });
  const conversion = runVaultConversion({
    simulate: async () => { steps.push("simulate"); },
    isCurrent: () => true,
    write: async () => { steps.push("write"); return hash; },
    wait: async (submitted) => { steps.push(`wait:${submitted}`); return receipt; },
    onProgress: (stage) => { steps.push(stage); },
    onConfirmed: () => { steps.push("refresh"); },
  });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(steps, ["simulating", "simulate", "wallet", "write", "confirming", `wait:${hash}`]);
  resolveReceipt("success");
  assert.equal(await conversion, hash);
  assert.deepEqual(steps.slice(-2), ["confirmed", "refresh"]);
});

test("conversion cannot submit after a chain switch or report a reverted receipt as success", async () => {
  let wrote = false;
  await assert.rejects(runVaultConversion({
    simulate: async () => {},
    isCurrent: () => false,
    write: async () => { wrote = true; return "0x1"; },
    wait: async () => "success",
    onProgress: () => {},
    onConfirmed: () => { throw new Error("unexpected confirmation"); },
  }), /Network changed/);
  assert.equal(wrote, false);

  await assert.rejects(runVaultConversion({
    simulate: async () => {},
    isCurrent: () => true,
    write: async () => "0x1",
    wait: async () => "reverted",
    onProgress: () => {},
    onConfirmed: () => { throw new Error("unexpected confirmation"); },
  }), /reverted/);
});
