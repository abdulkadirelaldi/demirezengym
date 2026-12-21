import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { getSiteSettings } from "@/server/queries/public";
import { Container, PageHero, Section } from "@/components/site/section";
import { FooterBrush } from "@/components/site/brush";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { ContactForm } from "@/components/site/forms/contact-form";
import { safeExternalUrl, safeMapEmbed, telHref, whatsappHref } from "@/components/site/format";
import { ClockIcon, InstagramIcon, MailIcon, MapPinIcon, PhoneIcon, WhatsappIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { ADDRESS, SITE } from "@/content/site";

export const metadata: Metadata = pageMetadata({
  title: "İletişim ve Adres – Atakum Körfez",
  description: "Demirezen Gym adres, yol tarifi ve iletişim: Körfez, Çilingiroğlu Cd. No:12/A, 55270 Atakum / Samsun. Soruların için yaz, seni arayalım.",
  path: "/iletisim",
});

async function Info() {
  const s = await getSiteSettings();
  const map = safeMapEmbed(s.mapEmbedUrl);
  const ig = safeExternalUrl(s.instagramUrl ?? SITE.instagram);
  const row = "flex items-start gap-4 border-2 border-ink-950 bg-white p-5 transition-colors hover:border-red-600";
  return (
    <div className="space-y-4">
      <a href={ADDRESS.mapsSearchUrl} target="_blank" rel="noopener noreferrer" className={row}>
        <MapPinIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
        <span>
          <span className="block font-semibold">Adres</span>
          <span className="text-sm text-ink-700">{s.address || ADDRESS.full}</span>
        </span>
      </a>
      {s.phone ? (
        <a href={telHref(s.phone)} className={row}>
          <PhoneIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
          <span>
            <span className="block font-semibold">Telefon</span>
            <span className="text-sm text-ink-700">{s.phone}</span>
          </span>
        </a>
      ) : null}
      {s.whatsapp ? (
        <a href={whatsappHref(s.whatsapp, "Merhaba, bilgi almak istiyorum.")} target="_blank" rel="noopener noreferrer" className={row}>
          <WhatsappIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
          <span>
            <span className="block font-semibold">WhatsApp</span>
            <span className="text-sm text-ink-700">Hemen yaz</span>
          </span>
        </a>
      ) : null}
      {s.email ? (
        <a href={`mailto:${s.email}`} className={row}>
          <MailIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
          <span>
            <span className="block font-semibold">E-posta</span>
            <span className="text-sm break-all text-ink-700">{s.email}</span>
          </span>
        </a>
      ) : null}
      {ig ? (
        <a href={ig} target="_blank" rel="noopener noreferrer" className={row}>
          <InstagramIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
          <span>
            <span className="block font-semibold">Instagram</span>
            <span className="text-sm text-ink-700">{SITE.instagramHandle}</span>
          </span>
        </a>
      ) : null}
      <div className={row}>
        <ClockIcon size={22} className="mt-0.5 shrink-0 text-red-600" />
        <span>
          <span className="block font-semibold">Çalışma saatleri</span>
          {s.openingHours.length ? (
            <ul className="text-sm text-ink-700">
              {s.openingHours.map((h) => (
                <li key={h.days}>
                  {h.days}: {h.open} – {h.close}
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-sm text-ink-700">Güncel saatler için bize ulaş.</span>
          )}
        </span>
      </div>
      {map ? (
        <iframe src={map} title="Demirezen Gym konumu — Google Haritalar" className="aspect-[4/3] w-full rounded-card border border-ink-700" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
      ) : null}
    </div>
  );
}

export default function ContactPage() {
  return (
    <>
      <PageHero eyebrow="Bize ulaş" title="Gel, tanışalım" backdrop={<HeroBackdrop slug="fitness" priority />} description="Körfez, Çilingiroğlu Caddesi'ndeyiz. Soruların için yaz, seni arayalım." />
      <Section tone="light" dots>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.3fr]">
          <Suspense fallback={<Skeleton className="h-96" />}>
            <Info />
          </Suspense>
          <div className="surface-dark bg-ink-950 p-6 text-white sm:p-10 lg:self-start">
            <h2 className="mb-6 font-display text-3xl">Mesaj gönder</h2>
            <ContactForm />
          </div>
        </Container>
      </Section>
      <FooterBrush />
    </>
  );
}
