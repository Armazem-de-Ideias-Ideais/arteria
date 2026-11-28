"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { isOver, sortByStart } from "@/lib/format";
import type { EventRow } from "@/lib/types";
import { useApp } from "./AppProvider";
import { EventRowCard } from "./EventCard";
import { Icon, LangToggle, Section } from "./ui";

export function SavedClient() {
  const { t, going, saved, now, userId } = useApp();
  const [tab, setTab] = useState<"going" | "saved">("going");
  const [cache, setCache] = useState<Record<string, EventRow>>({});
  const [loading, setLoading] = useState(true);
  const ids = [...(tab === "going" ? going : saved)];
  const allIds = [...new Set([...going, ...saved])];
  const key = allIds.sort().join(",");

  useEffect(() => {
    const missing = allIds.filter((id) => !cache[id]);
    if (!missing.length) return setLoading(false);
    setLoading(true);
    fetch(`/api/eventos?ids=${missing.join(",")}`)
      .then((r) => r.json())
      .then((list: EventRow[]) => setCache((c) => ({ ...c, ...Object.fromEntries(list.map((e) => [e.id, e])) })))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const list = ids.map((id) => cache[id]).filter(Boolean);
  const upcoming = sortByStart(list.filter((e) => !isOver(e, now)), now);
  const past = list.filter((e) => isOver(e, now));

  return (
    <div className="mx-auto max-w-3xl px-4 pt-4 lg:pt-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-[34px] tracking-[-0.03em]">{t.savedTitle}</h1>
        <div className="lg:hidden">
          <LangToggle />
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 rounded-full bg-chip p-1" role="tablist">
        {(["going", "saved"] as const).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`rounded-full py-2.5 font-bold ${tab === k ? "bg-surface shadow-sm" : "text-muted"}`}
          >
            {k === "going" ? t.tabGoing : t.tabSaved} {(k === "going" ? going : saved).size > 0 && <span className="text-muted">· {(k === "going" ? going : saved).size}</span>}
          </button>
        ))}
      </div>

      {loading && !list.length && ids.length > 0 ? (
        <div className="mt-6 grid gap-2.5">
          {ids.slice(0, 3).map((id) => (
            <div key={id} className="h-[94px] rounded-2xl bg-chip animate-pulse" />
          ))}
        </div>
      ) : !ids.length ? (
        <div className="mt-6 rounded-[20px] border border-dashed border-line p-8 text-center">
          <span className="mx-auto w-12 h-12 rounded-full bg-chip grid place-items-center">
            <Icon name="check" />
          </span>
          <p className="text-muted mt-3">{t.savedEmpty}</p>
          <Link href="/" className="inline-block mt-4 rounded-full bg-brandred text-paper font-bold px-5 py-2.5">
            {t.nav.discover}
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-2.5">
            {upcoming.map((e) => (
              <EventRowCard key={e.id} ev={e} />
            ))}
          </div>
          {past.length > 0 && (
            <Section title={t.dash.past}>
              <div className="grid gap-2.5 opacity-70">
                {past.map((e) => (
                  <EventRowCard key={e.id} ev={e} />
                ))}
              </div>
            </Section>
          )}
        </>
      )}

      {!userId && ids.length > 0 && (
        <p className="mt-6 text-[14px] text-muted">
          {t.toastLoginToSync}{" "}
          <Link href="/entrar" className="font-bold text-redtext underline">
            {t.signIn}
          </Link>
        </p>
      )}
    </div>
  );
}
