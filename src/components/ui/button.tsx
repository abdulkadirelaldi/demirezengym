// Paylaşılan buton. `href` verilirse next/link ile bağlantı olarak render edilir (asChild yerine).
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "outline";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "dg-btn inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap select-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out disabled:pointer-events-none disabled:opacity-55 aria-disabled:pointer-events-none aria-disabled:opacity-55";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-red-600 text-white shadow-glow hover:bg-red-500 hover:-translate-y-px active:translate-y-0 active:bg-red-700",
  secondary: "bg-white text-ink-950 hover:bg-ink-100 hover:-translate-y-px active:translate-y-0",
  outline:
    "border border-current/25 text-current hover:border-red-500 hover:text-red-500 [.surface-light_&]:hover:text-red-700",
  ghost: "text-current hover:bg-current/8",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-10 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-[var(--btn-px-lg,2rem)] text-base",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cx(base, variants[variant], sizes[size], extra);
}

type Common = { variant?: ButtonVariant; size?: ButtonSize; className?: string; children: ReactNode };
type AsLink = Common & Omit<ComponentProps<typeof Link>, "className" | "children"> & { href: ComponentProps<typeof Link>["href"] };
type AsButton = Common & Omit<ComponentProps<"button">, "className" | "children"> & { href?: undefined };

export function Button(props: AsLink | AsButton) {
  if (props.href !== undefined) {
    const { variant, size, className, children, ...rest } = props as AsLink;
    return (
      <Link className={buttonClass(variant, size, className)} {...rest}>
        {children}
      </Link>
    );
  }
  const { variant, size, className, children, type = "button", ...rest } = props as AsButton;
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

/** Dönen yükleniyor göstergesi (butonlarda) */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}
