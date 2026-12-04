"use client";

import { Scroll } from "lucide-react";
import { useAccount } from "wagmi";
import { TooltipProvider } from "@/components/ui/tooltip";
import { TransferWidget } from "@/features/fts/components/fts-sidebar";
import { useFtsRecoveryTransfer } from "@/features/fts/hooks/use-fts-recovery-transfer";
import { formatFts } from "@/features/fts/lib/fts";

export function FtsTransferPage() {
  const model = useFtsRecoveryTransfer();
  const { address } = useAccount();
  return (
    <TooltipProvider delayDuration={200}>
      <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
        <header className="flex items-center gap-3">
          <Scroll className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Transfer founder shares</h1>
            <p className="text-xs text-muted-foreground">Send liquid FTS while your account is dead.</p>
          </div>
        </header>

        {!model.deployed ? (
          <p className="text-sm text-muted-foreground">Founder shares are unavailable on this network.</p>
        ) : !address ? (
          <p className="text-sm text-muted-foreground">Connect your wallet to see your liquid FTS.</p>
        ) : model.balanceError && !model.balanceReady ? (
          <div className="space-y-2 text-sm text-destructive">
            <p>Could not load your liquid balance: {model.balanceError}</p>
            <button type="button" className="text-primary underline" onClick={() => void model.retryBalance()}>Retry balance check</button>
          </div>
        ) : model.refreshWarning ? (
          <div className="space-y-2 text-sm text-amber-300">
            <p>Your transfer was confirmed, but the liquid balance could not be refreshed: {model.refreshWarning}</p>
            <button type="button" className="text-primary underline" onClick={() => void model.retryBalance()}>Retry balance check</button>
          </div>
        ) : !model.balanceReady ? (
          <p className="text-sm text-muted-foreground">Loading liquid balance...</p>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Available: <strong className="text-foreground">{formatFts(model.derived.balance)} FTS</strong>
            </p>
            <TransferWidget derived={model.derived} directory={model.directory} account={address} onTransfer={model.transfer} />
            {model.balanceError && <p className="text-sm text-destructive">Balance refresh failed: {model.balanceError}</p>}
          </>
        )}
      </div>
    </TooltipProvider>
  );
}
