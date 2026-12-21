import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getPublicSchedule } from "@/server/queries/public";
import { Container, PageHero, Section } from "@/components/site/section";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { ScheduleView } from "@/components/site/schedule-view";
import { nextDays } from "@/components/site/schedule-days";
import { CtaBand } from "@/components/site/cta-band";
import { buttonClass } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = pageMetadata({
  title: "Grup Dersi Programı – Atakum",
  description: "Demirezen Gym haftalık grup dersi programı ve kalan kontenjanlar: reformer pilates, crossfit ve daha fazlası. Atakum / Samsun.",
  path: "/ders-programi",
});

async function Week() {
  // Kalan kontenjan anlık; istek anında okunur
  await connection();
  const now = new Date();
  const days = nextDays(now, 7);
  const sessions = await getPublicSchedule({ from: now, to: new Date(now.getTime() + 7 * 86400000) });
  if (!sessions.length) {
    return (
      <div className="border-2 border-ink-950 bg-white p-10 text-center">
        <p className="font-display text-3xl">Program hazırlanıyor</p>
        <p className="mx-auto mt-3 max-w-md text-ink-700">Bu hafta için grup dersi programı henüz yayınlanmadı. Güncel saatler için bizi arayabilir ya da WhatsApp&apos;tan yazabilirsin.</p>
      </div>
    );
  }
  return <ScheduleView days={days} sessions={sessions} />;
}

export default function SchedulePage() {
  return (
    <>
      <PageHero eyebrow="Bu hafta" title="Ders programı" backdrop={<HeroBackdrop slug="reformer-pilates" priority />} description="Grup derslerinde kontenjan sınırlı. Rezervasyon üye portalından yapılır.">
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/uye/giris?next=/uye/dersler" className={buttonClass("primary", "lg")}>
            <UserIcon size={18} /> Rezervasyon için üye girişi
          </Link>
          <Link href="/ucretsiz-deneme" className={buttonClass("outline", "lg", "text-white")}>
            Üye değil misin? Ücretsiz dene
          </Link>
        </div>
      </PageHero>
      <Section tone="light" dots className="pb-28! sm:pb-40!">
        <Container>
          <div className="mb-8 flex flex-wrap items-center gap-3 text-sm text-ink-700" aria-label="Kontenjan göstergeleri">
            <Badge tone="red">8 yer</Badge> boş yer var
            <Badge tone="solid">Son 2 yer</Badge> az kaldı
            <Badge tone="neutral">Dolu</Badge> kontenjan doldu
          </div>
          <Suspense fallback={<Skeleton className="h-[30rem]" />}>
            <Week />
          </Suspense>
        </Container>
      </Section>
      <CtaBand />
    </>
  );
}
