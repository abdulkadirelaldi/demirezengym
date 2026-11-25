import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listTrainersPanel } from "@/server/queries/panel";

export const metadata = { title: "Eğitmenler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/egitmenler">) {
  const { rows, media } = await listTrainersPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Eğitmenler" actions={<ButtonLink href="/panel/icerik/egitmenler/yeni">+ Yeni eğitmen</ButtonLink>} />
      <ContentTabs active="egitmenler" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList kind="trainer" base="/panel/icerik/egitmenler" rows={rows.map((r) => ({ id: r.id, title: r.name, subtitle: r.title, published: r.isPublished, thumb: (r.photoId && media.get(r.photoId)) || null }))} />
    </>
  );
}
