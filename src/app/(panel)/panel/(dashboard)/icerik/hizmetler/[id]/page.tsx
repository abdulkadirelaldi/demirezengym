import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { ServiceForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getServicePanel } from "@/server/queries/panel";

export const metadata = { title: "Hizmet" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/hizmetler/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/hizmetler" secondary>← Hizmetler</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni hizmet" actions={back} /><ServiceForm /></>);
  if (!isId(id)) notFound();
  const d = await getServicePanel(id);
  if (!d) notFound();
  const r = d.row;
  return (
    <>
      <PageHeader title={r.title} description={`/hizmetler/${r.slug}`} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <ServiceForm s={{ id: r.id, title: r.title, slug: r.slug, summary: r.summary, body: r.body, icon: r.icon, tags: r.tags, sortOrder: r.sortOrder, isPublished: r.isPublished, cover: (r.coverId && d.media.get(r.coverId)) || null }} />
      <DeleteContentBox kind="service" id={r.id} message="Bu hizmet kalıcı olarak silinsin mi?" />
    </>
  );
}
