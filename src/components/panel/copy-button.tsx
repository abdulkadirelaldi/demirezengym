"use client";
import { useState } from "react";
import { buttonBase, buttonVariants, type ButtonVariant } from "./action-form";

export function CopyButton({ text, label = "Kopyala", variant = "secondary", className = "" }: { text: string; label?: string; variant?: ButtonVariant; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`${buttonBase} ${buttonVariants[variant]} ${className}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          setCopied(false);
        }
      }}
    >
      <span aria-live="polite">{copied ? "Kopyalandı ✓" : label}</span>
    </button>
  );
}
