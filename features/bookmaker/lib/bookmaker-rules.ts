import { formatUnits, parseUnits } from "viem";

export type Currency = "cash" | "mafia";
export const isBookmakerOwner = (owner: string, account?: string) => !!account && owner.toLowerCase() === account.toLowerCase();
export const currencyIndex = (currency: Currency) => currency === "cash" ? 0 : 1;
export const amountText = (amount: bigint) => formatUnits(amount, 18);
export const parseAmount = (value: string) => {
  const amount = parseUnits(value, 18);
  if (amount <= 0n) throw new Error("Enter an amount greater than zero.");
  return amount;
};
export const oddsText = (odds: number) => (odds / 100).toFixed(2);
export const parseOdds = (value: string) => {
  if (!/^(?:[1-9]\d{0,3})(?:\.\d{1,2})?$/.test(value)) throw new Error("Odds must have up to two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const odds = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (odds <= 100n || odds > 100000n) throw new Error("Odds must be greater than 1.00 and at most 1000.00.");
  return Number(odds);
};
export const betQuote = (stake: bigint, odds: readonly number[], currency: Currency) => {
  if (!odds.length || odds.length > 5) throw new Error("Choose one to five outcomes.");
  const combined = odds.reduce((total, odd) => total * BigInt(odd), 1n);
  const divisor = 100n ** BigInt(odds.length);
  const fee = currency === "mafia" ? stake * 300n / 10000n : 0n;
  return { payout: stake * combined / divisor, fee, total: stake + fee };
};
