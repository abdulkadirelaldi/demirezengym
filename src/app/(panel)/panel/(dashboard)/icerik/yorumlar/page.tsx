import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listTestimonialsPanel } from "@/server/queries/panel";

export const metadata = { title: "Yorumlar" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/yorumlar">) {
  const rows = await listTestimonialsPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Yorumlar" description="Yalnızca gerçek ve yayın izni alınmış üye yorumları ekleyin." actions={<ButtonLink href="/panel/icerik/yorumlar/yeni">+ Yeni yorum</ButtonLink>} />
      <ContentTabs active="yorumlar" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList kind="testimonial" base="/panel/icerik/yorumlar" rows={rows.map((r) => ({ id: r.id, title: r.name, subtitle: r.content, published: r.isPublished }))} />
    </>
  );
}
