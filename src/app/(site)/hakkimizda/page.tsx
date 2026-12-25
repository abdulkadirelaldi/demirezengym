import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { getFounder, getSiteSettings } from "@/server/queries/public";
import { FounderSection } from "@/components/site/founder";
import { Markdown } from "@/components/markdown";
import { Container, PageHero, Section, SectionHeading } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { CtaBand } from "@/components/site/cta-band";
import { MediaVideo } from "@/components/site/media";
import { Skeleton } from "@/components/ui/skeleton";
import { ADDRESS } from "@/content/site";

export const metadata: Metadata = pageMetadata({
  title: "Hakkımızda – Atakum Körfez Spor Salonu",
  description: "Demirezen Gym: Atakum Körfez, Çilingiroğlu Caddesi'nde modern ekipmanlı, kişisel antrenör destekli spor salonu. Antrenman, beslenme ve takip.",
  path: "/hakkimizda",
});

const PILLARS = [
  { n: "01", t: "Plan", d: "Hedefine ve seviyene göre kurulan program; rastgele antrenman yok." },
  { n: "02", t: "Teknik", d: "Hareketi doğru öğrenmek, sakatlanmadan ilerlemenin temeli." },
  { n: "03", t: "Takip", d: "Ölçümler, fotoğraflar ve notlarla ilerlemeni görünür kılıyoruz." },
  { n: "04", t: "Topluluk", d: "Aynı hedefe yürüyen insanlarla antrenman daha keyifli." },
];

async function Founder() {
  const [s, founder] = await Promise.all([getSiteSettings(), getFounder()]);
  return founder ? <FounderSection founder={founder} body={s.founderBody} quote={s.founderQuote} /> : null;
}

async function About() {
  const s = await getSiteSettings();
  return (
    <Section tone="light" dots className="pb-28! sm:pb-40!">
      <Container className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div>
          <SectionHeading eyebrow="Biz kimiz?" title={s.aboutTitle || "Gelişimin için kurulmuş salon"} className="mb-6!" />
          {s.aboutBody ? (
            <Markdown>{s.aboutBody}</Markdown>
          ) : (
            <div className="space-y-5 text-lg leading-relaxed text-ink-700">
              <p>
                Demirezen Gym, Atakum Körfez&apos;de fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu
                beslenmesini tek çatı altında buluşturan bir spor salonu.
              </p>
              <p>Siyah tavanın altında kırmızı ve mavi ışıklar, modern ekipman ve seni tanıyan bir ekip: burada amaç, haftalar sonra fark edeceğin bir gelişim.</p>
            </div>
          )}
          <p className="mt-8 text-sm text-ink-700">{ADDRESS.full}</p>
        </div>
        <div className="overflow-hidden rounded-card">
          {s.aboutVideo ? (
            <MediaVideo media={s.aboutVideo} className="aspect-video w-full bg-ink-900" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {PILLARS.map((p) => (
                <li key={p.n} className="rounded-card bg-ink-950 p-6 text-white">
                  <span className="font-display text-4xl text-red-600">{p.n}</span>
                  <p className="mt-4 font-display text-2xl">{p.t}</p>
                  <p className="mt-2 text-sm leading-relaxed text-ink-400">{p.d}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </Section>
  );
}

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Atakum'da" title="Modern antrenman merkezi" backdrop={<HeroBackdrop slug="fitness" priority />} description="Körfez, Çilingiroğlu Caddesi'nde; antrenman, beslenme ve takip tek çatı altında." />
      <Suspense fallback={<Skeleton className="h-[48rem]" />}>
        <Founder />
      </Suspense>
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <About />
      </Suspense>
      <CtaBand />
    </>
  );
}
