"use client";

// Kütüphanesiz SVG çizgi grafiği: kilo + seçilebilir ölçü. Ekran okuyucu için gizli veri tablosu.
import { useId, useState } from "react";
import type { ProgressPoint } from "@/server/queries/types";
import { formatPlainDateShort } from "@/components/site/format";
import { cx } from "@/components/ui/cx";
import { METRICS, nf1, type MetricKey } from "./metrics";

const W = 640;
const H = 260;
const P = { t: 20, r: 20, b: 34, l: 44 };

export function ProgressChart({ points }: { points: ProgressPoint[] }) {
  const available = METRICS.filter((m) => points.filter((p) => p[m.key] != null).length > 0);
  const [metric, setMetric] = useState<MetricKey>(available[0]?.key ?? "weightKg");
  const gid = useId().replace(/:/g, "");
  const meta = METRICS.find((m) => m.key === metric)!;
  const data = points.filter((p) => p[metric] != null).map((p) => ({ t: new Date(`${p.recordedOn}T12:00:00Z`).getTime(), v: p[metric] as number, d: p.recordedOn }));

  if (!available.length) {
    return <p className="rounded-card border border-dashed border-ink-700 p-8 text-center text-ink-400">Grafik için en az bir ölçüm ekle.</p>;
  }

  const minV = Math.min(...data.map((d) => d.v));
  const maxV = Math.max(...data.map((d) => d.v));
  const pad = Math.max(0.5, (maxV - minV) * 0.15);
  const y0 = minV - pad;
  const y1 = maxV + pad;
  const t0 = data[0]?.t ?? 0;
  const t1 = data.at(-1)?.t ?? 1;
  const x = (t: number) => (data.length === 1 ? (P.l + W - P.r) / 2 : P.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - P.l - P.r));
  const y = (v: number) => P.t + (1 - (v - y0) / (y1 - y0)) * (H - P.t - P.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(d.t).toFixed(1)} ${y(d.v).toFixed(1)}`).join(" ");
  const area = data.length > 1 ? `${line} L${x(t1).toFixed(1)} ${H - P.b} L${x(t0).toFixed(1)} ${H - P.b} Z` : "";
  const ticks = Array.from({ length: 4 }, (_, i) => y0 + ((y1 - y0) * i) / 3);
  const first = data[0];
  const last = data.at(-1);
  const change = first && last && data.length > 1 ? Math.round((last.v - first.v) * 10) / 10 : null;

  return (
    <div className="rounded-card border border-ink-700 bg-ink-900 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Ölçü seç" className="flex flex-wrap gap-1.5">
          {available.map((m) => (
            <button
              key={m.key}
              type="button"
              aria-pressed={m.key === metric}
              onClick={() => setMetric(m.key)}
              className={cx("h-9 rounded-full px-3.5 text-sm font-semibold transition-colors", m.key === metric ? "bg-red-600 text-white" : "border border-ink-700 text-ink-200 hover:text-white")}
            >
              {m.label}
            </button>
          ))}
        </div>
        {change !== null ? (
          <p className="text-sm text-ink-200">
            İlk kayda göre:{" "}
            <strong className={cx("font-display text-xl", (meta.lowerIsBetter ? change < 0 : change > 0) ? "text-red-400" : "text-white")}>
              {change > 0 ? "+" : ""}
              {nf1.format(change)} {meta.unit}
            </strong>
          </p>
        ) : null}
      </div>
      <figure className="mt-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`${meta.label} grafiği: ${data.length} kayıt${first && last ? `, ${nf1.format(first.v)} ${meta.unit} → ${nf1.format(last.v)} ${meta.unit}` : ""}`}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--color-red-600)" stopOpacity="0.35" />
              <stop offset="1" stopColor="var(--color-red-600)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((v) => (
            <g key={v}>
              <line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="var(--color-ink-700)" strokeDasharray="3 5" />
              <text x={P.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="var(--color-ink-400)">
                {nf1.format(v)}
              </text>
            </g>
          ))}
          {area ? <path d={area} fill={`url(#g${gid})`} /> : null}
          <path d={line} fill="none" stroke="var(--color-red-600)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((d, i) => (
            <g key={d.d + i}>
              <circle cx={x(d.t)} cy={y(d.v)} r="5" fill="var(--color-ink-950)" stroke="var(--color-red-500)" strokeWidth="2.5" />
              {i === 0 || i === data.length - 1 || data.length <= 6 ? (
                <text x={x(d.t)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--color-ink-400)">
                  {formatPlainDateShort(d.d)}
                </text>
              ) : null}
            </g>
          ))}
        </svg>
        <table className="sr-only">
          <caption>{meta.label} kayıtları</caption>
          <thead>
            <tr>
              <th scope="col">Tarih</th>
              <th scope="col">Değer ({meta.unit})</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={d.d + i}>
                <td>{formatPlainDateShort(d.d)}</td>
                <td>{nf1.format(d.v)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figure>
    </div>
  );
}
