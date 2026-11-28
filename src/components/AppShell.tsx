"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useApp } from "./AppProvider";
import { Icon, LangToggle, Symbol, Wordmark } from "./ui";

const TABS = [
  { href: "/", key: "discover", icon: "compass" },
  { href: "/mapa", key: "map", icon: "map" },
  { href: "/publicar", key: "publish", icon: "plus" },
  { href: "/salvos", key: "saved", icon: "bookmark" },
  { href: "/perfil", key: "me", icon: "user" },
] as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t, toast } = useApp();
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const fullBleed = path.startsWith("/mapa");

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Cabeçalho para telas grandes */}
      <header className="hidden lg:block sticky top-0 z-40 bg-bg/90 backdrop-blur border-b border-line">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2" aria-label="Artéria">
            <Symbol className="w-8 h-8" />
            <Wordmark className="text-[28px]" />
          </Link>
          <nav className="flex items-center gap-1 ml-4">
            {TABS.filter((x) => x.key !== "publish").map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                className={`px-3.5 py-2 rounded-full font-bold text-[15px] ${active(tab.href) ? "bg-ink text-bg" : "hover:bg-chip"}`}
              >
                {t.nav[tab.key]}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/busca" className="w-10 h-10 grid place-items-center rounded-full bg-chip" aria-label={t.search}>
              <Icon name="search" />
            </Link>
            <LangToggle />
            <Link href="/publicar" className="inline-flex items-center gap-2 rounded-full bg-brandred text-paper font-bold px-4 py-2.5">
              <Icon name="plus" className="w-4 h-4" strokeWidth={3} />
              {t.publishEvent}
            </Link>
          </div>
        </div>
      </header>

      <main className={`flex-1 ${fullBleed ? "" : "pb-28 lg:pb-16"}`}>{children}</main>

      {!fullBleed && (
        <footer className="hidden lg:block border-t border-line py-8 text-center text-[14px] text-muted">
          <Wordmark className="text-[20px] text-ink" /> <span className="mx-2">·</span> {t.tagline} <span className="mx-2">·</span> {t.footer}
        </footer>
      )}

      {/* Barra inferior no celular */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-bg border-t border-line"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Menu"
      >
        <div className="mx-auto max-w-xl grid grid-cols-5 items-end h-[68px]">
          {TABS.map((tab) =>
            tab.key === "publish" ? (
              <Link key={tab.href} href={tab.href} className="grid place-items-center -mt-5" aria-label={t.nav.publish}>
                <span className="w-14 h-14 rounded-full bg-brandred text-paper grid place-items-center shadow-lg">
                  <Icon name="plus" className="w-7 h-7" strokeWidth={2.5} />
                </span>
              </Link>
            ) : (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center gap-0.5 pb-2.5 pt-2 text-[12px] font-bold ${active(tab.href) ? "text-ink" : "text-muted"}`}
                aria-current={active(tab.href) ? "page" : undefined}
              >
                <Icon name={tab.icon} className="w-[22px] h-[22px]" />
                {t.nav[tab.key]}
                <i className={`w-1 h-1 rounded-full ${active(tab.href) ? "bg-brandred" : "bg-transparent"}`} />
              </Link>
            ),
          )}
        </div>
      </nav>

      <div aria-live="polite" className="fixed z-50 left-1/2 -translate-x-1/2 bottom-40 lg:bottom-8 pointer-events-none">
        {toast && <div className="sheet-in rounded-full bg-ink text-bg font-bold text-[15px] px-4 py-2.5 shadow-lg whitespace-nowrap">{toast}</div>}
      </div>
    </div>
  );
}
