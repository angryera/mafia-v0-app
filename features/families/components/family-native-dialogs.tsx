"use client";

import { DialogHeader } from "@/components/ui/dialog";
import type { FamilyBankDialogProps } from "@/features/families/components/family-bank-dialog-types";
import { FamilyBankPanelShell, FamilyBankPanelTitle as DialogTitle, FamilyBankPanelDescription as DialogDescription } from "@/features/families/components/family-bank-panel-shell";
import {
  AmountField,
  PermissionNotice,
  TransactionDialogFooter,
  TransactionErrorText,
} from "@/features/families/components/family-dialog-parts";
import { formatNativeAmount, parseCashInput, quoteNativeWithdrawal } from "@/features/families/lib/family-bank";
import { familyBankTransactionCallbacks } from "@/features/families/lib/family-bank-transaction";
import { useContractTransaction } from "@/hooks/use-contract-transaction";
import { FAMILY_GAME_CASH_BANK } from "@/lib/contract";
import { ArrowLeftRight, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isAddress } from "viem";
import { usePublicClient } from "wagmi";
import { useChain } from "@/components/chain-provider";

function NativeTreasuryBalance({ wei, symbol }: { wei: bigint | undefined; symbol: string }) {
  return (
    <span className="font-mono text-foreground">
      {formatNativeAmount(wei)} {symbol}
    </span>
  );
}

export function FamilyNativeWithdrawDialog({
  open,
  onOpenChange,
  embedded,
  familyId,
  bank,
  membership,
  nativeSymbol,
  onCompleted,
}: FamilyBankDialogProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [payoutAsset, setPayoutAsset] = useState<"native" | "mafia">("native");
  const [minMafiaOut, setMinMafiaOut] = useState("");
  const [readError, setReadError] = useState<string | null>(null);
  const { chainConfig } = useChain();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const amountWei = parseCashInput(amount);
  const feeBP = bank.nativeWithdrawFeeBP;
  const quote = amountWei !== null && feeBP !== undefined && feeBP <= 10000n ? quoteNativeWithdrawal(amountWei, feeBP) : null;

  const withdrawalCallbacks = familyBankTransactionCallbacks({
    announceSuccess: () => toast.success(payoutAsset === "mafia" ? "MAFIA conversion withdrawal successful" : "Native withdrawal successful"),
    clearInputs: () => { setAmount(""); setRecipient(""); setMinMafiaOut(""); },
    closeDialog: () => onOpenChange(false),
    refreshBalances: onCompleted,
    showError: setReadError,
  });
  const withdrawNative = useContractTransaction({
    onSuccess: withdrawalCallbacks.onSuccess,
    onWriteError: withdrawalCallbacks.onError,
    onReceiptError: withdrawalCallbacks.onError,
  });

  const handleWithdraw = async () => {
    if (!bank.bankConfigured || !membership.isConnected) return;
    if (!membership.canWithdrawFromBank) {
      toast.error("Only Don, Consigliere, or Capodecina can withdraw");
      return;
    }
    const to = recipient.trim();
    if (!isAddress(to)) {
      toast.error("Enter a valid recipient address");
      return;
    }
    const wei = amountWei;
    if (wei === null) {
      toast.error("Enter a valid amount");
      return;
    }
    if (bank.nativeBalanceWei !== undefined && wei > bank.nativeBalanceWei) {
      toast.error("Amount exceeds native treasury balance");
      return;
    }
    const minOut = minMafiaOut.trim() ? parseCashInput(minMafiaOut) : 0n;
    if (payoutAsset === "mafia" && minOut === null) {
      toast.error("Enter a valid minimum MAFIA output, or leave blank for zero");
      return;
    }
    if (payoutAsset === "native" && quote === null) {
      toast.error("Native withdrawal fee is unavailable. Refresh before withdrawing.");
      return;
    }
    try {
      if (!client) throw new Error("Chain RPC is unavailable.");
      const liveBalance = await client.readContract({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "familyNativeBalance", args: [BigInt(familyId)] }) as bigint;
      if (wei > liveBalance) throw new Error("Native treasury balance changed. Refresh and try again.");
      if (payoutAsset === "native") {
        const liveFee = await client.readContract({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "nativeWithdrawFeeBP" }) as bigint;
        if (liveFee !== feeBP) throw new Error("Native withdrawal fee changed. Review the new fee before confirming.");
      }
      setReadError(null);
      withdrawNative.reset();
      withdrawNative.write({
        address: bank.bankAddress,
        abi: FAMILY_GAME_CASH_BANK,
        functionName: payoutAsset === "mafia" ? "withdrawNativeAsMafia" : "withdrawNative",
        args: payoutAsset === "mafia" ? [BigInt(familyId), to, wei, minOut] : [BigInt(familyId), to, wei],
      });
    } catch (error) { setReadError(error instanceof Error ? error.message : "Could not refresh treasury balance."); }
  };

  return (
    <FamilyBankPanelShell open={open} onOpenChange={onOpenChange} embedded={embedded} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Withdraw from native treasury</DialogTitle>
          <DialogDescription>
            Send {nativeSymbol} or convert it to MAFIA for a chosen recipient. Treasury
            balance: <NativeTreasuryBalance wei={bank.nativeBalanceWei} symbol={nativeSymbol} />
          </DialogDescription>
        </DialogHeader>
        {membership.canWithdrawFromBank ? (
          <div className="space-y-3">
            <label className="block text-sm">Receive
              <select className="mt-1 w-full rounded-md border border-border bg-background p-2" value={payoutAsset} onChange={(event) => setPayoutAsset(event.target.value as "native" | "mafia")} disabled={withdrawNative.isLoading}>
                <option value="native">{nativeSymbol}</option><option value="mafia">MAFIA</option>
              </select>
            </label>
            <AmountField
              id="withdraw-native-recipient"
              label="Recipient address"
              placeholder="0x…"
              numeric={false}
              value={recipient}
              onChange={setRecipient}
              disabled={withdrawNative.isLoading}
            />
            <AmountField
              id="withdraw-native-amount"
              label={`Amount (${nativeSymbol})`}
              value={amount}
              onChange={setAmount}
              disabled={withdrawNative.isLoading}
            />
            {payoutAsset === "native" ? <div className="rounded-md border border-border p-3 text-sm">
              <p>Live withdrawal fee: {feeBP === undefined ? "unavailable" : `${Number(feeBP) / 100}%`}</p>
              {quote && <><p>Treasury debit: {formatNativeAmount(quote.debit)} {nativeSymbol}</p><p>Fee to buy MAFIA for the vault: {formatNativeAmount(quote.fee)} {nativeSymbol}</p><p>Recipient receives: {formatNativeAmount(quote.payout)} {nativeSymbol}</p></>}
            </div> : <><AmountField id="withdraw-native-min-mafia" label="Minimum MAFIA received (optional)" value={minMafiaOut} onChange={setMinMafiaOut} disabled={withdrawNative.isLoading} /><p className="text-xs text-muted-foreground">The conversion output depends on the on-chain swap. The minimum you enter is enforced by the contract; an exact output is not available.</p></>}
          </div>
        ) : (
          <PermissionNotice>Only Don, Consigliere, or Capodecina can withdraw native.</PermissionNotice>
        )}
        {readError && <p role="alert" className="text-sm text-destructive">{readError}</p>}
        <TransactionDialogFooter
          onCancel={() => onOpenChange(false)}
          isLoading={withdrawNative.isLoading}
          confirm={{
            label: payoutAsset === "mafia" ? "Withdraw as MAFIA" : "Confirm withdraw",
            icon: Send,
            onClick: () => void handleWithdraw(),
            disabled: !membership.canWithdrawFromBank || (payoutAsset === "native" && quote === null),
          }}
        />
    </FamilyBankPanelShell>
  );
}

