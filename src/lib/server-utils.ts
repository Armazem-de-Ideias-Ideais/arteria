import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import type { Lang } from "./constants";
import { DEFAULT_CITY } from "./constants";
import { supabaseServer } from "./supabase/server";
import type { Profile } from "./types";

export const getLang = cache(async (): Promise<Lang> => {
  const c = (await cookies()).get("lang")?.value;
  if (c === "pt" || c === "en") return c;
  const al = (await headers()).get("accept-language") || "";
  return /^en\b/i.test(al) ? "en" : "pt";
});

export const getCity = cache(async () => {
  const raw = (await cookies()).get("city")?.value;
  if (raw) {
    const [city, state] = decodeURIComponent(raw).split("|");
    if (city && state) return { city, state };
  }
  return { city: DEFAULT_CITY.city, state: DEFAULT_CITY.state };
});

export const getSession = cache(async () => {
  // Modo de teste local (sem banco): cookie fx_user=artist|venue|public simula uma conta
  if (process.env.ARTERIA_FIXTURES === "1") {
    const role = (await cookies()).get("fx_user")?.value as Profile["role"] | undefined;
    if (!role) return { user: null, profile: null as Profile | null };
    const id = role === "artist" ? "a17e0000-0000-4000-8000-000000000001" : role === "venue" ? "a17e0000-0000-4000-8000-000000000002" : "fx-public";
    const name = role === "artist" ? "Cia. Retalho" : role === "venue" ? "Armazém Sonoro" : "Visitante";
    return { user: { id }, profile: { id, name, role, lang: "pt", notif_follow: true, notif_remind: true, is_admin: false } as Profile };
  }
  const supabase = await supabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null as Profile | null };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user: { id: user.id, email: user.email }, profile: profile as Profile | null };
});
