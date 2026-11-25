import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/site/section";
import { buttonClass } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/icons";

// JS kapalıyken form gönderiminden sonra 303 ile gelinen statik onay sayfası (BUG-01).
export const metadata: Metadata = { title: "Talebin alındı", robots: { index: false, follow: false } };

export default function ThanksPage() {
  return (
    <section className="bg-hero pt-36 pb-28 sm:pt-48">
      <Container className="max-w-2xl text-center">
        <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full bg-red-600 text-white shadow-glow">
          <CheckIcon size={30} strokeWidth={2.6} />
        </span>
        <h1 className="mt-8 font-display text-6xl sm:text-7xl">Talebin alındı!</h1>
        <p className="mt-5 text-lg leading-relaxed text-ink-200">Bilgilerin bize ulaştı. En kısa sürede seni arayacağız.</p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className={buttonClass("primary", "lg")}>
            Ana sayfaya dön
          </Link>
          <Link href="/hizmetler" className={buttonClass("outline", "lg", "text-white")}>
            Hizmetleri incele
          </Link>
        </div>
      </Container>
    </section>
  );
}
