import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { MediaImage } from "@/components/site/media";
import { Logo } from "@/components/site/logo";
import { LeadForm } from "@/components/site/forms/lead-form";
import { formatPrice } from "@/components/site/format";
import { DesignSwitcher } from "@/components/tasarim/switcher";
import { ServiceIcon } from "@/components/site/service-icon";
import type { ServiceIcon as ServiceIconKind } from "@/server/queries/types";
import { ADDRESS, PERIOD_LABELS } from "@/content/site";
import { getPublishedPlans, getPublishedServices, getSiteSettings } from "@/server/queries/public";

export const metadata: Metadata = { title: "2 · Atletik" };

// Tasarım 2 — "Atletik": siyah + neon sarı (#FFD400). Siyah-beyaz fotoğraf, el yazısı vurgu + kalın dar büyük harf
// başlık (Anton), fırça darbesi geçişler, kırık beyaz zeminde nokta dokusu, kademeli program ızgarası.
// Kırmızı token'ları bu sayfada sarıya eşlenir (logo, form, odak halkası dahil).
const script: CSSProperties = { fontFamily: "var(--font-script)" };
const bw = "grayscale contrast-125 brightness-90";
const Y = "#FFD400";
const palette = {
  "--color-red-500": Y,
  "--color-red-600": Y,
  "--color-red-700": "#E6BF00",
  "--color-red-800": "#C9A700",
} as CSSProperties;
// Açık zeminde el yazısı başlık: siyah yazı + sarı fosforlu kalem şeridi
const marker = { backgroundImage: `linear-gradient(transparent 58%, ${Y} 58%, ${Y} 90%, transparent 90%)` } as CSSProperties;

function Brush({ flip, className = "" }: { flip?: boolean; className?: string }) {
  // Yırtık/fırça kenar: üst bölümün altına beyaz dişli geçiş
  return (
    <svg aria-hidden="true" viewBox="0 0 1440 90" preserveAspectRatio="none" className={`block h-12 w-full sm:h-20 ${flip ? "rotate-180" : ""} ${className}`}>
      <path
        fill="currentColor"
        d="M0 90V52l38-9 31 12 44-21 29 14 52-26 41 19 33-8 47 17 36-22 58 15 27-11 49 21 39-27 45 18 31-9 57 20 34-24 52 16 30-12 46 19 41-25 37 13 55-18 33 15 48-21 29 11 51-19 39 22 44-14 36 17 50-23 27 10 49-16 41 21 38-12V90z"
      />
    </svg>
  );
}

const dots = {
  backgroundImage: "radial-gradient(circle, rgb(0 0 0 / 0.09) 1.5px, transparent 1.6px)",
  backgroundSize: "14px 14px",
} as CSSProperties;

const FEATURES: { icon: ServiceIconKind; t: string; d: string }[] = [
  { icon: "dumbbell", t: "Kişisel antrenman", d: "Hedefine ve seviyene göre birebir planlanan, tekniği düzelten antrenman." },
  { icon: "apple", t: "Beslenme planı", d: "Antrenmanla uyumlu, sürdürülebilir sporcu beslenmesi desteği." },
  { icon: "pilates", t: "Reformer pilates", d: "Core gücü, postür ve kontrollü kuvvet için aletli pilates." },
  { icon: "heart", t: "Fizyoterapi", d: "Sakatlık sonrası güvenli dönüş ve hareket kalitesi." },
  { icon: "trophy", t: "Müsabaka hazırlığı", d: "Sahneye hazırlanan sporcular için antrenman, beslenme ve poz." },
  { icon: "flame", t: "Modern ekipman", d: "Serbest ağırlık, makine ve fonksiyonel alan tek salonda." },
];

