"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEMO, UFS } from "@/lib/constants";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useApp } from "./AppProvider";
import { Button, Field, Icon, inputCls, Symbol, TopBar } from "./ui";

type Role = "public" | "artist" | "venue";
const FIXTURES = process.env.NEXT_PUBLIC_FIXTURES === "1";

export function AuthClient({ next, initialMode, initialRole, city: c0, state: s0 }: { next: string; initialMode: "signup" | "login"; initialRole?: Role; city: string; state: string }) {
  const { t, lang } = useApp();
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState<Role>(initialRole || "artist");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [city, setCity] = useState(c0);
  const [state, setState] = useState(s0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);

  const go = (r: Role) => {
    router.push(next || (r === "public" ? "/" : "/painel"));
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = supabaseBrowser();
    try {
      if (mode === "signup") {
        const { data, error } = await sb.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim(), role, city: city.trim(), state, lang },
            emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next || (role === "public" ? "/" : "/painel"))}`,
          },
        });
        if (error) throw error;
        if (data.session) go(role);
        else setMsg({ kind: "info", text: t.checkEmail });
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        const r = (data.user?.user_metadata?.role as Role) || "public";
        go(r);
      }
    } catch (err) {
      const m = (err as { message?: string; code?: string }).message || "";
      setMsg({
        kind: "error",
        text: /invalid login/i.test(m)
          ? t.wrongLogin
          : /already registered|already exists/i.test(m)
            ? lang === "pt" ? "Este e-mail já tem conta. Use “Já tenho conta”." : "This email already has an account. Use “I have an account”."
            : /password/i.test(m)
              ? t.passwordHint
              : `${t.genericError}${m ? ` (${m})` : ""}`,
      });
    } finally {
      setBusy(false);
    }
  };

  const demo = async (who: "artist" | "venue") => {
    setBusy(true);
    if (FIXTURES) {
      document.cookie = `fx_user=${who}; path=/`;
      go(who);
      return;
    }
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: DEMO[who].email, password: DEMO.password });
    setBusy(false);
    if (error) setMsg({ kind: "error", text: `${t.genericError} (${error.message})` });
    else go(who);
  };

  const roles: { id: Role; icon: string; title: string; sub: string }[] = [
    { id: "public", icon: "compass", title: t.authPublic, sub: t.authPublicSub },
    { id: "artist", icon: "ticket", title: t.authArtist, sub: t.authArtistSub },
    { id: "venue", icon: "pin", title: t.authVenue, sub: t.authVenueSub },
  ];

  return (
    <div>
      <TopBar title={mode === "signup" ? t.signUp : t.signIn} />
      <div className="mx-auto max-w-lg px-4 pt-4">
        <Symbol className="w-12 h-12" />
        <h1 className="font-display font-extrabold text-[32px] tracking-[-0.03em] mt-3 leading-tight">{t.authTitle}</h1>

        <div className="mt-4 grid grid-cols-2 rounded-full bg-chip p-1" role="tablist">
          {(["signup", "login"] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => (setMode(m), setMsg(null))} className={`rounded-full py-2.5 font-bold ${mode === m ? "bg-surface shadow-sm" : "text-muted"}`}>
              {m === "signup" ? t.signUp : t.haveAccount}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="mt-5 grid gap-4">
          {mode === "signup" && (
            <>
              <p className="text-muted -mb-1">{t.authSub}</p>
              <div className="grid gap-2" role="radiogroup">
                {roles.map((r) => (
                  <button
                    type="button"
                    key={r.id}
                    role="radio"
                    aria-checked={role === r.id}
                    onClick={() => setRole(r.id)}
                    className={`flex items-center gap-3 rounded-2xl p-3.5 text-left border-2 ${role === r.id ? "border-ink bg-surface" : "border-line bg-surface/60"}`}
                  >
                    <span className={`w-10 h-10 rounded-full grid place-items-center shrink-0 ${role === r.id ? "bg-brandred text-paper" : "bg-chip"}`}>
                      <Icon name={r.icon} />
                    </span>
                    <span className="flex-1">
                      <b className="block">{r.title}</b>
                      <span className="text-[14px] text-muted">{r.sub}</span>
                    </span>
                    {role === r.id && <Icon name="check" className="w-5 h-5" strokeWidth={3} />}
                  </button>
                ))}
              </div>
              <Field label={role === "artist" ? t.nameArtist : role === "venue" ? t.nameVenue : t.name}>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} autoComplete={role === "public" ? "name" : "organization"} />
              </Field>
              {role !== "public" && (
                <div className="grid grid-cols-[1fr_90px] gap-3">
                  <Field label={t.city}>
                    <input className={inputCls} value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
                  </Field>
                  <Field label={t.state}>
                    <select className={inputCls} value={state} onChange={(e) => setState(e.target.value)}>
                      {UFS.map((u) => (
                        <option key={u}>{u}</option>
                      ))}
                    </select>
                  </Field>
                </div>
              )}
            </>
          )}
          <Field label={t.email}>
            <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="voce@exemplo.com" />
          </Field>
          <Field label={t.password} hint={mode === "signup" ? t.passwordHint : undefined}>
            <input className={inputCls} type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === "signup" ? 8 : 1} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
          </Field>
          {msg && (
            <p role="alert" className={`rounded-xl px-3.5 py-3 text-[15px] ${msg.kind === "error" ? "bg-[var(--red)]/10 text-redtext" : "bg-chip"}`}>
              {msg.text}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full h-12">
            {busy ? "…" : mode === "signup" ? t.signUp : t.signIn}
          </Button>
        </form>

        <div className="mt-8 rounded-[20px] bg-chip p-4">
          <b className="font-display text-[17px]">{t.demoTitle}</b>
          <p className="text-[14px] text-muted mt-1">{t.demoSub}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={busy} onClick={() => demo("artist")} className="text-[15px] px-3">
              {DEMO.artist.name}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => demo("venue")} className="text-[15px] px-3">
              {DEMO.venue.name}
            </Button>
          </div>
        </div>
        <p className="text-center text-[13px] text-muted mt-6">
          <Link href="/" className="underline">
            {t.nav.discover}
          </Link>
        </p>
      </div>
    </div>
  );
}
