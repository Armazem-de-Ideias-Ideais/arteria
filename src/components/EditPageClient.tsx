"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES, DEFAULT_CITY, UFS } from "@/lib/constants";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Artist, Venue } from "@/lib/types";
import { geocode, uploadImage } from "@/lib/upload";
import { useApp } from "./AppProvider";
import { Avatar, Button, CategoryChip, Field, inputCls, TopBar } from "./ui";

const LocationPicker = dynamic(() => import("./LocationPicker"), { ssr: false, loading: () => <div className="h-56 rounded-2xl bg-chip animate-pulse" /> });

export function EditPageClient({ role, page, userId }: { role: "artist" | "venue"; page: Artist | Venue; userId: string }) {
  const { t, lang, showToast } = useApp();
  const router = useRouter();
  const isArtist = role === "artist";
  const a = page as Artist, v = page as Venue;
  const [f, setF] = useState({
    name: page.name,
    kind: page.kind,
    bio: page.bio,
    bio_en: page.bio_en || "",
    city: page.city,
    state: page.state,
    instagram: page.instagram || "",
    categories: isArtist ? a.categories : [],
    avatar_url: isArtist ? a.avatar_url : null,
    address: isArtist ? "" : v.address,
    neighborhood: isArtist ? "" : v.neighborhood,
    loc: !isArtist && v.lat != null && v.lng != null ? { lat: v.lat, lng: v.lng } : null,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const set = <K extends keyof typeof f>(k: K, val: (typeof f)[K]) => setF((x) => ({ ...x, [k]: val }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const common = { name: f.name.trim(), kind: f.kind.trim(), bio: f.bio.trim(), bio_en: f.bio_en.trim() || null, city: f.city.trim(), state: f.state, instagram: f.instagram.trim() || null };
    const row = isArtist
      ? { ...common, categories: f.categories, avatar_url: f.avatar_url }
      : { ...common, address: f.address.trim(), neighborhood: f.neighborhood.trim(), lat: f.loc?.lat ?? null, lng: f.loc?.lng ?? null };
    const { error } = await supabaseBrowser().from(isArtist ? "artists" : "venues").update(row).eq("id", page.id);
    setBusy(false);
    if (error) return setErr(`${t.genericError} (${error.message})`);
    showToast(t.edit.saved);
    router.push(`/${isArtist ? "artista" : "espaco"}/${page.slug}`);
    router.refresh();
  };

  const findAddr = async () => {
    const p = await geocode([f.address, f.neighborhood, f.city, f.state].filter(Boolean).join(", "));
    if (p) set("loc", p);
    else setErr(t.pub.notFound);
  };

  return (
    <div>
      <TopBar title={t.edit.title} />
      <form onSubmit={save} className="mx-auto max-w-xl px-4 pt-4 grid gap-5">
        {isArtist && (
          <Field label={t.edit.photo}>
            <div className="flex items-center gap-4">
              <Avatar name={f.name} url={f.avatar_url} cat={f.categories[0]} size={72} />
              <label className="rounded-full border border-line bg-surface font-bold px-4 py-2.5 cursor-pointer">
                {t.pub.photoAdd}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setBusy(true);
                    try {
                      set("avatar_url", await uploadImage(file, userId, 600));
                    } catch (er) {
                      setErr(`${t.genericError} (${(er as Error).message})`);
                    }
                    setBusy(false);
                  }}
                />
              </label>
              {f.avatar_url && (
                <button type="button" className="text-[14px] text-muted underline" onClick={() => set("avatar_url", null)}>
                  {t.pub.photoRemove}
                </button>
              )}
            </div>
          </Field>
        )}
        <Field label={isArtist ? t.nameArtist : t.nameVenue}>
          <input className={inputCls} value={f.name} onChange={(e) => set("name", e.target.value)} required minLength={2} maxLength={80} />
        </Field>
        <Field label={t.edit.kind}>
          <input className={inputCls} value={f.kind} onChange={(e) => set("kind", e.target.value)} placeholder={isArtist ? t.edit.kindPhArtist : t.edit.kindPhVenue} maxLength={60} />
        </Field>
        {isArtist && (
          <Field label={t.edit.cats}>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <CategoryChip key={c.id} cat={c.id} active={f.categories.includes(c.id)} onClick={() => set("categories", f.categories.includes(c.id) ? f.categories.filter((x) => x !== c.id) : [...f.categories, c.id])} />
              ))}
            </div>
          </Field>
        )}
        <Field label={t.edit.bio}>
          <textarea className={`${inputCls} min-h-28`} value={f.bio} onChange={(e) => set("bio", e.target.value)} placeholder={t.edit.bioPh} maxLength={1500} />
        </Field>
        <div className="grid grid-cols-[1fr_90px] gap-3">
          <Field label={t.city}>
            <input className={inputCls} value={f.city} onChange={(e) => set("city", e.target.value)} required />
          </Field>
          <Field label={t.state}>
            <select className={inputCls} value={f.state} onChange={(e) => set("state", e.target.value)}>
              {UFS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </Field>
        </div>
        {!isArtist && (
          <>
            <Field label={t.edit.address}>
              <input className={inputCls} value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="Rua, número" />
            </Field>
            <Field label={t.edit.neighborhood}>
              <input className={inputCls} value={f.neighborhood} onChange={(e) => set("neighborhood", e.target.value)} />
            </Field>
            <Field label={t.edit.location} hint={t.pub.tapMap}>
              <LocationPicker value={f.loc} center={[DEFAULT_CITY.lat, DEFAULT_CITY.lng]} onPick={(p) => set("loc", p)} />
              <button type="button" onClick={findAddr} className="w-fit mt-1 text-[14px] font-bold text-redtext underline">
                {t.pub.findOnMap}
              </button>
            </Field>
          </>
        )}
        <Field label={t.edit.instagram}>
          <input className={inputCls} value={f.instagram} onChange={(e) => set("instagram", e.target.value)} placeholder="@seuperfil" />
        </Field>
        <details className="rounded-2xl border border-line p-4">
          <summary className="font-bold cursor-pointer">{lang === "pt" ? "Sobre, em inglês (opcional)" : "About, in English (optional)"}</summary>
          <textarea className={`${inputCls} min-h-24 mt-3`} value={f.bio_en} onChange={(e) => set("bio_en", e.target.value)} maxLength={1500} />
        </details>
        {err && (
          <p role="alert" className="rounded-xl px-3.5 py-3 bg-[var(--red)]/10 text-redtext">
            {err}
          </p>
        )}
        <Button type="submit" disabled={busy} className="h-12">
          {busy ? "…" : t.pub.save}
        </Button>
      </form>
    </div>
  );
}
