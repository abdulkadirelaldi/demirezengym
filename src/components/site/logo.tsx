// Geçici yazı-logo: beyaz "DEMİREZEN" + kırmızı "GYM", kalın-italik, küçük halter ikonu.
// Gerçek logo dosyası gelince bu bileşen değiştirilecek (CLAUDE.md).
import Link from "next/link";
import { cx } from "@/components/ui/cx";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 24" className={className} aria-hidden="true" focusable="false">
      <g transform="skewX(-12) translate(3 0)" fill="currentColor">
        <rect x="0" y="6" width="4" height="12" rx="1" />
        <rect x="5" y="3" width="4.5" height="18" rx="1.2" fill="var(--color-red-600)" />
        <rect x="9.5" y="10.5" width="17" height="3" rx="1" />
        <rect x="26.5" y="3" width="4.5" height="18" rx="1.2" fill="var(--color-red-600)" />
        <rect x="32" y="6" width="4" height="12" rx="1" />
      </g>
    </svg>
  );
}

export function Logo({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const text = size === "lg" ? "text-4xl" : size === "sm" ? "text-xl" : "text-2xl";
  return (
    <span className={cx("inline-flex items-center gap-2 text-white", className)}>
      <LogoMark className={size === "lg" ? "h-8 w-auto" : "h-5 w-auto sm:h-6"} />
      <span className={cx("font-display leading-none tracking-wide [font-style:italic]", text)}>
        DEMİREZEN <span className="text-red-600">GYM</span>
      </span>
    </span>
  );
}

export function BrandLink({ className }: { className?: string }) {
  // Erişilebilir ad görünen metinle başlar (WCAG 2.5.3): "DEMİREZEN GYM — ana sayfa"
  return (
    <Link href="/" className={cx("inline-flex rounded-md", className)}>
      <Logo />
      <span className="sr-only"> — ana sayfa</span>
    </Link>
  );
}
