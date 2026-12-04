import { PageWrapper } from "@/components/page-wrapper";
import { BookmakerView } from "@/features/bookmaker/components/bookmaker-view";
import { TRAVEL_DESTINATIONS } from "@/lib/constants/const/cities";

export const dynamicParams = false;

export function generateStaticParams() {
  return TRAVEL_DESTINATIONS.map(({ id }) => ({ city: String(id) }));
}

export default async function BookmakerCityPage({
  params,
}: {
  params: Promise<{ city: string }>;
}) {
  const { city } = await params;
  const cityId = Number(city);

  return (
    <PageWrapper fullWidth>
      <BookmakerView cityId={cityId} />
    </PageWrapper>
  );
}
