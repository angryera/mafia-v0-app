import assert from "node:assert/strict";
import test from "node:test";
import { countBettableEvents } from "./open-events.ts";

test("counts only open bookmaker events before their close time", () => {
  const now = 100;
  assert.equal(countBettableEvents([
    { status: 0, closeTime: 101n },
    { status: 0n, closeTime: 100 },
    { status: 0, closeTime: 99 },
    { status: 1, closeTime: 200 },
  ], now), 1);
});
