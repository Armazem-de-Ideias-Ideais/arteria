import "server-only";
import { EVENT_SELECT, normalizeEvent } from "./events";
import { supabaseServer } from "./supabase/server";
import type { Artist, ArtistLite, EventRow, Venue, VenueLite } from "./types";

/**
 * Camada de leitura do servidor. Com ARTERIA_FIXTURES=1 usa dados locais de exemplo
 * (só para testar a interface sem banco).
 */
const FIXTURES = process.env.ARTERIA_FIXTURES === "1";

// ------------------------------------------------------------------ fixtures
type FxEvent = Omit<EventRow, "venue" | "artists" | "starts_at" | "ends_at" | "daily_until" | "created_at"> & {
  artist_ids: string[];
  demo: { day: number; h: number; m: number; dur: number; live: boolean; multi: number | null };
};
type Fx = { venues: Venue[]; artists: Artist[]; events: FxEvent[] };
let fxCache: Fx | null = null;
async function fx(): Promise<Fx> {
  if (!fxCache) {
    const fs = await import("node:fs/promises");
    fxCache = JSON.parse(await fs.readFile(process.cwd() + "/dev/fixtures.json", "utf8")) as Fx;
  }
  return fxCache;
}
const vLite = (v: Venue): VenueLite => ({ id: v.id, slug: v.slug, name: v.name, neighborhood: v.neighborhood, address: v.address, city: v.city, state: v.state, lat: v.lat, lng: v.lng });
const aLite = (a: Artist): ArtistLite => ({ id: a.id, slug: a.slug, name: a.name, kind: a.kind, kind_en: a.kind_en, avatar_url: a.avatar_url });
async function fxEvents(): Promise<EventRow[]> {
  const d = await fx();
  const now = new Date();
  const today = new Date(new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })).setHours(0, 0, 0, 0));
  const offset = now.getTime() - new Date(now.toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })).getTime();
  return d.events.map(({ demo, artist_ids, ...e }) => {
    let s: Date;
    if (demo.live) s = new Date(Math.floor((now.getTime() - 30 * 6e4) / 9e5) * 9e5);
    else s = new Date(today.getTime() + demo.day * 864e5 + (demo.h * 60 + demo.m) * 6e4 + offset);
    const en = new Date(s.getTime() + demo.dur * 6e4);
    const v = d.venues.find((x) => x.id === e.venue_id);
    return {
      ...e,
      starts_at: s.toISOString(),
      ends_at: en.toISOString(),
      daily_until: demo.multi ? new Date(en.getTime() + demo.multi * 864e5).toISOString() : null,
      created_at: now.toISOString(),
      venue: v ? vLite(v) : null,
      artists: d.artists.filter((a) => artist_ids.includes(a.id)).map(aLite),
    } as EventRow;
  });
}
const upcomingFilter = (e: EventRow) => new Date(e.daily_until || e.ends_at) > new Date() && e.status !== "hidden";

// ------------------------------------------------------------------ leituras
export async function getMyMarks(userId: string) {
  if (FIXTURES) return { going: [], saved: [], follows: [] as `${"artist" | "venue"}:${string}`[] };
  const sb = await supabaseServer();
  const [g, s, f] = await Promise.all([
    sb.from("going").select("event_id").eq("user_id", userId),
    sb.from("saves").select("event_id").eq("user_id", userId),
    sb.from("follows").select("target_type,target_id").eq("user_id", userId),
  ]);
  return {
    going: (g.data || []).map((r: { event_id: string }) => r.event_id),
    saved: (s.data || []).map((r: { event_id: string }) => r.event_id),
    follows: (f.data || []).map((r: { target_type: string; target_id: string }) => `${r.target_type}:${r.target_id}`) as `${"artist" | "venue"}:${string}`[],
  };
}

