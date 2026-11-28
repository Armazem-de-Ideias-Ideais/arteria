"use client";

import Link from "next/link";
import { displayStart, evTitle, fmtDay, fmtTime, isLive, placeName, priceLabel } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { CategoryChip, Cover, Icon, PulseDot } from "./ui";

export function GoingButton({ ev, big = false }: { ev: EventRow; big?: boolean }) {
  const { t, going, toggleGoing } = useApp();
  const on = going.has(ev.id);
  return (
    <button
      type="button"
      onClick={() => toggleGoing(ev.id)}
      aria-pressed={on}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-bold transition ${
        big ? "flex-1 h-12 text-[17px]" : "h-10 px-4 text-[15px]"
      } ${on ? "bg-ink text-bg" : "bg-brandred text-paper hover:brightness-110"}`}
    >
      {on && <Icon name="check" className="w-4 h-4" strokeWidth={3} />}
      {on ? t.goingDone : t.going}
    </button>
  );
}

export function SaveButton({ ev, big = false }: { ev: EventRow; big?: boolean }) {
  const { t, saved, toggleSaved } = useApp();
  const on = saved.has(ev.id);
  return (
    <button
      type="button"
      onClick={() => toggleSaved(ev.id)}
      aria-pressed={on}
      aria-label={on ? t.saved : t.save}
      title={on ? t.saved : t.save}
      className={`grid place-items-center rounded-full border border-line ${big ? "w-12 h-12" : "w-10 h-10"} ${on ? "bg-ink text-bg border-ink" : "bg-surface"}`}
    >
      <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 4h12v16l-6-4-6 4z" />
      </svg>
    </button>
  );
}

export function EventCard({ ev }: { ev: EventRow }) {
  const { lang, t, now } = useApp();
  const live = isLive(ev, now);
  const start = displayStart(ev, now);
  return (
    <article className="rounded-[20px] bg-surface border border-line overflow-hidden flex flex-col">
      <Link href={`/evento/${ev.slug}`} className="block" aria-label={evTitle(ev, lang)}>
        <div className="relative">
          <Cover id={ev.id} cat={ev.category} photo={ev.cover_url} date={start} className="aspect-[16/9]" />
          {live && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-paper text-tinta text-[13px] font-bold px-2.5 py-1">
              <PulseDot />
              {t.now}
            </span>
          )}
          {ev.status === "canceled" && (
            <span className="absolute top-3 right-3 rounded-full bg-ink text-bg text-[12px] font-bold px-2.5 py-1 uppercase tracking-wider">{t.canceled}</span>
          )}
        </div>
        <div className="px-4 pt-3 grid gap-1">
          <CategoryChip cat={ev.category} small />
          <h3 className="font-display font-bold text-[21px] leading-tight tracking-[-0.01em] mt-1">{evTitle(ev, lang)}</h3>
          <p className="text-[15px] text-muted">
            {placeName(ev)} · {fmtDay(start, lang, now)}, {fmtTime(start, lang)}
          </p>
        </div>
      </Link>
      <div className="px-4 pb-4 pt-3 mt-auto flex items-center gap-2">
        <span className="font-bold text-[15px] flex-1">{priceLabel(ev, lang)}</span>
        <SaveButton ev={ev} />
        <GoingButton ev={ev} />
      </div>
    </article>
  );
}

export function EventRowCard({ ev }: { ev: EventRow }) {
  const { lang, t, now } = useApp();
  const live = isLive(ev, now);
  const start = displayStart(ev, now);
  return (
    <Link href={`/evento/${ev.slug}`} className="w-full text-left flex gap-3 items-stretch rounded-2xl bg-surface border border-line p-2.5 hover:border-muted">
      <Cover id={ev.id} cat={ev.category} photo={ev.cover_url} date={start} size="sm" className="w-[86px] min-h-[72px] shrink-0 rounded-xl" />
      <div className="min-w-0 py-0.5 grid gap-0.5 content-start">
        <span className="text-[13px] text-muted flex items-center gap-1.5">
          {live && <PulseDot />}
          {live ? t.now : `${fmtDay(start, lang, now)} · ${fmtTime(start, lang)}`}
          {ev.status === "canceled" && <b className="text-redtext">· {t.canceled}</b>}
        </span>
        <span className="font-display font-bold text-[17px] leading-tight tracking-[-0.01em]">{evTitle(ev, lang)}</span>
        <span className="text-[14px] text-muted truncate">
          {placeName(ev)} · {priceLabel(ev, lang)}
        </span>
      </div>
    </Link>
  );
}

export function EventGrid({ events }: { events: EventRow[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((e) => (
        <EventCard key={e.id} ev={e} />
      ))}
    </div>
  );
}
