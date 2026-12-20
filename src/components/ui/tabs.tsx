"use client";

// WAI-ARIA sekme deseni: ok tuşları / Home / End ile gezinme, otomatik etkinleştirme.
import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "./cx";

export type TabItem = { id: string; label: ReactNode; content: ReactNode; badge?: ReactNode };

export function Tabs({
  items,
  label,
  defaultId,
  value,
  onChange,
  className,
  listClassName,
  panelClassName,
}: {
  items: TabItem[];
  /** Sekme listesinin erişilebilir adı */
  label: string;
  defaultId?: string;
  value?: string;
  onChange?: (id: string) => void;
  className?: string;
  listClassName?: string;
  panelClassName?: string;
}) {
  const base = useId().replace(/:/g, "");
  const [internal, setInternal] = useState(defaultId ?? items[0]?.id);
  const active = value ?? internal;
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = (id: string, focus = false) => {
    setInternal(id);
    onChange?.(id);
    if (focus) refs.current[id]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent, idx: number) => {
    let next = -1;
    if (e.key === "ArrowRight") next = (idx + 1) % items.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next >= 0) {
      e.preventDefault();
      select(items[next].id, true);
    }
  };

  return (
    <div className={className}>
      <div role="tablist" aria-label={label} className={cx("flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]", listClassName)}>
        {items.map((t, i) => {
          const selected = t.id === active;
          return (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`${base}-panel-${t.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cx(
                "dg-chip inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors",
                selected
                  ? "bg-red-600 text-white"
                  : "border border-current/15 text-current/75 hover:border-current/40 hover:text-current",
              )}
            >
              {t.label}
              {t.badge}
            </button>
          );
        })}
      </div>
      {items.map((t) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={t.id !== active}
          tabIndex={0}
          className={cx("focus-visible:outline-offset-4", panelClassName)}
        >
          {t.id === active ? t.content : null}
        </div>
      ))}
    </div>
  );
}
