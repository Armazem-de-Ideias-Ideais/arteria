"use client";

import Link from "next/link";
import { CAT, catColor } from "@/lib/constants";
import { dowShort, hashStr, initials, monthShort, tzParts } from "@/lib/format";
import { useApp } from "./AppProvider";

const ICONS: Record<string, React.ReactNode> = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  map: (
    <>
      <path d="M9 4L3 6.5v13L9 17l6 2.5 6-2.5v-13L15 6.5z" />
      <path d="M9 4v13M15 6.5v13" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  bookmark: <path d="M6 4h12v16l-6-4-6 4z" />,
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </>
  ),
  back: <path d="M15 5l-7 7 7 7" />,
  chevron: <path d="M9 5l7 7-7 7" />,
  share: (
    <>
      <path d="M12 3v13" />
      <path d="M7 8l5-5 5 5" />
      <path d="M5 13v7h14v-7" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  ticket: (
    <>
      <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z" />
      <path d="M14 6v12" strokeDasharray="2 2" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  route: (
    <>
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="6" r="2" />
      <path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6" />
    </>
  ),
  access: (
    <>
      <circle cx="12" cy="4.5" r="1.8" />
      <path d="M6 8.5l6 1 6-1M12 9.5v5M9 21l3-6.5 3 6.5" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  image: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="9" cy="10" r="1.8" />
      <path d="M21 16l-5-5-8 8" />
    </>
  ),
  chart: <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  bell: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  instagram: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r=".8" fill="currentColor" />
    </>
  ),
};

export function Icon({ name, className = "w-5 h-5", strokeWidth = 2 }: { name: string; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export function Wordmark({ className = "", dot = "#C81D34" }: { className?: string; dot?: string }) {
  return (
    <span className={`font-display font-extrabold tracking-[-0.045em] leading-none whitespace-nowrap ${className}`} style={{ fontVariationSettings: '"opsz" 96' }}>
      artéria
      <span aria-hidden="true" style={{ display: "inline-block", width: ".2em", height: ".2em", borderRadius: "50%", background: dot, marginLeft: ".03em" }} />
    </span>
  );
}

export function Symbol({ className = "", line = "currentColor", dot = "#C81D34" }: { className?: string; line?: string; dot?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      <g fill="none" stroke={line} strokeWidth="11" strokeLinecap="round">
        <path d="M12 20 C46 20 52 60 84 60" />
        <path d="M12 100 C46 100 52 60 84 60" />
        <path d="M12 60 H84" />
      </g>
      <circle cx="90" cy="60" r="17" fill={dot} />
    </svg>
  );
}

export const PulseDot = () => <span className="pulse-dot" />;

export function CategoryChip({ cat, small, active, onClick }: { cat: string; small?: boolean; active?: boolean; onClick?: () => void }) {
  const { lang } = useApp();
  const c = CAT[cat];
  if (!c) return null;
  const cls = `w-fit inline-flex items-center gap-2 rounded-full font-bold whitespace-nowrap transition-colors ${
    small ? "text-[13px] px-2.5 py-1" : "text-[15px] px-3.5 py-2"
  } ${active ? "bg-ink text-bg" : "bg-chip text-ink"}`;
  const dot = (
    <i className="rounded-full shrink-0" style={{ width: small ? 9 : 11, height: small ? 9 : 11, background: catColor(cat), outline: active ? "2px solid var(--bg)" : "none" }} />
  );
  return onClick ? (
    <button type="button" onClick={onClick} aria-pressed={!!active} className={cls}>
      {dot}
      {c[lang]}
    </button>
  ) : (
    <span className={cls}>
      {dot}
      {c[lang]}
    </span>
  );
}

const COVER_PATHS = [
  ["M120 -10 C200 40 200 120 340 120", "M180 -10 C240 50 260 90 340 80", "M60 210 C160 160 220 170 340 160"],
  ["M-10 40 C80 40 120 120 340 110", "M-10 80 C90 80 140 150 340 150", "M300 -10 C300 60 260 90 200 90"],
  ["M40 -10 V210", "M90 -10 C90 90 200 90 340 90", "M150 210 C150 150 230 140 340 140"],
  ["M-10 150 C100 150 140 40 340 40", "M200 210 C200 120 280 100 340 100", "M-10 190 H340"],
];

/** Capa do evento: foto, ou cartaz automático na cor da categoria. */
export function Cover({
  id,
  cat,
  photo,
  date,
  size = "md",
  className = "",
}: {
  id: string;
  cat: string;
  photo?: string | null;
  date: Date;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { lang } = useApp();
  const paths = COVER_PATHS[hashStr(id) % COVER_PATHS.length];
  const big = size === "lg", sm = size === "sm";
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: catColor(cat), color: "#FBF8F2" }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
      ) : (
        <svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <g fill="none" stroke="#FBF8F2" strokeOpacity=".2" strokeWidth="11" strokeLinecap="round">
            {paths.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        </svg>
      )}
      {photo && <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(22,18,17,.65), transparent 55%)" }} />}
      <div className={`absolute font-display font-extrabold leading-[.85] tracking-[-0.03em] ${sm ? "left-2.5 bottom-2" : "left-4 bottom-3"}`}>
        <b className={`block ${big ? "text-[64px]" : sm ? "text-[30px]" : "text-[46px]"}`}>{String(tzParts(date).d).padStart(2, "0")}</b>
        <small className={`${big ? "text-[17px]" : sm ? "text-[10px]" : "text-[14px]"} tracking-[.08em] font-bold`}>
          {monthShort(date, lang)} · {dowShort(date, lang)}
        </small>
      </div>
    </div>
  );
}

