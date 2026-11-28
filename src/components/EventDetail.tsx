"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ACCESS } from "@/lib/constants";
import { displayStart, evDesc, evTitle, fmtDay, fmtTime, isLive, isOver, mapsLink, placeName, priceLabel } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { EventRowCard, GoingButton, SaveButton } from "./EventCard";
import { Avatar, CategoryChip, Cover, Icon, PulseDot, Section, TopBar } from "./ui";
import { shareOrCopy, downloadIcs } from "@/lib/share";

export function EventDetail({ ev, more }: { ev: EventRow; more: EventRow[] }) {
  const { lang, t, now, going, showToast, userId } = useApp();
  const live = isLive(ev, now);
  const over = isOver(ev, now);
  const start = displayStart(ev, now);
  const end = new Date(start.getTime() + (new Date(ev.ends_at).getTime() - new Date(ev.starts_at).getTime()));
  const title = evTitle(ev, lang);
  const [initiallyGoing] = useState(() => going.has(ev.id));
  const goingN = ev.going_count - (userId && initiallyGoing ? 1 : 0) + (going.has(ev.id) ? 1 : 0);
  const mine = userId && ev.created_by === userId;

  // Conta uma visualização por sessão
  useEffect(() => {
    const k = "arteria:viewed:" + ev.id;
    try {
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {}
    supabaseBrowser().rpc("register_view", { p_event: ev.id }).then(() => {});
  }, [ev.id]);

  const share = async () => {
    const r = await shareOrCopy({ title, text: `${title} · ${fmtDay(start, lang, now)}, ${fmtTime(start, lang)} · ${placeName(ev)}`, url: location.href });
    if (r === "copied") showToast(t.toastLink);
  };

  return (
    <div className="pb-8">
      <TopBar
        title={title}
        right={
          <button onClick={share} className="w-10 h-10 grid place-items-center rounded-full hover:bg-chip" aria-label={t.share}>
            <Icon name="share" />
          </button>
        }
      />
      <div className="mx-auto max-w-5xl lg:px-6 lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:items-start">
        <div className="relative lg:sticky lg:top-24">
          <Cover id={ev.id} cat={ev.category} photo={ev.cover_url} date={start} size="lg" className="aspect-[16/10] lg:rounded-[24px]" />
          {live && (
            <span className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-paper text-tinta text-[14px] font-bold px-3 py-1.5">
              <PulseDot />
              {t.happeningNow}
            </span>
          )}
        </div>

        <div className="px-4 lg:px-0 pt-5 lg:pt-0">
          <div className="flex flex-wrap gap-2 items-center">
            <CategoryChip cat={ev.category} />
            {ev.status === "canceled" && <span className="rounded-full bg-ink text-bg text-[13px] font-bold px-3 py-1.5 uppercase">{t.canceled}</span>}
          </div>
          <h1 className="font-display font-extrabold text-[34px] lg:text-[46px] leading-[1] tracking-[-0.03em] mt-3">{title}</h1>
          {goingN > 0 && <p className="text-muted mt-2">{t.people(goingN)}</p>}

          <div className="mt-5 rounded-[20px] border border-line bg-surface divide-y divide-[var(--line)]">
            <div className="flex gap-3 p-4">
              <Icon name="clock" className="w-5 h-5 mt-0.5 text-muted shrink-0" />
              <div>
                <b>
                  {fmtDay(start, lang, now)}, {fmtTime(start, lang)} – {fmtTime(end, lang)}
                </b>
                {ev.daily_until && (
                  <p className="text-[14px] text-muted">
                    {lang === "pt" ? "Todos os dias até" : "Daily until"} {fmtDay(new Date(ev.daily_until), lang, new Date(0))}
                  </p>
                )}
                {!over && (
                  <button onClick={() => downloadIcs(ev, title)} className="block mt-1 text-[14px] font-bold text-redtext underline underline-offset-2">
                    {t.addCalendar}
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-3 p-4">
              <Icon name="pin" className="w-5 h-5 mt-0.5 text-muted shrink-0" />
              <div className="min-w-0">
                {ev.venue ? (
                  <Link href={`/espaco/${ev.venue.slug}`} className="font-bold underline underline-offset-2">
                    {ev.venue.name}
                  </Link>
                ) : (
                  <b>{ev.place_name}</b>
                )}
                <p className="text-[14px] text-muted">
                  {[ev.venue?.address || ev.place_address, ev.venue?.neighborhood, `${ev.city} - ${ev.state}`].filter(Boolean).join(" · ")}
                </p>
                <div className="flex gap-4 mt-1">
                  <a href={mapsLink(ev)} target="_blank" rel="noopener" className="text-[14px] font-bold text-redtext underline underline-offset-2">
                    {t.directions}
                  </a>
                  {(ev.venue?.lat ?? ev.lat) != null && (
                    <Link href={`/mapa?evento=${ev.slug}`} className="text-[14px] font-bold text-redtext underline underline-offset-2">
                      {t.seeOnMap}
                    </Link>
                  )}
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-4">
              <Icon name="ticket" className="w-5 h-5 mt-0.5 text-muted shrink-0" />
              <div>
                <b>{priceLabel(ev, lang)}</b>
                {ev.ticket_url && (
                  <p className="text-[14px] text-muted">
                    <a href={ev.ticket_url} target="_blank" rel="noopener nofollow" className="font-bold text-redtext underline underline-offset-2">
                      {t.ticket}
                    </a>{" "}
                    · {t.ticketNote}
                  </p>
                )}
              </div>
            </div>
          </div>

          {evDesc(ev, lang) && (
            <Section title={t.about}>
              <p className="text-[17px] whitespace-pre-line">{evDesc(ev, lang)}</p>
            </Section>
          )}

          {ev.artists.length > 0 && (
            <Section title={t.who}>
              <div className="grid gap-2">
                {ev.artists.map((a) => (
                  <Link key={a.id} href={`/artista/${a.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3 hover:border-muted">
                    <Avatar name={a.name} url={a.avatar_url} cat={ev.category} />
                    <div className="min-w-0">
                      <b className="block truncate">{a.name}</b>
                      <span className="text-[14px] text-muted">{(lang === "en" && a.kind_en) || a.kind}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </Section>
          )}

          {ev.access.length > 0 && (
            <Section title={t.accessibility}>
              <div className="flex flex-wrap gap-2">
                {ev.access.map((a) => (
                  <span key={a} className="rounded-full bg-chip px-3 py-1.5 text-[14px] font-bold">
                    {ACCESS[a]?.[lang] || a}
                  </span>
                ))}
              </div>
            </Section>
          )}

          {ev.is_demo && <p className="mt-6 text-[13px] text-muted">{t.demoNote}</p>}

          {mine && (
            <Link href={`/publicar?editar=${ev.id}`} className="mt-6 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 font-bold">
              <Icon name="edit" className="w-4 h-4" />
              {t.dash.edit}
            </Link>
          )}

          {more.length > 0 && (
            <Section title={t.alsoLike}>
              <div className="grid gap-2.5">
                {more.map((e) => (
                  <EventRowCard key={e.id} ev={e} />
                ))}
              </div>
            </Section>
          )}

          {/* Ações */}
          {!over && ev.status === "published" && (
            <div className="hidden lg:flex mt-8 gap-3">
              <SaveButton ev={ev} big />
              <GoingButton ev={ev} big />
            </div>
          )}
        </div>
      </div>

      {!over && ev.status === "published" && (
        <div className="lg:hidden fixed inset-x-0 bottom-[68px] z-30 bg-bg/95 backdrop-blur border-t border-line px-4 py-3" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
          <div className="mx-auto max-w-xl flex gap-3">
            <SaveButton ev={ev} big />
            <GoingButton ev={ev} big />
          </div>
        </div>
      )}
    </div>
  );
}
