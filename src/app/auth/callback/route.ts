import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Link de confirmação de e-mail (e futuros logins sociais) volta para cá.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const next = url.searchParams.get("next") || "/perfil";
  if (code) {
    const sb = await supabaseServer();
    await sb.auth.exchangeCodeForSession(code);
  }
  return NextResponse.redirect(new URL(next.startsWith("/") ? next : "/perfil", url.origin));
}
