import Link from "next/link";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { DecorText } from "./section";
import { getSiteSettings } from "@/server/queries/public";
import { ADDRESS, ALL_LINKS, LEGAL_LINKS, SITE } from "@/content/site";
import { ClockIcon, InstagramIcon, MailIcon, MapPinIcon, PhoneIcon, TiktokIcon, WhatsappIcon, YoutubeIcon } from "@/components/ui/icons";
import { safeExternalUrl, telHref, whatsappHref } from "./format";
import { Logo } from "./logo";

const social = "inline-flex size-11 items-center justify-center rounded-full border border-ink-700 text-ink-200 transition-colors hover:border-red-500 hover:text-white";

export async function SiteFooter() {
  const s = await getSiteSettings();
  const links = [
    { href: safeExternalUrl(s.instagramUrl ?? SITE.instagram), label: "Instagram", Icon: InstagramIcon },
    { href: safeExternalUrl(s.youtubeUrl), label: "YouTube", Icon: YoutubeIcon },
    { href: safeExternalUrl(s.tiktokUrl), label: "TikTok", Icon: TiktokIcon },
    { href: s.whatsapp ? whatsappHref(s.whatsapp) : null, label: "WhatsApp", Icon: WhatsappIcon },
  ].filter((l): l is { href: string; label: string; Icon: typeof InstagramIcon } => Boolean(l.href));

  return (
    <footer className="relative overflow-hidden border-t border-ink-800 bg-ink-950 pb-24 sm:pb-0">
      <DecorText text="DEMİREZEN" className="absolute inset-x-0 -bottom-[0.18em] block text-center font-display text-[22vw] leading-none text-white/[0.03]" />
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
          <div>
            <Logo size="md" />
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-ink-400">
              Atakum / Samsun&apos;da fitness, reformer pilates, crossfit ve kişisel antrenör desteğiyle gelişimin için kurulmuş salon.
            </p>
            <ul className="mt-6 flex gap-2" aria-label="Sosyal medya">
              {links.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a href={href} target="_blank" rel="noopener noreferrer" className={social} aria-label={`${label} (yeni sekmede açılır)`}>
                    <Icon size={19} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Site haritası">
            <h2 className="text-xs font-semibold tracking-[0.2em] text-red-500 uppercase">Keşfet</h2>
            <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm lg:grid-cols-1">
              {ALL_LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-ink-200 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.2em] text-red-500 uppercase">Saatler</h2>
            {s.openingHours.length ? (
              <ul className="mt-5 space-y-2.5 text-sm text-ink-200">
                {s.openingHours.map((h) => (
                  <li key={h.days} className="flex items-start gap-2.5">
                    <ClockIcon size={17} className="mt-0.5 shrink-0 text-red-500" />
                    <span>
                      <span className="block font-medium text-white">{h.days}</span>
                      {h.open} – {h.close}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 text-sm leading-relaxed text-ink-400">Güncel çalışma saatleri için bizi arayabilir ya da Instagram&apos;dan yazabilirsin.</p>
            )}
            {SALON_MODULE_ACTIVE ? (
              <>
                <h2 className="mt-8 text-xs font-semibold tracking-[0.2em] text-red-500 uppercase">Üyeler</h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  <li>
                    <Link href="/uye/giris" className="text-ink-200 hover:text-white">
                      Üye girişi
                    </Link>
                  </li>
                </ul>
              </>
            ) : null}
          </div>

          <div>
            <h2 className="text-xs font-semibold tracking-[0.2em] text-red-500 uppercase">İletişim</h2>
            <address className="mt-5 space-y-3 text-sm text-ink-200 not-italic">
              <a href={ADDRESS.mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2.5 hover:text-white">
                <MapPinIcon size={17} className="mt-0.5 shrink-0 text-red-500" />
                {s.address || ADDRESS.full}
              </a>
              {s.phone ? (
                <a href={telHref(s.phone)} className="flex items-center gap-2.5 hover:text-white">
                  <PhoneIcon size={17} className="shrink-0 text-red-500" />
                  {s.phone}
                </a>
              ) : null}
              {s.email ? (
                <a href={`mailto:${s.email}`} className="flex items-center gap-2.5 break-all hover:text-white">
                  <MailIcon size={17} className="shrink-0 text-red-500" />
                  {s.email}
                </a>
              ) : null}
            </address>
            <Link href="/ucretsiz-deneme" className="mt-7 inline-flex h-12 items-center rounded-full bg-red-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-red-500">
              Ücretsiz deneme günü al
            </Link>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-4 border-t border-ink-800 pt-6 text-xs text-ink-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {SITE.name}. Tüm hakları saklıdır.</p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
