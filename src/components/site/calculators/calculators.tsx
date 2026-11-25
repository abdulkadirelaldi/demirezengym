"use client";

// Hesaplayıcılar: VKİ / Kalori-Makro / 1RM. Formüller yalnızca src/lib/calculators.ts'ten (FE-BE ortak, saf modül).
// Sonuçlar anında istemcide hesaplanır; "e-postama gönder" isteğinde sunucu girdilerden YENİDEN hesaplar.
import { useActionState, useState, type ReactNode } from "react";
import {
  ACTIVITY_LABELS, GOAL_LABELS, RANGES, calculateBmi, calculateCalories, calculateOneRm, parseBmiInput, parseCalorieInput,
  parseOneRmInput, type ActivityLevel, type BmiResult, type CalculatorKind, type CalorieGoal, type CalorieResult,
  type OneRmResult, type Sex,
} from "@/lib/calculators";
import { sendCalculatorReport } from "@/server/actions/public";
import type { ActionState } from "@/server/queries/types";
import { Tabs } from "@/components/ui/tabs";
import { Button, Spinner } from "@/components/ui/button";
import { Honeypot, Input, Select } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";
import { MailIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";
import { ConsentFields, SuccessPanel, useFormValues } from "../forms/shared";

const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });

function Segmented<T extends string>({ legend, name, value, onChange, options }: { legend: string; name: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="grid grid-flow-col auto-cols-fr gap-1.5 rounded-2xl border border-ink-700 bg-ink-900 p-1.5">
        {options.map((o) => (
          <label
            key={o.value}
            className={cx(
              "flex h-10 cursor-pointer items-center justify-center rounded-xl px-2 text-center text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-red-500",
              value === o.value ? "bg-red-600 text-white" : "text-ink-200 hover:text-white",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ResultShell({ children, empty }: { children: ReactNode; empty: boolean }) {
  return (
    <div aria-live="polite" className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8">
      {empty ? <p className="text-ink-400">Sonucu görmek için değerleri gir. Alanlar geçerli aralıkta olmalı.</p> : children}
    </div>
  );
}

// ───────────── VKİ ─────────────
const BMI_MIN = 15;
const BMI_MAX = 40;
function BmiScale({ r }: { r: BmiResult }) {
  const pct = (v: number) => ((Math.min(BMI_MAX, Math.max(BMI_MIN, v)) - BMI_MIN) / (BMI_MAX - BMI_MIN)) * 100;
  const segs = [
    { from: BMI_MIN, to: 18.5, cls: "bg-ink-500", label: "Zayıf" },
    { from: 18.5, to: 25, cls: "bg-white", label: "Normal" },
    { from: 25, to: 30, cls: "bg-red-400", label: "Fazla" },
    { from: 30, to: BMI_MAX, cls: "bg-red-700", label: "Obez" },
  ];
  return (
    <div className="mt-8" aria-hidden="true">
      <div className="relative">
        <div className="flex h-3 overflow-hidden rounded-full">
          {segs.map((s) => (
            <div key={s.label} className={s.cls} style={{ width: `${pct(s.to) - pct(s.from)}%` }} />
          ))}
        </div>
        <div className="absolute -top-2 h-7 w-1 -translate-x-1/2 rounded-full bg-red-500 shadow-[0_0_0_3px_var(--color-ink-900)] transition-[left] duration-500" style={{ left: `${pct(r.bmi)}%` }} />
      </div>
      <div className="mt-2 flex text-xs text-ink-400">
        {segs.map((s) => (
          <span key={s.label} style={{ width: `${pct(s.to) - pct(s.from)}%` }}>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function BmiTab() {
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const inputs = parseBmiInput({ weightKg: w, heightCm: h });
  const r = inputs ? calculateBmi(inputs) : null;
  return (
    <CalcLayout
      form={
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Kilo (kg)" name="bmi-weight" type="number" inputMode="decimal" min={RANGES.weightKg.min} max={RANGES.weightKg.max} step="0.1" value={w} onChange={(e) => setW(e.target.value)} hint={`${RANGES.weightKg.min}–${RANGES.weightKg.max} kg`} />
          <Input label="Boy (cm)" name="bmi-height" type="number" inputMode="numeric" min={RANGES.heightCm.min} max={RANGES.heightCm.max} value={h} onChange={(e) => setH(e.target.value)} hint={`${RANGES.heightCm.min}–${RANGES.heightCm.max} cm`} />
        </div>
      }
      result={
        <ResultShell empty={!r}>
          {r ? (
            <>
              <p className="text-sm font-semibold tracking-widest text-red-500 uppercase">Vücut kitle indeksin</p>
              <p className="mt-2 flex items-baseline gap-3">
                <span className="font-display text-7xl">{nf1.format(r.bmi)}</span>
                <span className="text-xl font-bold">{r.label}</span>
              </p>
              <BmiScale r={r} />
              <p className="mt-6 text-ink-200">
                Boyun için VKİ 18,5–24,9 aralığı yaklaşık <strong className="text-white">{nf1.format(r.healthyWeightKg.min)}–{nf1.format(r.healthyWeightKg.max)} kg</strong>&apos;a karşılık gelir.
              </p>
            </>
          ) : null}
        </ResultShell>
      }
      report={inputs ? { calculator: "bmi", inputs } : null}
    />
  );
}

// ───────────── Kalori + makro ─────────────
function MacroDonut({ r }: { r: CalorieResult }) {
  const parts = [
    { key: "Protein", g: r.macros.proteinG, kcal: r.macros.proteinG * 4, color: "var(--color-red-600)" },
    { key: "Karbonhidrat", g: r.macros.carbsG, kcal: r.macros.carbsG * 4, color: "#ffffff" },
    { key: "Yağ", g: r.macros.fatG, kcal: r.macros.fatG * 9, color: "var(--color-ink-400)" },
  ];
  const total = parts.reduce((a, p) => a + p.kcal, 0) || 1;
  const R = 42;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="mt-8 flex flex-col items-center gap-8 sm:flex-row">
      <svg viewBox="0 0 100 100" className="size-40 shrink-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--color-ink-800)" strokeWidth="12" />
        {parts.map((p) => {
          const len = (p.kcal / total) * C;
          const el = <circle key={p.key} cx="50" cy="50" r={R} fill="none" stroke={p.color} strokeWidth="12" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-offset} />;
          offset += len;
          return el;
        })}
      </svg>
      <dl className="grid w-full gap-3">
        {parts.map((p) => (
          <div key={p.key} className="flex items-center justify-between gap-4 rounded-xl border border-ink-700 px-4 py-3">
            <dt className="flex items-center gap-2.5 font-semibold">
              <span aria-hidden="true" className="size-3 rounded-full" style={{ background: p.color }} />
              {p.key}
            </dt>
            <dd className="text-right">
              <span className="font-display text-2xl">{nf0.format(p.g)}</span>
              <span className="ml-0.5 text-sm font-semibold">g</span>
              <span className="ml-2 text-xs text-ink-400">%{Math.round((p.kcal / total) * 100)}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function CalorieTab() {
  const [sex, setSex] = useState<Sex>("female");
  const [age, setAge] = useState("");
  const [h, setH] = useState("");
  const [w, setW] = useState("");
  const [activity, setActivity] = useState<ActivityLevel>("moderate");
  const [goal, setGoal] = useState<CalorieGoal>("maintain");
  const inputs = parseCalorieInput({ sex, age, heightCm: h, weightKg: w, activity, goal });
  const r = inputs ? calculateCalories(inputs) : null;
  return (
    <CalcLayout
      form={
        <div className="grid gap-5">
          <Segmented legend="Cinsiyet" name="cal-sex" value={sex} onChange={setSex} options={[{ value: "female", label: "Kadın" }, { value: "male", label: "Erkek" }]} />
          <div className="grid gap-5 sm:grid-cols-3">
            <Input label="Yaş" name="cal-age" type="number" inputMode="numeric" min={RANGES.age.min} max={RANGES.age.max} value={age} onChange={(e) => setAge(e.target.value)} />
            <Input label="Boy (cm)" name="cal-height" type="number" inputMode="numeric" min={RANGES.heightCm.min} max={RANGES.heightCm.max} value={h} onChange={(e) => setH(e.target.value)} />
            <Input label="Kilo (kg)" name="cal-weight" type="number" inputMode="decimal" step="0.1" min={RANGES.weightKg.min} max={RANGES.weightKg.max} value={w} onChange={(e) => setW(e.target.value)} />
          </div>
          <Select label="Aktivite düzeyi" name="cal-activity" value={activity} onChange={(e) => setActivity(e.target.value as ActivityLevel)} options={Object.entries(ACTIVITY_LABELS).map(([value, label]) => ({ value, label }))} />
          <Segmented legend="Hedef" name="cal-goal" value={goal} onChange={setGoal} options={(Object.keys(GOAL_LABELS) as CalorieGoal[]).map((g) => ({ value: g, label: GOAL_LABELS[g] }))} />
        </div>
      }
      result={
        <ResultShell empty={!r}>
          {r ? (
            <>
              <p className="text-sm font-semibold tracking-widest text-red-500 uppercase">Günlük önerilen</p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-7xl">{nf0.format(r.target)}</span>
                <span className="text-xl font-bold">kcal</span>
              </p>
              <ul className="mt-4 flex flex-wrap gap-2 text-sm">
                <li className="rounded-full border border-ink-700 px-3 py-1">Bazal: {nf0.format(r.bmr)} kcal</li>
                <li className="rounded-full border border-ink-700 px-3 py-1">Günlük harcama: {nf0.format(r.tdee)} kcal</li>
              </ul>
              <MacroDonut r={r} />
            </>
          ) : null}
        </ResultShell>
      }
      report={inputs ? { calculator: "calorie", inputs } : null}
    />
  );
}

// ───────────── 1RM ─────────────
function OneRmTable({ r }: { r: OneRmResult }) {
  return (
    <table className="mt-8 w-full text-left text-sm">
      <caption className="sr-only">1RM yüzde tablosu</caption>
      <thead>
        <tr className="border-b border-ink-700 text-ink-400">
          <th scope="col" className="py-2 font-semibold">%</th>
          <th scope="col" className="py-2 font-semibold">Ağırlık</th>
          <th scope="col" className="py-2 text-right font-semibold">≈ Tekrar</th>
        </tr>
      </thead>
      <tbody>
        {r.table.map((row) => (
          <tr key={row.percent} className="border-b border-ink-800">
            <th scope="row" className="py-2 font-bold">%{row.percent}</th>
            <td className="py-2">
              <span className="flex items-center gap-3">
                <span aria-hidden="true" className="h-2 rounded-full bg-red-600" style={{ width: `${row.percent * 0.9}px` }} />
                {nf1.format(row.weightKg)} kg
              </span>
            </td>
            <td className="py-2 text-right">{row.reps}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function OneRmTab() {
  const [w, setW] = useState("");
  const [reps, setReps] = useState("5");
  const inputs = parseOneRmInput({ weightKg: w, reps });
  const r = inputs ? calculateOneRm(inputs) : null;
  return (
    <CalcLayout
      form={
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Kaldırdığın ağırlık (kg)" name="orm-weight" type="number" inputMode="decimal" step="0.5" min={RANGES.liftKg.min} max={RANGES.liftKg.max} value={w} onChange={(e) => setW(e.target.value)} />
          <Input label="Tekrar sayısı" name="orm-reps" type="number" inputMode="numeric" min={RANGES.reps.min} max={RANGES.reps.max} value={reps} onChange={(e) => setReps(e.target.value)} hint={`${RANGES.reps.min}–${RANGES.reps.max} tekrar; az tekrar daha isabetli sonuç verir`} />
        </div>
      }
      result={
        <ResultShell empty={!r}>
          {r ? (
            <>
              <p className="text-sm font-semibold tracking-widest text-red-500 uppercase">Tahmini 1RM</p>
              <p className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-7xl">{nf1.format(r.oneRm)}</span>
                <span className="text-xl font-bold">kg</span>
              </p>
              <p className="mt-2 text-sm text-ink-400">
                Epley {nf1.format(r.epley)} kg · Brzycki {nf1.format(r.brzycki)} kg ortalaması
              </p>
              <OneRmTable r={r} />
            </>
          ) : null}
        </ResultShell>
      }
      report={inputs ? { calculator: "onerm", inputs } : null}
    />
  );
}

// ───────────── Ortak düzen + e-posta raporu ─────────────
function CalcLayout({ form, result, report }: { form: ReactNode; result: ReactNode; report: { calculator: CalculatorKind; inputs: object } | null }) {
  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <div className="space-y-8">
        <div className="rounded-card border border-ink-700 bg-ink-950 p-6 sm:p-8">{form}</div>
        <ReportForm report={report} />
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">{result}</div>
    </div>
  );
}

function ReportForm({ report }: { report: { calculator: CalculatorKind; inputs: object } | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(sendCalculatorReport, null);
  const { values, onSubmit } = useFormValues();
  const [open, setOpen] = useState(false);
  const fe = state?.ok ? undefined : state?.fieldErrors;
  if (state?.ok) return <SuccessPanel title="Gönderildi" message={state.message ?? "Sonuçların e-postana gönderildi."} />;
  if (!open) {
    return (
      <Button variant="outline" size="lg" className="w-full text-white" disabled={!report} onClick={() => setOpen(true)}>
        <MailIcon size={18} /> Sonucu e-postama gönder
      </Button>
    );
  }
  return (
    <form action={action} onSubmit={onSubmit} className="relative space-y-5 rounded-card border border-ink-700 bg-ink-950 p-6 sm:p-8">
      <h3 className="font-display text-3xl">Sonucu e-postana gönderelim</h3>
      <Honeypot />
      <input type="hidden" name="calculator" value={report?.calculator ?? ""} />
      <input type="hidden" name="inputs" value={report ? JSON.stringify(report.inputs) : ""} />
      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Lütfen işaretli alanları kontrol et."} /> : null}
      {!report ? <FormAlert ok={false} message="Önce hesaplayıcıdaki değerleri geçerli aralıkta doldur." /> : null}
      <Input label="Ad soyad" name="fullName" autoComplete="name" maxLength={80} defaultValue={values.fullName} errors={fe?.fullName} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="E-posta" name="email" type="email" inputMode="email" autoComplete="email" maxLength={120} defaultValue={values.email} errors={fe?.email} />
        <Input label="Telefon" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="05XX XXX XX XX" maxLength={20} defaultValue={values.phone} errors={fe?.phone} />
      </div>
      <ConsentFields errors={fe} values={values} purpose="hesaplama sonucumun e-postama gönderilmesi ve benimle iletişime geçilmesi" />
      <Button type="submit" size="lg" disabled={pending || !report}>
        {pending ? <Spinner /> : <MailIcon size={18} />}
        {pending ? "Gönderiliyor…" : "Gönder"}
      </Button>
    </form>
  );
}

export function Calculators() {
  return (
    <Tabs
      label="Hesaplayıcılar"
      items={[
        { id: "vki", label: "VKİ", content: <BmiTab /> },
        { id: "kalori", label: "Kalori + Makro", content: <CalorieTab /> },
        { id: "1rm", label: "1RM", content: <OneRmTab /> },
      ]}
    />
  );
}
