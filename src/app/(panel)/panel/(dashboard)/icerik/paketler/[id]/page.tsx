import { notFound } from "next/navigation";
import { DeleteContentBox } from "@/components/panel/content-list";
import { PlanForm } from "@/components/panel/content-forms";
import { ButtonLink, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { getPlanPanel } from "@/server/queries/panel";

export const metadata = { title: "Paket" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ params, searchParams }: PageProps<"/panel/icerik/paketler/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const back = <ButtonLink href="/panel/icerik/paketler" secondary>← Paketler</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni paket" actions={back} /><PlanForm /></>);
  if (!isId(id)) notFound();
  const r = await getPlanPanel(id);
  if (!r) notFound();
  return (
    <>
      <PageHeader title={r.name} actions={back} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <PlanForm p={{ id: r.id, name: r.name, slug: r.slug, period: r.period, durationDays: r.durationDays, priceKurus: r.priceKurus, oldPriceKurus: r.oldPriceKurus, features: r.features, tags: r.tags, isFeatured: r.isFeatured, isPublished: r.isPublished, sortOrder: r.sortOrder }} />
      <DeleteContentBox kind="plan" id={r.id} message="Bu paket silinsin mi? Geçmiş üyelik kayıtları korunur (paket adı kopyalanmıştır)." />
    </>
  );
}
