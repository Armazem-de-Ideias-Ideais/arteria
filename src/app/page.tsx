import { DiscoverClient } from "@/components/DiscoverClient";
import { knownCities, upcomingEvents } from "@/lib/data";
import { getCity } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { city, state } = await getCity();
  const [events, cities] = await Promise.all([upcomingEvents({ city, state }), knownCities()]);
  return <DiscoverClient events={events} city={city} state={state} cities={cities} />;
}
