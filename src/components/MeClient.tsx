"use client";

import Link from "next/link";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { useApp } from "./AppProvider";
import { Avatar, Button, Icon, LangToggle } from "./ui";

type Followed = { type: "artist" | "venue"; slug: string; name: string; kind: string; kind_en: string | null; avatar_url?: string | null; categories?: string[] };

function Row({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} className="flex items-center gap-3 px-4 py-3.5 hover:bg-chip">
      <Icon name={icon} className="w-5 h-5 text-muted" />
      <span className="flex-1 font-bold">{label}</span>
      <Icon name="chevron" className="w-4 h-4 text-muted" />
    </Link>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex items-center gap-3 px-4 py-3.5 cursor-pointer">
      <span className="flex-1">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => onChange(!on)}
        className={`relative w-12 h-7 rounded-full transition ${on ? "bg-brandred" : "bg-line"}`}
      >
        <span className={`absolute top-1 w-5 h-5 rounded-full bg-paper shadow transition-all ${on ? "left-6" : "left-1"}`} />
      </button>
    </label>
  );
}

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-7 mb-2 px-1 text-[13px] font-bold tracking-[.08em] uppercase text-muted">{children}</h2>;
const Card = ({ children }: { children: React.ReactNode }) => <div className="rounded-[20px] border border-line bg-surface divide-y divide-[var(--line)] overflow-hidden">{children}</div>;

export function MeClient({ profile, email, page, followed }: { profile: Profile | null; email?: string; page: { slug: string; name: string; avatar: string | null; cat?: string } | null; followed: Followed[] }) {
  const { t, lang, theme, setTheme, signOut } = useApp();
  const [notif, setNotif] = useState({ follow: profile?.notif_follow ?? true, remind: profile?.notif_remind ?? true });

  const saveNotif = (k: "follow" | "remind", v: boolean) => {
    setNotif((n) => ({ ...n, [k]: v }));
    if (profile) supabaseBrowser().from("profiles").update({ [`notif_${k}`]: v }).eq("id", profile.id).then(() => {});
  };
  const pro = profile && profile.role !== "public";
  const roleLabel = profile?.role === "artist" ? (lang === "pt" ? "Artista" : "Artist") : profile?.role === "venue" ? (lang === "pt" ? "Espaço" : "Venue") : lang === "pt" ? "Público" : "Audience";

  return (
    <div className="mx-auto max-w-2xl px-4 pt-4 lg:pt-10">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-extrabold text-[34px] tracking-[-0.03em]">{t.meTitle}</h1>
        <div className="lg:hidden">
          <LangToggle />
        </div>
      </div>

      {!profile ? (
        <div className="mt-4 rounded-[20px] border border-line bg-surface p-5">
          <p className="text-[17px]">{t.signInPrompt}</p>
          <div className="mt-4 flex gap-2 flex-wrap">
            <Link href="/entrar" className="rounded-full bg-brandred text-paper font-bold px-5 py-3">
              {t.signUp}
            </Link>
            <Link href="/entrar?modo=entrar" className="rounded-full border border-line font-bold px-5 py-3">
              {t.haveAccount}
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-4 rounded-[20px] border border-line bg-surface p-4">
            <Avatar name={page?.name || profile.name} url={page?.avatar} cat={page?.cat} size={56} />
            <div className="min-w-0">
              <b className="font-display text-[21px] block truncate">{page?.name || profile.name}</b>
              <span className="text-[14px] text-muted">
                {roleLabel}
                {email && ` · ${email}`}
              </span>
            </div>
          </div>
          {pro && (
            <>
              <H>{lang === "pt" ? "Produção" : "Organizer"}</H>
              <Card>
                <Row href="/painel" icon="chart" label={t.dashboard} />
                <Row href="/publicar" icon="plus" label={t.publishEvent} />
                {page && <Row href={`/${profile.role === "artist" ? "artista" : "espaco"}/${page.slug}`} icon="user" label={t.myPage} />}
                <Row href="/perfil/pagina" icon="edit" label={t.editPage} />
              </Card>
            </>
          )}
          <H>{t.youFollow}</H>
          {followed.length ? (
            <Card>
              {followed.map((f) => (
                <Link key={f.type + f.slug} href={`/${f.type === "artist" ? "artista" : "espaco"}/${f.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-chip">
                  {f.type === "artist" ? (
                    <Avatar name={f.name} url={f.avatar_url} cat={f.categories?.[0]} size={36} />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-chip grid place-items-center">
                      <Icon name="pin" className="w-4 h-4" />
                    </span>
                  )}
                  <span className="flex-1 min-w-0">
                    <b className="block truncate">{f.name}</b>
                    <span className="text-[13px] text-muted">{(lang === "en" && f.kind_en) || f.kind}</span>
                  </span>
                </Link>
              ))}
            </Card>
          ) : (
            <p className="px-1 text-muted text-[15px]">{t.youFollowEmpty}</p>
          )}
          <H>{t.notifications}</H>
          <Card>
            <Toggle on={notif.follow} onChange={(v) => saveNotif("follow", v)} label={t.notifFollow} />
            <Toggle on={notif.remind} onChange={(v) => saveNotif("remind", v)} label={t.notifRemind} />
          </Card>
          <p className="px-1 mt-2 text-[13px] text-muted">{t.notifSoon}</p>
        </>
      )}

      <H>{t.appearance}</H>
      <Card>
        <div className="flex items-center gap-3 px-4 py-3.5">
          <Icon name="globe" className="w-5 h-5 text-muted" />
          <span className="flex-1">{t.language}</span>
          <LangToggle />
        </div>
        <div className="p-2">
          <div className="grid grid-cols-3 rounded-full bg-chip p-1">
            {(["auto", "light", "dark"] as const).map((th) => (
              <button key={th} onClick={() => setTheme(th)} aria-pressed={theme === th} className={`rounded-full py-2 font-bold text-[15px] ${theme === th ? "bg-surface shadow-sm" : "text-muted"}`}>
                {th === "auto" ? t.themeAuto : th === "light" ? t.themeLight : t.themeDark}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {profile && (
        <Button variant="outline" onClick={signOut} className="mt-8 w-full">
          {t.signOut}
        </Button>
      )}
      <p className="mt-8 text-center text-[13px] text-muted">{t.footer}</p>
    </div>
  );
}
