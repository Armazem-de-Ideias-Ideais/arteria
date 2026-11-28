import type { EventRow } from "./types";

export async function shareOrCopy(data: { title: string; text: string; url: string }): Promise<"shared" | "copied" | "none"> {
  try {
    if (navigator.share) {
      await navigator.share(data);
      return "shared";
    }
  } catch (e) {
    if ((e as Error).name === "AbortError") return "none";
  }
  try {
    await navigator.clipboard.writeText(data.url);
    return "copied";
  } catch {
    return "none";
  }
}

const icsDate = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");

/** Baixa um arquivo .ics para pôr o evento na agenda do celular. */
export function downloadIcs(ev: EventRow, title: string) {
  const place = [ev.venue?.name || ev.place_name, ev.venue?.address || ev.place_address, ev.city, ev.state].filter(Boolean).join(", ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Arteria//PT",
    "BEGIN:VEVENT",
    `UID:${ev.id}@arteria`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(new Date(ev.starts_at))}`,
    `DTEND:${icsDate(new Date(ev.ends_at))}`,
    ...(ev.daily_until ? [`RRULE:FREQ=DAILY;UNTIL=${icsDate(new Date(ev.daily_until))}`] : []),
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(place)}`,
    `URL:${location.href}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT1H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${ev.slug}.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
