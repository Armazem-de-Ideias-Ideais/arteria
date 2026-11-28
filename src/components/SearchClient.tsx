"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ACCESS, CAT, CATEGORIES } from "@/lib/constants";
import { sortByStart } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { EventRowCard } from "./EventCard";
import { Avatar, BackButton, CategoryChip, Icon, Section } from "./ui";

type A = { slug: string; name: string; kind: string; kind_en: string | null; city: string; avatar_url: string | null; cat?: string };
type V = { slug: string; name: string; kind: string; kind_en: string | null; neighborhood: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function SearchClient({ events, artists, venues, initialQ, initialCat }: { events: EventRow[]; artists: A[]; venues: V[]; initialQ: string; initialCat: string }) {
  const { t, lang, now } = useApp();
  const [q, setQ] = useState(initialQ);
  const [cat, setCat] = useState(initialCat);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);

  const terms = norm(q).split(/\s+/).filter(Boolean);
  const freeWord = terms.some((w) => ["gratis", "free", "gratuito"].includes(w));
  const words = terms.filter((w) => !["gratis", "free", "gratuito"].includes(w));
  const has = (hay: string) => words.every((w) => hay.includes(w));

  const evs = useMemo(() => {
    if (!words.length && !freeWord && !cat) return [];
    return sortByStart(
      events.filter((e) => {
        if (cat && e.category !== cat) return false;
        if (freeWord && e.price_kind === "paid") return false;
        const hay = norm(
          [e.title, e.title_en, e.description, e.description_en, e.venue?.name, e.venue?.neighborhood, e.place_name, CAT[e.category]?.pt, CAT[e.category]?.en, ...e.artists.map((a) => a.name), ...e.access.map((a) => ACCESS[a]?.pt)].join(" "),
        );
        return has(hay);
      }),
      now,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, q, cat, now]);
  const arts = words.length ? artists.filter((a) => has(norm(`${a.name} ${a.kind} ${a.kind_en || ""} ${a.city}`))).slice(0, 8) : [];
  const vens = words.length ? venues.filter((v) => has(norm(`${v.name} ${v.kind} ${v.kind_en || ""} ${v.neighborhood}`))).slice(0, 8) : [];
  const searching = words.length > 0 || freeWord || !!cat;
  const sugg = lang === "pt" ? ["Choro", "Stand-up", "Vila Belga", "Camobi", "Forró", "Grátis"] : ["Choro", "Stand-up", "Vila Belga", "Camobi", "Forró", "Free"];

  return (
    <div className="mx-auto max-w-3xl px-3 pt-3 lg:pt-8">
      <div className="flex items-center gap-2">
        <BackButton label={t.back} />
        <label className="flex-1 flex items-center gap-2 rounded-full border-2 border-ink bg-surface px-4 h-12">
          <Icon name="search" className="w-5 h-5 text-muted" />
          <input
            ref={ref}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchPh}
            aria-label={t.search}
            className="flex-1 bg-transparent outline-none focus-visible:outline-none text-[17px] placeholder:text-muted min-w-0"
          />
          {q && (
            <button onClick={() => setQ("")} aria-label="Limpar" className="text-muted">
              <Icon name="close" className="w-4 h-4" />
            </button>
          )}
        </label>
      </div>

      <div className="px-1">
        {!searching ? (
          <>
            <Section title={t.suggestions}>
              <div className="flex flex-wrap gap-2">
                {sugg.map((s) => (
                  <button key={s} onClick={() => setQ(s)} className="rounded-full bg-chip px-3.5 py-2 font-bold text-[15px]">
                    {s}
                  </button>
                ))}
              </div>
            </Section>
            <Section title={t.categories}>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <CategoryChip key={c.id} cat={c.id} onClick={() => setCat(c.id)} />
                ))}
              </div>
            </Section>
          </>
        ) : (
          <>
            {cat && (
              <div className="mt-4 flex items-center gap-2">
                <CategoryChip cat={cat} active onClick={() => setCat("")} />
                <span className="text-[13px] text-muted">✕</span>
              </div>
            )}
            {arts.length + vens.length > 0 && (
              <Section title={lang === "pt" ? "Artistas e espaços" : "Artists and venues"}>
                <div className="grid gap-2 sm:grid-cols-2">
                  {arts.map((a) => (
                    <Link key={"a" + a.slug} href={`/artista/${a.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                      <Avatar name={a.name} url={a.avatar_url} cat={a.cat} size={40} />
                      <div className="min-w-0">
                        <b className="block truncate">{a.name}</b>
                        <span className="text-[14px] text-muted">{(lang === "en" && a.kind_en) || a.kind}</span>
                      </div>
                    </Link>
                  ))}
                  {vens.map((v) => (
                    <Link key={"v" + v.slug} href={`/espaco/${v.slug}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                      <span className="w-10 h-10 rounded-full bg-chip grid place-items-center">
                        <Icon name="pin" className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <b className="block truncate">{v.name}</b>
                        <span className="text-[14px] text-muted">
                          {(lang === "en" && v.kind_en) || v.kind} · {v.neighborhood}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </Section>
            )}
            <Section title={t.results(evs.length)}>
              {evs.length ? (
                <div className="grid gap-2.5">
                  {evs.map((e) => (
                    <EventRowCard key={e.id} ev={e} />
                  ))}
                </div>
              ) : (
                <p className="text-muted">{t.noResults}</p>
              )}
            </Section>
          </>
        )}
      </div>
    </div>
  );
}
