import { cx } from "@/components/ui/cx";

/**
 * Siyah bölümün kenarında fırça/yırtık geçiş. Rengi komşu açık bölümün zemini (ink-50).
 * Üst öğe `relative` ve `overflow-hidden` olmalı.
 */
export function Brush({ edge, className }: { edge: "top" | "bottom"; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1437 90"
      preserveAspectRatio="none"
      className={cx("pointer-events-none absolute inset-x-0 block h-12 w-full text-ink-50 sm:h-20", edge === "top" ? "-top-px rotate-180" : "-bottom-px", className)}
    >
      <path
        fill="currentColor"
        d="M0 90V52l38-9 31 12 44-21 29 14 52-26 41 19 33-8 47 17 36-22 58 15 27-11 49 21 39-27 45 18 31-9 57 20 34-24 52 16 30-12 46 19 41-25 37 13 55-18 33 15 48-21 29 11 51-19 39 22 44-14 36 17 50-23 27 10 49-16 41 21 38-12V90z"
      />
    </svg>
  );
}

/** Açık zeminli son bölümden siyah footer'a geçiş (altında çağrı bandı olmayan sayfalar) */
export function FooterBrush() {
  return (
    <div aria-hidden="true" className="relative h-14 overflow-hidden bg-ink-950 sm:h-24">
      <Brush edge="top" />
    </div>
  );
}
