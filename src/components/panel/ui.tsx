import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({ title, description, actions }: { title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl text-white sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 text-sm text-ink-400">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ title, children, className = "", actions, id }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className={`rounded-card border border-ink-700 bg-ink-900 p-4 sm:p-5 ${className}`}>
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          {title ? <h2 className="text-base font-semibold text-white">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export const tones = {
  neutral: "border border-ink-700 bg-ink-800 text-ink-200",
  red: "bg-red-600 text-white",
  redSoft: "border border-red-800 bg-red-900/30 text-red-200",
  white: "bg-white text-ink-950",
  muted: "border border-ink-700 text-ink-400",
} as const;
export type Tone = keyof typeof tones;

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-card border border-dashed border-ink-700 p-6 text-center text-sm text-ink-400">{children}</p>;
}

export const linkButton =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700";
export const linkButtonSecondary =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full border border-ink-700 bg-ink-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-ink-700";

export function ButtonLink({ href, children, secondary, className = "" }: { href: string; children: ReactNode; secondary?: boolean; className?: string }) {
  return <Link href={href} className={`${secondary ? linkButtonSecondary : linkButton} ${className}`}>{children}</Link>;
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-xs uppercase tracking-wide text-ink-400">{label}</p>
      <p className="mt-1 font-display text-4xl text-white">{value}</p>
      {hint ? <p className="mt-1 text-xs text-ink-400">{hint}</p> : null}
    </>
  );
  const cls = "block rounded-card border border-ink-700 bg-ink-900 p-4 transition-colors";
  return href ? <Link href={href} className={`${cls} hover:border-red-600`}>{body}</Link> : <div className={cls}>{body}</div>;
}

export function PanelLoading() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Yükleniyor">
      <div className="h-9 w-56 rounded-lg bg-ink-800" />
      <div className="h-40 rounded-card bg-ink-900" />
      <div className="h-40 rounded-card bg-ink-900" />
    </div>
  );
}

export function Pagination({ page, total, pageSize, hrefFor }: { page: number; total: number; pageSize: number; hrefFor: (p: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Sayfalama" className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? <Link className="text-red-300 underline-offset-2 hover:underline" href={hrefFor(page - 1)}>← Önceki</Link> : <span />}
      <span className="text-ink-400">Sayfa {page} / {pages}</span>
      {page < pages ? <Link className="text-red-300 underline-offset-2 hover:underline" href={hrefFor(page + 1)}>Sonraki →</Link> : <span />}
    </nav>
  );
}

/** Filtre sekmeleri (bağlantı tabanlı, JS gerektirmez) */
export function FilterTabs({ items, active }: { items: { href: string; label: string; key: string; count?: number }[]; active: string }) {
  return (
    <nav aria-label="Filtre" className="-mx-1 mb-4 flex gap-1 overflow-x-auto pb-1">
      {items.map((it) => (
        <Link
          key={it.key}
          href={it.href}
          aria-current={active === it.key ? "page" : undefined}
          className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${active === it.key ? "bg-white font-medium text-ink-950" : "border border-ink-700 text-ink-200 hover:bg-ink-800"}`}
        >
          {it.label}
          {typeof it.count === "number" ? <span className="ml-1 opacity-70">{it.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

export function Table({ children, minWidth = 640 }: { children: ReactNode; minWidth?: number }) {
  return (
    <div className="overflow-x-auto rounded-card border border-ink-700 bg-ink-900">
      <table className="w-full text-left text-sm" style={{ minWidth }}>{children}</table>
    </div>
  );
}
export const th = "px-4 py-3 text-xs font-medium uppercase tracking-wide text-ink-400";
export const td = "px-4 py-3 align-top";

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <p role="status" className={`mb-4 rounded-xl border px-3 py-2 text-sm ${tone === "warn" ? "border-red-800 bg-red-900/30 text-red-100" : "border-ink-700 bg-ink-800 text-ink-100"}`}>
      {children}
    </p>
  );
}

/** searchParams değerini tek string'e indirger. */
export function sp(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function pageParam(v: string | string[] | undefined): number {
  const n = Number(sp(v));
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
}

export const isId = (v: string) => /^[a-z0-9]{1,40}$/i.test(v);
