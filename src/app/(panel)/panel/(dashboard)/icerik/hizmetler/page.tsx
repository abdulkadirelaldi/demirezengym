import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listServicesPanel } from "@/server/queries/panel";

export const metadata = { title: "Hizmetler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/hizmetler">) {
  const { rows, media } = await listServicesPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Hizmetler" actions={<ButtonLink href="/panel/icerik/hizmetler/yeni">+ Yeni hizmet</ButtonLink>} />
      <ContentTabs active="hizmetler" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList kind="service" base="/panel/icerik/hizmetler" rows={rows.map((r) => ({ id: r.id, title: r.title, subtitle: `/hizmetler/${r.slug}`, published: r.isPublished, thumb: (r.coverId && media.get(r.coverId)) || null }))} />
    </>
  );
}
