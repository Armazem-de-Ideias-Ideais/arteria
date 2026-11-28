import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetail } from "@/components/EventDetail";
import { getEvent, upcomingEvents } from "@/lib/data";
import { evDesc, evTitle, fmtDay, fmtTime, placeName } from "@/lib/format";
import { getLang } from "@/lib/server-utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [ev, lang] = await Promise.all([getEvent(slug), getLang()]);
  if (!ev) return {};
  const s = new Date(ev.starts_at);
  const title = evTitle(ev, lang);
  const description = `${fmtDay(s, lang, new Date(0))}, ${fmtTime(s, lang)} · ${placeName(ev)}. ${evDesc(ev, lang)}`.slice(0, 200);
  return {
    title,
    description,
    openGraph: { title, description, type: "article", images: ev.cover_url ? [ev.cover_url] : undefined },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const ev = await getEvent(slug);
  if (!ev || ev.status === "hidden") notFound();
  const more = (await upcomingEvents({ city: ev.city, state: ev.state, limit: 60 }))
    .filter((e) => e.id !== ev.id && e.status === "published")
    .sort((a, b) => Number(b.category === ev.category) - Number(a.category === ev.category))
    .slice(0, 3);
  return <EventDetail ev={ev} more={more} />;
}
