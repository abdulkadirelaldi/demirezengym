import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { TestimonialForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getTestimonialPanel } from "@/server/queries/panel";

export const metadata = { title: "Yorum" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/yorumlar/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/yorumlar" secondary>← Yorumlar</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni yorum" actions={back} /><TestimonialForm /></>);
  if (!isId(id)) notFound();
  const r = await getTestimonialPanel(id);
  if (!r) notFound();
  return (
    <>
      <PageHeader title={r.name} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <TestimonialForm t={{ id: r.id, name: r.name, role: r.role, content: r.content, rating: r.rating, sortOrder: r.sortOrder, isPublished: r.isPublished }} />
      <DeleteContentBox kind="testimonial" id={r.id} message="Bu yorum silinsin mi?" />
    </>
  );
}
