import type { Abi, Address, Hash, PublicClient } from "viem";
import { PREMIUM_ATTACK_ABI } from "../../../lib/constants/abi/premium-detective.ts";

type AttackRequest = {
  address: Address;
  abi: Abi;
  functionName: "initiateAttack" | "initiatePremiumAttack";
  args: readonly unknown[];
  value?: bigint;
};

/** Submit one attack and return only after its on-chain receipt succeeds. */
export async function submitAttackTransaction(options: {
  client: PublicClient;
  write: (request: AttackRequest) => Promise<Hash>;
  account: Address;
  initiator: Address;
  standardAbi: Abi;
  victim: Address;
  bullets: bigint;
  message: string;
  premium?: { tokenId: bigint; maxPayAmount: bigint; value: bigint };
}) {
  const request: AttackRequest = options.premium
    ? {
        address: options.initiator,
        abi: PREMIUM_ATTACK_ABI,
        functionName: "initiatePremiumAttack",
        args: [options.victim, options.bullets, options.message, options.premium.tokenId, options.premium.maxPayAmount],
        value: options.premium.value,
      }
    : {
        address: options.initiator,
        abi: options.standardAbi,
        functionName: "initiateAttack",
        args: [options.victim, options.bullets, options.message],
      };
  if (options.premium) {
    await options.client.simulateContract({ account: options.account, ...request } as Parameters<typeof options.client.simulateContract>[0]);
  }
  const hash = await options.write(request);
  const receipt = await options.client.waitForTransactionReceipt({ hash });
  if (receipt.status !== "success") throw new Error("Attack transaction reverted");
  return { hash, receipt };
}
