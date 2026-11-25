"use client";

import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

// Rota düzeyi hata sınırı: iç detay göstermez, yeniden denemeye izin verir.
export default function GlobalRouteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="icerik" className="bg-hero flex flex-1 items-center justify-center px-4 py-32">
      <div className="max-w-lg text-center">
        <p className="text-xs font-semibold tracking-[0.22em] text-red-500 uppercase">Bir aksilik oldu</p>
        <h1 className="mt-4 font-display text-5xl sm:text-6xl">Bir sorun oluştu</h1>
        <p className="mt-4 leading-relaxed text-ink-200">Sayfa şu anda yüklenemedi. Birkaç saniye sonra tekrar dene; sorun sürerse bize ulaş.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => reset()} className={buttonClass("primary", "lg")}>
            Tekrar dene
          </button>
          <Link href="/" className={buttonClass("outline", "lg", "text-white")}>
            Ana sayfa
          </Link>
        </div>
      </div>
    </main>
  );
}
