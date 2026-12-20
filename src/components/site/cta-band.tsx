import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { ArrowUpRightIcon } from "@/components/ui/icons";
import { Brush } from "./brush";
import { HeroBackdrop } from "./hero-backdrop";
import { Container, Eyebrow } from "./section";

/** İç sayfaların altındaki çağrı bandı. `brush`: üstteki bölüm açık zeminliyse fırça geçişi (varsayılan). */
export function CtaBand({
  script = "İlk antrenman",
  title = "Bizden",
  text = "Ücretsiz deneme gününe gel, salonu ve ekibi tanı. Karar vermek için acele yok.",
  brush = true,
}: {
  script?: string;
  title?: string;
  text?: string;
  brush?: boolean;
}) {
  return (
    <section aria-label="Ücretsiz deneme" className="relative isolate overflow-hidden bg-ink-950 pt-28 pb-20 text-white sm:pt-40 sm:pb-28">
      <HeroBackdrop slug="musabaka-hazirligi" className="opacity-50" />
      {brush ? <Brush edge="top" /> : null}
      <Container className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <Eyebrow>{script}</Eyebrow>
          <h2 className="mt-1 font-display text-5xl text-balance sm:text-7xl">{title}</h2>
          <p className="mt-4 max-w-xl text-ink-200 sm:text-lg">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
            Ücretsiz deneme <ArrowUpRightIcon size={18} />
          </Link>
          <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
            Programını bul
          </Link>
        </div>
      </Container>
    </section>
  );
}
