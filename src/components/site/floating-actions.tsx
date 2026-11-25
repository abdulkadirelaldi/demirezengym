import Link from "next/link";
import { getSiteSettings } from "@/server/queries/public";
import { PhoneIcon, WhatsappIcon } from "@/components/ui/icons";
import { telHref, whatsappHref } from "./format";

const WA_TEXT = "Merhaba, Demirezen Gym hakkında bilgi almak istiyorum.";

/** Masaüstünde yüzen WhatsApp butonu; mobilde altta sabit "Ücretsiz Deneme" çubuğu. */
export async function FloatingActions() {
  const s = await getSiteSettings();
  const wa = s.whatsapp ? whatsappHref(s.whatsapp, WA_TEXT) : null;
  return (
    <>
      {wa ? (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp ile yaz (yeni sekmede açılır)"
          className="fixed right-6 bottom-6 z-30 hidden size-14 items-center justify-center rounded-full bg-white text-ink-950 shadow-card transition-transform hover:-translate-y-0.5 hover:text-red-600 sm:inline-flex"
        >
          <WhatsappIcon size={28} />
        </a>
      ) : null}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink-950/90 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:hidden">
        <div className="flex items-center gap-2">
          <Link href="/ucretsiz-deneme" className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-red-600 text-[0.95rem] font-semibold text-white active:bg-red-700">
            Ücretsiz Deneme
          </Link>
          {wa ? (
            <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp ile yaz (yeni sekmede açılır)" className="inline-flex size-12 items-center justify-center rounded-full border border-white/15 text-white">
              <WhatsappIcon size={22} />
            </a>
          ) : null}
          {s.phone ? (
            <a href={telHref(s.phone)} aria-label={`Ara: ${s.phone}`} className="inline-flex size-12 items-center justify-center rounded-full border border-white/15 text-white">
              <PhoneIcon size={20} />
            </a>
          ) : null}
        </div>
      </div>
    </>
  );
}
