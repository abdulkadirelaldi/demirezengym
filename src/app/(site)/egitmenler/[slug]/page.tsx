import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/site/breadcrumbs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getPublishedTrainers, getTrainerBySlug } from "@/server/queries/public";
import { Markdown } from "@/components/markdown";
import { Container, Eyebrow } from "@/components/site/section";
import { JsonLd } from "@/components/site/json-ld";
import { CtaBand } from "@/components/site/cta-band";
import { MediaImage } from "@/components/site/media";
import { initials, safeExternalUrl } from "@/components/site/format";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { ArrowLeftIcon, CheckIcon, InstagramIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { GOAL_LABELS, SITE, siteUrl } from "@/content/site";

export async function generateMetadata({ params }: PageProps<"/egitmenler/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTrainerBySlug(slug);
  if (!t) return { title: "Eğitmen bulunamadı", robots: { index: false } };
  return pageMetadata({
    title: `${t.name} – ${t.title}`,
    description: `${t.name}, Demirezen Gym ${t.title.toLocaleLowerCase("tr-TR")}. Kişisel antrenman (PT), program ve takip için ücretsiz deneme gününde tanış. Atakum / Samsun.`,
    path: `/egitmenler/${t.slug}`,
    type: "profile",
    image: t.photo ? { url: t.photo.url, width: t.photo.width, height: t.photo.height, alt: t.name } : null,
  });
}

async function Detail({ params }: { params: PageProps<"/egitmenler/[slug]">["params"] }) {
  const { slug } = await params;
  const t = await getTrainerBySlug(slug);
  if (!t) notFound();
  const ig = safeExternalUrl(t.instagramUrl);
  const url = siteUrl();
  return (
    <section className="relative overflow-hidden bg-ink-950 text-white pt-32 pb-20 sm:pt-40">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Person",
          "@id": `${url}/egitmenler/${t.slug}#kisi`,
          name: t.name,
          jobTitle: t.title,
          url: `${url}/egitmenler/${t.slug}`,
          ...(t.photo ? { image: `${url}${t.photo.url}` } : {}),
          ...(t.certificates.length ? { hasCredential: t.certificates.map((c) => ({ "@type": "EducationalOccupationalCredential", name: c })) } : {}),
          knowsAbout: t.specialties.map((g) => GOAL_LABELS[g]),
          worksFor: { "@id": `${url}/#isletme`, name: SITE.name },
          ...(ig ? { sameAs: [ig] } : {}),
        }}
      />
      <Breadcrumbs items={[{ name: "Eğitmenler", path: "/egitmenler" }, { name: t.name, path: `/egitmenler/${t.slug}` }]} />
      <Container>
        <Link href="/egitmenler" className="inline-flex items-center gap-2 text-sm font-medium text-ink-200 hover:text-white">
          <ArrowLeftIcon size={16} /> Tüm eğitmenler
        </Link>
        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16">
          <div className="overflow-hidden">
            {t.photo ? (
              <MediaImage media={t.photo} alt={t.photo.alt || t.name} priority sizes="(min-width: 1024px) 416px, 100vw" className="photo-bw aspect-[3/4] w-full object-cover" />
            ) : (
              <div className="bg-hero flex aspect-[3/4] items-center justify-center">
                <span aria-hidden="true" className="font-display text-5xl text-white/40">{initials(t.name)}</span>
              </div>
            )}
          </div>
          <div>
            <Eyebrow>{t.title}</Eyebrow>
            <h1 className="mt-1 font-display text-5xl text-balance sm:text-7xl">{t.name}</h1>
            {t.specialties.length ? (
              <ul className="mt-6 flex flex-wrap gap-2" aria-label="Uzmanlıklar">
                {t.specialties.map((s) => (
                  <li key={s}>
                    <Badge tone="red">{GOAL_LABELS[s]}</Badge>
                  </li>
                ))}
              </ul>
            ) : null}
            {t.bio ? <Markdown className="mt-6 text-ink-200">{t.bio}</Markdown> : null}
            {t.certificates.length ? (
              <div className="mt-8">
                <h2 className="font-display text-2xl">Sertifikalar</h2>
                <ul className="mt-4 space-y-2.5">
                  {t.certificates.map((c) => (
                    <li key={c} className="flex items-start gap-2.5 text-ink-200">
                      <CheckIcon size={18} className="mt-0.5 shrink-0 text-red-500" /> {c}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-10 flex flex-wrap gap-3">
              <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
                Deneme gününde tanış
              </Link>
              {ig ? (
                <a href={ig} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "lg", "text-white")}>
                  <InstagramIcon size={18} /> Instagram
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}

export const ensureStatic = "navigation";

export async function generateStaticParams() {
  const list = await getPublishedTrainers();
  return list.length ? list.map((t) => ({ slug: t.slug })) : [{ slug: "egitmen-bulunamadi" }];
}

export default async function TrainerPage({ params }: PageProps<"/egitmenler/[slug]">) {
  const { slug } = await params;
  if (!(await getTrainerBySlug(slug))) notFound();
  return (
    <>
      <Suspense fallback={<div className="bg-hero h-[80vh]"><Skeleton className="mx-auto mt-40 h-96 max-w-5xl" /></div>}>
        <Detail params={params} />
      </Suspense>
      <CtaBand brush={false} />
    </>
  );
}