export function FamilyNativeSwapDialog({
  open,
  onOpenChange,
  embedded,
  familyId,
  bank,
  membership,
  nativeSymbol,
  onCompleted,
}: FamilyBankDialogProps) {
  const [amount, setAmount] = useState("");

  const swapNative = useContractTransaction({
    onSuccess: () => {
      toast.success("Swapped native to cash");
      setAmount("");
      onOpenChange(false);
      onCompleted();
    },
  });

  const handleSwap = () => {
    if (!bank.bankConfigured || !membership.isConnected) return;
    if (!membership.isFamilyMember) {
      toast.error("Only members of this family can swap");
      return;
    }
    const wei = parseCashInput(amount);
    if (wei === null) {
      toast.error("Enter a valid amount");
      return;
    }
    if (bank.nativeBalanceWei !== undefined && wei > bank.nativeBalanceWei) {
      toast.error("Amount exceeds native treasury balance");
      return;
    }
    swapNative.reset();
    swapNative.write({
      address: bank.bankAddress,
      abi: FAMILY_GAME_CASH_BANK,
      functionName: "swapNativeToCash",
      args: [BigInt(familyId), wei],
    });
  };

  return (
    <FamilyBankPanelShell open={open} onOpenChange={onOpenChange} embedded={embedded} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Swap native to cash</DialogTitle>
          <DialogDescription>
            Convert family-owned {nativeSymbol} from the native treasury into in-game cash via the
            on-chain swap. Treasury balance:{" "}
            <NativeTreasuryBalance wei={bank.nativeBalanceWei} symbol={nativeSymbol} />
          </DialogDescription>
        </DialogHeader>
        {membership.isFamilyMember ? (
          <AmountField
            id="swap-native-amount"
            label={`Amount (${nativeSymbol})`}
            value={amount}
            onChange={setAmount}
            disabled={swapNative.isLoading}
          />
        ) : (
          <PermissionNotice>Only family members can swap the native treasury.</PermissionNotice>
        )}
        <TransactionErrorText error={swapNative.error} />
        <TransactionDialogFooter
          onCancel={() => onOpenChange(false)}
          isLoading={swapNative.isLoading}
          confirm={{
            label: "Confirm swap",
            icon: ArrowLeftRight,
            onClick: handleSwap,
            disabled: !membership.isFamilyMember,
          }}
        />
    </FamilyBankPanelShell>
  );
}
