import { parseAbi } from "viem";

export const PREMIUM_DETECTIVE_ABI = parseAbi([
  "function quote(address victim,uint256 payTokenId) view returns (uint256 amount,uint256 usdCost,uint8 victimRank)",
]);

export const PROFILE_CITY_ABI = parseAbi([
  "function getUserCityId(address user) view returns (uint8)",
]);

export const PREMIUM_ATTACK_ABI = parseAbi([
  "function initiatePremiumAttack(address victim,uint256 bulletAmount,string message,uint256 payTokenId,uint256 maxPayAmount) payable returns (uint256 attackId)",
]);
