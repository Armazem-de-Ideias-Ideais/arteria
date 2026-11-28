import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfilePage } from "@/components/ProfilePage";
import { getVenue } from "@/lib/data";
import { getLang } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [r, lang] = await Promise.all([getVenue(slug), getLang()]);
  if (!r) return {};
  return { title: r.venue.name, description: ((lang === "en" && r.venue.bio_en) || r.venue.bio || r.venue.kind).slice(0, 200) };
}

export default async function VenuePage({ params }: Props) {
  const { slug } = await params;
  const r = await getVenue(slug);
  if (!r) notFound();
  const v = r.venue;
  return (
    <ProfilePage
      type="venue"
      id={v.id}
      ownerId={v.owner_id}
      name={v.name}
      kind={v.kind}
      kindEn={v.kind_en}
      bio={v.bio}
      bioEn={v.bio_en}
      city={v.city}
      state={v.state}
      address={v.address}
      neighborhood={v.neighborhood}
      lat={v.lat}
      lng={v.lng}
      realPlace={v.real_place}
      instagram={v.instagram}
      followers={v.followers_count}
      events={r.events}
    />
  );
}
