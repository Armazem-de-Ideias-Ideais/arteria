import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/DashboardClient";
import { getMyEvents, getMyPage, getViewsLast7 } from "@/lib/data";
import { getSession } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel do produtor" };

export default async function PainelPage() {
  const { user, profile } = await getSession();
  if (!user || !profile) redirect("/entrar?modo=entrar&next=/painel");
  if (profile.role === "public") redirect("/perfil");
  const [events, page] = await Promise.all([getMyEvents(user.id), getMyPage(user.id, profile.role)]);
  const days = await getViewsLast7(events.map((e) => e.id));
  return <DashboardClient name={page?.name || profile.name} role={profile.role} events={events} days={days} />;
}