export async function upcomingEvents(opts: { city?: string; state?: string; limit?: number } = {}): Promise<EventRow[]> {
  if (FIXTURES) return (await fxEvents()).filter(upcomingFilter).filter((e) => !opts.city || e.city === opts.city);
  const sb = await supabaseServer();
  const nowIso = new Date().toISOString();
  let q = sb
    .from("events")
    .select(EVENT_SELECT)
    .neq("status", "hidden")
    .or(`ends_at.gt.${nowIso},daily_until.gt.${nowIso}`)
    .lt("starts_at", new Date(Date.now() + 90 * 864e5).toISOString())
    .order("starts_at")
    .limit(opts.limit ?? 400);
  if (opts.city) q = q.eq("city", opts.city);
  if (opts.state) q = q.eq("state", opts.state);
  const { data, error } = await q;
  if (error) console.error("upcomingEvents", error.message);
  return (data || []).map(normalizeEvent);
}

export async function knownCities(): Promise<{ city: string; state: string; n: number }[]> {
  let rows: { city: string; state: string }[];
  if (FIXTURES) rows = (await fx()).venues;
  else {
    const sb = await supabaseServer();
    const [{ data: v }, { data: a }] = await Promise.all([
      sb.from("venues").select("city,state").limit(5000),
      sb.from("artists").select("city,state").limit(5000),
    ]);
    rows = [...(v || []), ...(a || [])];
  }
  const m = new Map<string, { city: string; state: string; n: number }>();
  for (const r of rows) {
    const k = `${r.city}|${r.state}`;
    const cur = m.get(k) || { city: r.city, state: r.state, n: 0 };
    cur.n++;
    m.set(k, cur);
  }
  return [...m.values()].sort((a, b) => b.n - a.n || a.city.localeCompare(b.city));
}

export async function getEvent(slug: string): Promise<EventRow | null> {
  if (FIXTURES) return (await fxEvents()).find((e) => e.slug === slug) || null;
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).eq("slug", slug).maybeSingle();
  return data ? normalizeEvent(data) : null;
}

export async function getEventById(id: string): Promise<EventRow | null> {
  if (FIXTURES) return (await fxEvents()).find((e) => e.id === id) || null;
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle();
  return data ? normalizeEvent(data) : null;
}

export async function getEventsByIds(ids: string[]): Promise<EventRow[]> {
  if (!ids.length) return [];
  if (FIXTURES) return (await fxEvents()).filter((e) => ids.includes(e.id));
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).in("id", ids.slice(0, 200)).order("starts_at");
  return (data || []).map(normalizeEvent);
}

export async function getArtist(slug: string): Promise<{ artist: Artist; events: EventRow[] } | null> {
  if (FIXTURES) {
    const a = (await fx()).artists.find((x) => x.slug === slug);
    if (!a) return null;
    return { artist: a, events: (await fxEvents()).filter((e) => e.artists.some((x) => x.id === a.id)).filter(upcomingFilter) };
  }
  const sb = await supabaseServer();
  const { data: artist } = await sb.from("artists").select("*").eq("slug", slug).maybeSingle();
  if (!artist) return null;
  const { data: links } = await sb.from("event_artists").select("event_id").eq("artist_id", artist.id);
  const ids = (links || []).map((l: { event_id: string }) => l.event_id);
  // eventos publicados pela própria conta do artista também contam
  const nowIso = new Date().toISOString();
  let q = sb.from("events").select(EVENT_SELECT).neq("status", "hidden").or(`ends_at.gt.${nowIso},daily_until.gt.${nowIso}`).order("starts_at").limit(100);
  const ors = [ids.length ? `id.in.(${ids.join(",")})` : null, artist.owner_id ? `created_by.eq.${artist.owner_id}` : null].filter(Boolean);
  if (!ors.length) return { artist: artist as Artist, events: [] };
  q = q.or(ors.join(","));
  const { data } = await q;
  return { artist: artist as Artist, events: (data || []).map(normalizeEvent) };
}

export async function getVenue(slug: string): Promise<{ venue: Venue; events: EventRow[] } | null> {
  if (FIXTURES) {
    const v = (await fx()).venues.find((x) => x.slug === slug);
    if (!v) return null;
    return { venue: v, events: (await fxEvents()).filter((e) => e.venue_id === v.id).filter(upcomingFilter) };
  }
  const sb = await supabaseServer();
  const { data: venue } = await sb.from("venues").select("*").eq("slug", slug).maybeSingle();
  if (!venue) return null;
  const nowIso = new Date().toISOString();
  const { data } = await sb
    .from("events")
    .select(EVENT_SELECT)
    .eq("venue_id", venue.id)
    .neq("status", "hidden")
    .or(`ends_at.gt.${nowIso},daily_until.gt.${nowIso}`)
    .order("starts_at")
    .limit(100);
  return { venue: venue as Venue, events: (data || []).map(normalizeEvent) };
}

