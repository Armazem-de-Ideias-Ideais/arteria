"use client";

import Link from "next/link";
import { catColor } from "@/lib/constants";
import { sortByStart } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { EventGrid } from "./EventCard";
import { Avatar, CategoryChip, Icon, Section, TopBar } from "./ui";

type Props = {
  type: "artist" | "venue";
  id: string;
  ownerId: string | null;
  name: string;
  kind: string;
  kindEn: string | null;
  bio: string;
  bioEn: string | null;
  city: string;
  state: string;
  cats?: string[];
  avatar?: string | null;
  instagram: string | null;
  followers: number;
  address?: string;
  neighborhood?: string;
  lat?: number | null;
  lng?: number | null;
  realPlace?: boolean;
  events: EventRow[];
};

export function ProfilePage(p: Props) {
  const { t, lang, follows, toggleFollow, userId, now } = useApp();
  const key = `${p.type}:${p.id}` as const;
  const on = follows.has(key);
  const mine = userId && p.ownerId === userId;
  const bio = (lang === "en" && p.bioEn) || p.bio;
  const kind = (lang === "en" && p.kindEn) || p.kind;
  const color = p.cats?.[0] ? catColor(p.cats[0]) : "var(--ink)";
  const ig = p.instagram?.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "");
  const mapHref = p.lat != null && p.lng != null ? `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name}, ${p.address}, ${p.city} - ${p.state}`)}`;

  const followBtn = mine ? (
    <Link href="/perfil/pagina" className="shrink-0 inline-flex items-center gap-2 rounded-full border border-line bg-surface font-bold px-4 py-2.5">
      <Icon name="edit" className="w-4 h-4" /> {t.dash.edit}
    </Link>
  ) : (
    <button
      onClick={() => toggleFollow(p.type, p.id)}
      aria-pressed={on}
      className={`shrink-0 rounded-full font-bold px-5 py-2.5 ${on ? "bg-ink text-bg" : "bg-brandred text-paper"}`}
    >
      {on ? t.following : t.follow}
    </button>
  );
  const followersN = p.followers + (on && !userId ? 1 : 0);

  return (
    <div>
      <TopBar title={p.name} />
      <div className="mx-auto max-w-5xl">
        {p.type === "artist" ? (
          <>
            <div className="h-28 lg:h-40 lg:rounded-b-[24px]" style={{ background: color }} />
            <div className="px-4 lg:px-6 -mt-12">
              <Avatar name={p.name} url={p.avatar} cat={p.cats?.[0]} size={96} className="border-4 border-[var(--bg)]" />
              <div className="flex items-start gap-3 mt-3">
                <div className="flex-1 min-w-0">
                  <h1 className="font-display font-extrabold text-[32px] leading-none tracking-[-0.03em]">{p.name}</h1>
                  <p className="text-muted mt-1">
                    {kind}
                    {kind && " · "}
                    {p.city}
                  </p>
                </div>
                {followBtn}
              </div>
            </div>
          </>
        ) : (
          <div className="px-4 lg:px-6 pt-5">
            <p className="text-muted text-[15px]">
              {kind}
              {p.neighborhood && ` · ${p.neighborhood}`}
            </p>
            <div className="flex items-start gap-3 mt-1">
              <h1 className="flex-1 font-display font-extrabold text-[34px] leading-none tracking-[-0.03em]">{p.name}</h1>
              {followBtn}
            </div>
            {(p.address || p.lat != null) && (
              <a href={mapHref} target="_blank" rel="noopener" className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <Icon name="pin" className="w-5 h-5 text-muted" />
                <div className="flex-1 min-w-0">
                  <b className="block truncate">{p.address || p.name}</b>
                  <span className="text-[14px] text-muted">
                    {[p.neighborhood, `${p.city} - ${p.state}`].filter(Boolean).join(", ")}
                  </span>
                </div>
                <span className="text-[14px] font-bold text-redtext">{t.directions}</span>
              </a>
            )}
            {p.realPlace && <p className="text-[13px] text-muted mt-2">{t.realPlace}</p>}
          </div>
        )}

        <div className="px-4 lg:px-6">
          <div className="flex flex-wrap items-center gap-2 mt-3 text-[14px] text-muted">
            {followersN > 0 && <span>{t.followers(followersN)}</span>}
            {p.cats?.map((c) => <CategoryChip key={c} cat={c} small />)}
            {ig && (
              <a href={`https://instagram.com/${ig}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-bold text-ink">
                <Icon name="instagram" className="w-4 h-4" />@{ig}
              </a>
            )}
          </div>
          {bio && <p className="mt-4 text-[17px] max-w-2xl whitespace-pre-line">{bio}</p>}

          <Section title={p.type === "venue" ? t.venueEvents : t.upcoming}>
            {p.events.length ? <EventGrid events={sortByStart(p.events, now)} /> : <p className="text-muted">{t.noUpcoming}</p>}
          </Section>
        </div>
      </div>
    </div>
  );
}
