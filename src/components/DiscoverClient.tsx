"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CATEGORIES } from "@/lib/constants";
import { evTitle, isLive, matchesWhen, placeName, sortByStart, type When } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { CityPicker } from "./CityPicker";
import { EventGrid } from "./EventCard";
import { CategoryChip, Icon, LangToggle, PulseDot, Wordmark } from "./ui";

const WHENS: When[] = ["today", "tomorrow", "weekend", "week"];

export function DiscoverClient({ events, city, state, cities }: { events: EventRow[]; city: string; state: string; cities: { city: string; state: string }[] }) {
  const { t, lang, now } = useApp();
  const [when, setWhen] = useState<When>("today");
  const [cats, setCats] = useState<string[]>([]);
  const [freeOnly, setFreeOnly] = useState(false);

  const live = useMemo(() => events.filter((e) => e.status === "published" && isLive(e, now)), [events, now]);
  const list = useMemo(
    () =>
      sortByStart(
        events.filter(
          (e) => matchesWhen(e, when, now) && (!cats.length || cats.includes(e.category)) && (!freeOnly || e.price_kind !== "paid"),
        ),
        now,
      ),
    [events, when, cats, freeOnly, now],
  );

  const toggleCat = (c: string) => setCats((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]));

  return (
    <div className="mx-auto max-w-6xl">
      <div className="px-4 lg:px-6 pt-4 lg:pt-10">
        <div className="flex items-center justify-between lg:hidden">
          <Wordmark className="text-[30px]" />
          <div className="flex items-center gap-2">
            <LangToggle />
            <Link href="/busca" className="w-10 h-10 grid place-items-center rounded-full bg-chip" aria-label={t.search}>
              <Icon name="search" />
            </Link>
          </div>
        </div>
        <div className="mt-5 lg:mt-0">
          <CityPicker city={city} state={state} cities={cities} />
        </div>
        <h1 className="font-display font-extrabold text-[40px] lg:text-[64px] leading-[0.95] tracking-[-0.035em] mt-1">
          {t.todayIn}
          <br className="lg:hidden" /> {city}
        </h1>
        <p className="hidden lg:block text-[19px] text-muted mt-3">{t.tagline}</p>
      </div>

      {live.length > 0 && (
        <section className="mt-6" aria-labelledby="now-h">
          <h2 id="now-h" className="px-4 lg:px-6 flex items-center gap-2.5 font-display font-bold text-[16px] tracking-[.06em] uppercase">
            <PulseDot />
            {t.happeningNow}
          </h2>
          <div className="mt-3 flex gap-3 overflow-x-auto no-scrollbar px-4 lg:px-6 snap-x">
            {live.map((e) => (
              <Link
                key={e.id}
                href={`/evento/${e.slug}`}
                className="snap-start shrink-0 w-[250px] min-h-[128px] rounded-[20px] bg-tinta text-paper p-4 flex flex-col dark:border dark:border-line"
              >
                <span className="text-[13px] opacity-75">{e.daily_until ? t.openNow : t.startedRecently}</span>
                <b className="font-display text-[19px] leading-tight mt-2">{evTitle(e, lang)}</b>
                <span className="text-[14px] opacity-75 mt-auto pt-2 truncate">{placeName(e)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 sticky top-0 lg:top-16 z-20 bg-bg/95 backdrop-blur border-b border-line pb-3">
        <div className="flex gap-1 overflow-x-auto no-scrollbar px-4 lg:px-6 pt-2" role="tablist">
          {WHENS.map((w) => (
            <button
              key={w}
              role="tab"
              aria-selected={when === w}
              onClick={() => setWhen(w)}
              className={`shrink-0 rounded-full px-4 py-2 font-display font-bold text-[15px] ${when === w ? "bg-brandred text-paper" : "text-muted hover:text-ink"}`}
            >
              {t.when[w]}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 lg:px-6 mt-2.5">
          <button
            type="button"
            onClick={() => setFreeOnly((v) => !v)}
            aria-pressed={freeOnly}
            className={`shrink-0 rounded-full font-bold text-[15px] px-3.5 py-2 border ${freeOnly ? "bg-ink text-bg border-ink" : "border-line"}`}
          >
            {t.freeOnly}
          </button>
          {CATEGORIES.map((c) => (
            <CategoryChip key={c.id} cat={c.id} active={cats.includes(c.id)} onClick={() => toggleCat(c.id)} />
          ))}
        </div>
      </div>

      <section className="px-4 lg:px-6 mt-5" aria-live="polite">
        <div className="flex items-baseline justify-between mb-3">
          <h2 className="font-display font-bold text-[24px]">{t.when[when]}</h2>
          <span className="text-[15px] text-muted">{t.results(list.length)}</span>
        </div>
        {list.length ? (
          <EventGrid events={list} />
        ) : (
          <div className="rounded-[20px] border border-dashed border-line p-8 text-center text-muted">
            <p>{events.length ? t.nothing : t.nothingCity}</p>
            {events.length ? (
              <button className="mt-4 rounded-full bg-ink text-bg font-bold px-5 py-2.5" onClick={() => (setWhen("week"), setCats([]), setFreeOnly(false))}>
                {t.when.week}
              </button>
            ) : (
              <Link href="/publicar" className="inline-block mt-4 rounded-full bg-brandred text-paper font-bold px-5 py-2.5">
                {t.publishEvent}
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
