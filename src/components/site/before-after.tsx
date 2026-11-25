"use client";

// Önce/sonra karşılaştırma: pointer ile sürükleme + klavye (←/→ %5, Shift ile %10, Home/End).
// role="slider" + aria-valuenow ile erişilebilir. Görseller sunucuda üretilen WebP varyantlarıdır.
/* eslint-disable @next/next/no-img-element */
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import type { MediaRef, TransformationItem } from "@/server/queries/types";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";

function Img({ m, className, label }: { m: MediaRef; className?: string; label: string }) {
  const srcSet = m.srcSet.length ? m.srcSet.map((s) => `${s.url} ${s.width}w`).join(", ") : undefined;
  const src = m.srcSet.length ? m.srcSet[Math.min(1, m.srcSet.length - 1)].url : m.url;
  if (!src.startsWith("/media/")) return null;
  return <img src={src} srcSet={srcSet} sizes="(min-width: 1024px) 720px, 100vw" alt={m.alt || label} loading="lazy" decoding="async" draggable={false} className={className} />;
}

export function BeforeAfter({ item, className }: { item: TransformationItem; className?: string }) {
  const [pos, setPos] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const fromClientX = useCallback((x: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || r.width === 0) return;
    setPos(Math.round(Math.min(100, Math.max(0, ((x - r.left) / r.width) * 100))));
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 5;
    let next = pos;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = pos - step;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = pos + step;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    else if (e.key === "PageDown") next = pos - 20;
    else if (e.key === "PageUp") next = pos + 20;
    else return;
    e.preventDefault();
    setPos(Math.min(100, Math.max(0, next)));
  };

  const ratio = item.after.width && item.after.height ? `${item.after.width} / ${item.after.height}` : "4 / 5";

  return (
    <figure className={cx("w-full", className)}>
      <div
        ref={box}
        className="relative w-full touch-pan-y overflow-hidden rounded-card border border-ink-700 bg-ink-900 select-none"
        style={{ aspectRatio: ratio, maxHeight: "80vh" }}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          fromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging.current) fromClientX(e.clientX);
        }}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        {/* SONRA (alt katman, tam) */}
        <Img m={item.after} label={`${item.displayName} — sonra`} className="absolute inset-0 size-full object-cover" />
        {/* ÖNCE (üst katman, kırpılmış) */}
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
          <Img m={item.before} label={`${item.displayName} — önce`} className="absolute inset-0 size-full object-cover" />
        </div>
        <span className="glass pointer-events-none absolute top-4 left-4 rounded-full px-3 py-1 text-xs font-bold tracking-wider uppercase">Önce</span>
        <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-red-600 px-3 py-1 text-xs font-bold tracking-wider text-white uppercase">Sonra</span>

        {/* Tutamaç */}
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.2)]" style={{ left: `${pos}%` }} />
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${item.displayName}: önce / sonra karşılaştırma`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pos}
          aria-valuetext={`Önce görselinin %${pos}'i görünüyor`}
          onKeyDown={onKeyDown}
          className="absolute top-1/2 inline-flex size-12 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full bg-white text-ink-950 shadow-card focus-visible:outline-4 focus-visible:outline-red-500"
          style={{ left: `${pos}%` }}
        >
          <ChevronLeftIcon size={16} strokeWidth={2.6} />
          <ChevronRightIcon size={16} strokeWidth={2.6} />
        </div>
      </div>
    </figure>
  );
}
