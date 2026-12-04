import assert from "node:assert/strict";
import test from "node:test";
import { runBookmakerTransaction } from "./bookmaker-transaction.ts";

test("bookmaker action holds pending state through confirmation and blocks a second submission", async () => {
  const events: string[] = [];
  const lock = { current: false };
  let displayedHash: `0x${string}` | null = null;
  let releaseReceipt!: (hash: `0x${string}`) => void;
  let signalSend!: () => void;
  const sendStarted = new Promise<void>((resolve) => { signalSend = resolve; });
  const receipt = new Promise<`0x${string}`>((resolve) => { releaseReceipt = resolve; });
  const options = {
    lock,
    check: async () => { events.push("preflight"); displayedHash = "0xaaaa"; events.push("approval-hash"); },
    send: async () => { assert.equal(displayedHash, null); events.push("send"); signalSend(); const hash = await receipt; displayedHash = hash; return hash; },
    refresh: () => { events.push("refresh"); },
    setPending: (pending: boolean) => { events.push(`pending:${pending}`); },
    setError: (error: string | null) => { events.push(`error:${error}`); },
    clearHash: () => { displayedHash = null; events.push("clear-hash"); },
  };
  const first = runBookmakerTransaction(options);
  await sendStarted;
  assert.equal(lock.current, true);
  assert.equal(await runBookmakerTransaction(options), false);
  assert.deepEqual(events, ["pending:true", "error:null", "clear-hash", "preflight", "approval-hash", "clear-hash", "send"]);
  releaseReceipt("0x1234");
  assert.equal(await first, true);
  assert.equal(lock.current, false);
  assert.equal(displayedHash, "0x1234");
  assert.deepEqual(events.slice(-2), ["refresh", "pending:false"]);
});

test("failed bookmaker receipt reports an error and does not refresh balances", async () => {
  const events: string[] = [];
  const lock = { current: false };
  const ok = await runBookmakerTransaction({
    lock,
    send: async () => { throw new Error("The transaction failed on chain."); },
    refresh: () => { events.push("refresh"); },
    setPending: (pending) => { events.push(`pending:${pending}`); },
    setError: (error) => { events.push(`error:${error}`); },
    clearHash: () => { events.push("clear-hash"); },
  });
  assert.equal(ok, false);
  assert.equal(lock.current, false);
  assert.deepEqual(events, ["pending:true", "error:null", "clear-hash", "clear-hash", "error:The transaction failed on chain.", "pending:false"]);
});
