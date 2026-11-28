import Link from "next/link";
import { PublishClient } from "@/components/PublishClient";
import { getEventById, getMyPage, listArtists, listVenues } from "@/lib/data";
import { DICT } from "@/lib/i18n";
import { getLang, getSession } from "@/lib/server-utils";

export const dynamic = "force-dynamic";
export const metadata = { title: "Publicar evento" };

export default async function PublicarPage({ searchParams }: { searchParams: Promise<{ editar?: string }> }) {
  const { editar } = await searchParams;
  const [{ user, profile }, lang] = await Promise.all([getSession(), getLang()]);
  const t = DICT[lang];

  if (!user || !profile || profile.role === "public") {
    return (
      <div className="mx-auto max-w-lg px-4 pt-10 text-center">
        <h1 className="font-display font-extrabold text-[30px] tracking-[-0.03em]">{t.pub.title}</h1>
        <p className="text-muted mt-3 text-[17px]">{profile?.role === "public" ? t.pub.publicCantPublish : t.pub.loginFirst}</p>
        <div className="mt-6 flex flex-col gap-2 items-center">
          <Link href={`/entrar?papel=artista&next=/publicar`} className="rounded-full bg-brandred text-paper font-bold px-6 py-3">
            {t.signUp}
          </Link>
          {!user && (
            <Link href="/entrar?modo=entrar&next=/publicar" className="rounded-full border border-line font-bold px-6 py-3">
              {t.haveAccount}
            </Link>
          )}
        </div>
      </div>
    );
  }

  const page = await getMyPage(user.id, profile.role);
  const city = page?.city || "Santa Maria";
  const [venues, artists, editing] = await Promise.all([listVenues({ city }), listArtists(), editar ? getEventById(editar) : Promise.resolve(null)]);
  const canEdit = editing && (editing.created_by === user.id || profile.is_admin);

  return (
    <PublishClient
      userId={user.id}
      role={profile.role}
      page={page ? { id: page.id, slug: page.slug, name: page.name, city: page.city, state: page.state, lat: "lat" in page ? page.lat : null, lng: "lng" in page ? page.lng : null } : null}
      venues={venues.map((v) => ({ id: v.id, name: v.name, neighborhood: v.neighborhood, address: v.address, city: v.city, state: v.state, lat: v.lat, lng: v.lng }))}
      artists={artists.map((a) => ({ id: a.id, name: a.name, kind: a.kind, city: a.city }))}
      editing={canEdit ? editing : null}
    />
  );
}
