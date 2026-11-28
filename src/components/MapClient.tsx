"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DEFAULT_CITY } from "@/lib/constants";
import { isLive, matchesWhen, sortByStart, type When } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { EventRowCard } from "./EventCard";
import { Icon, LangToggle, PulseDot } from "./ui";

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 bg-chip animate-pulse" />,
});

export type Place = { key: string; name: string; slug?: string; lat: number; lng: number; events: EventRow[]; live: boolean; cat: string };

const WHENS: When[] = ["today", "tomorrow", "weekend", "week"];

export function MapClient({ events, city, focusSlug }: { events: EventRow[]; city: string; focusSlug?: string }) {
  const { t, now } = useApp();
  const focusEv = focusSlug ? events.find((e) => e.slug === focusSlug) : undefined;
  const [when, setWhen] = useState<When>(focusEv ? "all" : "today");
  const [sel, setSel] = useState<string | null>(focusEv ? focusEv.venue_id || `p:${focusEv.id}` : null);

  const places = useMemo(() => {
    const m = new Map<string, Place>();
    for (const e of events) {
      if (!matchesWhen(e, when, now)) continue;
      const lat = e.venue?.lat ?? e.lat, lng = e.venue?.lng ?? e.lng;
      if (lat == null || lng == null) continue;
      const key = e.venue_id || `p:${e.id}`;
      const p = m.get(key) || { key, name: e.venue?.name || e.place_name || "", slug: e.venue?.slug, lat, lng, events: [], live: false, cat: e.category };
      p.events.push(e);
      if (isLive(e, now)) p.live = true;
      m.set(key, p);
    }
    for (const p of m.values()) p.events = sortByStart(p.events, now);
    return [...m.values()];
  }, [events, when, now]);

  const selected = places.find((p) => p.key === sel) || null;
  const center: [number, number] = places.length
    ? [places.reduce((s, p) => s + p.lat, 0) / places.length, places.reduce((s, p) => s + p.lng, 0) / places.length]
    : [DEFAULT_CITY.lat, DEFAULT_CITY.lng];

  return (
    <div className="relative h-[calc(100dvh-68px)] lg:h-[calc(100dvh-64px)]">
      <div className="absolute inset-0 z-0">
        <LeafletMap places={places} center={center} focus={selected ? [selected.lat, selected.lng] : null} selected={sel} onSelect={setSel} />
      </div>

      {/* Topo */}
      <div className="absolute top-0 inset-x-0 z-[500] p-3 pointer-events-none">
        <div className="mx-auto max-w-3xl pointer-events-auto rounded-[20px] bg-bg/95 backdrop-blur border border-line shadow-lg p-2.5">
          <div className="flex items-center gap-2 px-1">
            <h1 className="font-display font-extrabold text-[24px] tracking-[-0.02em] flex-1">
              {t.mapTitle} <span className="text-muted font-bold text-[16px]">· {city}</span>
            </h1>
            <span className="hidden sm:inline-flex items-center gap-2 text-[13px] text-muted">
              <PulseDot /> {t.legendNow}
            </span>
            <div className="lg:hidden">
              <LangToggle />
            </div>
          </div>
          <div className="flex gap-1 overflow-x-auto no-scrollbar mt-1.5">
            {WHENS.map((w) => (
              <button
                key={w}
                onClick={() => (setWhen(w), setSel(null))}
                aria-pressed={when === w}
                className={`shrink-0 rounded-full px-3.5 py-1.5 font-bold text-[14px] ${when === w ? "bg-ink text-bg" : "text-muted hover:text-ink"}`}
              >
                {t.when[w]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Painel do lugar escolhido */}
      <div className="absolute bottom-3 inset-x-0 z-[500] px-3 pointer-events-none">
        <div className="mx-auto max-w-xl pointer-events-auto">
          {selected ? (
            <div className="sheet-in rounded-[22px] bg-bg border border-line shadow-xl p-3 max-h-[46dvh] overflow-y-auto">
              <div className="flex items-start gap-2 px-1 pb-2">
                <div className="flex-1 min-w-0">
                  <b className="font-display text-[20px] leading-tight block">{selected.name}</b>
                  {selected.slug && (
                    <Link href={`/espaco/${selected.slug}`} className="text-[14px] font-bold text-redtext underline underline-offset-2">
                      {t.venueEvents} →
                    </Link>
                  )}
                </div>
                <button onClick={() => setSel(null)} className="w-9 h-9 grid place-items-center rounded-full bg-chip" aria-label="Fechar">
                  <Icon name="close" className="w-4 h-4" />
                </button>
              </div>
              <div className="grid gap-2">
                {selected.events.map((e) => (
                  <EventRowCard key={e.id} ev={e} />
                ))}
              </div>
            </div>
          ) : (
            <p className="mx-auto w-fit rounded-full bg-bg/95 border border-line px-4 py-2 text-[14px] text-muted shadow">
              {places.length ? t.tapPin : t.nothing}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
