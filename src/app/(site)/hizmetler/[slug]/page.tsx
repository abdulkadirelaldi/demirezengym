import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublishedServices, getServiceBySlug } from "@/server/queries/public";
import { Markdown } from "@/components/markdown";
import { Brush } from "@/components/site/brush";
import { Container, Eyebrow } from "@/components/site/section";
import { JsonLd } from "@/components/site/json-ld";
import { CtaBand } from "@/components/site/cta-band";
import { MediaImage } from "@/components/site/media";
import { ServiceIcon } from "@/components/site/service-icon";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { ArrowLeftIcon, ArrowRightIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_LABELS, SITE, siteUrl } from "@/content/site";

export async function generateMetadata({ params }: PageProps<"/hizmetler/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = await getServiceBySlug(slug);
  if (!s) return { title: "Hizmet bulunamadı", robots: { index: false } };
  return pageMetadata({
    title: `${s.title} – Atakum, Samsun`,
    description: s.seoDescription || s.summary,
    path: `/hizmetler/${s.slug}`,
    image: s.cover ? { url: s.cover.url, width: s.cover.width, height: s.cover.height, alt: s.title } : null,
  });
}

async function Detail({ params }: { params: PageProps<"/hizmetler/[slug]">["params"] }) {
  const { slug } = await params;
  const s = await getServiceBySlug(slug);
  if (!s) notFound();
  const others = (await getPublishedServices()).filter((o) => o.slug !== s.slug).slice(0, 5);
  const url = siteUrl();
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: s.title,
          description: s.summary,
          url: `${url}/hizmetler/${s.slug}`,
          areaServed: "Atakum, Samsun",
          serviceType: s.title,
          ...(s.cover ? { image: `${url}${s.cover.url}` } : {}),
          provider: { "@id": `${url}/#isletme`, name: SITE.name },
        }}
      />
      <Breadcrumbs items={[{ name: "Hizmetler", path: "/hizmetler" }, { name: s.title, path: `/hizmetler/${s.slug}` }]} />
      <section className="relative isolate overflow-hidden bg-ink-950 pt-32 pb-24 text-white sm:pt-44 sm:pb-36">
        <Container>
          <Link href="/hizmetler" className="inline-flex items-center gap-2 text-sm font-medium text-ink-200 hover:text-white">
            <ArrowLeftIcon size={16} /> Tüm hizmetler
          </Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <span className="inline-flex size-14 items-center justify-center bg-red-600 text-white">
                <ServiceIcon icon={s.icon} size={26} />
              </span>
              <Eyebrow className="mt-6">Hedefine göre</Eyebrow>
              <h1 className="mt-1 font-display text-5xl text-balance sm:text-7xl">{s.title}</h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-200">{s.summary}</p>
              {s.tags.length ? (
                <ul className="mt-6 flex flex-wrap gap-2" aria-label="Uygun hedefler">
                  {s.tags.map((t) => (
                    <li key={t}>
                      <Badge tone="neutral">{GOAL_LABELS[t]}</Badge>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
            {s.cover ? (
              <div className="overflow-hidden">
                <MediaImage media={s.cover} priority sizes="(min-width: 1024px) 520px, 100vw" className="photo-bw aspect-[4/3] w-full object-cover" />
              </div>
            ) : null}
          </div>
        </Container>
        <Brush edge="bottom" />
      </section>
      <section className="surface-light bg-dots bg-ink-50 pt-14 pb-28 text-ink-900 sm:pt-20 sm:pb-40">
        <Container className="grid gap-12 lg:grid-cols-[1fr_20rem] lg:gap-16">
          <article className="max-w-3xl min-w-0 [&>div>p:first-child]:mt-0">
            <Markdown>{s.body}</Markdown>
          </article>
          <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-card bg-ink-950 p-6 text-white">
              <p className="font-display text-2xl">İlk ders ücretsiz</p>
              <p className="mt-2 text-sm leading-relaxed text-ink-200">Deneme gününde {s.title.toLocaleLowerCase("tr-TR")} hakkında eğitmenle konuş, salonu gez.</p>
              <Link href="/ucretsiz-deneme" className={buttonClass("primary", "md", "mt-5 w-full")}>
                Ücretsiz Deneme <ArrowRightIcon size={17} />
              </Link>
            </div>
            {others.length ? (
              <nav aria-label="Diğer hizmetler" className="border-2 border-ink-950 bg-white p-6">
                <p className="font-display text-xl">Diğer hizmetler</p>
                <ul className="mt-3">
                  {others.map((o) => (
                    <li key={o.id}>
                      <Link href={`/hizmetler/${o.slug}`} className="flex items-center justify-between gap-3 py-2 text-ink-700 hover:text-red-700">
                        {o.title} <ArrowRightIcon size={15} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : null}
          </aside>
        </Container>
      </section>
    </>
  );
}

/*
 * Olmayan slug için gerçek HTTP 404 (referans uygulamadaki desen): ensureStatic="navigation" ile sayfa prerender'da
 * üretilir, notFound() durumu korunur. Veri okumaları Backend'de "use cache" olduğundan rota statik kalabilir.
 */
export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const services = await getPublishedServices();
  return services.length ? services.map((s) => ({ slug: s.slug })) : [{ slug: "hizmet-bulunamadi" }];
}

export default async function ServicePage({ params }: PageProps<"/hizmetler/[slug]">) {
  const { slug } = await params;
  if (!(await getServiceBySlug(slug))) notFound();
  return (
    <>
      <Suspense fallback={<div className="bg-hero h-[70vh]"><Skeleton className="mx-auto mt-40 h-40 max-w-5xl" /></div>}>
        <Detail params={params} />
      </Suspense>
      <CtaBand />
    </>
  );
}
