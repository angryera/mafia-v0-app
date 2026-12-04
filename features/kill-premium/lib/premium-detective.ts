import { zeroAddress, type Address, type PublicClient } from "viem";
import { PREMIUM_DETECTIVE_ABI, PROFILE_CITY_ABI } from "@/lib/constants/abi/premium-detective";
import { ERC20_ABI, SWAP_ROUTER_ABI } from "@/lib/constants/abi/tokens";
export { premiumAmountText, premiumCanPay, premiumQuoteChanged, premiumTokenChanged, premiumPaymentPlan, premiumAttackMethod } from "./premium-rules";
import type { PremiumQuote, PremiumToken } from "./premium-rules";
export type { PremiumQuote, PremiumToken } from "./premium-rules";


export async function readPremiumTokens(client: PublicClient, swapRouter: Address): Promise<PremiumToken[]> {
  const [list] = await client.readContract({ address: swapRouter, abi: SWAP_ROUTER_ABI, functionName: "getSwapTokens" }) as [Array<{ name: string; decimal: number; tokenAddress: Address; isEnabled: boolean }>, bigint[]];
  if (!Array.isArray(list)) throw new Error("Payment token list is unavailable.");
  return list.map((token, id) => ({ id, name: token.name, decimals: Number(token.decimal), address: token.tokenAddress, enabled: token.isEnabled }))
    .filter((token) => token.enabled && token.decimals >= 0 && token.decimals <= 36);
}

export async function readPremiumQuote(client: PublicClient, premium: Address, victim: Address, tokenId: number): Promise<PremiumQuote> {
  const [amount, usdCost, victimRank] = await client.readContract({ address: premium, abi: PREMIUM_DETECTIVE_ABI, functionName: "quote", args: [victim, BigInt(tokenId)] });
  return { amount, usdCost, victimRank };
}

export async function readPremiumBalance(client: PublicClient, account: Address, token: PremiumToken): Promise<bigint> {
  if (token.address === zeroAddress) return client.getBalance({ address: account });
  return await client.readContract({ address: token.address, abi: ERC20_ABI, functionName: "balanceOf", args: [account] }) as bigint;
}

export async function readPremiumVictimCity(client: PublicClient, profile: Address, victim: Address): Promise<number> {
  return Number(await client.readContract({ address: profile, abi: PROFILE_CITY_ABI, functionName: "getUserCityId", args: [victim] }));
}
