import type { Lang } from "./constants";
import { DICT } from "./i18n";
import type { EventRow } from "./types";

// Horário de Brasília (sem horário de verão desde 2019).
export const TZ = "America/Sao_Paulo";
export const TZ_OFFSET = "-03:00";
const DAY = 864e5;

const partsFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  weekday: "short",
  hourCycle: "h23",
});
const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function tzParts(d: Date) {
  const p: Record<string, string> = {};
  for (const x of partsFmt.formatToParts(d)) p[x.type] = x.value;
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, dow: WD[p.weekday] };
}

/** "2026-11-28" no fuso da cidade */
export function dayKey(d: Date) {
  const p = tzParts(d);
  return `${p.y}-${String(p.m).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}
export const timeKey = (d: Date) => {
  const p = tzParts(d);
  return `${String(p.h).padStart(2, "0")}:${String(p.min).padStart(2, "0")}`;
};
/** Meia-noite (no fuso da cidade) do dia de `d` */
export function startOfDay(d: Date) {
  return new Date(`${dayKey(d)}T00:00:00${TZ_OFFSET}`);
}
export function fromLocal(date: string, time: string) {
  return new Date(`${date}T${time || "00:00"}:00${TZ_OFFSET}`);
}
export function dayDiff(a: Date, now: Date) {
  return Math.round((startOfDay(a).getTime() - startOfDay(now).getTime()) / DAY);
}

export function fmtTime(d: Date, lang: Lang) {
  const { h, min } = tzParts(d);
  if (lang === "en") return `${((h + 11) % 12) + 1}${min ? ":" + String(min).padStart(2, "0") : ""} ${h < 12 ? "am" : "pm"}`;
  return `${h}h${min ? String(min).padStart(2, "0") : ""}`;
}

export function fmtDay(d: Date, lang: Lang, now = new Date()) {
  const t = DICT[lang];
  const diff = dayDiff(d, now);
  if (diff === 0) return t.when.today;
  if (diff === 1) return t.when.tomorrow;
  const p = tzParts(d);
  return lang === "en"
    ? `${t.days[p.dow]}, ${t.months[p.m - 1]} ${p.d}`
    : `${t.days[p.dow]}, ${p.d} ${t.months[p.m - 1]}`;
}
export const monthShort = (d: Date, lang: Lang) => DICT[lang].months[tzParts(d).m - 1].toUpperCase();
export const dowShort = (d: Date, lang: Lang) => DICT[lang].days[tzParts(d).dow].toUpperCase();

export function evTitle(e: Pick<EventRow, "title" | "title_en">, lang: Lang) {
  return (lang === "en" && e.title_en) || e.title;
}
export function evDesc(e: Pick<EventRow, "description" | "description_en">, lang: Lang) {
  return (lang === "en" && e.description_en) || e.description;
}
export function priceLabel(e: Pick<EventRow, "price" | "price_kind">, lang: Lang) {
  if (e.price_kind === "paid" && e.price > 0)
    return `R$ ${Number(e.price).toLocaleString("pt-BR", { minimumFractionDigits: e.price % 1 ? 2 : 0 })}`;
  if (e.price_kind === "contrib") return DICT[lang].contrib;
  return DICT[lang].free;
}
export const placeName = (e: EventRow) => e.venue?.name || e.place_name || "";

type Timed = Pick<EventRow, "starts_at" | "ends_at" | "daily_until">;

/** Acontecendo agora? Exposições (daily_until) contam no horário diário. */
export function isLive(e: Timed, now: Date) {
  const s = new Date(e.starts_at), en = new Date(e.ends_at);
  if (e.daily_until) {
    const until = new Date(e.daily_until);
    if (now < s || now > until) return false;
    const dur = en.getTime() - s.getTime();
    const todayStart = fromLocal(dayKey(now), timeKey(s));
    return now >= todayStart && now.getTime() < todayStart.getTime() + dur;
  }
  return s <= now && now < en;
}

export function isOver(e: Timed, now: Date) {
  return new Date(e.daily_until || e.ends_at) <= now;
}

/** Próxima ocorrência para exibir (exposições: hoje, se ainda dentro do período). */
export function displayStart(e: Timed, now: Date) {
  const s = new Date(e.starts_at);
  if (e.daily_until && s < now) {
    const today = fromLocal(dayKey(now), timeKey(s));
    return today;
  }
  return s;
}

export type When = "today" | "tomorrow" | "weekend" | "week" | "all";

export function matchesWhen(e: Timed, when: When, now: Date) {
  if (isOver(e, now)) return false;
  const first = startOfDay(new Date(e.starts_at)).getTime();
  const last = startOfDay(new Date(e.daily_until || e.ends_at)).getTime();
  const today = startOfDay(now).getTime();
  const overlaps = (a: number, b: number) => first <= b && last >= a;
  // eventos que atravessam a meia-noite contam no dia em que começam
  const lastStart = e.daily_until ? last : first;
  const overlapsStart = (a: number, b: number) => first <= b && lastStart >= a;
  switch (when) {
    case "today":
      return overlapsStart(today, today) || (isLive(e, now) && overlaps(today, today));
    case "tomorrow":
      return overlapsStart(today + DAY, today + DAY);
    case "week":
      return overlapsStart(today, today + 6 * DAY) || isLive(e, now);
    case "weekend": {
      const dow = tzParts(now).dow; // 0 dom … 6 sáb
      const fri = dow === 0 ? today - 2 * DAY : today + (5 - dow) * DAY;
      const sun = fri + 2 * DAY;
      return overlapsStart(Math.max(today, fri), sun);
    }
    default:
      return true;
  }
}

export function sortByStart(list: EventRow[], now: Date) {
  return [...list].sort((a, b) => displayStart(a, now).getTime() - displayStart(b, now).getTime());
}

export function mapsLink(e: EventRow) {
  const lat = e.venue?.lat ?? e.lat, lng = e.venue?.lng ?? e.lng;
  if (lat != null && lng != null) return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const q = [placeName(e), e.venue?.address || e.place_address, e.city, e.state].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function hashStr(s: string) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

export function initials(name: string) {
  return name
    .replace(/[^\p{L}\p{N} ]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}
