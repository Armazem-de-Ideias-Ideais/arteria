import { redirect } from "next/navigation";
import { EditPageClient } from "@/components/EditPageClient";
import { getMyPage } from "@/lib/data";
import { getSession } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Editar página" };

export default async function EditPage() {
  const { user, profile } = await getSession();
  if (!user || !profile) redirect("/entrar?modo=entrar&next=/perfil/pagina");
  if (profile.role === "public") redirect("/perfil");
  const page = await getMyPage(user.id, profile.role);
  if (!page) redirect("/perfil");
  return <EditPageClient role={profile.role} page={page} userId={user.id} />;
}
