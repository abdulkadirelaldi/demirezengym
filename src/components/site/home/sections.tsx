// Ana sayfa bölümleri. Veri yoksa bölüm gizlenir ya da zarif boş durum gösterir — sayfa asla kırılmaz.
import Link from "next/link";
import type {
  FaqItem, HeroStat, PlanItem, PostListItem, PublicClassSession, PublicSettings, ServiceIcon as ServiceIconKind, ServiceListItem, TestimonialItem,
  TransformationItem,
} from "@/server/queries/types";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, ArrowUpRightIcon, CalculatorIcon, ChevronDownIcon, ClockIcon, MapPinIcon, PhoneIcon, TargetIcon } from "@/components/ui/icons";
import { Markdown } from "@/components/markdown";
import { ADDRESS, DEFAULT_FAQS, DEFAULT_HERO_STATS, SERVICE_NAMES } from "@/content/site";
import { Brush } from "../brush";
import { HeroBackdrop } from "../hero-backdrop";
import { Container, Eyebrow, Section, SectionHeading } from "../section";
import { ServiceIcon } from "../service-icon";
import { PostCard, ServiceCard, TestimonialCard } from "../cards";
import { PlanCard } from "../plan-card";
import { BeforeAfter } from "../before-after";
import { ScheduleView, type ScheduleDay } from "../schedule-view";
import { LeadForm } from "../forms/lead-form";
import { safeMapEmbed, telHref } from "../format";
import { DumbbellIcon } from "@/components/ui/icons";

const FEATURES: { icon: ServiceIconKind; t: string; d: string }[] = [
  { icon: "dumbbell", t: "Kişisel antrenman", d: "Hedefine ve seviyene göre birebir planlanan, tekniği düzelten antrenman." },
  { icon: "apple", t: "Beslenme planı", d: "Antrenmanla uyumlu, sürdürülebilir sporcu beslenmesi desteği." },
  { icon: "pilates", t: "Reformer pilates", d: "Core gücü, postür ve kontrollü kuvvet için aletli pilates." },
  { icon: "heart", t: "Fizyoterapi", d: "Sakatlık sonrası güvenli dönüş ve hareket kalitesi." },
  { icon: "trophy", t: "Müsabaka hazırlığı", d: "Sahneye hazırlanan sporcular için antrenman, beslenme ve poz." },
  { icon: "flame", t: "Modern ekipman", d: "Serbest ağırlık, makine ve fonksiyonel alan tek salonda." },
];

/** Masaüstünde sütunlar basamaklı iner (tasarımın imzası) */
const STEPS = ["lg:mt-24", "lg:mt-10", "lg:mt-0"];

