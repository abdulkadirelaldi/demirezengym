import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { FaqForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getFaqPanel } from "@/server/queries/panel";

export const metadata = { title: "SSS" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/sss/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/sss" secondary>← SSS</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni soru" actions={back} /><FaqForm /></>);
  if (!isId(id)) notFound();
  const r = await getFaqPanel(id);
  if (!r) notFound();
  return (
    <>
      <PageHeader title="Soruyu düzenle" actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <FaqForm f={{ id: r.id, question: r.question, answer: r.answer, sortOrder: r.sortOrder, isPublished: r.isPublished }} />
      <DeleteContentBox kind="faq" id={r.id} message="Bu soru silinsin mi?" />
    </>
  );
}
