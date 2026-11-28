import { MapClient } from "@/components/MapClient";
import { upcomingEvents } from "@/lib/data";
import { getCity } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mapa" };

export default async function MapaPage({ searchParams }: { searchParams: Promise<{ evento?: string }> }) {
  const { city, state } = await getCity();
  const { evento } = await searchParams;
  const events = (await upcomingEvents({ city, state })).filter((e) => e.status === "published");
  return <MapClient events={events} city={city} focusSlug={evento} />;
}