export default async function Design2() {
  const [s, services, plans] = await Promise.all([getSiteSettings(), getPublishedServices(), getPublishedPlans()]);
  const cover = (slug: string) => services.find((x) => x.slug === slug)?.cover ?? null;
  // Her tasarımın açılış görseli farklı: 1 plaka (panel hero görseli), 2 kettlebell, 3 reformer.
  const hero = cover("fitness") ?? s.heroImage;
  const list = services.slice(0, 6);
  const offsets = ["lg:mt-24", "lg:mt-10", "lg:mt-0"];

  return (
    <div className="t2 bg-[#F5F5F0] text-neutral-900" style={palette}>
      <style>{`.t2 form button[type=submit]{color:#111}.t2 form button[type=submit]:hover{color:#111}`}</style>
      {/* Üst bilgi çubuğu */}
      <div className="bg-black text-xs text-neutral-300">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <span>{ADDRESS.full}</span>
          <span className="hidden sm:inline">Fitness · Reformer · PT · Beslenme</span>
        </div>
      </div>

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-black text-white">
        {hero ? <MediaImage media={hero} priority alt="" sizes="100vw" className={`absolute inset-0 -z-20 size-full object-cover ${bw}`} /> : null}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black via-black/70 to-black/20" />
        <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-xs font-semibold tracking-widest uppercase md:flex">
            <a href="#programlar" className="hover:text-red-500">Programlar</a>
            <a href="#neden" className="hover:text-red-500">Neden biz</a>
            <a href="#paketler" className="hover:text-red-500">Paketler</a>
            <a href="#iletisim" className="hover:text-red-500">İletişim</a>
          </nav>
          <a href="#iletisim" className="bg-red-600 px-4 py-2 text-xs font-bold tracking-widest text-black uppercase hover:bg-red-700">Deneme günü</a>
        </header>
        <div className="mx-auto max-w-7xl px-4 pt-16 pb-28 sm:px-6 sm:pt-24 sm:pb-40 lg:px-8">
          <p className="text-4xl text-white sm:text-6xl" style={script}>Demirezen&apos;de</p>
          <p className="mt-1 text-4xl text-red-600 sm:text-6xl" style={script}>her gün daha</p>
          <h1 className="font-brand mt-3 text-6xl leading-[1.15] text-white sm:text-8xl">
            Güçlü<br />antrenman
          </h1>
          <p className="mt-6 max-w-md text-neutral-300">{s.heroSubtitle}</p>
          <a href="#iletisim" className="mt-8 inline-flex items-center gap-2 bg-red-600 px-6 py-3 text-sm font-bold tracking-widest text-black uppercase hover:bg-red-700">
            Hemen başla ↗
          </a>
        </div>
        <Brush className="absolute inset-x-0 -bottom-px text-[#F5F5F0]" />
      </section>

      {/* PROGRAMLAR */}
      <section id="programlar" className="relative scroll-mt-6 py-20 sm:py-28" style={dots}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2>
              <span className="block text-4xl text-neutral-900 sm:text-5xl" style={script}><span style={marker}>Hedefine göre</span></span>
              <span className="font-brand mt-1 block text-5xl leading-[1.15] sm:text-7xl">Programlar</span>
            </h2>
            <Link href="/hizmetler" className="bg-red-600 px-4 py-2 text-xs font-bold tracking-widest text-black uppercase hover:bg-red-700">Tüm programlar</Link>
          </div>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((x, i) => (
              <li key={x.id} className={offsets[i % 3]}>
                <Link href={`/hizmetler/${x.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-black">
                  {x.cover ? <MediaImage media={x.cover} alt="" sizes="(min-width:1024px) 360px, 50vw" className={`size-full object-cover transition duration-500 group-hover:scale-105 ${bw}`} /> : null}
                  <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <span className="absolute inset-x-5 bottom-5">
                    <span className="font-brand block text-3xl leading-[1.15] text-white">{x.title}</span>
                    <span className="mt-2 inline-block text-red-500">↗</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* NEDEN BİZ */}
      <section id="neden" className="scroll-mt-6 pb-24">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
          <h2>
            <span className="block text-4xl text-neutral-900 sm:text-5xl" style={script}><span style={marker}>Nasıl</span></span>
            <span className="font-brand mt-1 block text-5xl leading-[1.15] sm:text-7xl">#DahaGüçlü olursun</span>
          </h2>
          <ul className="mt-14 grid gap-x-10 gap-y-10 text-left sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <li key={f.t} className="flex gap-4">
                <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center bg-red-600 text-black"><ServiceIcon icon={f.icon} size={22} /></span>
                <span>
                  <span className="font-brand block text-xl leading-[1.15]">{f.t}</span>
                  <span className="mt-1 block text-sm leading-relaxed text-neutral-600">{f.d}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* İSTATİSTİK BANDI */}
      <section className="relative isolate overflow-hidden bg-black py-20 text-white">
        {cover("musabaka-hazirligi") ? <MediaImage media={cover("musabaka-hazirligi")!} alt="" sizes="100vw" className={`absolute inset-0 -z-20 size-full object-cover opacity-40 ${bw}`} /> : null}
        <Brush flip className="absolute inset-x-0 -top-px text-[#F5F5F0]" />
        <div className="mx-auto grid max-w-5xl gap-10 px-4 pt-6 text-center sm:grid-cols-3 sm:px-6 lg:px-8">
          {s.heroStats.slice(0, 3).map((st) => (
            <div key={st.label}>
              <p className="font-brand text-6xl leading-[1.15] text-red-600">{st.value}</p>
              <p className="mt-1 text-sm font-semibold tracking-widest uppercase">{st.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* PAKETLER */}
      <section id="paketler" className="scroll-mt-6 py-24" style={dots}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center">
            <span className="block text-4xl text-neutral-900 sm:text-5xl" style={script}><span style={marker}>Sana uyan</span></span>
            <span className="font-brand mt-1 block text-5xl leading-[1.15] sm:text-7xl">Üyelikler</span>
          </h2>
          <ul className="mt-14 grid gap-6 md:grid-cols-3">
            {plans.slice(0, 3).map((p) => (
              <li key={p.id} className={`flex flex-col border-2 p-8 ${p.isFeatured ? "border-red-600 bg-black text-white" : "border-black bg-white"}`}>
                <p className="text-xs font-bold tracking-widest text-red-600 uppercase">{PERIOD_LABELS[p.period]}</p>
                <p className="font-brand mt-2 text-4xl leading-[1.15]">{p.name}</p>
                <p className="font-brand mt-4 text-3xl leading-[1.15]">{p.priceKurus !== null ? formatPrice(p.priceKurus) : "Fiyat için arayın"}</p>
                <ul className="mt-6 flex-1 space-y-2 text-sm">
                  {p.features.slice(0, 5).map((f) => (
                    <li key={f} className="flex gap-2"><span className="text-red-600">■</span>{f}</li>
                  ))}
                </ul>
                <a href="#iletisim" className="mt-8 bg-red-600 px-4 py-3 text-center text-xs font-bold tracking-widest text-black uppercase hover:bg-red-700">Bilgi al</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* İLETİŞİM / DENEME */}
      <section id="iletisim" className="relative scroll-mt-6 bg-black pt-24 pb-28 text-white">
        <Brush flip className="absolute inset-x-0 -top-px text-[#F5F5F0]" />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2>
              <span className="block text-4xl text-red-600 sm:text-5xl" style={script}>İlk antrenman</span>
              <span className="font-brand mt-1 block text-5xl leading-[1.15] sm:text-7xl">Bizden</span>
            </h2>
            <p className="mt-6 max-w-md text-neutral-300">Ücretsiz deneme gününe gel, salonu ve antrenörlerimizi tanı. Karar vermek için acele yok.</p>
            <p className="mt-8 text-sm text-neutral-400">{ADDRESS.full}</p>
          </div>
          <div className="bg-neutral-950 p-6 ring-1 ring-white/10 sm:p-8">
            <LeadForm source="TRIAL" />
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 bg-black py-10 pb-24 text-center text-xs text-neutral-500">
        <Logo />
        <p className="mt-4">© Demirezen Gym · {ADDRESS.full}</p>
      </footer>
      <DesignSwitcher current={2} />
    </div>
  );
}
