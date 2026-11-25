import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { TransformationForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getTransformationPanel } from "@/server/queries/panel";

export const metadata = { title: "Dönüşüm" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/donusumler/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/donusumler" secondary>← Dönüşümler</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni dönüşüm" actions={back} /><TransformationForm /></>);
  if (!isId(id)) notFound();
  const d = await getTransformationPanel(id);
  if (!d) notFound();
  const r = d.row;
  return (
    <>
      <PageHeader title={r.displayName} description={r.headline} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <TransformationForm t={{ id: r.id, displayName: r.displayName, headline: r.headline, story: r.story, durationWeeks: r.durationWeeks, tags: r.tags, consentConfirmed: r.consentConfirmed, isPublished: r.isPublished, sortOrder: r.sortOrder, before: d.media.get(r.beforeId) ?? null, after: d.media.get(r.afterId) ?? null }} />
      <DeleteContentBox kind="transformation" id={r.id} message="Bu dönüşüm hikâyesi silinsin mi? (Fotoğraflar medya kütüphanesinde kalır.)" />
    </>
  );
}
