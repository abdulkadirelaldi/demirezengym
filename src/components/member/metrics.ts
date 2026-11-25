import type { ProgressPoint } from "@/server/queries/types";

export type MetricKey = "weightKg" | "bodyFatPct" | "muscleKg" | "chestCm" | "waistCm" | "hipCm" | "armCm" | "thighCm";

export const METRICS: { key: MetricKey; label: string; unit: string; lowerIsBetter?: boolean }[] = [
  { key: "weightKg", label: "Kilo", unit: "kg" },
  { key: "bodyFatPct", label: "Yağ oranı", unit: "%", lowerIsBetter: true },
  { key: "muscleKg", label: "Kas kütlesi", unit: "kg" },
  { key: "waistCm", label: "Bel", unit: "cm", lowerIsBetter: true },
  { key: "hipCm", label: "Kalça", unit: "cm" },
  { key: "chestCm", label: "Göğüs", unit: "cm" },
  { key: "armCm", label: "Kol", unit: "cm" },
  { key: "thighCm", label: "Bacak", unit: "cm" },
];

export const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });

export function diff(first: ProgressPoint | null, latest: ProgressPoint | null, key: MetricKey) {
  const a = first?.[key];
  const b = latest?.[key];
  if (a == null || b == null || first?.id === latest?.id) return null;
  return Math.round((b - a) * 10) / 10;
}
