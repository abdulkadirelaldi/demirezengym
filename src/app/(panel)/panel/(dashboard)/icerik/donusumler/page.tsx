import { ContentList } from "@/components/panel/content-list";
import { ContentTabs } from "@/components/panel/content-tabs";
import { Badge, ButtonLink, Notice, PageHeader, sp } from "@/components/panel/ui";
import { listTransformationsPanel } from "@/server/queries/panel";

export const metadata = { title: "Dönüşümler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function Page({ searchParams }: PageProps<"/panel/icerik/donusumler">) {
  const { rows, media } = await listTransformationsPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Dönüşümler" description="Önce/sonra hikâyeleri. Üyenin yazılı açık rızası onaylanmadan yayınlanamaz." actions={<ButtonLink href="/panel/icerik/donusumler/yeni">+ Yeni dönüşüm</ButtonLink>} />
      <ContentTabs active="donusumler" />
      {deleted ? <Notice>Kayıt silindi.</Notice> : null}
      <ContentList
        kind="transformation"
        base="/panel/icerik/donusumler"
        rows={rows.map((r) => ({
          id: r.id, title: `${r.displayName} — ${r.headline}`, published: r.isPublished, thumb: media.get(r.afterId) ?? null,
          badges: r.consentConfirmed ? <Badge>Rıza ✓</Badge> : <Badge tone="redSoft">Rıza yok</Badge>,
        }))}
      />
    </>
  );
}
