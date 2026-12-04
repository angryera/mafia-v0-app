"use client";

import { PageWrapper } from "@/components/page-wrapper";
import { ContractInfo } from "@/components/contract-info";
import { CrimeGrid } from "@/components/crime-grid";
import { MafiaTaxPanel } from "@/features/token/components/mafia-tax-panel";

export default function CrimePage() {
  return (
    <PageWrapper sidebar={<div className="space-y-4"><ContractInfo /><MafiaTaxPanel /></div>}>
      <CrimeGrid />
    </PageWrapper>
  );
}
