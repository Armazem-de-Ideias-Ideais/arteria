"use client";

import { useRouter } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon } from "./ui";

export function CityPicker({ city, state, cities }: { city: string; state: string; cities: { city: string; state: string }[] }) {
  const router = useRouter();
  const { lang } = useApp();
  const list = cities.some((c) => c.city === city && c.state === state) ? cities : [{ city, state }, ...cities];
  return (
    <label className="relative inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink cursor-pointer">
      <Icon name="pin" className="w-4 h-4" />
      <span className="font-bold">
        {city}, {state}
      </span>
      {list.length > 1 && <Icon name="chevron" className="w-3.5 h-3.5 rotate-90" />}
      <select
        className="absolute inset-0 opacity-0 cursor-pointer"
        aria-label={lang === "pt" ? "Escolher cidade" : "Choose city"}
        value={`${city}|${state}`}
        onChange={(e) => {
          document.cookie = `city=${encodeURIComponent(e.target.value)}; path=/; max-age=31536000; samesite=lax`;
          router.refresh();
        }}
      >
        {list.map((c) => (
          <option key={`${c.city}|${c.state}`} value={`${c.city}|${c.state}`}>
            {c.city}, {c.state}
          </option>
        ))}
      </select>
    </label>
  );
}
