import assert from "node:assert/strict";
import test from "node:test";
import type { Address, PublicClient } from "viem";
import { bookmakerAbi } from "../../../lib/constants/abi/bookmaker.ts";
import { readEventTickets, readSlips, type BookmakerEvent } from "./bookmaker.ts";

const contract = "0x0000000000000000000000000000000000000001" as Address;
const original = "0x0000000000000000000000000000000000000002" as Address;
const inherited = "0x0000000000000000000000000000000000000003" as Address;
const event: BookmakerEvent = {
  id: 7n, city: 1, status: 0, winningOption: 0, closeTime: 200, createdAt: 100,
  title: "Test", description: "", options: ["Yes", "No"], odds: [200, 200],
  slipCount: 21n, stakes: [21n, 0n],
};
const slipRow = (bettor: Address, id: bigint) => ({
  bettor, city: 1, currency: 0, status: 0, placedAt: id, stake: 1n,
  potentialPayout: 2n, paidOut: 0n, legs: [{ eventId: 7n, option: 0, odds: 200 }],
});

test("event tickets use the deployed event slip view and current bettor after transfer", async () => {
  assert.ok(bookmakerAbi.some((item) => item.type === "function" && item.name === "getEventSlips"));
  const starts: bigint[] = [];
  const client = {
    readContract: async ({ functionName, args }: { functionName: string; args: readonly bigint[] }) => {
      assert.equal(functionName, "getEventSlips");
      assert.equal(args[0], event.id);
      starts.push(args[1]);
      const ids = args[1] === 0n ? Array.from({ length: 20 }, (_, i) => BigInt(i + 1)) : [21n];
      return [21n, ids, ids.map((id) => slipRow(id === 1n ? inherited : original, id))];
    },
  } as unknown as PublicClient;
  const tickets = await readEventTickets(client, contract, event);
  assert.deepEqual(starts, [0n, 20n]);
  assert.equal(tickets.length, 21);
  assert.equal(tickets.find((ticket) => ticket.slip.id === 1n)?.bettor, inherited);
});

test("wallet slips exclude tickets transferred to another bettor", async () => {
  const client = {
    readContract: async () => [1n, [1n], [slipRow(inherited, 1n)]],
  } as unknown as PublicClient;
  assert.deepEqual(await readSlips(client, contract, original), []);
  assert.equal((await readSlips(client, contract, inherited))[0].id, 1n);
});

test("ticket page mismatch is reported instead of showing partial history", async () => {
  const client = {
    readContract: async () => [1n, [1n], []],
  } as unknown as PublicClient;
  await assert.rejects(readEventTickets(client, contract, event), /Incomplete bookmaker ticket page/);
});
