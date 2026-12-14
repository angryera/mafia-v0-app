"use client";

import { useState } from "react";
import { isAddress, formatUnits } from "viem";
import { useAccount, useBalance, usePublicClient } from "wagmi";
import { toast } from "sonner";
import { DialogHeader } from "@/components/ui/dialog";
import { AmountField, PermissionNotice, TransactionDialogFooter, TransactionErrorText } from "@/features/families/components/family-dialog-parts";
import type { FamilyBankDialogProps } from "@/features/families/components/family-bank-dialog-types";
import { FamilyBankPanelShell, FamilyBankPanelTitle as DialogTitle, FamilyBankPanelDescription as DialogDescription } from "@/features/families/components/family-bank-panel-shell";
import { formatNativeAmount, parseCashInput } from "@/features/families/lib/family-bank";
import { useContractTransaction } from "@/hooks/use-contract-transaction";
import { useChain } from "@/components/chain-provider";
import { FAMILY_GAME_CASH_BANK, ERC20_ABI } from "@/lib/contract";
import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";

export function FamilyMafiaWithdrawDialog({ open, onOpenChange, embedded, familyId, bank, membership, onCompleted }: FamilyBankDialogProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [readError, setReadError] = useState<string | null>(null);
  const { chainConfig } = useChain();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const tx = useContractTransaction({ onSuccess: () => { toast.success("MAFIA withdrawal confirmed"); setAmount(""); setRecipient(""); onOpenChange(false); onCompleted(); } });

  const submit = async () => {
    if (!membership.canWithdrawFromBank) return;
    const to = recipient.trim();
    const wei = parseCashInput(amount);
    if (!isAddress(to) || wei === null) { toast.error("Enter a valid recipient and positive MAFIA amount"); return; }
    try {
      if (!client) throw new Error("Chain RPC is unavailable.");
      const available = await client.readContract({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "familyMafiaBalance", args: [BigInt(familyId)] }) as bigint;
      if (wei > available) throw new Error("MAFIA treasury balance changed. Refresh and try again.");
      setReadError(null); tx.reset();
      tx.write({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "withdrawMafia", args: [BigInt(familyId), to, wei] });
    } catch (error) { setReadError(error instanceof Error ? error.message : "Could not refresh MAFIA treasury."); }
  };

  return <FamilyBankPanelShell open={open} onOpenChange={onOpenChange} embedded={embedded} className="sm:max-w-md"><DialogHeader><DialogTitle>Withdraw family MAFIA</DialogTitle><DialogDescription>Send MAFIA already held by the family. Available: {formatNativeAmount(bank.mafiaBalanceWei)} MAFIA. This direct withdrawal has no native conversion fee.</DialogDescription></DialogHeader>
    {membership.canWithdrawFromBank ? <div className="space-y-3"><AmountField id="withdraw-mafia-recipient" label="Recipient address" placeholder="0x…" numeric={false} value={recipient} onChange={setRecipient} disabled={tx.isLoading} /><AmountField id="withdraw-mafia-amount" label="Amount (MAFIA)" value={amount} onChange={setAmount} disabled={tx.isLoading} /></div> : <PermissionNotice>Only Don, Consigliere, or Capodecina can withdraw.</PermissionNotice>}
    <TransactionErrorText error={tx.error} />{readError && <p role="alert" className="text-sm text-destructive">{readError}</p>}
    <TransactionDialogFooter onCancel={() => onOpenChange(false)} isLoading={tx.isLoading} confirm={{ label: "Withdraw MAFIA", icon: ArrowUpFromLine, onClick: () => void submit(), disabled: !membership.canWithdrawFromBank || bank.mafiaBalanceWei === undefined }} />
  </FamilyBankPanelShell>;
}

