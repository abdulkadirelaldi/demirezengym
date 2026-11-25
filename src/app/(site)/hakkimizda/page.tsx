import type { Metadata } from "next";
import { Suspense } from "react";
import { getSiteSettings } from "@/server/queries/public";
import { Markdown } from "@/components/markdown";
import { Container, PageHero, Section, SectionHeading } from "@/components/site/section";
import { CtaBand } from "@/components/site/cta-band";
import { Marquee } from "@/components/site/marquee";
import { MediaVideo } from "@/components/site/media";
import { Skeleton } from "@/components/ui/skeleton";
import { ADDRESS, SERVICE_NAMES } from "@/content/site";

export const metadata: Metadata = {
  title: "Hakkımızda",
  description: "Demirezen Gym: Atakum / Samsun Körfez'de modern ekipmanlı, uzman PT destekli spor salonu.",
  alternates: { canonical: "/hakkimizda" },
};

const PILLARS = [
  { n: "01", t: "Plan", d: "Hedefine ve seviyene göre kurulan program; rastgele antrenman yok." },
  { n: "02", t: "Teknik", d: "Hareketi doğru öğrenmek, sakatlanmadan ilerlemenin temeli." },
  { n: "03", t: "Takip", d: "Ölçümler, fotoğraflar ve notlarla ilerlemeni görünür kılıyoruz." },
  { n: "04", t: "Topluluk", d: "Aynı hedefe yürüyen insanlarla antrenman daha keyifli." },
];

async function About() {
  const s = await getSiteSettings();
  return (
    <Section tone="light">
      <Container className="grid gap-12 lg:grid-cols-2 lg:items-start">
        <div>
          <SectionHeading title={s.aboutTitle || <>Gelişimin için <span className="text-red-600">kurulmuş salon</span></>} className="mb-6!" />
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
          <p className="mt-8 text-sm text-ink-500">{ADDRESS.full}</p>
        </div>
        <div className="overflow-hidden rounded-card">
          {s.aboutVideo ? (
            <MediaVideo media={s.aboutVideo} className="aspect-video w-full bg-ink-900" />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {PILLARS.map((p) => (
                <li key={p.n} className="rounded-card bg-ink-950 p-6 text-white">
                  <span className="font-display text-5xl text-red-600">{p.n}</span>
                  <p className="mt-4 font-display text-3xl">{p.t}</p>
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
      <PageHero eyebrow="Hakkımızda" title={<>Atakum&apos;un <span className="text-red-600">gelişim</span> salonu</>} description="Körfez, Çilingiroğlu Caddesi'nde; antrenman, beslenme ve takip tek çatı altında." />
      <Marquee items={SERVICE_NAMES} />
      <Suspense fallback={<Skeleton className="h-[40rem]" />}>
        <About />
      </Suspense>
      <CtaBand />
    </>
  );
}
