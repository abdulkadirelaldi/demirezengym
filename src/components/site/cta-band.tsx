import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, TargetIcon } from "@/components/ui/icons";
import { Container } from "./section";

/** İç sayfaların altındaki çağrı bandı (kurumsal: koyu zemin, kırmızı yalnızca butonda) */
export function CtaBand({ title = "İlk antrenman bizden", text = "Ücretsiz deneme gününe gel, salonu ve ekibi tanı. Karar vermek için acele yok." }: { title?: string; text?: string }) {
  return (
    <section aria-label="Ücretsiz deneme" className="relative overflow-hidden border-t border-ink-800 bg-ink-900 py-16 text-white sm:py-20">
      <Container className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-4xl sm:text-5xl">{title}</h2>
          <p className="mt-4 text-lg text-ink-200">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/ucretsiz-deneme" className={buttonClass("primary", "lg")}>
            Ücretsiz deneme <ArrowRightIcon size={18} />
          </Link>
          <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
            <TargetIcon size={18} /> Sana uygun programı bul
          </Link>
        </div>
      </Container>
    </section>
  );
}
