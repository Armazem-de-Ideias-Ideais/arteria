"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/constants";
import { DICT, type Dict } from "@/lib/i18n";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type FollowKey = `${"artist" | "venue"}:${string}`;
type Theme = "auto" | "light" | "dark";

type Ctx = {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
  userId: string | null;
  profile: Profile | null;
  going: Set<string>;
  saved: Set<string>;
  follows: Set<FollowKey>;
  toggleGoing: (eventId: string) => void;
  toggleSaved: (eventId: string) => void;
  toggleFollow: (type: "artist" | "venue", id: string) => void;
  toast: string | null;
  showToast: (msg: string) => void;
  theme: Theme;
  setTheme: (t: Theme) => void;
  now: Date;
  signOut: () => Promise<void>;
};

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp fora do AppProvider");
  return c;
};

const LS = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem("arteria:" + k);
      return v ? (JSON.parse(v) as T) : d;
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem("arteria:" + k, JSON.stringify(v));
    } catch {}
  },
};

export function AppProvider(props: {
  children: React.ReactNode;
  lang: Lang;
  userId: string | null;
  profile: Profile | null;
  going: string[];
  saved: string[];
  follows: FollowKey[];
}) {
  const router = useRouter();
  const [lang, setLangState] = useState<Lang>(props.lang);
  const [going, setGoing] = useState(() => new Set(props.going));
  const [saved, setSaved] = useState(() => new Set(props.saved));
  const [follows, setFollows] = useState(() => new Set(props.follows));
  const [toast, setToast] = useState<string | null>(null);
  const [theme, setThemeState] = useState<Theme>("auto");
  const [now, setNow] = useState(() => new Date());
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const userId = props.userId;
  const t = DICT[lang];

  // Atualiza o "agora" a cada minuto (para o selo Acontecendo agora)
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(i);
  }, []);

  // Sincroniza estado vindo do servidor (ex.: depois de entrar/sair)
  useEffect(() => setLangState(props.lang), [props.lang]);
  useEffect(() => {
    if (userId) {
      setGoing(new Set(props.going));
      setSaved(new Set(props.saved));
      setFollows(new Set(props.follows));
    } else {
      setGoing(new Set(LS.get<string[]>("going", [])));
      setSaved(new Set(LS.get<string[]>("saved", [])));
      setFollows(new Set(LS.get<FollowKey[]>("follows", [])));
    }
  }, [userId, props.going, props.saved, props.follows]);

  // Ao entrar: leva para a conta o que foi marcado sem login
  useEffect(() => {
    if (!userId) return;
    const lg = LS.get<string[]>("going", []), ls = LS.get<string[]>("saved", []), lf = LS.get<FollowKey[]>("follows", []);
    if (!lg.length && !ls.length && !lf.length) return;
    const sb = supabaseBrowser();
    (async () => {
      const g = lg.filter((id) => !props.going.includes(id)).map((event_id) => ({ event_id }));
      const s = ls.filter((id) => !props.saved.includes(id)).map((event_id) => ({ event_id }));
      const f = lf
        .filter((k) => !props.follows.includes(k))
        .map((k) => ({ target_type: k.split(":")[0], target_id: k.split(":")[1] }));
      if (g.length) await sb.from("going").upsert(g, { ignoreDuplicates: true });
      if (s.length) await sb.from("saves").upsert(s, { ignoreDuplicates: true });
      if (f.length) await sb.from("follows").upsert(f, { ignoreDuplicates: true });
      LS.set("going", []);
      LS.set("saved", []);
      LS.set("follows", []);
      router.refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  useEffect(() => {
    setThemeState(LS.get<Theme>("theme", "auto"));
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const setLang = useCallback(
    (l: Lang) => {
      setLangState(l);
      document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
      document.documentElement.lang = l === "pt" ? "pt-BR" : "en";
      if (userId) supabaseBrowser().from("profiles").update({ lang: l }).eq("id", userId).then(() => {});
      router.refresh();
    },
    [router, userId],
  );

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th);
    LS.set("theme", th);
    const el = document.documentElement;
    if (th === "auto") el.removeAttribute("data-theme");
    else el.setAttribute("data-theme", th);
  }, []);

  const toggleIn = useCallback(
    async <K extends string>(
      set: Set<K>,
      setter: (s: Set<K>) => void,
      key: K,
      lsKey: string,
      table: string,
      row: Record<string, string>,
      msg: string,
    ) => {
      const next = new Set(set);
      const adding = !next.has(key);
      if (adding) next.add(key);
      else next.delete(key);
      setter(next);
      if (adding) showToast(msg);
      if (!userId) {
        LS.set(lsKey, [...next]);
        return;
      }
      const sb = supabaseBrowser();
      const { error } = adding
        ? await sb.from(table).insert(row)
        : await Object.entries(row).reduce((q, [k, v]) => q.eq(k, v), sb.from(table).delete().eq("user_id", userId));
      if (error && error.code !== "23505") {
        setter(set);
        showToast(DICT[lang].genericError);
      }
    },
    [userId, showToast, lang],
  );

  const value = useMemo<Ctx>(
    () => ({
      lang,
      t,
      setLang,
      userId,
      profile: props.profile,
      going,
      saved,
      follows,
      toggleGoing: (id) => toggleIn(going, setGoing, id, "going", "going", { event_id: id }, t.toastGoing),
      toggleSaved: (id) => toggleIn(saved, setSaved, id, "saved", "saves", { event_id: id }, t.toastSaved),
      toggleFollow: (type, id) =>
        toggleIn(follows, setFollows, `${type}:${id}` as FollowKey, "follows", "follows", { target_type: type, target_id: id }, t.toastFollow),
      toast,
      showToast,
      theme,
      setTheme,
      now,
      signOut: async () => {
        document.cookie = "fx_user=; path=/; max-age=0";
        await supabaseBrowser().auth.signOut().catch(() => {});
        router.push("/");
        router.refresh();
      },
    }),
    [lang, t, setLang, userId, props.profile, going, saved, follows, toggleIn, toast, showToast, theme, setTheme, now, router],
  );

  return <AppCtx.Provider value={value}>{props.children}</AppCtx.Provider>;
}
