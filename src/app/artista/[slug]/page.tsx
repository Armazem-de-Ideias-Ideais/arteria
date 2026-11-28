import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfilePage } from "@/components/ProfilePage";
import { getArtist } from "@/lib/data";
import { getLang } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [r, lang] = await Promise.all([getArtist(slug), getLang()]);
  if (!r) return {};
  return { title: r.artist.name, description: ((lang === "en" && r.artist.bio_en) || r.artist.bio || r.artist.kind).slice(0, 200) };
}

export default async function ArtistPage({ params }: Props) {
  const { slug } = await params;
  const r = await getArtist(slug);
  if (!r) notFound();
  const a = r.artist;
  return (
    <ProfilePage
      type="artist"
      id={a.id}
      ownerId={a.owner_id}
      name={a.name}
      kind={a.kind}
      kindEn={a.kind_en}
      bio={a.bio}
      bioEn={a.bio_en}
      city={a.city}
      state={a.state}
      cats={a.categories}
      avatar={a.avatar_url}
      instagram={a.instagram}
      followers={a.followers_count}
      events={r.events}
    />
  );
}
