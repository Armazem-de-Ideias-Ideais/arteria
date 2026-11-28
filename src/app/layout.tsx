import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { SITE_URL } from "@/lib/constants";
import { getMyMarks } from "@/lib/data";
import { DICT } from "@/lib/i18n";
import { getLang, getSession } from "@/lib/server-utils";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["opsz"] });
const body = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-body", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const t = DICT[lang];
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `Artéria · ${t.tagline}`, template: "%s · Artéria" },
    description:
      lang === "pt"
        ? "Agenda cultural da cidade: shows, teatro, exposições, saraus e festas. Artistas e espaços publicam seus eventos de graça."
        : "The city's cultural agenda: gigs, theater, exhibitions, poetry nights and parties. Artists and venues post their events for free.",
    applicationName: "Artéria",
    appleWebApp: { capable: true, title: "Artéria", statusBarStyle: "default" },
    openGraph: { siteName: "Artéria", type: "website", locale: lang === "pt" ? "pt_BR" : "en_US" },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F4EEE3" },
    { media: "(prefers-color-scheme: dark)", color: "#121010" },
  ],
};

// Aplica o tema escolhido antes da primeira pintura (evita "piscar")
const themeScript = `try{var t=JSON.parse(localStorage.getItem("arteria:theme")||'"auto"');if(t!=="auto")document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const { user, profile } = await getSession();
  const marks = user ? await getMyMarks(user.id) : { going: [], saved: [], follows: [] };
  return (
    <html lang={lang === "pt" ? "pt-BR" : "en"} className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <AppProvider lang={lang} userId={user?.id ?? null} profile={profile} going={marks.going} saved={marks.saved} follows={marks.follows}>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
