import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { Container, Eyebrow, Section } from "@/components/site/section";
import { MediaImage } from "@/components/site/media";
import { initials, safeExternalUrl } from "@/components/site/format";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, CheckIcon, InstagramIcon, QuoteIcon, TrophyIcon } from "@/components/ui/icons";
import type { TrainerDetail } from "@/server/queries/types";

/**
 * Hakkımızda → "Hakkımda": kurucunun kişisel profili.
 * Fotoğraf, unvan, sertifikalar ve Instagram eğitmen kaydından; kendi ağzından metin ve söz panelden (Ayarlar → Kurucu).
 * Panel metni boşsa eğitmen biyografisi gösterilir; söz boşsa hiç gösterilmez (söz uydurulmaz).
 */
export function FounderSection({ founder, body, quote }: { founder: TrainerDetail; body: string | null; quote: string | null }) {
  const ig = safeExternalUrl(founder.instagramUrl);
  const text = body?.trim() || founder.bio?.trim() || "";
  const basari = (c: string) => /şampiyon|derece|madalya/i.test(c);

  return (
    <Section tone="light" dots labelledBy="kurucu-baslik" className="overflow-hidden">
      <Container className="grid gap-14 lg:grid-cols-[minmax(0,28rem)_1fr] lg:items-start lg:gap-20">
        <div className="relative mr-4 mb-4 sm:mr-6 sm:mb-6 lg:sticky lg:top-28">
          <div aria-hidden="true" className="absolute inset-0 translate-x-4 translate-y-4 bg-red-600 sm:translate-x-6 sm:translate-y-6" />
          <div className="relative overflow-hidden bg-ink-950">
            {founder.photo ? (
              <MediaImage
                media={founder.photo}
                alt={founder.photo.alt || `${founder.name}, ${founder.title}`}
                sizes="(min-width: 1024px) 448px, 92vw"
                className="photo-bw aspect-[4/5] w-full object-cover"
              />
            ) : (
              <div className="bg-hero flex aspect-[4/5] items-center justify-center">
                <span aria-hidden="true" className="font-display text-6xl text-white/40">{initials(founder.name)}</span>
              </div>
            )}
            <span className="absolute top-6 left-0 bg-ink-950 px-4 py-2 font-display text-sm tracking-[0.18em] text-white uppercase">Kurucu</span>
          </div>
        </div>

        <div>
          <Eyebrow>Kurucunun kaleminden</Eyebrow>
          <h2 id="kurucu-baslik" className="mt-1 font-display text-5xl text-ink-950 sm:text-7xl">Hakkımda</h2>
          <p className="mt-4 text-lg">
            <span className="font-semibold text-ink-950">{founder.name}</span>
            <span className="text-ink-500"> · {founder.title}</span>
          </p>

          {text ? <Markdown className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-700">{text}</Markdown> : null}

          {quote?.trim() ? (
            <blockquote className="mt-8 flex max-w-2xl gap-4 border-l-4 border-red-600 pl-5">
              <QuoteIcon size={28} className="mt-1 shrink-0 text-red-600" aria-hidden="true" />
              <p className="font-script text-3xl leading-snug text-ink-950 sm:text-4xl">{quote.trim()}</p>
            </blockquote>
          ) : null}

          <p className="mt-8 font-script text-4xl text-red-600" aria-hidden="true">{founder.name}</p>

          {founder.certificates.length ? (
            <div className="mt-10">
              <h3 className="font-display text-2xl text-ink-950">Başarılar ve belgeler</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {founder.certificates.map((c) => (
                  <li key={c} className="flex items-start gap-3 bg-ink-950 p-4 text-white">
                    {basari(c) ? (
                      <TrophyIcon size={20} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
                    ) : (
                      <CheckIcon size={20} className="mt-0.5 shrink-0 text-red-500" aria-hidden="true" />
                    )}
                    <span className="text-sm leading-relaxed">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
              Deneme gününde tanış
            </Link>
            <Link href={`/egitmenler/${founder.slug}`} className={buttonClass("outline", "lg")}>
              Antrenör profili <ArrowRightIcon size={18} />
            </Link>
            {ig ? (
              <a href={ig} target="_blank" rel="noopener noreferrer" className={buttonClass("outline", "lg")}>
                <InstagramIcon size={18} /> Instagram
              </a>
            ) : null}
          </div>
        </div>
      </Container>
    </Section>
  );
}
