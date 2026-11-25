import Link from "next/link";
import { Badge, ButtonLink, EmptyState, Notice, PageHeader, Table, sp, td, th } from "@/components/panel/ui";
import { formatShortDateTR } from "@/lib/time";
import { listPostsPanel } from "@/server/queries/panel";

export const metadata = { title: "Blog" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function BlogListPage({ searchParams }: PageProps<"/panel/blog">) {
  const items = await listPostsPanel();
  const deleted = sp((await searchParams).silindi);
  return (
    <>
      <PageHeader title="Blog" description="Yazılar taslak olarak kaydedilip hazır olduğunda yayınlanabilir." actions={<ButtonLink href="/panel/blog/yeni">+ Yeni yazı</ButtonLink>} />
      {deleted ? <Notice>Yazı silindi.</Notice> : null}
      {items.length ? (
        <Table minWidth={560}>
          <thead className="border-b border-ink-700"><tr><th className={th}>Başlık</th><th className={th}>Durum</th><th className={th}>Yayın</th><th className={th}>Güncelleme</th></tr></thead>
          <tbody className="divide-y divide-ink-700">
            {items.map((p) => (
              <tr key={p.id}>
                <td className={td}><Link href={`/panel/blog/${p.id}`} className="font-medium text-white hover:underline">{p.title}</Link><span className="block text-xs text-ink-400">/blog/{p.slug}{p.category ? ` · ${p.category}` : ""}</span></td>
                <td className={td}>{p.isPublished ? <Badge tone="white">Yayında</Badge> : <Badge tone="muted">Taslak</Badge>}</td>
                <td className={`${td} text-ink-400`}>{p.publishedAt ? formatShortDateTR(p.publishedAt) : "—"}</td>
                <td className={`${td} text-ink-400`}>{formatShortDateTR(p.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      ) : <EmptyState>Henüz yazı yok.</EmptyState>}
    </>
  );
}
