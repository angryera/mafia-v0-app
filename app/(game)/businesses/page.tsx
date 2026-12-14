import { PageWrapper } from "@/components/page-wrapper";
import { BusinessComparison } from "@/features/business/components/business-comparison";

export const metadata = { title: "Business comparison" };

export default function BusinessesPage() {
  return <PageWrapper hideHeader fullWidth><BusinessComparison /></PageWrapper>;
}
