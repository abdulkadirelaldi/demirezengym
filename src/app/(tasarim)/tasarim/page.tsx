import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/site/logo";

export const metadata: Metadata = { title: { absolute: "Demirezen Gym · Tasarım seçenekleri" } };

const OPTIONS = [
  {
    n: 1,
    href: "/",
    name: "Kurumsal",
    tone: "Koyu, sade, premium",
    desc: "Siyah zemin, kırmızı yalnızca vurguda. Sakin başlıklar, bol boşluk, düzenli ızgara. Sitenin şu anki hâli.",
    img: "/tasarim/secenek-1.webp",
    swatches: ["#0b0b0c", "#1c1c1f", "#e01e22", "#ffffff"],
  },
  {
    n: 2,
    href: "/tasarim/2",
    name: "Atletik",
    tone: "Enerjik, cesur, performans",
    desc: "Siyah ve neon sarı. Siyah-beyaz fotoğraflar, el yazısı vurgu ve kalın büyük başlıklar, fırça darbesi geçişler. Crossfit ve performans salonu havası.",
    img: "/tasarim/secenek-2.webp",
    swatches: ["#111111", "#F5F5F0", "#FFD400", "#7a7a7a"],
  },
  {
    n: 3,
    href: "/tasarim/3",
    name: "Modern",
    tone: "Ferah, sakin, butik",
    desc: "Krem zemin, orman yeşili ve kum rengi. Büyük yuvarlak kartlar, dönen “ücretsiz deneme” rozeti, sade modern yazı tipi. Pilates ve wellness havası.",
    img: "/tasarim/secenek-3.webp",
    swatches: ["#F4EFE6", "#FBF8F2", "#1F3A2E", "#C8B68A"],
  },
] as const;

export default function DesignChooser() {
  return (
    <main className="min-h-screen bg-ink-950 px-4 py-12 text-white sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Logo />
        <h1 className="mt-10 font-display text-4xl sm:text-5xl">Tasarım seçenekleri</h1>
        <p className="mt-4 max-w-2xl text-lg text-ink-200">
          Web sitesi için üç farklı tasarım hazırladık. Her biri gerçek içeriklerinizle çalışan bir ana sayfa. Görmek istediğinize tıklayın; beğendiğiniz tasarım tüm siteye uygulanacak.
        </p>
        <ul className="mt-12 grid gap-6 lg:grid-cols-3">
          {OPTIONS.map((o) => (
            <li key={o.n}>
              <Link
                href={o.href}
                className="group flex h-full flex-col overflow-hidden rounded-card border border-ink-700 bg-ink-900 transition hover:-translate-y-1 hover:border-red-600 focus-visible:border-red-600"
              >
                <div className="relative aspect-[4/3] overflow-hidden border-b border-ink-700 bg-ink-800">
                  {/* eslint-disable-next-line @next/next/no-img-element -- statik önizleme görseli */}
                  <img src={o.img} alt={`${o.name} tasarımın ekran görüntüsü`} className="size-full object-cover object-top transition duration-700 group-hover:scale-[1.03]" />
                  <span className="absolute top-3 left-3 rounded-full bg-black/70 px-3 py-1 text-sm font-semibold backdrop-blur">Seçenek {o.n}</span>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-xs font-semibold tracking-[0.2em] text-red-500 uppercase">{o.tone}</p>
                  <h2 className="mt-2 font-display text-2xl">{o.name}</h2>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-200">{o.desc}</p>
                  <div className="mt-6 flex items-center justify-between">
                    <span className="flex gap-1.5" aria-hidden="true">
                      {o.swatches.map((c) => (
                        <span key={c} className="size-5 rounded-full ring-1 ring-white/20" style={{ background: c }} />
                      ))}
                    </span>
                    <span className="text-sm font-semibold text-white group-hover:text-red-500">Aç →</span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
