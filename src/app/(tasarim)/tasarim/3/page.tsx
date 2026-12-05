import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { MediaImage } from "@/components/site/media";
import { LeadForm } from "@/components/site/forms/lead-form";
import { formatPrice } from "@/components/site/format";
import { ServiceIcon } from "@/components/site/service-icon";
import { DesignSwitcher } from "@/components/tasarim/switcher";
import { ADDRESS, DEFAULT_FAQS, PERIOD_LABELS } from "@/content/site";
import { getPublishedFaqs, getPublishedPlans, getPublishedServices, getSiteSettings } from "@/server/queries/public";

export const metadata: Metadata = { title: "3 · Modern" };

// Tasarım 3 — "Modern": krem (#F4EFE6) + orman yeşili (#1F3A2E) + kum (#C8B68A). Yuvarlak büyük kartlar, geometrik
// grotesk (Plus Jakarta Sans), dönen "ücretsiz deneme" rozeti, yeşil fiyat kartları, koyu yeşil vurgu bölümü, numaralı SSS,
// devasa logo yazılı footer. Kırmızı token'lar bu sayfada yeşil/kuma eşlenir; görseller yeşil tona boyanır.
const font: CSSProperties = { fontFamily: "var(--font-jakarta), var(--font-body), sans-serif" };
const maroon = "bg-red-900"; // red-900 bu sayfada orman yeşili
const palette = {
  "--color-red-500": "#C8B68A",
  "--color-red-600": "#C8B68A",
  "--color-red-700": "#3F6B54",
  "--color-red-800": "#2B4D3D",
  "--color-red-900": "#1F3A2E",
} as CSSProperties;

