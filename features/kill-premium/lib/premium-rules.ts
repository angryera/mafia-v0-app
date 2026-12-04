import { formatUnits, zeroAddress, type Address } from "viem";

export type PremiumQuote = { amount: bigint; usdCost: bigint; victimRank: number };
export type PremiumToken = { id: number; name: string; decimals: number; address: Address; enabled: boolean };

export const premiumAmountText = (amount: bigint, decimals: number) => formatUnits(amount, decimals);
export const premiumCanPay = (balance: bigint | null, quote: PremiumQuote | null) => balance !== null && quote !== null && balance >= quote.amount;
export const premiumQuoteChanged = (before: PremiumQuote, after: PremiumQuote) => before.amount !== after.amount || before.usdCost !== after.usdCost || before.victimRank !== after.victimRank;
export const premiumTokenChanged = (before: PremiumToken, after: PremiumToken | undefined) => !after || before.id !== after.id || before.address.toLowerCase() !== after.address.toLowerCase() || before.decimals !== after.decimals;
export const premiumAttackMethod = (premium: boolean) => premium ? "initiatePremiumAttack" : "initiateAttack";
export function premiumPaymentPlan(token: PremiumToken, quote: PremiumQuote, allowance: bigint | null) {
  const native = token.address.toLowerCase() === zeroAddress;
  return { nativeValue: native ? quote.amount : 0n, approvalAmount: native || (allowance !== null && allowance >= quote.amount) ? 0n : quote.amount, maxPayAmount: quote.amount };
}
