"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAccount, usePublicClient } from "wagmi";
import { Coins, Landmark, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import type { Hash } from "viem";
import { useChain, useChainAddresses, useChainExplorer } from "@/components/chain-provider";
import { useChainWriteContract } from "@/hooks/use-chain-write-contract";
import { REVENUE_ROUTER_ABI, VAULT_TOKEN_ABI } from "@/lib/constants/abi/revenue-router";
import type { ChainId } from "@/lib/constants/address";
import {
  VAULT_SCHEDULE_PATH,
  combinedVaultBalance,
  runVaultConversion,
  vaultBalanceText,
  vaultCanConvert,
  type VaultConversionStage,
} from "@/features/vault/lib/vault";

type VaultSnapshot = {
  key: string;
  native: bigint | null;
  mafia: bigint | null;
  routerNative: bigint | null;
  routerHasCode: boolean | null;
  hasReadError: boolean;
};

type VaultTransaction = {
  chain: ChainId;
  chainLabel: string;
  explorer: string;
  stage: VaultConversionStage | "failed";
  hash?: Hash;
  error?: string;
};

function fulfilledOrNull<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function balanceLabel(amount: bigint | null | undefined, symbol: string): string {
  if (amount === undefined) return "Loading...";
  if (amount === null) return "Unavailable";
  return `${vaultBalanceText(amount)} ${symbol}`;
}

export function VaultCards({ showScheduleLink = true }: { showScheduleLink?: boolean }) {
  const { activeChain, chainConfig } = useChain();
  const addresses = useChainAddresses();
  const explorer = useChainExplorer();
  const { address } = useAccount();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const { writeContractAsync } = useChainWriteContract();
  const activeChainRef = useRef(activeChain);

  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<VaultSnapshot | null>(null);
  const [transaction, setTransaction] = useState<VaultTransaction | null>(null);
  const key = `${activeChain}:${addresses.vault}:${addresses.vault1}:${addresses.mafia}:${addresses.revenueRouter}:${revision}`;
  const current: VaultSnapshot | null = !client
    ? { key, native: null, mafia: null, routerNative: null, routerHasCode: null, hasReadError: true }
    : snapshot?.key === key ? snapshot : null;
  const symbol = activeChain === "bnb" ? "BNB" : "PLS";
  const busy = transaction?.stage === "simulating" || transaction?.stage === "wallet" || transaction?.stage === "confirming";

  useEffect(() => { activeChainRef.current = activeChain; }, [activeChain]);

  useEffect(() => {
    if (!client) return;

    let canceled = false;
    Promise.allSettled([
      client.getBalance({ address: addresses.vault }),
      client.getBalance({ address: addresses.vault1 }),
      client.readContract({ address: addresses.mafia, abi: VAULT_TOKEN_ABI, functionName: "balanceOf", args: [addresses.vault] }),
      client.readContract({ address: addresses.mafia, abi: VAULT_TOKEN_ABI, functionName: "balanceOf", args: [addresses.vault1] }),
      client.getBalance({ address: addresses.revenueRouter }),
      client.getCode({ address: addresses.revenueRouter }),
    ]).then((results) => {
      if (canceled) return;
      const [nativeVault, nativeVault1, mafiaVault, mafiaVault1, routerNative, routerCode] = results;
      setSnapshot({
        key,
        native: combinedVaultBalance(fulfilledOrNull(nativeVault), fulfilledOrNull(nativeVault1)),
        mafia: combinedVaultBalance(fulfilledOrNull(mafiaVault), fulfilledOrNull(mafiaVault1)),
        routerNative: fulfilledOrNull(routerNative),
        routerHasCode: routerCode.status === "rejected" ? null : !!routerCode.value && routerCode.value !== "0x",
        hasReadError: results.some((result) => result.status === "rejected"),
      });
    });

    return () => { canceled = true; };
  }, [client, key, addresses.vault, addresses.vault1, addresses.mafia, addresses.revenueRouter]);

  const refresh = () => setRevision((value) => value + 1);

  const convert = async () => {
    if (!client || !address || !vaultCanConvert(current?.routerHasCode ?? null, !!address, busy)) return;

    const chain = activeChain;
    const chainLabel = chainConfig.label;
    const sourceExplorer = explorer;
    const router = addresses.revenueRouter;
    try {
      await runVaultConversion({
        simulate: () => client.simulateContract({ account: address, address: router, abi: REVENUE_ROUTER_ABI, functionName: "processTokenTax" }),
        isCurrent: () => activeChainRef.current === chain,
        write: () => writeContractAsync({ address: router, abi: REVENUE_ROUTER_ABI, functionName: "processTokenTax" }),
        wait: async (hash) => (await client.waitForTransactionReceipt({ hash })).status,
        onProgress: (stage, hash) => setTransaction({ chain, chainLabel, explorer: sourceExplorer, stage, hash }),
        onConfirmed: () => {
          refresh();
          toast.success(`Vault conversion confirmed on ${chainLabel}.`);
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Vault conversion unavailable.";
      setTransaction((previous) => ({
        chain,
        chainLabel,
        explorer: sourceExplorer,
        stage: "failed",
        hash: previous?.chain === chain ? previous.hash : undefined,
        error: message,
      }));
      toast.error(message);
    }
  };

  return (
    <section className="mt-6 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">The Vault</h2>
          <p className="text-xs text-muted-foreground">Live balances on {chainConfig.label}</p>
        </div>
        <button type="button" onClick={refresh} aria-label="Refresh vault balances" className="text-primary">
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <article className="rounded-xl border border-border bg-card p-5">
          <Landmark className="h-6 w-6 text-primary" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">Native vault</h3>
          <p className="mt-2 break-all font-mono text-xl font-bold text-foreground" aria-live="polite">
            {balanceLabel(current?.native, symbol)}
          </p>
          {showScheduleLink && (
            <Link href={VAULT_SCHEDULE_PATH} className="mt-4 inline-block rounded-lg border border-border px-3 py-2 text-xs font-semibold text-primary">
              View payout schedule
            </Link>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <a href={`${explorer}/address/${addresses.vault}`} target="_blank" rel="noopener noreferrer" className="underline">Vault explorer</a>
            <a href={`${explorer}/address/${addresses.vault1}`} target="_blank" rel="noopener noreferrer" className="underline">Vault 1 explorer</a>
          </div>
        </article>

        <article className="rounded-xl border border-border bg-card p-5">
          <Coins className="h-6 w-6 text-amber-400" />
          <h3 className="mt-3 text-sm font-semibold text-foreground">MAFIA vault</h3>
          <p className="mt-2 break-all font-mono text-xl font-bold text-foreground" aria-live="polite">
            {balanceLabel(current?.mafia, "MAFIA")}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">
            Router available: {balanceLabel(current?.routerNative, symbol)}
          </p>
          {!current ? (
            <p className="mt-3 text-xs text-muted-foreground">Checking conversion availability...</p>
          ) : current.routerHasCode === null ? (
            <p className="mt-3 text-xs text-muted-foreground">Conversion availability unavailable. Refresh to retry.</p>
          ) : current.routerHasCode === false ? (
            <p className="mt-3 text-xs text-muted-foreground">Conversion unavailable on this network.</p>
          ) : (
            <>
              <button
                type="button"
                disabled={!vaultCanConvert(current.routerHasCode, !!address, busy)}
                onClick={() => void convert()}
                className="mt-3 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
              >
                {busy ? "Converting..." : "Convert now"}
              </button>
              {!address && <p className="mt-2 text-xs text-muted-foreground">Connect your wallet to convert.</p>}
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <a href={`${explorer}/address/${addresses.vault}`} target="_blank" rel="noopener noreferrer" className="underline">Vault explorer</a>
            <a href={`${explorer}/address/${addresses.vault1}`} target="_blank" rel="noopener noreferrer" className="underline">Vault 1 explorer</a>
            <a href={`${explorer}/address/${addresses.revenueRouter}`} target="_blank" rel="noopener noreferrer" className="underline">Router explorer</a>
          </div>
        </article>
      </div>

      {current?.hasReadError && <p className="text-xs text-red-400">Some vault data is unavailable. Refresh to retry.</p>}
      {transaction && (
        <p className={`text-xs ${transaction.stage === "failed" ? "text-red-400" : "text-muted-foreground"}`} role="status">
          {transaction.stage === "confirmed"
            ? `Conversion confirmed on ${transaction.chainLabel}.`
            : transaction.stage === "failed"
              ? `${transaction.chainLabel} conversion failed: ${transaction.error}`
              : `${transaction.chainLabel} conversion ${transaction.stage === "confirming" ? "confirming" : "in progress"}.`}
          {transaction.hash && (
            <> <a href={`${transaction.explorer}/tx/${transaction.hash}`} target="_blank" rel="noopener noreferrer" className="text-primary underline">View transaction</a></>
          )}
        </p>
      )}
    </section>
  );
}
