import { SearchClient } from "@/components/SearchClient";
import { listArtists, listVenues, upcomingEvents } from "@/lib/data";
import { getCity } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Busca" };

export default async function BuscaPage({ searchParams }: { searchParams: Promise<{ q?: string; cat?: string }> }) {
  const { city, state } = await getCity();
  const sp = await searchParams;
  const [events, artists, venues] = await Promise.all([upcomingEvents({ city, state }), listArtists(), listVenues({ city })]);
  return (
    <SearchClient
      events={events.filter((e) => e.status === "published")}
      artists={artists.map((a) => ({ slug: a.slug, name: a.name, kind: a.kind, kind_en: a.kind_en, city: a.city, avatar_url: a.avatar_url, cat: a.categories[0] }))}
      venues={venues.map((v) => ({ slug: v.slug, name: v.name, kind: v.kind, kind_en: v.kind_en, neighborhood: v.neighborhood }))}
      initialQ={sp.q || ""}
      initialCat={sp.cat || ""}
    />
  );
}
