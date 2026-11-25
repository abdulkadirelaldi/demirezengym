// Bölüm iskeletleri: koyu/açık ritim, başlıklar, sayfa hero'su.
import type { CSSProperties, ReactNode } from "react";
import { cx } from "@/components/ui/cx";

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

export function Section({
  tone = "dark",
  id,
  className,
  children,
  labelledBy,
}: {
  tone?: "dark" | "light" | "darker";
  id?: string;
  className?: string;
  children: ReactNode;
  labelledBy?: string;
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
        id && "scroll-mt-20",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cx("inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-red-500 uppercase [.surface-light_&]:text-red-700", className)}>
      <span aria-hidden="true" className="h-px w-6 bg-current" />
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
        <h2 id={id} className="mt-4 font-display text-5xl text-balance sm:text-6xl lg:text-7xl">
          {title}
        </h2>
        {description ? <p className="mt-5 text-base leading-relaxed text-current/70 sm:text-lg">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

/** İç sayfa başlığı: koyu zemin + kırmızı parıltı + dev başlık */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="bg-hero relative isolate overflow-hidden pt-32 pb-16 sm:pt-40 sm:pb-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-ink-950" />
      <Container className="relative">
        {eyebrow ? <Eyebrow className="dg-rise">{eyebrow}</Eyebrow> : null}
        <h1 className="dg-rise mt-5 max-w-5xl font-display text-[clamp(3rem,10vw,8rem)] text-balance" style={{ "--d": "60ms" } as CSSProperties}>
          {title}
        </h1>
        {description ? (
          <p className="dg-rise mt-6 max-w-2xl text-base leading-relaxed text-ink-200 sm:text-lg" style={{ "--d": "140ms" } as CSSProperties}>
            {description}
          </p>
        ) : null}
        {children}
      </Container>
    </section>
  );
}

/** Veri yokken zarif boş durum */
export function EmptyState({ title, children, action, className }: { title: string; children?: ReactNode; action?: ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto max-w-xl rounded-card border border-dashed border-current/20 px-6 py-14 text-center", className)}>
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
export function DecorText({ text, className }: { text: string; className?: string }) {
  return <span aria-hidden="true" data-text={text} className={cx("pointer-events-none select-none before:content-[attr(data-text)]", className)} />;
}
