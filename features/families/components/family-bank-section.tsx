"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FamilyBankLogsDialog } from "@/features/families/components/family-bank-logs-dialog";
import {
  FamilyCashDepositDialog,
  FamilyCashWithdrawDialog,
} from "@/features/families/components/family-cash-dialogs";
import {
  FamilyNativeSwapDialog,
  FamilyNativeWithdrawDialog,
} from "@/features/families/components/family-native-dialogs";
import { FamilyAdminDepositDialog, FamilyMafiaWithdrawDialog } from "@/features/families/components/family-mafia-dialogs";
import { FamilyPromotionRewardsDialog } from "@/features/families/components/family-promotion-rewards-dialog";
import type { FamilyBankDialogProps } from "@/features/families/components/family-bank-dialog-types";
import { useFamilyBank } from "@/features/families/hooks/use-family-bank";
import type { FamilyMembership } from "@/features/families/hooks/use-family-membership";
import { formatCashAmount, formatNativeAmount } from "@/features/families/lib/family-bank";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Coins,
  Gift,
  Landmark,
  ScrollText,
  Send,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

type BankDialog =
  | "deposit"
  | "withdraw"
  | "withdrawNative"
  | "swapNative"
  | "withdrawMafia"
  | "adminDepositNative"
  | "adminDepositMafia"
  | "promotionRewards"
  | "logs";

interface FamilyBankSectionProps {
  familyId: number;
  membership: FamilyMembership;
  nativeSymbol: string;
  rosterNameByAddr: Readonly<Record<string, string>>;
  /** Called after any confirmed bank transaction. */
  onBankChanged: () => void;
}

