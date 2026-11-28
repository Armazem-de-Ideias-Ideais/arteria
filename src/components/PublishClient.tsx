"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ACCESS, CATEGORIES, DEFAULT_CITY } from "@/lib/constants";
import { dayKey, fromLocal, timeKey } from "@/lib/format";
import { shareOrCopy } from "@/lib/share";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { EventRow } from "@/lib/types";
import { geocode, uploadImage } from "@/lib/upload";
import { useApp } from "./AppProvider";
import { EventCard } from "./EventCard";
import { Button, CategoryChip, Field, Icon, inputCls, TopBar } from "./ui";

const LocationPicker = dynamic(() => import("./LocationPicker"), { ssr: false, loading: () => <div className="h-56 rounded-2xl bg-chip animate-pulse" /> });

type V = { id: string; name: string; neighborhood: string; address: string; city: string; state: string; lat: number | null; lng: number | null };
type A = { id: string; name: string; kind: string; city: string };
type Page = { id: string; slug: string; name: string; city: string; state: string; lat: number | null; lng: number | null } | null;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function PublishClient({ userId, role, page, venues, artists, editing }: { userId: string; role: "artist" | "venue"; page: Page; venues: V[]; artists: A[]; editing: EventRow | null }) {
  const { t, lang, showToast } = useApp();
  const router = useRouter();
  const tomorrow = dayKey(new Date(Date.now() + 864e5));
  const e0 = editing;

  const [step, setStep] = useState(0);
  const [f, setF] = useState(() => ({
    title: e0?.title || "",
    category: e0?.category || "",
    description: e0?.description || "",
    cover_url: e0?.cover_url || (null as string | null),
    date: e0 ? dayKey(new Date(e0.starts_at)) : tomorrow,
    start: e0 ? timeKey(new Date(e0.starts_at)) : "20:00",
    end: e0 ? timeKey(new Date(e0.ends_at)) : "22:00",
    dailyUntil: e0?.daily_until ? dayKey(new Date(e0.daily_until)) : "",
    placeMode: (e0 ? (e0.venue_id ? "venue" : "other") : "venue") as "venue" | "other",
    venueId: e0?.venue_id || (role === "venue" && page ? page.id : ""),
    placeName: e0?.place_name || "",
    placeAddress: e0?.place_address || "",
    loc: e0?.lat != null && e0?.lng != null ? { lat: e0.lat, lng: e0.lng } : (null as { lat: number; lng: number } | null),
    priceKind: (e0?.price_kind || "free") as "free" | "paid" | "contrib",
    price: e0?.price ? String(e0.price) : "",
    ticketUrl: e0?.ticket_url || "",
    access: e0?.access || ([] as string[]),
    artistIds: e0 ? e0.artists.map((a) => a.id) : role === "artist" && page ? [page.id] : ([] as string[]),
    title_en: e0?.title_en || "",
    description_en: e0?.description_en || "",
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const [venueQ, setVenueQ] = useState("");
  const [artistQ, setArtistQ] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ slug: string } | null>(null);

  const venue = venues.find((v) => v.id === f.venueId) || null;
  const startsAt = fromLocal(f.date, f.start);
  let endsAt = fromLocal(f.date, f.end || f.start);
  if (endsAt <= startsAt) endsAt = new Date(endsAt.getTime() + 864e5); // termina depois da meia-noite
  const dailyUntil = f.dailyUntil && f.dailyUntil > f.date ? new Date(fromLocal(f.dailyUntil, f.end || f.start).getTime() + (endsAt.getDate() !== startsAt.getDate() ? 864e5 : 0)) : null;

  const validate = (s: number) => {
    if (s === 0 && (f.title.trim().length < 2 || !f.category)) return t.pub.need1;
    if (s === 1) {
      if (!f.date || !f.start) return t.pub.need2;
      if (f.placeMode === "venue" ? !f.venueId : f.placeName.trim().length < 2) return t.pub.need2;
    }
    return "";
  };
  const next = () => {
    const e = validate(step);
    setErr(e);
    if (!e) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0 });
    }
  };

  const preview: EventRow = useMemo(
    () => ({
      id: e0?.id || "preview",
      slug: "",
      created_by: userId,
      title: f.title || t.pub.evTitlePh,
      title_en: f.title_en || null,
      description: f.description,
      description_en: f.description_en || null,
      category: f.category || "musica",
      venue_id: f.placeMode === "venue" ? f.venueId : null,
      place_name: f.placeMode === "other" ? f.placeName : null,
      place_address: f.placeAddress || null,
      lat: f.loc?.lat ?? null,
      lng: f.loc?.lng ?? null,
      city: venue?.city || page?.city || DEFAULT_CITY.city,
      state: venue?.state || page?.state || DEFAULT_CITY.state,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      daily_until: dailyUntil?.toISOString() || null,
      price_kind: f.priceKind,
      price: Number(f.price.replace(",", ".")) || 0,
      ticket_url: f.ticketUrl || null,
      access: f.access,
      cover_url: f.cover_url,
      going_count: 0,
      saves_count: 0,
      views: 0,
      status: "published",
      is_demo: false,
      created_at: new Date().toISOString(),
      venue: f.placeMode === "venue" && venue ? { id: venue.id, slug: "", name: venue.name, neighborhood: venue.neighborhood, address: venue.address, city: venue.city, state: venue.state, lat: venue.lat, lng: venue.lng } : null,
      artists: [],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [f, venue],
  );

  const submit = async () => {
    setBusy(true);
    setErr("");
    const sb = supabaseBrowser();
    const p = preview;
    const ticket = f.ticketUrl.trim();
    const row = {
      title: f.title.trim(),
      title_en: f.title_en.trim() || null,
      description: f.description.trim(),
      description_en: f.description_en.trim() || null,
      category: f.category,
      venue_id: p.venue_id,
      place_name: p.place_name?.trim() || null,
      place_address: f.placeMode === "other" ? f.placeAddress.trim() || null : null,
      lat: f.placeMode === "other" ? p.lat : null,
      lng: f.placeMode === "other" ? p.lng : null,
      city: p.city,
      state: p.state,
      starts_at: p.starts_at,
      ends_at: p.ends_at,
      daily_until: p.daily_until,
      price_kind: f.priceKind,
      price: f.priceKind === "paid" ? p.price : 0,
      ticket_url: ticket ? (/^https?:\/\//.test(ticket) ? ticket : `https://${ticket}`) : null,
      access: f.access,
      cover_url: f.cover_url,
    };
    try {
      let id = e0?.id, slug = e0?.slug;
      if (e0) {
        const { error } = await sb.from("events").update(row).eq("id", e0.id);
        if (error) throw error;
        await sb.from("event_artists").delete().eq("event_id", e0.id);
      } else {
        const { data, error } = await sb.from("events").insert({ ...row, created_by: userId }).select("id,slug").single();
        if (error) throw error;
        id = data.id;
        slug = data.slug;
      }
      if (f.artistIds.length) {
        const { error } = await sb.from("event_artists").insert(f.artistIds.map((artist_id) => ({ event_id: id, artist_id })));
        if (error) throw error;
      }
      setDone({ slug: slug! });
      router.refresh();
    } catch (er) {
      setErr(`${t.genericError} (${(er as Error).message})`);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    const url = `${location.origin}/evento/${done.slug}`;
    return (
      <div className="mx-auto max-w-lg px-4 pt-12 text-center">
        <span className="mx-auto w-16 h-16 rounded-full bg-brandred text-paper grid place-items-center">
          <Icon name="check" className="w-8 h-8" strokeWidth={3} />
        </span>
        <h1 className="font-display font-extrabold text-[32px] tracking-[-0.03em] mt-5">{e0 ? t.edit.saved : t.pub.done}</h1>
        <p className="text-muted mt-2">{t.pub.doneSub}</p>
        <div className="mt-6 text-left">
          <EventCard ev={{ ...preview, slug: done.slug }} />
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <Button onClick={async () => (await shareOrCopy({ title: f.title, text: f.title, url })) === "copied" && showToast(t.toastLink)}>
            <Icon name="share" className="w-4 h-4" /> {t.share}
          </Button>
          <Link href={`/evento/${done.slug}`} className="rounded-full border border-line font-bold px-5 py-3">
            {t.pub.seeEvent}
          </Link>
          <Link href="/painel" className="rounded-full font-bold px-5 py-3 text-muted">
            {t.dashboard}
          </Link>
        </div>
      </div>
    );
  }

  const venuesFiltered = venueQ ? venues.filter((v) => norm(`${v.name} ${v.neighborhood} ${v.address}`).includes(norm(venueQ))) : venues;
  const artistMatches = artistQ.length >= 2 ? artists.filter((a) => !f.artistIds.includes(a.id) && norm(a.name).includes(norm(artistQ))).slice(0, 6) : [];

  return (
    <div>
      <TopBar title={e0 ? t.pub.editTitle : t.pub.title} />
      <div className="mx-auto max-w-xl px-4 pt-3 pb-36">
        <p className="text-[14px] text-muted">
          {t.pub.step(step + 1, 4)} · {t.pub.steps[step]}
        </p>
        <div className="mt-2 grid grid-cols-4 gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={`h-1.5 rounded-full ${i <= step ? "bg-brandred" : "bg-line"}`} />
          ))}
        </div>

        <div className="mt-6 grid gap-5">
          {step === 0 && (
            <>
              <Field label={t.pub.evTitle}>
                <input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder={t.pub.evTitlePh} maxLength={120} autoFocus />
              </Field>
              <Field label={t.pub.category}>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((c) => (
                    <CategoryChip key={c.id} cat={c.id} active={f.category === c.id} onClick={() => set("category", c.id)} />
                  ))}
                </div>
              </Field>
              <Field label={t.pub.desc}>
                <textarea className={`${inputCls} min-h-32`} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder={t.pub.descPh} maxLength={2000} />
              </Field>
              <Field label={t.pub.photo} hint={t.pub.photoHint}>
                {f.cover_url ? (
                  <div className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.cover_url} alt="" className="w-full aspect-[16/9] object-cover rounded-2xl" />
                    <button type="button" onClick={() => set("cover_url", null)} className="absolute top-2 right-2 rounded-full bg-ink text-bg text-[14px] font-bold px-3 py-1.5">
                      {t.pub.photoRemove}
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 h-28 rounded-2xl border-2 border-dashed border-line cursor-pointer font-bold text-muted hover:border-muted">
                    <Icon name="image" />
                    {busy ? t.pub.photoUploading : t.pub.photoAdd}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      disabled={busy}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setBusy(true);
                        setErr("");
                        try {
                          set("cover_url", await uploadImage(file, userId));
                        } catch (er) {
                          setErr(`${t.genericError} (${(er as Error).message})`);
                        }
                        setBusy(false);
                      }}
                    />
                  </label>
                )}
              </Field>
            </>
          )}

          {step === 1 && (
            <>
              <Field label={t.pub.date}>
                <input type="date" className={inputCls} value={f.date} min={dayKey(new Date())} onChange={(e) => set("date", e.target.value)} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.pub.start}>
                  <input type="time" className={inputCls} value={f.start} onChange={(e) => set("start", e.target.value)} />
                </Field>
                <Field label={t.pub.end}>
                  <input type="time" className={inputCls} value={f.end} onChange={(e) => set("end", e.target.value)} />
                </Field>
              </div>
              <Field label={t.pub.daily} hint={t.pub.dailyHint}>
                <input type="date" className={inputCls} value={f.dailyUntil} min={f.date} onChange={(e) => set("dailyUntil", e.target.value)} />
              </Field>

              <div className="grid gap-2">
                <span className="font-bold text-[15px]">{t.pub.place}</span>
                <div className="grid grid-cols-2 rounded-full bg-chip p-1">
                  {(["venue", "other"] as const).map((m) => (
                    <button key={m} type="button" onClick={() => set("placeMode", m)} aria-pressed={f.placeMode === m} className={`rounded-full py-2 font-bold text-[15px] ${f.placeMode === m ? "bg-surface shadow-sm" : "text-muted"}`}>
                      {m === "venue" ? (lang === "pt" ? "Espaço cadastrado" : "Registered venue") : t.pub.newPlace}
                    </button>
                  ))}
                </div>
                {f.placeMode === "venue" ? (
                  <>
                    <input className={inputCls} value={venueQ} onChange={(e) => setVenueQ(e.target.value)} placeholder={t.pub.placeSearch} type="search" />
                    <div className="grid gap-1.5 max-h-72 overflow-y-auto" role="radiogroup">
                      {venuesFiltered.map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          role="radio"
                          aria-checked={f.venueId === v.id}
                          onClick={() => set("venueId", v.id)}
                          className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left ${f.venueId === v.id ? "border-ink bg-surface" : "border-line"}`}
                        >
                          <Icon name="pin" className="w-5 h-5 text-muted shrink-0" />
                          <span className="flex-1 min-w-0">
                            <b className="block truncate">{v.name}</b>
                            <span className="text-[13px] text-muted">{[v.address, v.neighborhood].filter(Boolean).join(" · ")}</span>
                          </span>
                          {f.venueId === v.id && <Icon name="check" className="w-5 h-5" strokeWidth={3} />}
                        </button>
                      ))}
                      {!venuesFiltered.length && <p className="text-[14px] text-muted px-1">{lang === "pt" ? "Nenhum espaço com esse nome. Use “Outro local”." : "No venue with that name. Use “Other place”."}</p>}
                    </div>
                  </>
                ) : (
                  <div className="grid gap-3">
                    <input className={inputCls} value={f.placeName} onChange={(e) => set("placeName", e.target.value)} placeholder={t.pub.newPlaceName} />
                    <input className={inputCls} value={f.placeAddress} onChange={(e) => set("placeAddress", e.target.value)} placeholder={t.pub.newPlaceAddr} />
                    <button
                      type="button"
                      className="w-fit text-[14px] font-bold text-redtext underline"
                      onClick={async () => {
                        const p = await geocode([f.placeAddress || f.placeName, page?.city, page?.state].filter(Boolean).join(", "));
                        if (p) set("loc", p);
                        else setErr(t.pub.notFound);
                      }}
                    >
                      {t.pub.findOnMap}
                    </button>
                    <LocationPicker value={f.loc} center={[page?.lat ?? DEFAULT_CITY.lat, page?.lng ?? DEFAULT_CITY.lng]} onPick={(p) => set("loc", p)} />
                    <span className="text-[13px] text-muted">{t.pub.tapMap}</span>
                  </div>
                )}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <Field label={t.pub.priceKind}>
                <div className="grid grid-cols-3 rounded-full bg-chip p-1">
                  {(["free", "paid", "contrib"] as const).map((k) => (
                    <button key={k} type="button" onClick={() => set("priceKind", k)} aria-pressed={f.priceKind === k} className={`rounded-full py-2 font-bold text-[14px] ${f.priceKind === k ? "bg-surface shadow-sm" : "text-muted"}`}>
                      {k === "free" ? t.free : k === "paid" ? t.pub.paid : lang === "pt" ? "Contribuição" : "Pay what you can"}
                    </button>
                  ))}
                </div>
              </Field>
              {f.priceKind === "paid" && (
                <Field label={t.pub.price}>
                  <input className={inputCls} inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value.replace(/[^0-9,.]/g, ""))} placeholder="30" />
                </Field>
              )}
              {f.priceKind !== "free" && (
                <Field label={t.pub.ticketLink}>
                  <input className={inputCls} type="url" value={f.ticketUrl} onChange={(e) => set("ticketUrl", e.target.value)} placeholder={t.pub.ticketPh} />
                </Field>
              )}
              <Field label={t.pub.access}>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(ACCESS).map(([k, v]) => {
                    const on = f.access.includes(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set("access", on ? f.access.filter((x) => x !== k) : [...f.access, k])}
                        className={`rounded-full px-3 py-1.5 text-[14px] font-bold ${on ? "bg-ink text-bg" : "bg-chip"}`}
                      >
                        {v[lang]}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field label={t.pub.whoElse}>
                <div className="flex flex-wrap gap-2">
                  {f.artistIds.map((id) => {
                    const a = artists.find((x) => x.id === id);
                    return (
                      <span key={id} className="inline-flex items-center gap-1.5 rounded-full bg-ink text-bg px-3 py-1.5 text-[14px] font-bold">
                        {a?.name || "…"}
                        <button type="button" aria-label="Remover" onClick={() => set("artistIds", f.artistIds.filter((x) => x !== id))}>
                          <Icon name="close" className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    );
                  })}
                </div>
                <input className={inputCls} type="search" value={artistQ} onChange={(e) => setArtistQ(e.target.value)} placeholder={t.pub.whoElsePh} />
                {artistMatches.length > 0 && (
                  <div className="grid gap-1 rounded-xl border border-line bg-surface p-1">
                    {artistMatches.map((a) => (
                      <button key={a.id} type="button" className="text-left rounded-lg px-3 py-2 hover:bg-chip" onClick={() => (set("artistIds", [...f.artistIds, a.id]), setArtistQ(""))}>
                        <b>{a.name}</b> <span className="text-[13px] text-muted">· {a.kind || a.city}</span>
                      </button>
                    ))}
                  </div>
                )}
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <div>
                <p className="font-bold text-[15px] mb-2">{t.pub.preview}</p>
                <div className="pointer-events-none">
                  <EventCard ev={preview} />
                </div>
              </div>
              <details className="rounded-2xl border border-line p-4">
                <summary className="font-bold cursor-pointer">{t.pub.english}</summary>
                <p className="text-[13px] text-muted mt-1">{t.pub.englishHint}</p>
                <div className="grid gap-3 mt-3">
                  <input className={inputCls} value={f.title_en} onChange={(e) => set("title_en", e.target.value)} placeholder={lang === "pt" ? "Nome em inglês" : "Name in English"} maxLength={120} />
                  <textarea className={`${inputCls} min-h-24`} value={f.description_en} onChange={(e) => set("description_en", e.target.value)} placeholder={lang === "pt" ? "Descrição em inglês" : "Description in English"} maxLength={2000} />
                </div>
              </details>
            </>
          )}

          {err && (
            <p role="alert" className="rounded-xl px-3.5 py-3 bg-[var(--red)]/10 text-redtext">
              {err}
            </p>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[68px] lg:bottom-0 z-30 bg-bg/95 backdrop-blur border-t border-line px-4 py-3" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
        <div className="mx-auto max-w-xl flex gap-3">
          {step > 0 && (
            <Button variant="outline" onClick={() => (setErr(""), setStep((s) => s - 1))}>
              {t.pub.prev}
            </Button>
          )}
          {step < 3 ? (
            <Button className="flex-1" onClick={next} disabled={busy}>
              {t.pub.next}
            </Button>
          ) : (
            <Button className="flex-1" onClick={submit} disabled={busy}>
              {busy ? "…" : e0 ? t.pub.save : t.pub.publish}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
