import assert from "node:assert/strict";
import test from "node:test";
import { isDeadAccountMinimalPath, isDeadAccountPathAllowed } from "./deadAccount.ts";

test("dead accounts can use only the focused founder-share transfer route", () => {
  assert.equal(isDeadAccountPathAllowed("/fts/transfer"), true);
  assert.equal(isDeadAccountMinimalPath("/fts/transfer"), true);
  for (const path of ["/fts", "/fts/market", "/fts/transfer/market", "/fts/transfer/other"]) assert.equal(isDeadAccountPathAllowed(path), false);
});
