import { MeClient } from "@/components/MeClient";
import { getFollowed, getMyMarks, getMyPage } from "@/lib/data";
import { getSession } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Perfil" };

export default async function PerfilPage() {
  const { user, profile } = await getSession();
  if (!user || !profile) return <MeClient profile={null} page={null} followed={[]} />;
  const [page, marks] = await Promise.all([getMyPage(user.id, profile.role), getMyMarks(user.id)]);
  const followed = await getFollowed(marks.follows);
  return (
    <MeClient
      profile={profile}
      email={"email" in user ? (user.email as string | undefined) : undefined}
      page={page ? { slug: page.slug, name: page.name, avatar: "avatar_url" in page ? page.avatar_url : null, cat: "categories" in page ? page.categories[0] : undefined } : null}
      followed={followed}
    />
  );
}
