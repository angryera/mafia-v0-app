"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { useChain } from "@/components/chain-provider";
import { useMafiaUtilsScript } from "@/hooks/use-mafia-utils-script";
import {
  deriveFts,
  EMPTY_DIRECTORY,
  errorText,
  fromWei,
  FTS_ABI,
  getFtsNetwork,
  type ProfileDirectory,
} from "@/features/fts/lib/fts";
import { executeRecoveryTransfer } from "@/features/fts/lib/recovery-transfer";

/** Only the FTS balance and transfer contract are required for dead-account recovery. */
export function useFtsRecoveryTransfer() {
  const { address, chainId: walletChainId } = useAccount();
  const { chainConfig } = useChain();
  const chainId = walletChainId ?? chainConfig.wagmiChainId;
  const network = getFtsNetwork(chainId);
  const client = usePublicClient({ chainId });
  const { writeContractAsync } = useWriteContract();
  const profileStatus = useMafiaUtilsScript("MafiaProfile");
  const scope = `${chainId}:${address?.toLowerCase() ?? ""}`;

  const {
    data: balanceRaw,
    error: balanceError,
    refetch: refetchBalance,
  } = useReadContract({
    address: network?.fts,
    abi: FTS_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    chainId,
    query: {
      enabled: Boolean(network && address),
      staleTime: 0,
      refetchOnMount: "always",
    },
  });

  const balanceWei = typeof balanceRaw === "bigint" ? balanceRaw : null;
  const derived = useMemo(() => ({
    ...deriveFts(null, address, chainId, network?.initialSupply ?? 0),
    balanceWei: balanceWei ?? 0n,
    balance: balanceWei === null ? 0 : fromWei(balanceWei),
  }), [address, balanceWei, chainId, network?.initialSupply]);

  // Profile names are optional; wallet addresses still work if the directory fails.
  const [directoryState, setDirectoryState] = useState<{ scope: string; value: ProfileDirectory }>({
    scope: "",
    value: EMPTY_DIRECTORY,
  });
  useEffect(() => {
    if (!network || profileStatus !== "ready" || !window.MafiaProfile) return;
    let cancelled = false;
    window.MafiaProfile.getUsersInfo({ chain: network.profileChain })
      .then((users: { user?: string; name?: string }[]) => {
        if (cancelled) return;
        const byAddress: Record<string, string> = {};
        const byName: Record<string, string> = {};
        for (const user of users) {
          const name = user.name?.trim();
          const key = user.user?.toLowerCase();
          if (!name || !key || !user.user) continue;
          byAddress[key] = name;
          if (!byName[name.toLowerCase()]) byName[name.toLowerCase()] = user.user;
        }
        setDirectoryState({ scope, value: { byAddress, byName } });
      })
      .catch(() => {
        if (!cancelled) setDirectoryState({ scope, value: EMPTY_DIRECTORY });
      });
    return () => { cancelled = true; };
  }, [network, profileStatus, scope]);

  const transferBusy = useRef(false);
  const [refreshWarningState, setRefreshWarningState] = useState<{ scope: string; message: string } | null>(null);
  const refreshWarning = refreshWarningState?.scope === scope ? refreshWarningState.message : null;
  const retryBalance = useCallback(async () => {
    const result = await refetchBalance();
    if (result.isError || typeof result.data !== "bigint") {
      setRefreshWarningState({ scope, message: errorText(result.error ?? new Error("Balance is still unavailable.")) });
      return;
    }
    setRefreshWarningState(null);
  }, [refetchBalance, scope]);

  const transfer = useCallback(async (recipient: `0x${string}`, amount: bigint): Promise<boolean> => {
    if (transferBusy.current) return false;
    if (!network || !client || !address) {
      toast.error("FTS transfer failed", { description: "Connect your wallet." });
      return false;
    }
    transferBusy.current = true;
    setRefreshWarningState(null);
    toast.info("FTS transfer pending", { description: "Confirm in your wallet. This may take a moment." });
    try {
      const result = await executeRecoveryTransfer(
        { owner: address, recipient, amount },
        {
          readBalance: () => client.readContract({
            address: network.fts,
            abi: FTS_ABI,
            functionName: "balanceOf",
            args: [address],
          }),
          write: (to, value) => writeContractAsync({
            address: network.fts,
            abi: FTS_ABI,
            functionName: "transfer",
            args: [to, value],
            chainId,
          }),
          waitForReceipt: (hash) => client.waitForTransactionReceipt({ hash }),
          refresh: async () => {
            const refreshed = await refetchBalance();
            if (refreshed.isError || typeof refreshed.data !== "bigint") {
              throw refreshed.error ?? new Error("Balance refresh failed.");
            }
          },
        },
      );
      toast.success("FTS transfer confirmed");
      if (result.refreshError) {
        const message = errorText(result.refreshError);
        setRefreshWarningState({ scope, message });
        toast.warning("Balance refresh needed", { description: message });
      }
      return true;
    } catch (error) {
      toast.error("FTS transfer failed", { description: errorText(error) });
      return false;
    } finally {
      transferBusy.current = false;
    }
  }, [address, chainId, client, network, refetchBalance, scope, writeContractAsync]);

  return {
    deployed: network !== null,
    balanceReady: balanceWei !== null,
    balanceError: balanceError ? errorText(balanceError) : null,
    refreshWarning,
    directory: directoryState.scope === scope ? directoryState.value : EMPTY_DIRECTORY,
    derived,
    transfer,
    retryBalance,
  };
}
