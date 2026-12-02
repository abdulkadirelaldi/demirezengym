import type { ReactNode } from "react";

export function AuthCard({ title, subtitle, children, wide = false }: { title: string; subtitle?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={`w-full ${wide ? "max-w-2xl" : "max-w-sm"} rounded-card border border-ink-700 bg-ink-900/95 p-6 shadow-card sm:p-7`}>
      <p className="text-sm font-black italic tracking-wide text-white">DEMİREZEN <span className="text-red-600">GYM</span></p>
      <h1 className="mt-4 font-display text-2xl text-white">{title}</h1>
      {subtitle ? <p className="mt-2 text-sm text-ink-400">{subtitle}</p> : null}
      {children}
    </div>
  );
}