export function FamilyBankSection({
  familyId,
  membership,
  nativeSymbol,
  rosterNameByAddr,
  onBankChanged,
}: FamilyBankSectionProps) {
  const bank = useFamilyBank(familyId);
  const [bankPopupOpen, setBankPopupOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<BankDialog>("deposit");

  if (!bank.bankConfigured) return null;

  const { isConnected, isFamilyMember, canWithdrawFromBank } = membership;
  const nativeEmpty = bank.nativeBalanceWei === undefined || bank.nativeBalanceWei === BigInt(0);
  const mafiaEmpty = bank.mafiaBalanceWei === undefined || bank.mafiaBalanceWei === 0n;
  const actions: { id: BankDialog; label: string; description: string; icon: LucideIcon; disabled?: boolean }[] = [
    ...(isConnected && isFamilyMember ? [
      { id: "deposit" as const, label: "Deposit cash", description: "Move in-game cash into the family treasury.", icon: ArrowDownToLine },
      { id: "swapNative" as const, label: `Swap ${nativeSymbol} to cash`, description: "Convert native treasury funds to family cash.", icon: ArrowLeftRight, disabled: nativeEmpty },
    ] : []),
    ...(isConnected && canWithdrawFromBank ? [
      { id: "withdraw" as const, label: "Withdraw cash", description: "Withdraw family cash to your account.", icon: ArrowUpFromLine },
      { id: "withdrawNative" as const, label: `Withdraw ${nativeSymbol}`, description: "Withdraw native funds or convert them to MAFIA.", icon: Send },
      { id: "withdrawMafia" as const, label: "Withdraw MAFIA", description: "Send MAFIA held by the family treasury.", icon: ArrowUpFromLine, disabled: mafiaEmpty },
    ] : []),
    ...(isConnected && bank.isBankAdmin ? [
      { id: "adminDepositNative" as const, label: `Admin deposit ${nativeSymbol}`, description: "Fund the native family treasury.", icon: ArrowDownToLine },
      { id: "adminDepositMafia" as const, label: "Admin deposit MAFIA", description: "Fund the MAFIA family treasury.", icon: ArrowDownToLine },
    ] : []),
    { id: "promotionRewards", label: "Promotion rewards", description: "Review family rewards for rank promotions.", icon: Gift },
    { id: "logs", label: "Transaction log", description: "Review family treasury activity.", icon: ScrollText },
  ];
  const activeAction = actions.find((action) => action.id === selectedAction) ?? actions[0];

  const panelProps = (onCompleted: () => void): FamilyBankDialogProps => ({
    open: bankPopupOpen,
    onOpenChange: setBankPopupOpen,
    embedded: true,
    familyId,
    bank,
    membership,
    nativeSymbol,
    onCompleted,
  });

  const handleBalancesChanged = () => {
    void bank.refetchBalances();
    onBankChanged();
  };

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Family treasury</p><h2 className="text-lg font-bold">Family bank</h2></div>
        <Button onClick={() => { setSelectedAction(actions[0].id); setBankPopupOpen(true); }}>Manage family bank</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <TreasuryCard
          icon={Landmark}
          iconClassName="bg-primary/10 text-primary"
          label="Family cash treasury"
          amount={formatCashAmount(bank.balanceWei)}
          unit="cash"
        />

        <TreasuryCard
          icon={Coins}
          iconClassName="bg-amber-500/10 text-amber-500"
          label="Family native treasury"
          amount={formatNativeAmount(bank.nativeBalanceWei)}
          unit={nativeSymbol}
        />
        <TreasuryCard
          icon={Coins}
          iconClassName="bg-purple-500/10 text-purple-400"
          label="Family MAFIA treasury"
          amount={formatNativeAmount(bank.mafiaBalanceWei)}
          unit="MAFIA"
        />
      </div>

      <Dialog open={bankPopupOpen} onOpenChange={setBankPopupOpen}>
        <DialogContent className="max-h-[min(90dvh,800px)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Family treasury</p>
            <DialogTitle className="text-2xl">Family bank</DialogTitle>
            <DialogDescription>Choose a bank action. Available actions depend on your family role.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Cash", value: formatCashAmount(bank.balanceWei), unit: "cash" },
              { label: nativeSymbol, value: formatNativeAmount(bank.nativeBalanceWei), unit: nativeSymbol },
              { label: "MAFIA", value: formatNativeAmount(bank.mafiaBalanceWei), unit: "MAFIA" },
            ].map((balance) => <div key={balance.label} className="min-w-0 rounded-lg border border-border bg-muted/30 p-3"><p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{balance.label}</p><p className="mt-2 break-all font-mono text-sm font-bold sm:text-base">{balance.value}</p><p className="text-[10px] text-muted-foreground">{balance.unit}</p></div>)}
          </div>
          {!isConnected && <p className="text-xs text-muted-foreground">Connect your wallet to deposit or withdraw.</p>}
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Bank actions</p>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Family bank actions">
            {actions.map((action) => <button key={action.id} id={`bank-tab-${action.id}`} type="button" role="tab" aria-controls="family-bank-panel" aria-selected={activeAction.id === action.id} onClick={() => setSelectedAction(action.id)} className={`rounded-lg border px-3 py-2 text-xs font-semibold ${activeAction.id === action.id ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"}`}>{action.label}</button>)}
          </div>
          <div id="family-bank-panel" role="tabpanel" aria-labelledby={`bank-tab-${activeAction.id}`} className="space-y-4 rounded-lg border border-border bg-muted/20 p-4">
            <div className="flex items-start gap-3"><activeAction.icon className="mt-0.5 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{activeAction.description}</p></div>
            {activeAction.disabled ? <p className="text-sm text-muted-foreground">No funds are available for this action.</p> : (
              <>
                {activeAction.id === "deposit" && <FamilyCashDepositDialog {...panelProps(handleBalancesChanged)} />}
                {activeAction.id === "withdraw" && <FamilyCashWithdrawDialog {...panelProps(handleBalancesChanged)} />}
                {activeAction.id === "withdrawNative" && <FamilyNativeWithdrawDialog {...panelProps(handleBalancesChanged)} />}
                {activeAction.id === "swapNative" && <FamilyNativeSwapDialog {...panelProps(handleBalancesChanged)} />}
                {activeAction.id === "withdrawMafia" && <FamilyMafiaWithdrawDialog {...panelProps(handleBalancesChanged)} />}
                {activeAction.id === "adminDepositNative" && <FamilyAdminDepositDialog {...panelProps(handleBalancesChanged)} asset="native" />}
                {activeAction.id === "adminDepositMafia" && <FamilyAdminDepositDialog {...panelProps(handleBalancesChanged)} asset="mafia" />}
                {activeAction.id === "promotionRewards" && <FamilyPromotionRewardsDialog {...panelProps(() => void bank.refetchRewards())} />}
                {activeAction.id === "logs" && <FamilyBankLogsDialog open={bankPopupOpen} onOpenChange={setBankPopupOpen} embedded familyId={familyId} nativeSymbol={nativeSymbol} rosterNameByAddr={rosterNameByAddr} />}
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function TreasuryCard({
  icon: Icon,
  iconClassName,
  label,
  amount,
  unit,
}: {
  icon: LucideIcon;
  iconClassName: string;
  label: string;
  amount: string;
  unit: string;
}) {
  return (
    <Card className="border-border/50 bg-card/50 backdrop-blur">
      <CardContent className="flex flex-col gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconClassName}`}>
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-foreground">
              {amount}
              <span className="ml-1.5 text-sm font-normal text-muted-foreground">{unit}</span>
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
