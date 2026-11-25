import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { TrainerForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getTrainerPanel } from "@/server/queries/panel";

export const metadata = { title: "Eğitmen" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/egitmenler/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/egitmenler" secondary>← Eğitmenler</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni eğitmen" actions={back} /><TrainerForm /></>);
  if (!isId(id)) notFound();
  const d = await getTrainerPanel(id);
  if (!d) notFound();
  const r = d.row;
  return (
    <>
      <PageHeader title={r.name} description={`/egitmenler/${r.slug}`} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <TrainerForm t={{ id: r.id, name: r.name, slug: r.slug, title: r.title, bio: r.bio, specialties: r.specialties, certificates: r.certificates, instagramUrl: r.instagramUrl, sortOrder: r.sortOrder, isPublished: r.isPublished, photo: (r.photoId && d.media.get(r.photoId)) || null }} />
      <DeleteContentBox kind="trainer" id={r.id} message="Bu eğitmen silinsin mi? Atandığı üye ve derslerde eğitmen alanı boşalır." />
    </>
  );
}