export function FamilyAdminDepositDialog({ open, onOpenChange, embedded, familyId, bank, nativeSymbol, onCompleted, asset }: FamilyBankDialogProps & { asset: "native" | "mafia" }) {
  const { address } = useAccount();
  const { chainConfig } = useChain();
  const client = usePublicClient({ chainId: chainConfig.wagmiChainId });
  const { data: nativeBalance, refetch: refetchNativeBalance } = useBalance({ address, chainId: chainConfig.wagmiChainId, query: { enabled: !!address && asset === "native" } });
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [readError, setReadError] = useState<string | null>(null);
  const wei = parseCashInput(amount);
  const needsApproval = asset === "mafia" && wei !== null && (bank.mafiaAllowanceWei === undefined || bank.mafiaAllowanceWei < wei);
  const approve = useContractTransaction({ onSuccess: () => { toast.success("MAFIA approval confirmed"); void bank.refetchBalances(); } });
  const deposit = useContractTransaction({ onSuccess: () => { toast.success(`${asset === "native" ? nativeSymbol : "MAFIA"} deposit confirmed`); setAmount(""); setNote(""); onOpenChange(false); onCompleted(); if (asset === "native") void refetchNativeBalance(); } });

  const submit = async () => {
    if (!bank.isBankAdmin || !address) return;
    if (wei === null) { toast.error("Enter a positive amount with up to 18 decimals"); return; }
    try {
      if (!client) throw new Error("Chain RPC is unavailable.");
      if (asset === "native") {
        const currentNativeBalance = await client.getBalance({ address });
        if (currentNativeBalance < wei) throw new Error(`Wallet ${nativeSymbol} balance is insufficient.`);
        deposit.reset();
        deposit.write({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "adminDepositNative", args: [BigInt(familyId), note.trim()], value: wei } as unknown as Parameters<typeof deposit.write>[0]);
      } else {
        const balance = await client.readContract({ address: chainConfig.addresses.mafia, abi: ERC20_ABI, functionName: "balanceOf", args: [address] }) as bigint;
        if (balance < wei) throw new Error("Wallet MAFIA balance is insufficient.");
        const allowance = await client.readContract({ address: chainConfig.addresses.mafia, abi: ERC20_ABI, functionName: "allowance", args: [address, bank.bankAddress] }) as bigint;
        if (allowance < wei) {
          approve.reset();
          approve.write({ address: chainConfig.addresses.mafia, abi: ERC20_ABI, functionName: "approve", args: [bank.bankAddress, wei] });
        } else {
          deposit.reset();
          deposit.write({ address: bank.bankAddress, abi: FAMILY_GAME_CASH_BANK, functionName: "adminDepositMafia", args: [BigInt(familyId), wei, note.trim()] });
        }
      }
      setReadError(null);
    } catch (error) { setReadError(error instanceof Error ? error.message : "Could not verify wallet balance."); }
  };

  return <FamilyBankPanelShell open={open} onOpenChange={onOpenChange} embedded={embedded} className="sm:max-w-md"><DialogHeader><DialogTitle>Admin deposit {asset === "native" ? nativeSymbol : "MAFIA"}</DialogTitle><DialogDescription>Fund this family&apos;s {asset === "native" ? "native" : "MAFIA"} treasury from your wallet. Only the bank contract owner can deposit.</DialogDescription></DialogHeader>
    {bank.isBankAdmin ? <div className="space-y-3"><p className="text-sm">Wallet balance: {asset === "native" ? nativeBalance ? `${formatNativeAmount(nativeBalance.value)} ${nativeSymbol}` : "Loading…" : bank.myMafiaBalanceWei === undefined ? "Loading…" : `${formatUnits(bank.myMafiaBalanceWei, 18)} MAFIA`}</p><AmountField id={`admin-deposit-${asset}-amount`} label={`Amount (${asset === "native" ? nativeSymbol : "MAFIA"})`} value={amount} onChange={setAmount} disabled={deposit.isLoading || approve.isLoading} /><AmountField id={`admin-deposit-${asset}-note`} label="Note (optional)" numeric={false} value={note} onChange={setNote} disabled={deposit.isLoading || approve.isLoading} /></div> : <PermissionNotice>Only the bank contract owner may make admin deposits.</PermissionNotice>}
    {needsApproval && <p className="text-xs text-muted-foreground">First confirm a MAFIA allowance transaction, then submit the deposit.</p>}
    <TransactionErrorText error={approve.error ?? deposit.error} />{readError && <p role="alert" className="text-sm text-destructive">{readError}</p>}
    <TransactionDialogFooter onCancel={() => onOpenChange(false)} isLoading={approve.isLoading || deposit.isLoading} confirm={{ label: needsApproval ? "Approve MAFIA" : "Deposit", icon: ArrowDownToLine, onClick: () => void submit(), disabled: !bank.isBankAdmin || wei === null }} />
  </FamilyBankPanelShell>;
}
