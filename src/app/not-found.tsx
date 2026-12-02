import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell } from "@/components/site/site-shell";
import { Container } from "@/components/site/section";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sayfa bulunamadı", robots: { index: false } };

export default function NotFound() {
  return (
    <SiteShell>
      <section className="bg-hero relative overflow-hidden pt-36 pb-28 sm:pt-48 sm:pb-36">
        <Container className="text-center">
          <p aria-hidden="true" className="font-display text-hero-gradient text-[clamp(7rem,30vw,18rem)]">404</p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl">Bu sayfa setten çıkmış</h1>
          <p className="mx-auto mt-4 max-w-md leading-relaxed text-ink-200">
            Aradığın sayfa taşınmış ya da kaldırılmış olabilir. Ana sayfaya dönebilir ya da sana uygun programı bulabilirsin.
          </p>
          <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/" className={buttonClass("primary", "lg")}>
              Ana sayfaya dön
            </Link>
            <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
              Programını Bul
            </Link>
          </div>
        </Container>
      </section>
    </SiteShell>
  );
}
