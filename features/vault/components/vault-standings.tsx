"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePublicClient } from "wagmi";
import { Clock3, RefreshCw, Star } from "lucide-react";
import { useChain, useChainAddresses } from "@/components/chain-provider";
import { useMafiaUtilsScript } from "@/hooks/use-mafia-utils-script";
import type { Family } from "@/features/families/types";
import { formatNativeAmount } from "@/features/families/lib/family-bank";
import {
  parseActivatedWorth,
  rankFamilyPayouts,
  type ActivatedWorthItem,
} from "@/features/vault/lib/activated-worth";
import {
  nextVaultPayoutDate,
  payoutTimeRemaining,
  VAULT_PAYOUT_CYCLE_DAYS,
} from "@/features/vault/lib/payout-schedule";
import { combinedVaultBalance } from "@/features/vault/lib/vault";

type StandingsSnapshot = {
  key: string;
  families: Family[];
  points: ActivatedWorthItem[];
  vaultBalanceWei: bigint;
};

export function VaultStandings({ showClock = false }: { showClock?: boolean }) {
  const { activeChain, chainConfig } = useChain();
  const addresses = useChainAddresses();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const familyScript = useMafiaUtilsScript("MafiaFamily");
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<StandingsSnapshot | null>(null);
  const [readError, setReadError] = useState<{ key: string; message: string } | null>(null);
  const [nowMs, setNowMs] = useState<number | null>(null);
  const key = `${activeChain}:${addresses.vault}:${addresses.vault1}:${revision}`;
  const current = snapshot?.key === key ? snapshot : null;
  const error = readError?.key === key ? readError.message : null;
  const symbol = activeChain === "bnb" ? "BNB" : "PLS";

  useEffect(() => {
    if (!showClock) return;
    const kickoff = window.setTimeout(() => setNowMs(Date.now()), 0);
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => { window.clearTimeout(kickoff); window.clearInterval(timer); };
  }, [showClock]);

  useEffect(() => {
    if (familyScript !== "ready" || !client || !window.MafiaFamily) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const [families, activatedResponse, first, second] = await Promise.all([
          window.MafiaFamily!.getFamiliesWithPlayers({ chain: chainConfig.id }) as Promise<Family[]>,
          fetch(`/api/activated-worth?chainId=${chainConfig.wagmiChainId}`, { signal: controller.signal, cache: "no-store" }),
          client.getBalance({ address: addresses.vault }),
          client.getBalance({ address: addresses.vault1 }),
        ]);
        if (!activatedResponse.ok) throw new Error("Activated worth is unavailable.");
        const points = parseActivatedWorth(await activatedResponse.json());
        const vaultBalanceWei = combinedVaultBalance(first, second);
        if (vaultBalanceWei === null) throw new Error("Vault balance is unavailable.");
        if (!controller.signal.aborted) {
          setSnapshot({ key, families, points, vaultBalanceWei });
          setReadError(null);
        }
      } catch (cause) {
        if (!controller.signal.aborted) {
          setReadError({ key, message: cause instanceof Error ? cause.message : "Payout standings are unavailable." });
        }
      }
    };
    void load();
    return () => controller.abort();
  }, [familyScript, client, key, chainConfig.id, chainConfig.wagmiChainId, addresses.vault, addresses.vault1]);

  const payouts = current ? rankFamilyPayouts(current.families, current.points, current.vaultBalanceWei) : [];
  const remaining = nowMs === null ? null : payoutTimeRemaining(nowMs);
  const payoutDate = nowMs === null ? null : nextVaultPayoutDate(nowMs);

  return (
    <div className="mt-8 space-y-5">
      {showClock && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-xl border border-border bg-card p-5" aria-labelledby="vault-clock-title">
            <div className="flex items-center gap-2 text-primary"><Clock3 className="h-5 w-5" /><span className="text-xs font-semibold uppercase tracking-wider">Payout clock</span></div>
            <h2 id="vault-clock-title" className="mt-3 text-lg font-bold">Next vault payout</h2>
            <div className="mt-4 grid grid-cols-4 gap-2" role="timer" aria-label="Time until next vault payout" aria-live="off">
              {(["Days", "Hours", "Minutes", "Seconds"] as const).map((label, index) => (
                <div key={label} className="rounded-lg bg-muted/40 px-2 py-3 text-center">
                  <div className="font-mono text-xl font-bold">{remaining ? String(remaining[index]).padStart(2, "0") : "--"}</div>
                  <div className="mt-1 text-[10px] uppercase text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {payoutDate ? `Next payout: ${payoutDate.toLocaleString("en-US", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" })} UTC` : "Loading payout date..."}
            </p>
          </section>
          <section className="rounded-xl border border-border bg-card p-5" aria-label="Payout details">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Distribution</p>
            <h2 className="mt-3 text-lg font-bold">Current payout pool</h2>
            <p className="mt-3 font-mono text-2xl font-bold">{current ? formatNativeAmount(current.vaultBalanceWei / 10n) : "—"} <span className="text-base text-muted-foreground">{symbol}</span></p>
            <p className="mt-2 text-xs text-muted-foreground">10% of the current native vault balance. The final amount may change before payout.</p>
            <div className="mt-5 flex justify-between border-t border-border pt-3 text-sm"><span>Cycle length</span><span>{VAULT_PAYOUT_CYCLE_DAYS} days</span></div>
          </section>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-border bg-card" aria-labelledby="family-payout-title">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border p-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Payout standings · {chainConfig.label}</p>
            <h2 id="family-payout-title" className="mt-1 text-lg font-bold">Family payout list</h2>
            <p className="mt-1 max-w-2xl text-xs text-muted-foreground">Ranked by activated worth. Estimated payouts use 30%, 25%, 20%, 15%, and 10% rank weights. Fewer qualifying families share the full pool. Final eligibility and tie order may differ.</p>
          </div>
          <button type="button" onClick={() => setRevision((value) => value + 1)} aria-label="Refresh payout standings" className="rounded-lg border border-border p-2 text-primary"><RefreshCw className="h-4 w-4" /></button>
        </div>
        {familyScript === "error" || error ? (
          <p className="p-5 text-sm text-red-400" role="alert">{error ?? "Family contract data is unavailable."} Refresh to retry.</p>
        ) : !current ? (
          <p className="p-5 text-sm text-muted-foreground" role="status">Loading family standings...</p>
        ) : payouts.length === 0 ? (
          <p className="p-5 text-sm text-muted-foreground">No qualifying families found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-sm">
              <thead className="bg-muted/30 text-xs text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Family</th><th className="px-5 py-3 font-medium">Activated worth</th><th className="px-5 py-3 font-medium">Members</th><th className="px-5 py-3 font-medium">Estimated amount</th></tr></thead>
              <tbody>{payouts.map(({ family, activatedWorth, payoutWei }, index) => (
                <tr key={family.familyId} className="border-t border-border/60">
                  <td className="px-5 py-3"><span className="mr-2 text-xs text-muted-foreground">#{index + 1}</span><Link href={`/families/${family.familyId}`} className="font-semibold text-primary hover:underline">{family.name}</Link></td>
                  <td className="px-5 py-3"><span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 fill-current text-amber-400" />{activatedWorth.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span></td>
                  <td className="px-5 py-3">{family.memberCount.toLocaleString()}</td>
                  <td className="px-5 py-3 font-mono">{formatNativeAmount(payoutWei)} {symbol}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
