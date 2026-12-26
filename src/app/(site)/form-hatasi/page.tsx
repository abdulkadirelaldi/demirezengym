import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/site/section";
import { buttonClass } from "@/components/ui/button";

// JS kapalıyken doğrulamadan geçmeyen gönderimler için statik sayfa (BUG-01).
export const metadata: Metadata = { title: "Form gönderilemedi", robots: { index: false, follow: false } };

const TIPS = [
  "Ad soyad en az 2 karakter olmalı.",
  "Telefon numarası Türkiye cep numarası olmalı (ör. 0532 123 45 67).",
  "E-posta yazdıysan geçerli bir adres olmalı.",
  "KVKK açık rıza kutusunun işaretlenmesi zorunlu.",
  "Kısa sürede çok fazla gönderim yaptıysan birkaç dakika bekleyip tekrar dene.",
];

export default function FormErrorPage() {
  return (
    <section className="bg-hero pt-36 pb-28 sm:pt-48">
      <Container className="max-w-2xl!">
        <h1 className="font-display text-5xl sm:text-5xl">Form gönderilemedi</h1>
        <p className="mt-5 text-lg text-ink-200">Bazı bilgiler eksik ya da hatalı görünüyor. Lütfen şunları kontrol edip tekrar dene:</p>
        <ul className="mt-6 space-y-2 text-ink-200">
          {TIPS.map((t) => (
            <li key={t} className="flex gap-3">
              <span aria-hidden="true" className="mt-2.5 h-0.5 w-3 shrink-0 bg-red-500" />
              {t}
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
            Deneme formuna dön
          </Link>
          <Link href="/iletisim" className={buttonClass("outline", "lg", "text-white")}>
            İletişim formuna dön
          </Link>
        </div>
      </Container>
    </section>
  );
}
