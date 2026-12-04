"use client";

import { useCallback, useRef, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import { type Address, type Abi } from "viem";
import { useChain } from "@/components/chain-provider";
import { useChainWriteContract } from "@/hooks/use-chain-write-contract";
import { ERC20_ABI, INGAME_CURRENCY_ABI } from "@/lib/constants/abi/tokens";
import { bookmakerAbi } from "@/lib/constants/abi/bookmaker";
import { currencyIndex, type Currency } from "../lib/bookmaker";
import { runBookmakerTransaction } from "../lib/bookmaker-transaction";

export function useBookmakerWrite(refresh: () => void) {
  const { chainConfig } = useChain();
  const { address, chainId } = useAccount();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const { writeContractAsync } = useChainWriteContract();
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hash, setHash] = useState<`0x${string}` | null>(null);

  const send = useCallback(async (target: Address, abi: Abi, functionName: string, args: readonly unknown[]) => {
    if (!client || !address || chainId !== chainConfig.wagmiChainId) throw new Error(`Connect a wallet on ${chainConfig.label}.`);
    await client.simulateContract({ account: address, address: target, abi, functionName, args } as Parameters<typeof client.simulateContract>[0]);
    const submitted = await writeContractAsync({ address: target, abi, functionName, args } as Parameters<typeof writeContractAsync>[0]);
    setHash(submitted);
    const receipt = await client.waitForTransactionReceipt({ hash: submitted });
    if (receipt.status !== "success") throw new Error("The transaction failed on chain.");
    return submitted;
  }, [client, address, chainId, chainConfig.wagmiChainId, chainConfig.label, writeContractAsync]);

  const run = useCallback(async (functionName: string, args: readonly unknown[], check?: () => Promise<void>) => {
    return runBookmakerTransaction({
      lock: running,
      check,
      send: () => send(chainConfig.addresses.bookmaker, bookmakerAbi, functionName, args),
      refresh,
      setPending,
      setError,
      clearHash: () => setHash(null),
    });
  }, [chainConfig.addresses.bookmaker, send, refresh]);

  const ensureAllowance = useCallback(async (currency: Currency, required: bigint) => {
    if (!client || !address) throw new Error("Connect your wallet.");
    const token = currency === "cash" ? chainConfig.addresses.ingameCurrency : chainConfig.addresses.mafia;
    const abi = currency === "cash" ? INGAME_CURRENCY_ABI : ERC20_ABI;
    const allowanceName = currency === "cash" ? "allowances" : "allowance";
    const read = async () => BigInt(await client.readContract({ address: token, abi, functionName: allowanceName, args: [address, chainConfig.addresses.bookmaker] }) as bigint);
    if (await read() >= required) return;
    await send(token, abi, currency === "cash" ? "approveInGameCurrency" : "approve", [chainConfig.addresses.bookmaker, required]);
    if (await read() < required) throw new Error("Approval was not recorded on chain.");
  }, [client, address, chainConfig.addresses, send]);

  const requireOwner = useCallback(async (city: number) => {
    if (!client || !address) throw new Error("Connect your wallet.");
    const owner = await client.readContract({ address: chainConfig.addresses.bookmaker, abi: bookmakerAbi, functionName: "bookieOwner", args: [city] }) as Address;
    if (owner.toLowerCase() !== address.toLowerCase()) throw new Error("This wallet no longer owns the bookmaker.");
  }, [client, address, chainConfig.addresses.bookmaker]);

  return { run, send, ensureAllowance, requireOwner, pending, error, hash, currencyIndex };
}
