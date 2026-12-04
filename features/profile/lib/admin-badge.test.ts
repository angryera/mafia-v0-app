import assert from "node:assert/strict";
import test from "node:test";
import { isAdminProfileName } from "./admin-badge.ts";

test("admin badge uses the loaded profile name and active chain", () => {
  assert.equal(isAdminProfileName(" GANGI ", "bnb", true), true);
  assert.equal(isAdminProfileName("Gangi", "pulse", true), false);
  assert.equal(isAdminProfileName("Gangi", "bnb", false), false);
  assert.equal(isAdminProfileName("Regular player", "bnb", true), false);
});
