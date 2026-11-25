import { cx } from "@/components/ui/cx";

/** Kayan hizmet şeridi. Hover/odakta durur; prefers-reduced-motion'da hiç kaymaz. Kopya aria-hidden. */
export function Marquee({ items, className, tone = "red" }: { items: readonly string[]; className?: string; tone?: "red" | "dark" }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-8 pr-8">
      {items.map((t, i) => (
        <li key={`${t}-${i}`} className="flex items-center gap-8 font-display text-4xl whitespace-nowrap sm:text-5xl">
          {t}
          <span aria-hidden="true" className={cx("inline-block size-3 rotate-45", tone === "red" ? "bg-ink-950" : "bg-red-600")} />
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cx("dg-marquee overflow-hidden py-5", tone === "red" ? "bg-red-600 text-white" : "bg-ink-900 text-white", className)}>
      <div className="dg-marquee-track flex w-max">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}
