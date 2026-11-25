import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, TargetIcon } from "@/components/ui/icons";
import { Container } from "./section";

/** İç sayfaların altındaki kırmızı çağrı bandı */
export function CtaBand({ title = "İlk antrenman bizden", text = "Ücretsiz deneme gününe gel, salonu ve ekibi tanı. Karar vermek için acele yok." }: { title?: string; text?: string }) {
  return (
    <section aria-label="Ücretsiz deneme" className="bg-red-gradient relative overflow-hidden py-16 text-white sm:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-10 left-0 font-display text-[14rem] leading-none whitespace-nowrap text-white/10 select-none">
        DEMİREZEN
      </div>
      <Container className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl">
          <h2 className="font-display text-5xl sm:text-6xl">{title}</h2>
          <p className="mt-4 text-lg text-white/90">{text}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/ucretsiz-deneme" className={buttonClass("secondary", "lg")}>
            Ücretsiz Deneme <ArrowRightIcon size={18} />
          </Link>
          <Link href="/program-testi" className={buttonClass("outline", "lg", "text-white")}>
            <TargetIcon size={18} /> Programını Bul
          </Link>
        </div>
      </Container>
    </section>
  );
}
