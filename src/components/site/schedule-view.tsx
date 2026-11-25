"use client";

// Haftalık ders programı: masaüstünde 7 sütunlu ızgara, mobilde gün sekmeleri.
// renderAction yalnızca istemci ebeveynlerden (üye portalı) verilebilir.
import { useState, type ReactNode } from "react";
import type { PublicClassSession } from "@/server/queries/types";
import { Badge } from "@/components/ui/badge";
import { Tabs } from "@/components/ui/tabs";
import { cx } from "@/components/ui/cx";
import { formatTime } from "./format";

export type ScheduleDay = { key: string; weekday: string; short: string; date: string };

const COLOR: Record<NonNullable<PublicClassSession["color"]>, string> = {
  red: "border-l-red-600",
  white: "border-l-white [.surface-light_&]:border-l-ink-400",
  ink: "border-l-ink-500",
};

export function SpotsBadge({ s }: { s: PublicClassSession }) {
  if (s.spotsLeft <= 0) return <Badge tone="neutral">Dolu</Badge>;
  if (s.spotsLeft <= 3) return <Badge tone="solid">Son {s.spotsLeft} yer</Badge>;
  return <Badge tone="red">{s.spotsLeft} yer</Badge>;
}

export function SessionCard<T extends PublicClassSession>({ s, action }: { s: T; action?: ReactNode }) {
  return (
    <li className={cx("rounded-xl border border-current/10 border-l-4 bg-current/[0.04] p-3.5", COLOR[s.color ?? "red"])}>
      <p className="text-xs font-semibold tabular-nums text-current/65">
        <time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time>–<time dateTime={s.endsAt}>{formatTime(s.endsAt)}</time>
      </p>
      <p className="mt-1 leading-snug font-bold">{s.classTypeName}</p>
      {s.trainerName ? <p className="mt-0.5 text-xs text-current/65">{s.trainerName}</p> : null}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <SpotsBadge s={s} />
        {action}
      </div>
    </li>
  );
}

export function ScheduleView<T extends PublicClassSession>({
  days,
  sessions,
  renderAction,
  emptyText = "Bu gün için planlı ders yok.",
}: {
  days: ScheduleDay[];
  sessions: T[];
  renderAction?: (s: T) => ReactNode;
  emptyText?: string;
}) {
  const byDay = new Map<string, T[]>();
  for (const d of days) byDay.set(d.key, []);
  for (const s of sessions) {
    const k = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(s.startsAt));
    byDay.get(k)?.push(s);
  }
  const firstWithClasses = days.find((d) => (byDay.get(d.key)?.length ?? 0) > 0)?.key ?? days[0]?.key;
  const [active, setActive] = useState(firstWithClasses);

  const list = (key: string) => {
    const items = byDay.get(key) ?? [];
    return items.length ? (
      <ul className="space-y-2.5">
        {items.map((s) => (
          <SessionCard key={s.id} s={s} action={renderAction?.(s)} />
        ))}
      </ul>
    ) : (
      <p className="rounded-xl border border-dashed border-current/15 p-4 text-sm text-current/55">{emptyText}</p>
    );
  };

  return (
    <>
      {/* Mobil / tablet: gün sekmeleri */}
      <div className="lg:hidden">
        <Tabs
          label="Günler"
          value={active}
          onChange={setActive}
          items={days.map((d) => ({
            id: d.key,
            label: (
              <span className="flex flex-col items-center leading-tight">
                <span>{d.short}</span>
                <span className="text-[0.7rem] font-medium opacity-75">{d.date}</span>
              </span>
            ),
            content: <div className="mt-4">{list(d.key)}</div>,
          }))}
          listClassName="[&>button]:h-14 [&>button]:rounded-2xl [&>button]:px-4"
        />
      </div>
      {/* Masaüstü: haftalık ızgara */}
      <div className="hidden gap-3 lg:grid lg:grid-cols-7">
        {days.map((d) => (
          <section key={d.key} aria-label={`${d.weekday} ${d.date}`} className="min-w-0">
            <h3 className="mb-3 border-b border-current/12 pb-3">
              <span className="block font-display text-2xl">{d.weekday}</span>
              <span className="text-xs font-medium text-current/60">{d.date}</span>
            </h3>
            {list(d.key)}
          </section>
        ))}
      </div>
    </>
  );
}
