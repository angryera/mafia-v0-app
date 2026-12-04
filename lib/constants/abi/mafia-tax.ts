import { parseAbi } from "viem";

export const MAFIA_TAX_ABI = parseAbi([
  "function buyTax() view returns (uint256)",
  "function sellTax() view returns (uint256)",
]);
