"use client";

import { buttonClass } from "@/components/ui/button";

export default function PortalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <h1 className="font-display text-4xl">Bir sorun oluştu</h1>
      <p className="mt-4 text-ink-200">Bilgilerin şu anda yüklenemedi. Birkaç saniye sonra tekrar dene; sorun sürerse salonla iletişime geç.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={() => reset()} className={buttonClass("primary", "md")}>
          Tekrar dene
        </button>
        <a href="/uye/giris" className={buttonClass("outline", "md", "text-white")}>
          Giriş sayfası
        </a>
      </div>
    </div>
  );
}
