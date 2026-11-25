import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { GalleryForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getGalleryPanel } from "@/server/queries/panel";

export const metadata = { title: "Galeri öğesi" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/galeri/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const cats = (await db.galleryItem.findMany({ where: { category: { not: null } }, distinct: ["category"], select: { category: true } })).map((c) => c.category!).filter(Boolean);
  const back = <ButtonLink href="/panel/icerik/galeri" secondary>← Galeri</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Galeriye ekle" actions={back} /><GalleryForm categories={cats} /></>);
  if (!isId(id)) notFound();
  const d = await getGalleryPanel(id);
  if (!d) notFound();
  const r = d.row;
  return (
    <>
      <PageHeader title={r.caption || "Galeri öğesi"} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <GalleryForm categories={cats} g={{ id: r.id, caption: r.caption, category: r.category, sortOrder: r.sortOrder, isPublished: r.isPublished, media: d.media.get(r.mediaId) ?? null }} />
      <DeleteContentBox kind="gallery" id={r.id} message="Galeri öğesi kaldırılsın mı? (Dosya medya kütüphanesinde kalır.)" />
    </>
  );
}
