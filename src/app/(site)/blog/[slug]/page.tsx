import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPostBySlug, getPublishedPosts } from "@/server/queries/public";
import { Markdown } from "@/components/markdown";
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
  const title = p.seoTitle || p.title;
  const description = p.seoDescription || p.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: { type: "article", title, description, publishedTime: p.publishedAt, modifiedTime: p.updatedAt, authors: [p.authorName], ...(p.cover ? { images: [p.cover.url] } : {}) },
  };
}

async function PostView({ params }: { params: PageProps<"/blog/[slug]">["params"] }) {
  const { slug } = await params;
  const p = await getPostBySlug(slug);
  if (!p) notFound();
  const url = siteUrl();
  return (
    <article>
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
        }}
      />
      <header className="bg-hero pt-32 pb-12 sm:pt-40 sm:pb-16">
        <Container className="max-w-4xl">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-medium text-ink-200 hover:text-white">
            <ArrowLeftIcon size={16} /> Tüm yazılar
          </Link>
          <p className="mt-8 flex flex-wrap items-center gap-3 text-sm text-ink-200">
            {p.category ? <Badge tone="red">{p.category}</Badge> : null}
            <time dateTime={p.publishedAt}>{formatDate(p.publishedAt)}</time>
            <span aria-hidden="true">·</span>
            {p.authorName}
          </p>
          <h1 className="mt-5 font-display text-[clamp(2.75rem,7vw,5.5rem)] text-balance">{p.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-200">{p.excerpt}</p>
        </Container>
      </header>
      {p.cover ? (
        <Container className="max-w-5xl">
          <div className="overflow-hidden rounded-card border border-ink-700">
            <MediaImage media={p.cover} priority sizes="(min-width: 1024px) 1000px, 100vw" className="aspect-[16/9] w-full object-cover" />
          </div>
        </Container>
      ) : null}
      <Container className="max-w-3xl py-12 sm:py-16">
        <Markdown videos={p.embeddedVideos} className="text-ink-100">
          {p.body}
        </Markdown>
        <p className="mt-12 rounded-2xl border border-ink-700 bg-ink-900 p-5 text-sm leading-relaxed text-ink-400">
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
