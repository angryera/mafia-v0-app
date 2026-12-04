import { PageWrapper } from "@/components/page-wrapper";
import { FtsTransferPage } from "@/features/fts/components/fts-transfer-page";

export const metadata = { title: "Transfer founder shares" };

export default function FounderShareTransferPage() {
  return <PageWrapper hideHeader><FtsTransferPage /></PageWrapper>;
}
