// Bölüm iskeletleri (Atletik tasarım): siyah / kırık beyaz ritim, el yazısı + Anton başlıklar, sayfa hero'su.
import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { Brush } from "./brush";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

export function Section({
  tone = "dark",
  id,
  className,
  children,
  labelledBy,
  dots = false,
}: {
  tone?: "dark" | "light" | "darker";
  id?: string;
  className?: string;
  children: ReactNode;
  labelledBy?: string;
  /** Açık zeminde nokta dokusu */
  dots?: boolean;
}) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cx(
        "relative py-20 sm:py-28",
        tone === "light" && "surface-light bg-ink-50 text-ink-900",
        tone === "dark" && "bg-ink-950 text-white",
        tone === "darker" && "bg-ink-900 text-white",
        dots && "bg-dots",
        id && "scroll-mt-20",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** Başlığın üstündeki kırmızı el yazısı satır */
export function Eyebrow({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <p className={cx("font-script text-3xl text-red-600 sm:text-5xl", className)} style={style}>
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  id,
  align = "left",
  action,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  id?: string;
  align?: "left" | "center";
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("mb-12 flex flex-col gap-6 sm:mb-16", align === "center" ? "items-center text-center" : "md:flex-row md:items-end md:justify-between", className)}>
      <div className={cx("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
        <h2 id={id} className={cx("font-display text-5xl text-balance sm:text-7xl", eyebrow ? "mt-1" : null)}>
          {title}
        </h2>
        {description ? <p className="mt-5 text-base leading-relaxed text-current/70 sm:text-lg">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** İç sayfa başlığı: siyah zemin, el yazısı satır + kalın başlık, altta fırça kenarla açık bölüme geçiş. */
export function PageHero({
  eyebrow,
  title,
  description,
  backdrop,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Arkadaki siyah-beyaz fotoğraf (<HeroBackdrop />) */
  backdrop?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-ink-950 pt-32 pb-28 text-white sm:pt-44 sm:pb-40">
      {backdrop}
      <Container className="relative">
        {eyebrow ? <Eyebrow className="dg-rise">{eyebrow}</Eyebrow> : null}
        <h1 className="dg-rise mt-1 max-w-4xl font-display text-5xl text-balance sm:text-7xl" style={{ "--d": "60ms" } as CSSProperties}>
          {title}
        </h1>
        {description ? (
          <p className="dg-rise mt-5 max-w-xl text-base leading-relaxed text-ink-200 sm:text-lg" style={{ "--d": "140ms" } as CSSProperties}>
            {description}
          </p>
        ) : null}
        {children}
      </Container>
      <Brush edge="bottom" />
    </section>
  );
}

/** Veri yokken zarif boş durum */
export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto max-w-xl border-2 border-dashed border-current/25 px-6 py-14 text-center", className)}>
      <h2 className="font-display text-3xl">{title}</h2>
      {children ? <div className="mt-3 leading-relaxed text-current/70">{children}</div> : null}
      {action ? <div className="mt-7 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
}

/**
 * Dekoratif büyük yazı (arka plan "DEMİREZEN", "?" vb.). Metin DOM'da değil CSS ::before içeriğinde çizilir;
 * böylece ekran okuyucular ve axe kontrast denetimi bunu metin olarak değerlendirmez.
 */
