import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listGalleryPanel } from "@/server/queries/panel";

export const metadata = { title: "Galeri" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/galeri">) {
  const { rows, media } = await listGalleryPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Galeri" actions={<ButtonLink href="/panel/icerik/galeri/yeni">+ Galeriye ekle</ButtonLink>} />
      <ContentTabs active="galeri" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList kind="gallery" base="/panel/icerik/galeri" rows={rows.map((r) => ({ id: r.id, title: r.caption || media.get(r.mediaId)?.alt || "Adsız", subtitle: r.category ?? undefined, published: r.isPublished, thumb: media.get(r.mediaId) ?? null }))} />
    </>
  );
}
