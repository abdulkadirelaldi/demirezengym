import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedPosts } from "@/server/queries/public";
import { PostCard } from "@/components/site/cards";
import { Container, EmptyState, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { CtaBand } from "@/components/site/cta-band";
import { buttonClass } from "@/components/ui/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cx } from "@/components/ui/cx";

export const metadata: Metadata = pageMetadata({
  title: "Antrenman ve Beslenme Blogu",
  description: "Antrenmana başlama, reformer pilates, beslenme ve toparlanma üzerine Demirezen Gym eğitmenlerinden pratik, anlaşılır yazılar.",
  path: "/blog",
});

const PAGE_SIZE = 9;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function href(page: number, category?: string) {
  const q = new URLSearchParams();
  if (category) q.set("kategori", category);
  if (page > 1) q.set("sayfa", String(page));
  const s = q.toString();
  return s ? `/blog?${s}` : "/blog";
}

async function Posts({ searchParams }: { searchParams: PageProps<"/blog">["searchParams"] }) {
  const sp = await searchParams;
  const parsed = Number.parseInt(first(sp.sayfa) ?? "1", 10);
  const page = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 500) : 1;
  const category = first(sp.kategori)?.slice(0, 60) || undefined;
  const { items, total, categories } = await getPublishedPosts({ page, pageSize: PAGE_SIZE, category });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      {categories.length ? (
        <nav aria-label="Kategoriler" className="mb-10">
          <ul className="flex flex-wrap gap-2">
            {[undefined, ...categories].map((c) => {
              const active = c === category;
              return (
                <li key={c ?? "tumu"}>
                  <Link href={href(1, c)} aria-current={active ? "page" : undefined} className={cx("inline-flex h-11 items-center px-4 text-sm font-semibold transition-colors", active ? "bg-red-600 text-white" : "border-2 border-ink-950 bg-white hover:border-red-600 hover:text-red-700")}>
                    {c ?? "Tümü"}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
      {items.length ? (
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id}>
              <PostCard post={p} level={2} />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={page > 1 || category ? "Burada yazı yok" : "Yazılar yakında"} action={page > 1 || category ? <Link href="/blog" className={buttonClass("outline", "md")}>Tüm yazılar</Link> : undefined}>
          {page > 1 || category ? "Bu filtrede yayımlanmış yazı bulunmuyor." : "Antrenman ve beslenme üzerine yazılar hazırlanıyor."}
        </EmptyState>
      )}
      {pages > 1 ? (
        <nav aria-label="Sayfalama" className="mt-14 flex items-center justify-center gap-2">
          {page > 1 ? (
            <Link href={href(page - 1, category)} rel="prev" aria-label="Önceki sayfa" className={buttonClass("outline", "sm", "size-11 px-0")}>
              <ChevronLeftIcon size={18} />
            </Link>
          ) : null}
          <span className="px-3 text-sm text-ink-700">
            Sayfa {page} / {pages}
          </span>
          {page < pages ? (
            <Link href={href(page + 1, category)} rel="next" aria-label="Sonraki sayfa" className={buttonClass("outline", "sm", "size-11 px-0")}>
              <ChevronRightIcon size={18} />
            </Link>
          ) : null}
        </nav>
      ) : null}
    </>
  );
}

export default function BlogPage({ searchParams }: PageProps<"/blog">) {
  return (
    <>
      <PageHero eyebrow="Antrenman" title="Notları" backdrop={<HeroBackdrop slug="fitness" priority />} description="Antrenman, beslenme ve toparlanma üzerine pratik bilgiler." />
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <Suspense fallback={<Skeleton className="h-[32rem]" />}>
            <Posts searchParams={searchParams} />
          </Suspense>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
