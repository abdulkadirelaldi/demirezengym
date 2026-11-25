import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { PLAN_PERIOD } from "@/components/panel/labels";
import { Badge, ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { formatKurus } from "@/lib/time";
import { listPlansPanel } from "@/server/queries/panel";

export const metadata = { title: "Paketler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/paketler">) {
  const rows = await listPlansPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Paketler" description="Fiyat boş bırakılırsa sitede “Fiyat için arayın” görünür." actions={<ButtonLink href="/panel/icerik/paketler/yeni">+ Yeni paket</ButtonLink>} />
      <ContentTabs active="paketler" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList
        kind="plan"
        base="/panel/icerik/paketler"
        rows={rows.map((r) => ({
          id: r.id, title: r.name, published: r.isPublished,
          subtitle: `${PLAN_PERIOD[r.period]} · ${r.durationDays} gün · ${r.priceKurus !== null ? formatKurus(r.priceKurus) : "Fiyat için arayın"} · ${r._count.memberships} üyelik`,
          badges: r.isFeatured ? <Badge tone="red">En popüler</Badge> : null,
        }))}
      />
    </>
  );
}
