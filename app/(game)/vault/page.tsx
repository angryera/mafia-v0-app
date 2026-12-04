import { PageWrapper } from "@/components/page-wrapper";
import { VaultCards } from "@/features/vault/components/vault-cards";

export const metadata = { title: "The Vault" };

export default function VaultPage() {
  return <PageWrapper hideHeader><VaultCards /></PageWrapper>;
}