export async function listArtists(limit = 1000): Promise<Artist[]> {
  if (FIXTURES) return (await fx()).artists;
  const sb = await supabaseServer();
  const { data } = await sb.from("artists").select("*").order("name").limit(limit);
  return (data || []) as Artist[];
}

export async function listVenues(opts: { city?: string; limit?: number } = {}): Promise<Venue[]> {
  if (FIXTURES) return (await fx()).venues.filter((v) => !opts.city || v.city === opts.city);
  const sb = await supabaseServer();
  let q = sb.from("venues").select("*").order("name").limit(opts.limit ?? 1000);
  if (opts.city) q = q.eq("city", opts.city);
  const { data } = await q;
  return (data || []) as Venue[];
}

export async function getMyPage(userId: string, role: string): Promise<Artist | Venue | null> {
  if (role !== "artist" && role !== "venue") return null;
  if (FIXTURES) {
    const d = await fx();
    return (role === "artist" ? d.artists : d.venues).find((x) => x.owner_id === userId) || null;
  }
  const sb = await supabaseServer();
  const { data } = await sb.from(role === "artist" ? "artists" : "venues").select("*").eq("owner_id", userId).maybeSingle();
  return (data as Artist | Venue) || null;
}

export async function getMyEvents(userId: string): Promise<EventRow[]> {
  if (FIXTURES) return (await fxEvents()).filter((e) => e.created_by === userId);
  const sb = await supabaseServer();
  const { data } = await sb.from("events").select(EVENT_SELECT).eq("created_by", userId).order("starts_at", { ascending: false }).limit(200);
  return (data || []).map(normalizeEvent);
}

export async function getViewsLast7(eventIds: string[]): Promise<{ day: string; views: number }[]> {
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    days.push(d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" }));
  }
  if (FIXTURES || !eventIds.length) {
    const w = [0.09, 0.11, 0.09, 0.13, 0.14, 0.18, 0.26];
    return days.map((day, i) => ({ day, views: FIXTURES ? Math.round(2480 * w[i]) : 0 }));
  }
  const sb = await supabaseServer();
  const { data } = await sb.from("event_views_daily").select("day,views").in("event_id", eventIds).gte("day", days[0]);
  const by = new Map<string, number>();
  for (const r of (data || []) as { day: string; views: number }[]) by.set(r.day, (by.get(r.day) || 0) + r.views);
  return days.map((day) => ({ day, views: by.get(day) || 0 }));
}

export async function getFollowed(keys: string[]): Promise<{ type: "artist" | "venue"; slug: string; name: string; kind: string; kind_en: string | null; avatar_url?: string | null; categories?: string[] }[]> {
  const aIds = keys.filter((k) => k.startsWith("artist:")).map((k) => k.slice(7));
  const vIds = keys.filter((k) => k.startsWith("venue:")).map((k) => k.slice(6));
  if (!aIds.length && !vIds.length) return [];
  let artists: Artist[] = [], venues: Venue[] = [];
  if (FIXTURES) {
    const d = await fx();
    artists = d.artists.filter((a) => aIds.includes(a.id));
    venues = d.venues.filter((v) => vIds.includes(v.id));
  } else {
    const sb = await supabaseServer();
    const [a, v] = await Promise.all([
      aIds.length ? sb.from("artists").select("*").in("id", aIds) : Promise.resolve({ data: [] }),
      vIds.length ? sb.from("venues").select("*").in("id", vIds) : Promise.resolve({ data: [] }),
    ]);
    artists = (a.data || []) as Artist[];
    venues = (v.data || []) as Venue[];
  }
  return [
    ...artists.map((a) => ({ type: "artist" as const, slug: a.slug, name: a.name, kind: a.kind, kind_en: a.kind_en, avatar_url: a.avatar_url, categories: a.categories })),
    ...venues.map((v) => ({ type: "venue" as const, slug: v.slug, name: v.name, kind: v.kind, kind_en: v.kind_en })),
  ];
}
