import {
  isAddress,
  parseAbi,
  zeroAddress,
  type Address,
  type PublicClient,
} from "viem";

export type RankGasAction = 0 | 1 | 3 | 4 | 7;

const rankGasAbi = parseAbi([
  "function taxOf(uint8 action, uint256 gasPrice) view returns (uint256)",
]);
const rankGasSourceAbi = parseAbi([
  "function rankTax() view returns (address)",
]);

const rankGasBuffer = (rankGas: bigint) => (rankGas * 2n + 99n) / 100n;

/** Quote the upstream rank gas fee and include the same 2% refund buffer. */
export async function getRankGasPayment(
  client: PublicClient | undefined,
  rankGasAddress: string,
  chainName: string,
  action: RankGasAction,
  actionAddress: Address,
): Promise<{ gasPrice?: bigint; value: bigint }> {
  if (!client) {
    throw new Error(`Rank gas is not available for ${chainName}.`);
  }

  let address = rankGasAddress.trim();
  if (!address) {
    try {
      address = await client.readContract({
        address: actionAddress,
        abi: rankGasSourceAbi,
        functionName: "rankTax",
      });
    } catch {
      throw new Error(`Rank gas is not available for ${chainName}.`);
    }

    if (address.toLowerCase() === zeroAddress) {
      return { value: 0n };
    }
  }

  if (!isAddress(address) || address.toLowerCase() === zeroAddress) {
    throw new Error(`Rank gas is not available for ${chainName}.`);
  }

  const gasPrice = await client.getGasPrice();
  const rankGas = await client.readContract({
    address: address as Address,
    abi: rankGasAbi,
    functionName: "taxOf",
    args: [action, gasPrice],
  });

  return { gasPrice, value: rankGas + rankGasBuffer(rankGas) };
}
