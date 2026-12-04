import { parseAbi } from "viem";

export const REVENUE_ROUTER_ABI = parseAbi(["function processTokenTax()"]);
export const VAULT_TOKEN_ABI = parseAbi(["function balanceOf(address owner) view returns (uint256)"]);
