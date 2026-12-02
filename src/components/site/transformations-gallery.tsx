"use client";

import { useMemo, useState } from "react";
import type { GoalTag, TransformationItem } from "@/server/queries/types";
import { GOAL_LABELS } from "@/content/site";
import { Badge } from "@/components/ui/badge";
import { cx } from "@/components/ui/cx";
import { BeforeAfter } from "./before-after";

/** Etiket filtresi (aria-pressed düğmeler) + önce/sonra kartları */
export function TransformationsGallery({ items }: { items: TransformationItem[] }) {
  const [tag, setTag] = useState<GoalTag | null>(null);
  const tags = useMemo(() => Array.from(new Set(items.flatMap((i) => i.tags))), [items]);
  const list = tag ? items.filter((i) => i.tags.includes(tag)) : items;

  return (
    <div>
      {tags.length > 1 ? (
        <div role="group" aria-label="Hedefe göre filtrele" className="mb-10 flex flex-wrap gap-2">
          {[null, ...tags].map((t) => {
            const active = t === tag;
            return (
              <button
                key={t ?? "tumu"}
                type="button"
                aria-pressed={active}
                onClick={() => setTag(t)}
                className={cx("inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors", active ? "bg-red-600 text-white" : "border border-ink-700 text-ink-200 hover:border-red-500 hover:text-white")}
              >
                {t ? GOAL_LABELS[t] : "Tümü"}
              </button>
            );
          })}
        </div>
      ) : null}
      <p aria-live="polite" className="sr-only">
        {list.length} dönüşüm gösteriliyor
      </p>
      <ul className="grid gap-12 lg:grid-cols-2">
        {list.map((t) => (
          <li key={t.id}>
            <article>
              <BeforeAfter item={t} />
              <div className="mt-5">
                <h2 className="font-display text-2xl">{t.headline}</h2>
                <p className="mt-1 text-sm text-ink-400">
                  {t.displayName}
                  {t.durationWeeks ? ` · ${t.durationWeeks} hafta` : ""}
                </p>
                {t.tags.length ? (
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Hedefler">
                    {t.tags.map((g) => (
                      <li key={g}>
                        <Badge tone="neutral">{GOAL_LABELS[g]}</Badge>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {t.story ? <p className="mt-4 leading-relaxed text-ink-200">{t.story}</p> : null}
              </div>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
