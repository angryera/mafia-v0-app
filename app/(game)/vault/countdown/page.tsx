import Link from "next/link";
import { PageWrapper } from "@/components/page-wrapper";
import { VaultStandings } from "@/features/vault/components/vault-standings";

export const metadata = { title: "Vault payout schedule" };

export default function VaultPayoutSchedulePage() {
  return (
    <PageWrapper hideHeader>
      <div className="max-w-4xl">
        <h1 className="text-2xl font-bold text-foreground">Vault payout schedule</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          BNB and PLS share a 30-day payout schedule. Track the next payout and current family standings here.
        </p>
        <VaultStandings showClock />
        <Link href="/vault" className="mt-5 inline-block text-sm text-primary underline">
          Back to the Vault
        </Link>
      </div>
    </PageWrapper>
  );
}
