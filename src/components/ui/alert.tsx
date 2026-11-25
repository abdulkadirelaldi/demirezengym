import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, InfoIcon } from "./icons";
import { cx } from "./cx";

type Tone = "success" | "error" | "info";

const tones: Record<Tone, string> = {
  success: "border-[var(--alert-ok-border)] bg-[var(--alert-ok-bg)] text-[var(--field-fg)]",
  error: "border-red-500/50 bg-red-600/10 text-[var(--field-error)]",
  info: "border-[var(--field-border)] bg-[var(--field-bg)] text-[var(--field-soft)]",
};

/** Satır içi uyarı. Hata → role=alert, başarı/bilgi → role=status. */
export function Alert({ tone = "info", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  const Icon = tone === "success" ? CheckIcon : tone === "error" ? AlertIcon : InfoIcon;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cx("flex items-start gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed", tones[tone], className)}>
      <Icon size={18} className={cx("mt-0.5 shrink-0", tone === "success" && "text-red-500")} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** ActionState mesajı için kısayol */
export function FormAlert({ ok, message, className }: { ok: boolean; message?: string; className?: string }) {
  if (!message) return null;
  return (
    <Alert tone={ok ? "success" : "error"} className={className}>
      {message}
    </Alert>
  );
}