function Arrow({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex size-8 items-center justify-center rounded-full bg-[#FBF8F2] text-red-900 ${className}`}>
      ↗
    </span>
  );
}

function Wordmark({ dark }: { dark?: boolean }) {
  return (
    <span className={`text-xl font-extrabold tracking-tight ${dark ? "text-white" : "text-neutral-900"}`}>
      Demirezen<span className="text-[#C8B68A]">.</span>
    </span>
  );
}

function SpinBadge() {
  const text = "ÜCRETSİZ DENEME • HEMEN KATIL • ";
  return (
    <a href="#iletisim" className="group relative mx-auto block size-36 shrink-0" aria-label="Ücretsiz deneme gününe katıl">
      <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 size-full animate-[spin_18s_linear_infinite] motion-reduce:animate-none">
        <defs>
          <path id="tasarim3-daire" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
        </defs>
        <text className="fill-neutral-800 text-[8px] font-bold">
          <textPath href="#tasarim3-daire" textLength="236" lengthAdjust="spacing">{text}</textPath>
        </text>
      </svg>
      <span className={`absolute inset-[22%] flex flex-col items-center justify-center rounded-full ${maroon} text-xs font-semibold text-white transition-transform group-hover:scale-105`}>
        <span aria-hidden="true">↗</span>
        Katıl
      </span>
    </a>
  );
}

export default async function Design3() {
  const [s, services, plans, faqsDb] = await Promise.all([getSiteSettings(), getPublishedServices(), getPublishedPlans(), getPublishedFaqs()]);
  const cover = (slug: string) => services.find((x) => x.slug === slug)?.cover ?? null;
  // Her tasarımın açılış görseli farklı: 1 plaka (panel hero görseli), 2 kettlebell, 3 reformer.
  const hero = cover("reformer-pilates") ?? s.heroImage;
  const faqs = (faqsDb.length ? faqsDb : DEFAULT_FAQS).slice(0, 5);
  const offer = [
    { icon: "dumbbell" as const, t: "Kişiye özel program", d: "Hedefine, seviyene ve haftalık zamanına göre planlanan antrenman." },
    { icon: "heart" as const, t: "Düzenli takip", d: "Ölçümler ve notlarla ilerlemen görünür; program buna göre güncellenir." },
    { icon: "trophy" as const, t: "Uzman destek", d: "Kişisel antrenman, reformer pilates, fizyoterapi ve beslenme tek çatı altında." },
  ];

  return (
    <div style={{ ...font, ...palette }} className="t3 min-h-screen bg-[#F4EFE6] pb-24 text-neutral-900">
      <style>{`.t3 img{filter:grayscale(1) sepia(.5) hue-rotate(70deg) saturate(1.5) brightness(.92)}.t3 form button[type=submit]{color:#1F3A2E}`}</style>
      <div className="mx-auto max-w-7xl px-3 pt-3 sm:px-5 sm:pt-5">
        {/* Üst menü */}
        <header className="flex items-center justify-between rounded-full bg-[#FBF8F2] px-5 py-3 shadow-sm">
          <Wordmark />
          <nav className="hidden items-center gap-6 text-sm text-neutral-600 md:flex">
            <a href="#hizmetler" className="hover:text-neutral-900">Hizmetler</a>
            <a href="#paketler" className="hover:text-neutral-900">Üyelik</a>
            <a href="#sss" className="hover:text-neutral-900">SSS</a>
            <a href="#iletisim" className="hover:text-neutral-900">İletişim</a>
          </nav>
          <a href="#iletisim" className={`rounded-full ${maroon} px-4 py-2 text-sm font-semibold text-white hover:bg-red-800`}>Ücretsiz deneme</a>
        </header>

        {/* HERO */}
        <section className="mt-3 grid gap-3 rounded-[2rem] bg-[#FBF8F2] p-5 sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
          <div className="flex flex-col">
            <h1 className="text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl lg:text-7xl">Her gün<br />daha güçlü</h1>
            <p className="mt-5 max-w-md text-neutral-600">{s.heroSubtitle}</p>
            <a href="#hizmetler" className={`mt-6 inline-flex w-fit items-center gap-3 rounded-full ${maroon} py-1.5 pr-1.5 pl-5 text-sm font-semibold text-white hover:bg-red-800`}>
              Programları gör <Arrow />
            </a>
            <div className="mt-auto flex flex-wrap items-end gap-6 pt-10">
              <div className="w-48">
                {cover("fizyoterapi") ? (
                  <MediaImage media={cover("fizyoterapi")!} alt="" sizes="200px" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                ) : null}
                <p className="mt-2 font-semibold">Mobilite ve toparlanma</p>
                <p className="text-sm text-neutral-500">Esnek kal, güvenle ilerle.</p>
              </div>
              <SpinBadge />
            </div>
          </div>
          <div className="relative overflow-hidden rounded-[1.75rem] bg-neutral-900">
            {hero ? <MediaImage media={hero} priority alt="" sizes="(min-width:1024px) 640px, 100vw" className="aspect-[4/3] size-full object-cover lg:aspect-auto" /> : null}
            <div className="absolute bottom-4 left-4 flex gap-1.5" aria-hidden="true">
              <span className="h-1.5 w-10 rounded-full bg-[#FBF8F2]" />
              <span className="h-1.5 w-5 rounded-full bg-[#FBF8F2]/50" />
              <span className="h-1.5 w-5 rounded-full bg-[#FBF8F2]/50" />
            </div>
          </div>
        </section>

        {/* HAKKIMIZDA + VURGU KARTI */}
        <section className="mt-3 grid gap-3 lg:grid-cols-2">
          <div className="rounded-[2rem] bg-[#FBF8F2] p-8 sm:p-10">
            <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">Hakkımızda</p>
            <h2 className="mt-4 text-3xl leading-tight font-bold tracking-tight sm:text-4xl">Atakum&apos;da hedefe göre planlanan antrenman</h2>
            <p className="mt-4 text-neutral-600">Fitness, vücut geliştirme, reformer pilates, crossfit, müsabaka hazırlığı, fizyoterapi ve sporcu beslenmesi tek çatı altında.</p>
            <Link href="/hakkimizda" className="mt-6 inline-flex text-sm font-semibold text-red-800 hover:underline">Salonu tanı ↗</Link>
          </div>
          <div className={`relative overflow-hidden rounded-[2rem] ${maroon} p-8 text-white sm:p-10`}>
            <span aria-hidden="true" className="absolute -top-6 right-6 text-[9rem] leading-none font-black text-white/10">”</span>
            <p className="text-xs font-semibold tracking-widest text-white/70 uppercase">Yaklaşımımız</p>
            <p className="mt-4 text-2xl leading-snug font-semibold sm:text-3xl">
              “Rastgele antrenman yok. Hedefine uygun bir planla, doğru teknikle ve sürdürülebilir şekilde gelişmeni sağlıyoruz.”
            </p>
            <p className="mt-6 text-sm text-white/80">Demirezen Gym · {ADDRESS.locality} / {ADDRESS.region}</p>
          </div>
        </section>

        {/* NELER SUNUYORUZ */}
        <section className="mt-3 rounded-[2rem] bg-[#FBF8F2] p-8 sm:p-10">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Neler sunuyoruz</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {offer.map((o) => (
              <li key={o.t} className="rounded-2xl bg-[#F4EFE6] p-6">
                <span className={`inline-flex size-11 items-center justify-center rounded-full ${maroon} text-white`}>
                  <ServiceIcon icon={o.icon} size={20} />
                </span>
                <p className="mt-4 font-semibold">{o.t}</p>
                <p className="mt-1 text-sm leading-relaxed text-neutral-600">{o.d}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* HİZMETLER */}
        <section id="hizmetler" className="mt-3 scroll-mt-4 rounded-[2rem] bg-[#FBF8F2] p-8 sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">• Demirezen / Hizmetler</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight uppercase sm:text-4xl">Sana uyum sağlayan<br />antrenman</h2>
            </div>
            <Link href="/hizmetler" className="text-sm font-semibold text-red-800 hover:underline">Tümü ↗</Link>
          </div>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((x, i) => (
              <li key={x.id}>
                <Link href={`/hizmetler/${x.slug}`} className={`group relative block overflow-hidden rounded-2xl ${i === 0 ? maroon : "bg-[#16291F]"}`}>
                  {x.cover ? <MediaImage media={x.cover} alt="" sizes="(min-width:1024px) 400px, 50vw" className="aspect-[4/3] w-full object-cover opacity-90 transition duration-500 group-hover:scale-105" /> : <div className="aspect-[4/3]" />}
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden="true" />
                  <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-3 text-white">
                    <span>
                      <span className="block text-lg font-semibold">{x.title}</span>
                      <span className="mt-1 line-clamp-2 block text-xs text-white/75">{x.summary}</span>
                    </span>
                    <Arrow className="shrink-0" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* PAKETLER */}
        <section id="paketler" className="mt-3 scroll-mt-4 rounded-[2rem] bg-[#FBF8F2] p-8 sm:p-10">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Herkes için uygun üyelik</h2>
          <ul className="mt-10 grid gap-4 md:grid-cols-3">
            {plans.slice(0, 3).map((p, i) => {
              const dark = p.isFeatured;
              const img = i === 0 ? cover("vucut-gelistirme") : null;
              return (
                <li key={p.id} className={`relative isolate flex min-h-80 flex-col overflow-hidden rounded-2xl p-7 text-center text-white ${dark ? maroon : "bg-[#16291F]"}`}>
                  {img ? <MediaImage media={img} alt="" sizes="400px" className="absolute inset-0 -z-10 size-full object-cover opacity-35" /> : null}
                  {dark ? <span className="absolute top-4 right-4 rounded-full bg-[#FBF8F2] px-3 py-1 text-xs font-semibold text-neutral-900">Öne çıkan</span> : null}
                  <span className="mx-auto mt-6 w-fit rounded-full bg-[#FBF8F2]/15 px-3 py-1 text-xs">{PERIOD_LABELS[p.period]}</span>
                  <p className="mt-3 text-3xl font-bold">{p.name}</p>
                  <p className="mt-2 text-sm text-white/75">{p.features[0] ?? ""}</p>
                  <p className="mx-auto mt-auto w-fit rounded-full border border-white/40 px-5 py-2 font-semibold">
                    {p.priceKurus !== null ? formatPrice(p.priceKurus) : "Fiyat için arayın"}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* KOYU VURGU */}
        <section className="mt-3 overflow-hidden rounded-[2rem] bg-[#142A20] p-8 text-white sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="text-4xl leading-tight font-bold tracking-tight uppercase sm:text-5xl">En saf hâliyle<br />güç</h2>
            <p className="max-w-xs text-sm text-white/75">Planlı antrenman, doğru teknik ve düzenli takip; sürdürülebilir bir gelişim için.</p>
          </div>
          <div className="relative mt-8 overflow-hidden rounded-2xl">
            {cover("fitness") ? <MediaImage media={cover("fitness")!} alt="" sizes="100vw" className="aspect-[21/9] w-full object-cover" /> : null}
            <a href="#iletisim" className="absolute right-4 bottom-4 inline-flex items-center gap-3 rounded-full bg-[#FBF8F2] py-1.5 pr-1.5 pl-5 text-sm font-semibold text-neutral-900">
              Ücretsiz dene <span className={`inline-flex size-8 items-center justify-center rounded-full ${maroon} text-white`}>↗</span>
            </a>
          </div>
        </section>

        {/* SSS */}
        <section id="sss" className="mt-3 grid scroll-mt-4 gap-8 rounded-[2rem] bg-[#FBF8F2] p-8 sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-semibold tracking-widest text-neutral-500 uppercase">• SSS</p>
            <h2 className="mt-3 text-4xl leading-tight font-bold tracking-tight uppercase sm:text-5xl">Sorularınız,<br />cevaplarımız</h2>
            {cover("sporcu-beslenmesi") ? (
              <div className="mt-8 flex items-center gap-4">
                <span className="text-5xl font-light text-neutral-300">/0{faqs.length}</span>
                <MediaImage media={cover("sporcu-beslenmesi")!} alt="" sizes="200px" className="aspect-[4/3] w-40 rounded-xl object-cover" />
              </div>
            ) : null}
          </div>
          <ul className="space-y-2">
            {faqs.map((f, i) => (
              <li key={f.question}>
                <details className="group rounded-2xl border border-neutral-200 open:border-red-900 open:bg-red-900 open:text-white">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-medium">
                    <span><span className="mr-2 text-neutral-400 group-open:text-white/60">0{i + 1}</span>{f.question}</span>
                    <span aria-hidden="true" className="text-lg group-open:rotate-45">+</span>
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-white/85">{f.answer}</p>
                </details>
              </li>
            ))}
          </ul>
        </section>

        {/* İLETİŞİM */}
        <section id="iletisim" className="mt-3 grid scroll-mt-4 gap-8 rounded-[2rem] bg-[#16291F] p-8 text-white sm:p-10 lg:grid-cols-2">
          <div>
            <h2 className="text-4xl leading-tight font-bold tracking-tight sm:text-5xl">İlk antrenman bizden</h2>
            <p className="mt-4 max-w-md text-white/70">Ücretsiz deneme gününe gel, salonu tanı. Karar vermek için acele yok.</p>
            <p className="mt-8 text-sm text-white/60">{ADDRESS.full}</p>
          </div>
          <div className="rounded-2xl bg-[#FBF8F2]/5 p-6 ring-1 ring-white/10">
            <LeadForm source="TRIAL" />
          </div>
        </section>

        {/* FOOTER */}
        <footer className="mt-3 overflow-hidden rounded-[2rem] bg-[#0F1E17] px-8 pt-10 text-white sm:px-10">
          <div className="flex flex-wrap justify-between gap-6 text-sm text-white/60">
            <Wordmark dark />
            <div className="flex gap-6">
              <Link href="/hizmetler" className="hover:text-white">Hizmetler</Link>
              <Link href="/paketler" className="hover:text-white">Paketler</Link>
              <Link href="/iletisim" className="hover:text-white">İletişim</Link>
            </div>
          </div>
          <p aria-hidden="true" className="mt-8 -mb-[0.18em] text-[17vw] leading-none font-black tracking-tighter text-white/10 lg:text-[13rem]">DEMİREZEN</p>
        </footer>
      </div>
      <DesignSwitcher current={3} />
    </div>
  );
}
