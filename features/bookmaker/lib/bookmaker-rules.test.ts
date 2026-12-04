import assert from "node:assert/strict";
import test from "node:test";
import { amountText, betQuote, isBookmakerOwner, parseAmount, parseOdds } from "./bookmaker-rules.ts";

test("odds and token amounts retain contract precision", () => {
  assert.equal(parseOdds("1.87"), 187);
  assert.equal(parseOdds("1000.00"), 100000);
  assert.equal(amountText(parseAmount("0.000000000000000001")), "0.000000000000000001");
  assert.throws(() => parseOdds("1.001"));
  assert.throws(() => parseOdds("1.00"));
  assert.throws(() => parseAmount("0"));
});

test("combined payout and MAFIA fee use integer math", () => {
  const stake = parseAmount("10");
  assert.deepEqual(betQuote(stake, [187, 200], "mafia"), {
    payout: parseAmount("37.4"), fee: parseAmount("0.3"), total: parseAmount("10.3"),
  });
  assert.equal(betQuote(stake, [187], "cash").fee, 0n);
  assert.throws(() => betQuote(stake, [], "cash"));
});

test("owner controls require the connected owner's exact address", () => {
  const owner = "0x27C580847A09CC2bF8ae5CEe54A50F6bCe6449d2";
  assert.equal(isBookmakerOwner(owner, owner.toLowerCase()), true);
  assert.equal(isBookmakerOwner(owner, undefined), false);
  assert.equal(isBookmakerOwner(owner, "0x0000000000000000000000000000000000000001"), false);
});
