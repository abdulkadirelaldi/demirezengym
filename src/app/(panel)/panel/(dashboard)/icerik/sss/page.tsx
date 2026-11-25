import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listFaqsPanel } from "@/server/queries/panel";

export const metadata = { title: "SSS" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/sss">) {
  const rows = await listFaqsPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Sık sorulan sorular" actions={<ButtonLink href="/panel/icerik/sss/yeni">+ Yeni soru</ButtonLink>} />
      <ContentTabs active="sss" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList kind="faq" base="/panel/icerik/sss" rows={rows.map((r) => ({ id: r.id, title: r.question, subtitle: r.answer, published: r.isPublished }))} />
    </>
  );
}
