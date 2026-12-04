import Link from "next/link";
import { PageWrapper } from "@/components/page-wrapper";

export const metadata = { title: "Vault payout schedule" };

export default function VaultPayoutSchedulePage() {
  return (
    <PageWrapper hideHeader>
      <div className="max-w-4xl">
        <h1 className="text-2xl font-bold text-foreground">Vault payout schedule</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          On-chain reads expose vault balances, but no next payout timestamp or cycle.
          An exact payout date cannot be reconstructed from the available contracts.
          You can inspect transactions through the explorer links on the Vault page.
        </p>
        <Link href="/vault" className="mt-5 inline-block text-sm text-primary underline">
          Back to the Vault
        </Link>
      </div>
    </PageWrapper>
  );
}
