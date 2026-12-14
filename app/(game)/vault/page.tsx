import { PageWrapper } from "@/components/page-wrapper";
import { VaultCards } from "@/features/vault/components/vault-cards";
import { VaultStandings } from "@/features/vault/components/vault-standings";

export const metadata = { title: "The Vault" };

export default function VaultPage() {
  return <PageWrapper hideHeader><VaultCards /><VaultStandings /></PageWrapper>;
}
