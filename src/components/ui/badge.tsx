import type { ReactNode } from "react";
import { cx } from "./cx";

export type BadgeTone = "red" | "neutral" | "solid" | "light" | "warning";

const tones: Record<BadgeTone, string> = {
  red: "bg-red-600/15 text-red-400 ring-1 ring-red-500/30 [.surface-light_&]:bg-red-50 [.surface-light_&]:text-red-700 [.surface-light_&]:ring-red-200",
  neutral: "bg-white/8 text-ink-200 ring-1 ring-white/12 [.surface-light_&]:bg-ink-100 [.surface-light_&]:text-ink-700 [.surface-light_&]:ring-ink-200",
  solid: "bg-red-600 text-white",
  light: "bg-white text-ink-950",
  warning: "bg-white/10 text-white ring-1 ring-red-400/50",
};

export function Badge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={cx("dg-chip inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tones[tone], className)}>
      {children}
    </span>
  );
}