export function ServicesSection({ services }: { services: ServiceListItem[] }) {
  return (
    <Section tone="light" dots id="programlar" labelledBy="hizmetler-baslik">
      <Container>
        <SectionHeading
          id="hizmetler-baslik"
          eyebrow="Hedefine göre"
          title="Programlar"
          className="lg:mb-10!"
          action={
            <Link href="/hizmetler" className={buttonClass("primary", "md")}>
              Tüm programlar
            </Link>
          }
        />
        {services.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((s, i) => (
              <li key={s.id} className={STEPS[i % 3]}>
                <ServiceCard service={s} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:mt-14 lg:grid-cols-4">
            {SERVICE_NAMES.map((n) => (
              <li key={n} className="flex items-center gap-3 border-2 border-ink-950 bg-white p-5 font-display text-xl">
                <span className="inline-flex size-10 items-center justify-center bg-red-600 text-white">
                  <DumbbellIcon size={18} />
                </span>
                {n}
              </li>
            ))}
          </ul>
        )}
      </Container>
    </Section>
  );
}

export function FeaturesSection() {
  return (
    <Section tone="light" labelledBy="neden-baslik" className="pb-24! sm:pb-32!">
      <Container>
        <SectionHeading
          id="neden-baslik"
          align="center"
          eyebrow="Nasıl"
          title="#DahaGüçlü olursun"
          description="Atakum Körfez'de, Çilingiroğlu Caddesi üzerindeki salonumuzda fitness, vücut geliştirme, reformer pilates, crossfit, fizyoterapi ve sporcu beslenmesi tek çatı altında. Programın hedefine göre kurulur, kişisel antrenörün tekniğini düzeltir, ilerlemen düzenli ölçülür."
        />
        <ul className="grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li key={f.t} className="flex gap-4">
              <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center bg-red-600 text-white">
                <ServiceIcon icon={f.icon} size={22} />
              </span>
              <div>
                <h3 className="font-display text-xl">{f.t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{f.d}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-14 text-center">
          <Link href="/hakkimizda" className={buttonClass("outline", "md")}>
            Salonu tanı <ArrowRightIcon size={17} />
          </Link>
        </p>
      </Container>
    </Section>
  );
}

export function StatsBand({ stats }: { stats: HeroStat[] }) {
  const list = (stats.length ? stats : DEFAULT_HERO_STATS).slice(0, 4);
  return (
    <section aria-label="Kısaca Demirezen Gym" className="relative isolate overflow-hidden bg-ink-950 py-28 text-white sm:py-36">
      <HeroBackdrop slug="musabaka-hazirligi" className="opacity-40" />
      <Brush edge="top" />
      <Container>
        <dl className="flex flex-wrap justify-center gap-x-16 gap-y-10 text-center sm:gap-x-28">
          {list.map((s) => (
            <div key={s.label} className="flex flex-col-reverse">
              <dt className="mt-1 text-sm font-semibold tracking-widest uppercase">{s.label}</dt>
              <dd className="font-display text-6xl text-red-600 sm:text-7xl">{s.value}</dd>
            </div>
          ))}
        </dl>
      </Container>
      <Brush edge="bottom" />
    </section>
  );
}

export function QuizBand() {
  return (
    <section aria-labelledby="test-bandi" className="relative isolate overflow-hidden bg-ink-950 py-28 text-white sm:py-40">
      <HeroBackdrop slug="vucut-gelistirme" className="opacity-50" />
      <Brush edge="top" />
      <Container className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <Eyebrow>Hangisi sana göre?</Eyebrow>
          <h2 id="test-bandi" className="mt-1 max-w-2xl font-display text-5xl text-balance sm:text-7xl">
            6 soruda programını bul
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-ink-200 sm:text-lg">
            Hedefini, seviyeni ve haftada kaç gün ayırabileceğini seç; haftalık planın, sana uyan hizmetler ve paketler anında karşına çıksın.
            Kişisel bilgi istemiyoruz.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
          <Link href="/program-testi" className={buttonClass("primary", "lg")}>
            <TargetIcon size={18} />
            Teste başla
          </Link>
        </div>
      </Container>
      <Brush edge="bottom" />
    </section>
  );
}

export function TransformationsPreview({ items }: { items: TransformationItem[] }) {
  if (!items.length) return null;
  const [first, ...rest] = items;
  return (
    <Section tone="light" labelledBy="donusum-baslik">
      <Container>
        <SectionHeading
          id="donusum-baslik"
          eyebrow="Emek görünür"
          title="Dönüşümler"
          description="Üyelerimizin izniyle paylaşılan önce/sonra hikâyeleri. Sonuçlar kişiden kişiye değişir."
          action={
            <Link href="/donusumler" className={buttonClass("outline", "md")}>
              Tüm dönüşümler <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <BeforeAfter item={first} />
          <div>
            <h3 className="font-display text-3xl">{first.headline}</h3>
            <p className="mt-2 text-sm text-ink-700">
              {first.displayName}
              {first.durationWeeks ? ` · ${first.durationWeeks} hafta` : ""}
            </p>
            {first.story ? <p className="mt-5 leading-relaxed text-ink-700">{first.story}</p> : null}
            {rest.length ? <p className="mt-6 text-sm text-ink-700">+{rest.length} hikâye daha galeride.</p> : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function PlansSection({ plans }: { plans: PlanItem[] }) {
  return (
    <Section tone="light" dots id="paketler" labelledBy="paket-baslik" className="pb-24! sm:pb-32!">
      <Container>
        <SectionHeading
          id="paket-baslik"
          eyebrow="Sana uyan"
          title="Üyelikler"
          description="Ödeme salonda yapılır. Karar vermeden önce ücretsiz deneme günüyle salonu tanı."
          action={
            <Link href="/paketler" className={buttonClass("outline", "md")}>
              Tüm paketler <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        {plans.length ? (
          <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:items-stretch">
            {plans.slice(0, 3).map((p) => (
              <li key={p.id}>
                <PlanCard plan={p} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="border-2 border-ink-950 bg-white p-8 text-center sm:p-12">
            <p className="font-display text-3xl text-ink-900">Fiyat için arayın</p>
            <p className="mx-auto mt-3 max-w-md text-ink-700">Güncel üyelik seçenekleri yakında burada. Şimdilik bilgi almak için deneme formunu doldurabilirsin.</p>
            <Link href="/ucretsiz-deneme" className={buttonClass("primary", "md", "mt-6")}>
              Bilgi al
            </Link>
          </div>
        )}
      </Container>
    </Section>
  );
}

export function SchedulePreview({ days, sessions }: { days: ScheduleDay[]; sessions: PublicClassSession[] }) {
  return (
    <Section tone="light" labelledBy="program-baslik">
      <Container>
        <SectionHeading
          id="program-baslik"
          eyebrow="Bu hafta"
          title="Ders programı"
          description="Grup derslerinde kontenjan sınırlı. Rezervasyon üye girişiyle yapılır."
          action={
            <div className="flex flex-wrap gap-2">
              <Link href="/ders-programi" className={buttonClass("outline", "md")}>
                Tam program
              </Link>
              <Link href="/uye/giris?next=/uye/dersler" className={buttonClass("primary", "md")}>
                Rezervasyon için üye girişi
              </Link>
            </div>
          }
        />
        {sessions.length ? (
          <ScheduleView days={days} sessions={sessions} />
        ) : (
          <p className="border-2 border-dashed border-ink-500/40 p-8 text-center text-ink-700">
            Bu hafta için ders programı henüz yayınlanmadı. Güncel saatler için bizi arayabilirsin.
          </p>
        )}
      </Container>
    </Section>
  );
}

export function TestimonialsSection({ items }: { items: TestimonialItem[] }) {
  if (!items.length) return null;
  return (
    <Section tone="light" labelledBy="yorum-baslik">
      <Container>
        <SectionHeading id="yorum-baslik" eyebrow="Üyelerimiz" title="Anlatıyor" />
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.slice(0, 6).map((t) => (
            <li key={t.id}>
              <TestimonialCard item={t} />
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function CalculatorsCard() {
  const items = [
    { t: "VKİ", d: "Boy-kilo oranın ve sağlıklı aralık" },
    { t: "Kalori + Makro", d: "Günlük ihtiyaç, protein-yağ-karbonhidrat" },
    { t: "1RM", d: "Maksimum tekrar ve yüzde tablosu" },
  ];
  return (
    <Section tone="light" labelledBy="hesap-baslik">
      <Container>
        <SectionHeading
          id="hesap-baslik"
          eyebrow="Ücretsiz araçlar"
          title="Rakamlarını bil"
          action={
            <Link href="/hesaplayicilar" className={buttonClass("primary", "md")}>
              Hesaplamaya başla <ArrowRightIcon size={17} />
            </Link>
          }
        />
        <ul className="grid gap-5 sm:grid-cols-3">
          {items.map((i) => (
            <li key={i.t} className="bg-ink-950 p-7 text-white">
              <span aria-hidden="true" className="flex size-12 items-center justify-center bg-red-600">
                <CalculatorIcon size={22} />
              </span>
              <h3 className="mt-6 font-display text-3xl">{i.t}</h3>
              <p className="mt-1 text-sm text-ink-200">{i.d}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function BlogSection({ posts }: { posts: PostListItem[] }) {
  if (!posts.length) return null;
  return (
    <Section tone="light" labelledBy="blog-baslik">
      <Container>
        <SectionHeading
          id="blog-baslik"
          eyebrow="Antrenman"
          title="Notları"
          action={
            <Link href="/blog" className={buttonClass("outline", "md")}>
              Tüm yazılar <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <li key={p.id}>
              <PostCard post={p} />
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function FaqList({ faqs }: { faqs: FaqItem[] }) {
  return (
    <ul className="divide-y-2 divide-current/15 border-y-2 border-current/15">
      {faqs.map((f) => (
        <li key={f.id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {f.question}
              <span className="inline-flex size-9 shrink-0 items-center justify-center border-2 border-current/25 transition-transform group-open:rotate-180 group-open:border-red-600 group-open:bg-red-600 group-open:text-white">
                <ChevronDownIcon size={18} />
              </span>
            </summary>
            <Markdown className="max-w-3xl pb-6 text-base! [&>p:first-child]:mt-0 [&>p:last-child]:mb-0">{f.answer}</Markdown>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function FaqSection({ faqs }: { faqs: FaqItem[] }) {
  const list = faqs.length ? faqs : DEFAULT_FAQS;
  return (
    <Section tone="light" dots id="sss" labelledBy="sss-baslik" className="pb-28! sm:pb-40!">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading id="sss-baslik" eyebrow="Merak edilen" title="Sorular" className="mb-0! lg:self-start" />
        <FaqList faqs={list} />
      </Container>
    </Section>
  );
}

export function ContactSection({ settings }: { settings: PublicSettings }) {
  const map = safeMapEmbed(settings.mapEmbedUrl);
  return (
    <Section tone="dark" id="deneme" labelledBy="iletisim-baslik" className="overflow-hidden pt-28! sm:pt-40!">
      <Brush edge="top" />
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SectionHeading
            id="iletisim-baslik"
            eyebrow="İlk antrenman"
            title="Bizden"
            description="Ücretsiz deneme gününe gel, salonu ve ekibi tanı. Bilgilerini bırak, seni arayıp uygun gün ve saati birlikte belirleyelim."
            className="mb-8!"
          />
          <ul className="space-y-4 text-ink-200">
            <li className="flex items-start gap-3">
              <MapPinIcon size={20} className="mt-0.5 shrink-0 text-red-500" />
              <a href={ADDRESS.mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {settings.address || ADDRESS.full}
              </a>
            </li>
            {settings.phone ? (
              <li className="flex items-center gap-3">
                <PhoneIcon size={20} className="shrink-0 text-red-500" />
                <a href={telHref(settings.phone)} className="hover:text-white">
                  {settings.phone}
                </a>
              </li>
            ) : null}
            {settings.openingHours.length ? (
              <li className="flex items-start gap-3">
                <ClockIcon size={20} className="mt-0.5 shrink-0 text-red-500" />
                <span>{settings.openingHours.map((h) => `${h.days}: ${h.open}–${h.close}`).join(" · ")}</span>
              </li>
            ) : null}
          </ul>
          <div className="mt-8 overflow-hidden rounded-card border border-ink-700">
            {map ? (
              <iframe
                src={map}
                title="Demirezen Gym konumu — Google Haritalar"
                className="aspect-[4/3] w-full grayscale-[0.4]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : (
              <a href={ADDRESS.mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="bg-hero group flex aspect-[16/9] flex-col items-center justify-center gap-3 text-center">
                <MapPinIcon size={36} className="text-red-500" />
                <span className="font-display text-2xl">Haritada aç</span>
                <span className="text-sm text-ink-200">Körfez, Atakum / Samsun</span>
              </a>
            )}
          </div>
        </div>
        <div className="border border-ink-700 bg-ink-900 p-6 sm:p-10 lg:self-start">
          <LeadForm source="TRIAL" />
        </div>
      </Container>
    </Section>
  );
}
