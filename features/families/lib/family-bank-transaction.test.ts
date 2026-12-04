import assert from "node:assert/strict";
import test from "node:test";
import { familyBankTransactionCallbacks } from "./family-bank-transaction.ts";

test("confirmed family treasury withdrawal clears the form and refreshes balances", () => {
  let form = { recipient: "0xabc", amount: "1", minimum: "2" };
  let open = true;
  let refreshes = 0;
  let successShown = false;
  let error: string | null = null;
  const callbacks = familyBankTransactionCallbacks({
    announceSuccess: () => { successShown = true; },
    clearInputs: () => { form = { recipient: "", amount: "", minimum: "" }; },
    closeDialog: () => { open = false; },
    refreshBalances: () => { refreshes++; },
    showError: (message) => { error = message; },
  });
  callbacks.onSuccess();
  assert.deepEqual(form, { recipient: "", amount: "", minimum: "" });
  assert.equal(open, false);
  assert.equal(refreshes, 1);
  assert.equal(successShown, true);
  assert.equal(error, null);
});

test("rejected or reverted family treasury withdrawal leaves the form open and shows error", () => {
  const form = { recipient: "0xabc", amount: "1", minimum: "2" };
  let open = true;
  let refreshes = 0;
  let successShown = false;
  let error: string | null = null;
  const callbacks = familyBankTransactionCallbacks({
    announceSuccess: () => { successShown = true; },
    clearInputs: () => { form.amount = ""; },
    closeDialog: () => { open = false; },
    refreshBalances: () => { refreshes++; },
    showError: (message) => { error = message; },
  });
  callbacks.onError(new Error("User rejected request"));
  assert.equal(error, "User rejected request");
  callbacks.onError(new Error("Transaction reverted"));
  assert.equal(error, "Transaction reverted");
  assert.equal(form.amount, "1");
  assert.equal(open, true);
  assert.equal(refreshes, 0);
  assert.equal(successShown, false);
});
