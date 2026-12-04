"use client";

import { useEffect, useState } from "react";
import { usePublicClient } from "wagmi";
import { RefreshCw } from "lucide-react";
import { useChain, useChainAddresses } from "@/components/chain-provider";
import { MAFIA_TAX_ABI } from "@/lib/constants/abi/mafia-tax";
import { formatMafiaTax, isTaxSnapshotCurrent, taxSnapshotKey } from "@/features/token/lib/mafia-tax";

type TaxSnapshot = { key: string; buy: bigint | null; sell: bigint | null; error: string | null };

export function MafiaTaxPanel() {
  const { activeChain, chainConfig } = useChain();
  const { mafia } = useChainAddresses();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const [revision, setRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<TaxSnapshot | null>(null);
  const key = taxSnapshotKey(activeChain, mafia, revision);
  useEffect(() => {
    if (!client) return;
    let canceled = false;
    Promise.all([
      client.readContract({ address: mafia, abi: MAFIA_TAX_ABI, functionName: "buyTax" }),
      client.readContract({ address: mafia, abi: MAFIA_TAX_ABI, functionName: "sellTax" }),
    ]).then(([buy, sell]) => { if (!canceled) setSnapshot({ key, buy, sell, error: null }); })
      .catch((error) => { if (!canceled) setSnapshot({ key, buy: null, sell: null, error: error instanceof Error ? error.message : "Tax rates unavailable" }); });
    return () => { canceled = true; };
  }, [client, mafia, key]);
  const current = snapshot && isTaxSnapshotCurrent(snapshot.key, activeChain, mafia, revision) ? snapshot : null;
  return <section className="rounded-xl border border-border bg-card p-4"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold text-foreground">MAFIA token taxes</h2><button type="button" onClick={() => setRevision((value) => value + 1)} className="text-primary" aria-label="Refresh MAFIA taxes"><RefreshCw className="h-4 w-4" /></button></div>{current?.error || !client ? <p className="mt-2 text-xs text-red-400">Rates unavailable. Refresh to retry.</p> : <dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-xs text-muted-foreground">Buy tax</dt><dd className="mt-1 font-mono font-semibold text-foreground">{current?.buy === null || !current ? "Loading..." : formatMafiaTax(current.buy)}</dd></div><div><dt className="text-xs text-muted-foreground">Sell tax</dt><dd className="mt-1 font-mono font-semibold text-foreground">{current?.sell === null || !current ? "Loading..." : formatMafiaTax(current.sell)}</dd></div></dl>}</section>;
}
