import { notFound } from "next/navigation";
import { ConfirmButton } from "@/components/panel/action-form";
import { PostForm } from "@/components/panel/content-forms";
import { ButtonLink, Card, Notice, PageHeader, isId, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { deletePostAction } from "@/server/actions/panel/posts";
import { getPostPanel } from "@/server/queries/panel";

export const metadata = { title: "Yazı" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function PostPage({ params, searchParams }: PageProps<"/panel/blog/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const saved = sp((await searchParams).kaydedildi);
  const cats = (await db.post.findMany({ where: { category: { not: null } }, distinct: ["category"], select: { category: true } })).map((c) => c.category!).filter(Boolean);
  const back = <ButtonLink href="/panel/blog" secondary>← Blog</ButtonLink>;
  if (id === "yeni") return (<><PageHeader title="Yeni yazı" actions={back} /><PostForm categories={cats} /></>);
  if (!isId(id)) notFound();
  const d = await getPostPanel(id);
  if (!d) notFound();
  const r = d.row;
  return (
    <>
      <PageHeader title="Yazıyı düzenle" description={`/blog/${r.slug}`} actions={<>{r.isPublished ? <ButtonLink secondary href={`/blog/${r.slug}`}>Sitede gör ↗</ButtonLink> : null}{back}</>} />
      {saved ? <Notice>Kaydedildi.</Notice> : null}
      <PostForm categories={cats} p={{ id: r.id, title: r.title, slug: r.slug, excerpt: r.excerpt, body: r.body, category: r.category, authorName: r.authorName, isPublished: r.isPublished, seoTitle: r.seoTitle, seoDescription: r.seoDescription, cover: (r.coverId && d.media.get(r.coverId)) || null }} />
      <Card title="Tehlikeli bölge" className="mt-6">
        <form action={deletePostAction} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="id" value={r.id} />
          <p className="text-sm text-ink-200">Yazı kalıcı olarak silinir.</p>
          <ConfirmButton message="Bu yazı kalıcı olarak silinsin mi?">Kalıcı olarak sil</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
