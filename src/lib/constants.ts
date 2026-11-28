export type Lang = "pt" | "en";

export const CATEGORIES = [
  { id: "musica", pt: "Música", en: "Music", hex: "#2E4A9E" },
  { id: "teatro", pt: "Teatro", en: "Theater", hex: "#B0731A" },
  { id: "visuais", pt: "Artes visuais", en: "Visual arts", hex: "#2F7D5B" },
  { id: "danca", pt: "Dança", en: "Dance", hex: "#B83A86" },
  { id: "cinema", pt: "Cinema", en: "Film", hex: "#1F6F7A" },
  { id: "literatura", pt: "Literatura", en: "Literature", hex: "#6B4AA0" },
  { id: "humor", pt: "Humor", en: "Comedy", hex: "#D0612A" },
  { id: "festas", pt: "Festas e feiras", en: "Fairs & parties", hex: "#6E7B1E" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];
export const CAT: Record<string, (typeof CATEGORIES)[number]> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
);
export const catColor = (id: string) => `var(--c-${id})`;

export const ACCESS: Record<string, { pt: string; en: string }> = {
  livre: { pt: "Livre para todas as idades", en: "All ages" },
  "12": { pt: "Classificação 12 anos", en: "Ages 12+" },
  "16": { pt: "Classificação 16 anos", en: "Ages 16+" },
  "18": { pt: "Para maiores de 18", en: "Ages 18+" },
  libras: { pt: "Intérprete de Libras", en: "Sign language interpreter" },
  cadeirante: { pt: "Acessível para cadeira de rodas", en: "Wheelchair accessible" },
  legenda: { pt: "Legendas em português", en: "Portuguese subtitles" },
  audiodescricao: { pt: "Audiodescrição", en: "Audio description" },
};

export const DEFAULT_CITY = { city: "Santa Maria", state: "RS", lat: -29.6847, lng: -53.807 };

export const UFS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

export const DEMO = {
  password: "demo-arteria-2026",
  artist: { email: "retalho.demo@arteria.armazemdeideias.org", name: "Cia. Retalho" },
  venue: { email: "armazem.demo@arteria.armazemdeideias.org", name: "Armazém Sonoro" },
};

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://arteria.armazemdeideias.org";
