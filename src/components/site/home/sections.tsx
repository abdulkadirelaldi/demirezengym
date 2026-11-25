// Ana sayfa bölümleri. Veri yoksa bölüm gizlenir ya da zarif boş durum gösterir — sayfa asla kırılmaz.
import Link from "next/link";
import type {
  FaqItem, PlanItem, PostListItem, PublicClassSession, PublicSettings, ServiceListItem, TestimonialItem, TrainerListItem,
  TransformationItem,
} from "@/server/queries/types";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, ArrowUpRightIcon, CalculatorIcon, ChevronDownIcon, ClockIcon, MapPinIcon, PhoneIcon, TargetIcon } from "@/components/ui/icons";
import { ADDRESS, DEFAULT_FAQS, SERVICE_NAMES } from "@/content/site";
import { Container, Section, SectionHeading } from "../section";
import { PostCard, ServiceCard, TestimonialCard, TrainerCard } from "../cards";
import { PlanCard } from "../plan-card";
import { Marquee } from "../marquee";
import { BeforeAfter } from "../before-after";
import { ScheduleView, type ScheduleDay } from "../schedule-view";
import { LeadForm } from "../forms/lead-form";
import { safeMapEmbed, telHref } from "../format";
import { DumbbellIcon } from "@/components/ui/icons";

export function ValueStrip() {
  return (
    <>
      <Section tone="dark" className="py-16! sm:py-24!">
        <Container className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <p className="font-display text-4xl text-balance sm:text-6xl">
            Antrenman, beslenme ve takip <span className="text-red-600">tek çatı altında.</span>
          </p>
          <div className="space-y-5 text-ink-200">
            <p className="leading-relaxed">
              Fitness salonundan reformer pilatese, müsabaka hazırlığından fizyoterapiye kadar her hedef için ayrı bir yol. Seviyen ne olursa olsun
              programın sana göre kurulur, ilerlemen düzenli ölçülür.
            </p>
            <Link href="/hakkimizda" className="inline-flex items-center gap-2 font-semibold text-white hover:text-red-500">
              Salonu tanı <ArrowRightIcon size={18} />
            </Link>
          </div>
        </Container>
      </Section>
      <Marquee items={SERVICE_NAMES} />
    </>
  );
}

