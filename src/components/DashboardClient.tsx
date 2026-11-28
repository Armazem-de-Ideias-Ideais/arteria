"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { evTitle, fmtDay, fmtTime, isOver, priceLabel, placeName, tzParts } from "@/lib/format";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Cover, Icon } from "./ui";

export function DashboardClient({ name, role, events, days }: { name: string; role: string; events: EventRow[]; days: { day: string; views: number }[] }) {
  const { t, lang, now, showToast } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const upcoming = events.filter((e) => !isOver(e, now)).sort((a, b) => +new Date(a.starts_at) - +new Date(b.starts_at));
  const past = events.filter((e) => isOver(e, now));
  const total7 = days.reduce((s, d) => s + d.views, 0);
  const saves = events.reduce((s, e) => s + e.saves_count, 0);
  const going = upcoming.reduce((s, e) => s + e.going_count, 0);
  const max = Math.max(1, ...days.map((d) => d.views));

  const setStatus = async (e: EventRow, status: "published" | "canceled") => {
    setBusy(e.id);
    const { error } = await supabaseBrowser().from("events").update({ status }).eq("id", e.id);
    setBusy(null);
    if (error) showToast(t.genericError);
    router.refresh();
  };
  const del = async (e: EventRow) => {
    if (!confirm(t.dash.confirmDel)) return;
    setBusy(e.id);
    const { error } = await supabaseBrowser().from("events").delete().eq("id", e.id);
    setBusy(null);
    if (error) showToast(t.genericError);
    router.refresh();
  };

  const Item = ({ e }: { e: EventRow }) => (
    <div className="rounded-2xl border border-line bg-surface p-3">
      <Link href={`/evento/${e.slug}`} className="flex gap-3">
        <Cover id={e.id} cat={e.category} photo={e.cover_url} date={new Date(e.starts_at)} size="sm" className="w-[80px] h-[68px] shrink-0 rounded-xl" />
        <div className="min-w-0">
          <span className="text-[13px] text-muted">
            {fmtDay(new Date(e.starts_at), lang, now)} · {fmtTime(new Date(e.starts_at), lang)}
            {e.status === "canceled" && <b className="text-redtext"> · {t.canceled}</b>}
          </span>
          <b className="block font-display text-[17px] leading-tight truncate">{evTitle(e, lang)}</b>
          <span className="text-[14px] text-muted truncate block">
            {placeName(e)} · {priceLabel(e, lang)}
          </span>
        </div>
      </Link>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
        <span>
          <b>{e.views.toLocaleString("pt-BR")}</b> <span className="text-muted">{t.dash.views.toLowerCase()}</span>
        </span>
        <span>
          <b>{e.saves_count}</b> <span className="text-muted">{t.dash.saves.toLowerCase()}</span>
        </span>
        <span>
          <b>{e.going_count}</b> <span className="text-muted">{t.dash.going.toLowerCase()}</span>
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-2 text-[14px] font-bold">
        <Link href={`/publicar?editar=${e.id}`} className="rounded-full bg-chip px-3 py-1.5 inline-flex items-center gap-1.5">
          <Icon name="edit" className="w-3.5 h-3.5" /> {t.dash.edit}
        </Link>
        {e.status === "canceled" ? (
          <button disabled={busy === e.id} onClick={() => setStatus(e, "published")} className="rounded-full bg-chip px-3 py-1.5">
            {t.dash.reactivate}
          </button>
        ) : (
          !isOver(e, now) && (
            <button disabled={busy === e.id} onClick={() => setStatus(e, "canceled")} className="rounded-full bg-chip px-3 py-1.5">
              {t.dash.cancel}
            </button>
          )
        )}
        <button disabled={busy === e.id} onClick={() => del(e)} className="rounded-full px-3 py-1.5 text-redtext">
          {t.dash.del}
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 lg:pt-10">
      <p className="text-muted">{role === "artist" ? (lang === "pt" ? "Artista" : "Artist") : lang === "pt" ? "Espaço" : "Venue"}</p>
      <h1 className="font-display font-extrabold text-[34px] leading-tight tracking-[-0.03em]">{t.dash.hello(name)}</h1>

      <div className="mt-4 rounded-[22px] bg-tinta text-paper p-5">
        <div className="flex justify-between items-baseline">
          <b className="font-display text-[17px]">{t.dash.last7}</b>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          {[
            [total7, t.dash.views],
            [saves, t.dash.saves],
            [going, t.dash.going],
          ].map(([n, l]) => (
            <div key={l as string}>
              <b className="font-display text-[30px] leading-none block">{Number(n).toLocaleString("pt-BR")}</b>
              <span className="text-[13px] opacity-75">{l}</span>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-end gap-2 h-24" aria-label={`${t.dash.views}: ${days.map((d) => d.views).join(", ")}`}>
          {days.map((d, i) => {
            const dt = new Date(d.day + "T12:00:00-03:00");
            return (
              <div key={d.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                <div className={`w-full rounded-md ${i === days.length - 1 ? "bg-brandred" : "bg-paper/25"}`} style={{ height: `${Math.max(4, (d.views / max) * 100)}%` }} title={`${d.views}`} />
                <span className="text-[11px] opacity-60 uppercase">{t.days[tzParts(dt).dow].slice(0, 1)}</span>
              </div>
            );
          })}
        </div>
      </div>

      <Link href="/publicar" className="mt-4 flex items-center justify-center gap-2 rounded-full bg-brandred text-paper font-bold h-12">
        <Icon name="plus" className="w-4 h-4" strokeWidth={3} /> {t.dash.newEvent}
      </Link>
      <p className="mt-3 text-[14px] text-muted text-center">{t.dash.tip}</p>

      <h2 className="mt-8 mb-3 font-display font-bold text-[22px]">{t.myEvents}</h2>
      {upcoming.length ? (
        <div className="grid gap-3">
          {upcoming.map((e) => (
            <Item key={e.id} e={e} />
          ))}
        </div>
      ) : (
        <p className="text-muted">{t.dash.empty}</p>
      )}
      {past.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 font-display font-bold text-[18px] text-muted">{t.dash.past}</h2>
          <div className="grid gap-3 opacity-75">
            {past.map((e) => (
              <Item key={e.id} e={e} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
