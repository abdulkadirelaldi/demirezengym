import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPostBySlug, getPublishedPosts } from "@/server/queries/public";
import { Markdown } from "@/components/markdown";
import { Brush } from "@/components/site/brush";
import { Container } from "@/components/site/section";
import { JsonLd } from "@/components/site/json-ld";
import { CtaBand } from "@/components/site/cta-band";
import { MediaImage } from "@/components/site/media";
import { formatDate } from "@/components/site/format";
import { Badge } from "@/components/ui/badge";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE, siteUrl } from "@/content/site";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPostBySlug(slug);
  if (!p) return { title: "Yazı bulunamadı", robots: { index: false } };
  return pageMetadata({
    title: p.seoTitle || p.title,
    description: p.seoDescription || p.excerpt,
    path: `/blog/${p.slug}`,
    type: "article",
    publishedTime: p.publishedAt,
    modifiedTime: p.updatedAt,
    authors: [p.authorName],
    section: p.category,
    image: p.cover ? { url: p.cover.url, width: p.cover.width, height: p.cover.height, alt: p.title } : null,
  });
}

async function PostView({ params }: { params: PageProps<"/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await getPostBySlug(slug);
  if (!p) notFound();
  const url = siteUrl();
  return (
    <article className="surface-light bg-ink-50 text-ink-900">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: p.title,
          description: p.excerpt,
          datePublished: p.publishedAt,
          dateModified: p.updatedAt,
          mainEntityOfPage: `${url}/blog/${p.slug}`,
          image: p.cover ? `${url}${p.cover.url}` : `${url}/opengraph-image`,
          author: { "@type": "Person", name: p.authorName },
          publisher: { "@id": `${url}/#isletme`, "@type": "Organization", name: SITE.name },
          inLanguage: "tr-TR",
          ...(p.category ? { articleSection: p.category } : {}),
        }}
      />
      <Breadcrumbs items={[{ name: "Blog", path: "/blog" }, { name: p.title, path: `/blog/${p.slug}` }]} />
      <header className="surface-dark relative overflow-hidden bg-ink-950 pt-32 pb-28 text-white sm:pt-44 sm:pb-40">
        <Container className="max-w-4xl!">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-ink-200 hover:text-white">
            <ArrowLeftIcon size={16} /> Tüm yazılar
          </Link>
          <p className="mt-8 flex flex-wrap items-center gap-3 text-sm text-ink-200">
            {p.category ? <Badge tone="solid">{p.category}</Badge> : null}
            <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            {p.authorName}
          </p>
          <h1 className="mt-5 font-display text-4xl text-balance sm:text-6xl">{p.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-200">{p.excerpt}</p>
        </Container>
        <Brush edge="bottom" />
      </header>
      {p.cover ? (
        <Container className="max-w-5xl!">
          <div className="-mt-6 sm:-mt-10 relative overflow-hidden">
            <MediaImage media={p.cover} priority sizes="(min-width: 1024px) 1000px, (min-width: 640px) 100vw, 50vw" className="photo-bw aspect-[16/9] w-full object-cover" />
          </div>
        </Container>
      ) : null}
      <Container className="max-w-3xl! pt-12 pb-28 sm:pt-16 sm:pb-40">
        <Markdown videos={p.embeddedVideos}>
          {p.body}
        </Markdown>
        <p className="mt-12 border-l-4 border-red-600 bg-white p-5 text-sm leading-relaxed text-ink-700">
          Bu yazı genel bilgilendirme amaçlıdır; kişisel sağlık ve beslenme önerisi yerine geçmez. Bir sağlık durumun varsa uzmanına danış.
        </p>
      </Container>
    </article>
  );
}

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const { items } = await getPublishedPosts({ page: 1, pageSize: 50 });
  return items.length ? items.map((p) => ({ slug: p.slug })) : [{ slug: "yazi-bulunamadi" }];
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  if (!(await getPostBySlug(slug))) notFound();
  return (
    <>
      <Suspense fallback={<div className="bg-hero h-[70vh]"><Skeleton className="mx-auto mt-40 h-40 max-w-3xl" /></div>}>
        <PostView params={params} />
      </Suspense>
      <CtaBand />
    </>
  );
}