export function ServicesSection({ services }: { services: ServiceListItem[] }) {
  return (
    <Section tone="light" labelledBy="hizmetler-baslik">
      <Container>
        <SectionHeading
          id="hizmetler-baslik"
          eyebrow="Hizmetler"
          title={<>Hedefin ne olursa <span className="text-red-600">olsun</span></>}
          description="Yedi branş, tek salon. Sana uyanı seç ya da testle birlikte bulalım."
          action={
            <Link href="/hizmetler" className={buttonClass("outline", "md")}>
              Tüm hizmetler <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        {services.length ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {services.slice(0, 6).map((s, i) => (
              <li key={s.id}>
                <ServiceCard service={s} index={i} />
              </li>
            ))}
          </ul>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICE_NAMES.map((n) => (
              <li key={n} className="flex items-center gap-3 rounded-card border border-ink-200 bg-white p-5 font-display text-2xl text-ink-900">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-red-600 text-white">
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

export function QuizBand() {
  return (
    <section aria-labelledby="test-bandi" className="bg-red-gradient relative overflow-hidden py-20 text-white sm:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -bottom-16 font-display text-[16rem] leading-none text-white/10 select-none sm:text-[22rem]">
        ?
      </div>
      <Container className="relative grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-center">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-white/85 uppercase">6 soru · 1 dakika · kişisel veri yok</p>
          <h2 id="test-bandi" className="mt-4 font-display text-5xl text-balance sm:text-7xl">
            Sana uygun programı birlikte bulalım
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/90">
            Hedefini, seviyeni ve haftada kaç gün ayırabileceğini seç; haftalık planın, sana uyan hizmetler ve paketler anında karşına çıksın.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
          <Link href="/program-testi" className={buttonClass("secondary", "lg")}>
            <TargetIcon size={18} />
            Teste başla
          </Link>
          <Link href="/hesaplayicilar" className={buttonClass("outline", "lg", "text-white")}>
            <CalculatorIcon size={18} />
            Hesaplayıcılar
          </Link>
        </div>
      </Container>
    </section>
  );
}

export function TransformationsPreview({ items }: { items: TransformationItem[] }) {
  if (!items.length) return null;
  const [first, ...rest] = items;
  return (
    <Section tone="dark" labelledBy="donusum-baslik">
      <Container>
        <SectionHeading
          id="donusum-baslik"
          eyebrow="Dönüşümler"
          title={<>Emek, <span className="text-red-600">görünür</span></>}
          description="Üyelerimizin izniyle paylaşılan önce/sonra hikâyeleri. Sonuçlar kişiden kişiye değişir."
          action={
            <Link href="/donusumler" className={buttonClass("outline", "md", "text-white")}>
              Tüm dönüşümler <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr] lg:items-center">
          <BeforeAfter item={first} />
          <div>
            <h3 className="font-display text-4xl">{first.headline}</h3>
            <p className="mt-2 text-sm text-ink-400">
              {first.displayName}
              {first.durationWeeks ? ` · ${first.durationWeeks} hafta` : ""}
            </p>
            {first.story ? <p className="mt-5 leading-relaxed text-ink-200">{first.story}</p> : null}
            {rest.length ? <p className="mt-6 text-sm text-ink-400">+{rest.length} hikâye daha galeride.</p> : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}

export function PlansSection({ plans }: { plans: PlanItem[] }) {
  return (
    <Section tone="light" labelledBy="paket-baslik">
      <Container>
        <SectionHeading
          id="paket-baslik"
          eyebrow="Paketler"
          title={<>Sana uyan <span className="text-red-600">üyelik</span></>}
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
          <div className="rounded-card border border-ink-200 bg-white p-8 text-center sm:p-12">
            <p className="font-display text-4xl text-ink-900">Fiyat için arayın</p>
            <p className="mx-auto mt-3 max-w-md text-ink-500">Güncel üyelik seçenekleri yakında burada. Şimdilik bilgi almak için deneme formunu doldurabilirsin.</p>
            <Link href="/ucretsiz-deneme" className={buttonClass("primary", "md", "mt-6")}>
              Bilgi al
            </Link>
          </div>
        )}
      </Container>
    </Section>
  );
}

export function TrainersSection({ trainers }: { trainers: TrainerListItem[] }) {
  if (!trainers.length) return null;
  return (
    <Section tone="dark" labelledBy="egitmen-baslik">
      <Container>
        <SectionHeading
          id="egitmen-baslik"
          eyebrow="Eğitmenler"
          title={<>Yanında <span className="text-red-600">bir ekip</span></>}
          action={
            <Link href="/egitmenler" className={buttonClass("outline", "md", "text-white")}>
              Tüm eğitmenler <ArrowUpRightIcon size={17} />
            </Link>
          }
        />
        <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
          {trainers.slice(0, 4).map((t) => (
            <li key={t.id}>
              <TrainerCard trainer={t} />
            </li>
          ))}
        </ul>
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
          eyebrow="Ders programı"
          title={<>Bu <span className="text-red-600">hafta</span></>}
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
          <p className="rounded-card border border-dashed border-ink-200 p-8 text-center text-ink-500">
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
    <Section tone="dark" labelledBy="yorum-baslik">
      <Container>
        <SectionHeading id="yorum-baslik" eyebrow="Yorumlar" title={<>Üyelerimiz <span className="text-red-600">anlatıyor</span></>} />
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
    <Section tone="light" className="py-16! sm:py-20!" labelledBy="hesap-baslik">
      <Container>
        <div className="grid gap-8 overflow-hidden rounded-card bg-ink-950 p-8 text-white sm:p-12 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.22em] text-red-500 uppercase">Ücretsiz araçlar</p>
            <h2 id="hesap-baslik" className="mt-4 font-display text-5xl sm:text-6xl">
              Rakamlarını bil
            </h2>
            <p className="mt-4 max-w-md text-ink-200">Anında hesapla, istersen sonucu e-postana gönder.</p>
            <Link href="/hesaplayicilar" className={buttonClass("primary", "lg", "mt-7")}>
              Hesaplamaya başla <ArrowRightIcon size={18} />
            </Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {items.map((i) => (
              <li key={i.t} className="rounded-2xl border border-ink-700 bg-ink-900 p-5">
                <CalculatorIcon size={22} className="text-red-500" />
                <p className="mt-4 font-display text-3xl">{i.t}</p>
                <p className="mt-1 text-sm text-ink-400">{i.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

export function BlogSection({ posts }: { posts: PostListItem[] }) {
  if (!posts.length) return null;
  return (
    <Section tone="dark" labelledBy="blog-baslik">
      <Container>
        <SectionHeading
          id="blog-baslik"
          eyebrow="Blog"
          title={<>Antrenman <span className="text-red-600">notları</span></>}
          action={
            <Link href="/blog" className={buttonClass("outline", "md", "text-white")}>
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
    <ul className="divide-y divide-current/12 border-y border-current/12">
      {faqs.map((f) => (
        <li key={f.id}>
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">
              {f.question}
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-current/15 transition-transform group-open:rotate-180 group-open:border-red-600 group-open:bg-red-600 group-open:text-white">
                <ChevronDownIcon size={18} />
              </span>
            </summary>
            <p className="max-w-3xl pb-6 leading-relaxed text-current/75">{f.answer}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

export function FaqSection({ faqs }: { faqs: FaqItem[] }) {
  const list = faqs.length ? faqs : DEFAULT_FAQS;
  return (
    <Section tone="light" id="sss" labelledBy="sss-baslik">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.6fr]">
        <SectionHeading id="sss-baslik" eyebrow="SSS" title={<>Merak <span className="text-red-600">edilenler</span></>} className="mb-0!" />
        <FaqList faqs={list} />
      </Container>
    </Section>
  );
}

export function ContactSection({ settings }: { settings: PublicSettings }) {
  const map = safeMapEmbed(settings.mapEmbedUrl);
  return (
    <Section tone="dark" id="deneme" labelledBy="iletisim-baslik">
      <Container className="grid gap-12 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <SectionHeading
            id="iletisim-baslik"
            eyebrow="İlk adım"
            title={<>Ücretsiz <span className="text-red-600">deneme günü</span></>}
            description="Bilgilerini bırak, seni arayıp uygun gün ve saati birlikte belirleyelim."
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
                <span className="font-display text-3xl">Haritada aç</span>
                <span className="text-sm text-ink-200">Körfez, Atakum / Samsun</span>
              </a>
            )}
          </div>
        </div>
        <div className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-10">
          <LeadForm source="TRIAL" />
        </div>
      </Container>
    </Section>
  );
}
