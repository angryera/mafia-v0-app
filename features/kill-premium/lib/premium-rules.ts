import { formatUnits, zeroAddress, type Address } from "viem";

export type PremiumQuote = { amount: bigint; usdCost: bigint; victimRank: number };
export type PremiumToken = { id: number; name: string; decimals: number; address: Address; enabled: boolean };

export function premiumAmountText(amount: bigint, decimals: number, rounding: "up" | "down" = "up"): string {
  const visibleDigits = Math.min(decimals, 6);
  const hiddenUnits = 10n ** BigInt(decimals - visibleDigits);
  const exact = formatUnits(amount, decimals);
  const group = (value: string) => {
    const [whole, fraction] = value.split(".");
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return fraction ? `${grouped}.${fraction}` : grouped;
  };
  if (amount % hiddenUnits === 0n) return group(exact);
  if (amount > 0n && amount < hiddenUnits) {
    return visibleDigits === 0 ? "<1" : `<0.${"0".repeat(visibleDigits - 1)}1`;
  }
  const visible = amount / hiddenUnits + (rounding === "up" ? 1n : 0n);
  return `≈${group(formatUnits(visible, visibleDigits))}`;
}
export const premiumCanPay = (balance: bigint | null, quote: PremiumQuote | null) => balance !== null && quote !== null && balance >= quote.amount;
export const premiumQuoteChanged = (before: PremiumQuote, after: PremiumQuote) => before.amount !== after.amount || before.usdCost !== after.usdCost || before.victimRank !== after.victimRank;
export const premiumTokenChanged = (before: PremiumToken, after: PremiumToken | undefined) => !after || before.id !== after.id || before.address.toLowerCase() !== after.address.toLowerCase() || before.decimals !== after.decimals;
export const premiumAttackMethod = (premium: boolean) => premium ? "initiatePremiumAttack" : "initiateAttack";
export function premiumPaymentPlan(token: PremiumToken, quote: PremiumQuote, allowance: bigint | null) {
  const native = token.address.toLowerCase() === zeroAddress;
  return { nativeValue: native ? quote.amount : 0n, approvalAmount: native || (allowance !== null && allowance >= quote.amount) ? 0n : quote.amount, maxPayAmount: quote.amount };
}
