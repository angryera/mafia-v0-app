import assert from "node:assert/strict";
import test from "node:test";
import { zeroAddress } from "viem";
import { premiumAmountText, premiumAttackMethod, premiumCanPay, premiumPaymentPlan, premiumQuoteChanged, premiumTokenChanged, type PremiumToken } from "./premium-rules.ts";

const native: PremiumToken = { id: 0, name: "BNB", decimals: 18, address: zeroAddress, enabled: true };
const usdc: PremiumToken = { id: 2, name: "USDC", decimals: 6, address: "0x0000000000000000000000000000000000000002", enabled: true };
const quote = { amount: 1_234_567n, usdCost: 2_000_000n, victimRank: 5 };

test("premium quote uses the selected token decimals and exact balance", () => {
  assert.equal(premiumAmountText(quote.amount, usdc.decimals), "1.234567");
  assert.equal(premiumAmountText(1_234_567_123_456_789_123n, 18), "≈1.234568");
  assert.equal(premiumAmountText(1_234_567_123_456_789_123n, 18, "down"), "≈1.234567");
  assert.equal(premiumAmountText(1n, 18), "<0.000001");
  assert.equal(premiumCanPay(quote.amount - 1n, quote), false);
  assert.equal(premiumCanPay(quote.amount, quote), true);
});
test("token switching and quote changes invalidate the previous selection", () => {
  assert.equal(premiumTokenChanged(usdc, native), true);
  assert.equal(premiumTokenChanged(usdc, { ...usdc }), false);
  assert.equal(premiumQuoteChanged(quote, { ...quote, amount: quote.amount + 1n }), true);
});
test("native and ERC20 payment plans use exact quote amount", () => {
  assert.deepEqual(premiumPaymentPlan(native, quote, null), { nativeValue: quote.amount, approvalAmount: 0n, maxPayAmount: quote.amount });
  assert.deepEqual(premiumPaymentPlan(usdc, quote, 0n), { nativeValue: 0n, approvalAmount: quote.amount, maxPayAmount: quote.amount });
  assert.equal(premiumPaymentPlan(usdc, quote, quote.amount).approvalAmount, 0n);
});
test("standard and premium attacks use separate initiator methods", () => {
  assert.equal(premiumAttackMethod(false), "initiateAttack");
  assert.equal(premiumAttackMethod(true), "initiatePremiumAttack");
});