export function Avatar({ name, url, cat, size = 44, className = "" }: { name: string; url?: string | null; cat?: string; size?: number; className?: string }) {
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" width={size} height={size} className={`rounded-full object-cover shrink-0 ${className}`} style={{ width: size, height: size }} />
  ) : (
    <span
      className={`rounded-full grid place-items-center shrink-0 font-display font-extrabold text-paper ${className}`}
      style={{ width: size, height: size, background: cat ? catColor(cat) : "var(--ink)", fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

export function TopBar({ title, backHref, right }: { title?: string; backHref?: string; right?: React.ReactNode }) {
  const { t } = useApp();
  return (
    <div className="sticky top-0 z-30 bg-bg/90 backdrop-blur border-b border-line lg:static lg:bg-transparent lg:border-0 lg:backdrop-blur-0">
      <div className="mx-auto max-w-5xl flex items-center gap-2 px-3 h-14">
        <BackButton href={backHref} label={t.back} />
        <h1 className="font-display font-bold text-[19px] truncate flex-1">{title}</h1>
        {right}
      </div>
    </div>
  );
}

export function BackButton({ href, label }: { href?: string; label: string }) {
  const cls = "w-10 h-10 grid place-items-center rounded-full hover:bg-chip";
  const onClick = (e: React.MouseEvent) => {
    if (!href && typeof window !== "undefined" && window.history.length > 1) {
      e.preventDefault();
      window.history.back();
    }
  };
  return (
    <Link href={href || "/"} onClick={onClick} className={cls} aria-label={label}>
      <Icon name="back" />
    </Link>
  );
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang, setLang } = useApp();
  return (
    <div className={`inline-flex rounded-full border border-line bg-surface p-0.5 text-[13px] font-bold ${className}`} role="group" aria-label="Idioma / Language">
      {(["pt", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`px-2.5 py-1 rounded-full uppercase ${lang === l ? "bg-ink text-bg" : "text-muted"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

export function Section({ title, right, children, className = "" }: { title: string; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mt-7 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 mb-3">
        <h2 className="font-display font-bold text-[21px] tracking-[-0.01em]">{title}</h2>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="font-bold text-[15px]">{label}</span>
      {children}
      {hint && <span className="text-[13px] text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-[16px] placeholder:text-muted focus:outline-none focus:border-ink focus:ring-2 focus:ring-[var(--ink)]/10";

export function Button({
  children,
  variant = "red",
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "red" | "ink" | "ghost" | "outline" }) {
  const v = {
    red: "bg-brandred text-paper hover:brightness-110",
    ink: "bg-ink text-bg",
    ghost: "bg-chip text-ink",
    outline: "border border-line bg-surface text-ink",
  }[variant];
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-full font-bold px-5 py-3 text-[16px] transition disabled:opacity-50 ${v} ${className}`}
    >
      {children}
    </button>
  );
}
