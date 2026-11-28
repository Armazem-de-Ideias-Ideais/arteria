import { AuthClient } from "@/components/AuthClient";
import { getCity } from "@/lib/server-utils";

export const metadata = { title: "Entrar" };

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ next?: string; modo?: string; papel?: string }> }) {
  const sp = await searchParams;
  const { city, state } = await getCity();
  const next = sp.next && sp.next.startsWith("/") && !sp.next.startsWith("//") ? sp.next : "";
  return <AuthClient next={next} initialMode={sp.modo === "entrar" ? "login" : "signup"} initialRole={sp.papel === "publico" ? "public" : sp.papel === "espaco" ? "venue" : sp.papel === "artista" ? "artist" : undefined} city={city} state={state} />;
}
