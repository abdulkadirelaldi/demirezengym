"use client";

// "Sana Uygun Program" sihirbazı: tek soru – tek ekran, ilerleme çubuğu, geri dön.
// Klavye: ok tuşları seçeneği değiştirir, Enter / "Devam" ilerler. Fare/dokunma ile seçim otomatik ilerler.
import Link from "next/link";
import { DecorText } from "../section";
import { useEffect, useRef, useState, useTransition, type FormEvent, type RefObject } from "react";
import { getQuizResult } from "@/server/actions/public";
import type { QuizAnswers, QuizResult } from "@/server/queries/types";
import { QUIZ_STEPS } from "@/content/quiz";
import { Button, Spinner, buttonClass } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";
import { PlanCard } from "../plan-card";
import { ServiceCard, TrainerCard } from "../cards";
import { LeadForm } from "../forms/lead-form";

type Draft = { [K in keyof QuizAnswers]?: QuizAnswers[K] };

export function QuizWizard() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Draft>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const total = QUIZ_STEPS.length;
  const current = QUIZ_STEPS[step];
  const value = current ? answers[current.key] : undefined;

  // Her adım değişiminde odağı soru başlığına taşı (ekran okuyucu duyurur)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [step, result]);

  const submit = (final: QuizAnswers) => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await getQuizResult(final);
        if (res.ok) setResult(res.result);
        else setError(res.message || "Sonuç şu anda hazırlanamadı. Lütfen tekrar dene.");
      } catch {
        setError("Bağlantı sorunu oluştu. Lütfen tekrar dene.");
      }
    });
  };

  const next = (a: Draft = answers) => {
    if (!current || a[current.key] === undefined) return;
    if (step < total - 1) setStep(step + 1);
    else submit(a as QuizAnswers);
  };

  const choose = (v: QuizAnswers[keyof QuizAnswers], advance: boolean) => {
    const a = { ...answers, [current.key]: v } as Draft;
    setAnswers(a);
    if (advance) setTimeout(() => next(a), 160);
  };

  const restart = () => {
    setAnswers({});
    setResult(null);
    setError(null);
    setStep(0);
  };

  if (result) return <QuizResultView result={result} answers={answers as QuizAnswers} onRestart={restart} headingRef={headingRef} />;

  const progress = Math.round(((step + (value !== undefined ? 1 : 0)) / total) * 100);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between text-sm font-semibold text-ink-200">
          <span>
            Soru {step + 1} / {total}
          </span>
          <span aria-hidden="true">%{progress}</span>
        </div>
        <div role="progressbar" aria-label="Test ilerlemesi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-ink-800">
          <div className="bg-red-gradient h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <form
        key={current.key}
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          next();
        }}
        className="animate-[dg-rise_0.45s_ease-out]"
      >
        <fieldset>
          <legend className="contents">
            <h2 ref={headingRef} tabIndex={-1} className="font-display text-5xl text-balance outline-none sm:text-6xl">
              {current.title}
            </h2>
          </legend>
          {current.hint ? <p className="mt-3 text-ink-400">{current.hint}</p> : null}
          <div className={cx("mt-8 grid gap-3", current.options.length > 5 ? "sm:grid-cols-2" : current.options.length === 5 ? "grid-cols-2 sm:grid-cols-5" : "sm:grid-cols-1")}>
            {current.options.map((o) => {
              const selected = value === o.value;
              return (
                <label
                  key={String(o.value)}
                  onPointerUp={(e) => {
                    if (e.pointerType) choose(o.value, true);
                  }}
                  className={cx(
                    "group relative flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-[border-color,background-color,transform] duration-200",
                    "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-red-500 hover:-translate-y-0.5",
                    selected ? "border-red-500 bg-red-600/15" : "border-ink-700 bg-ink-900 hover:border-ink-400",
                  )}
                >
                  <input
                    type="radio"
                    name={current.key}
                    value={String(o.value)}
                    checked={selected}
                    onChange={() => choose(o.value, false)}
                    className="sr-only"
                  />
                  <span className={cx("inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors", selected ? "border-red-500 bg-red-600 text-white" : "border-ink-500")}>
                    {selected ? <CheckIcon size={14} strokeWidth={3} /> : null}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-lg font-bold">{o.label}</span>
                    {o.description ? <span className="mt-0.5 block text-sm text-ink-400">{o.description}</span> : null}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {error ? (
          <Alert tone="error" className="mt-6">
            {error}
          </Alert>
        ) : null}

        <div className="mt-10 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || pending} className="text-white">
            <ArrowLeftIcon size={18} /> Geri
          </Button>
          <Button type="submit" size="lg" disabled={value === undefined || pending}>
            {pending ? <Spinner /> : null}
            {step === total - 1 ? (pending ? "Hazırlanıyor…" : "Sonucu gör") : "Devam"}
            {pending ? null : <ArrowRightIcon size={18} />}
          </Button>
        </div>
      </form>
    </div>
  );
}

function QuizResultView({
  result,
  answers,
  onRestart,
  headingRef,
}: {
  result: QuizResult;
  answers: QuizAnswers;
  onRestart: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <div className="animate-[dg-rise_0.5s_ease-out]">
      <p className="text-xs font-semibold tracking-[0.22em] text-red-500 uppercase">Senin için önerimiz</p>
      <h2 ref={headingRef} tabIndex={-1} className="mt-4 font-display text-[clamp(3rem,8vw,6.5rem)] text-balance outline-none">
        {result.headline}
      </h2>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-200">{result.summary}</p>

      <section aria-labelledby="haftalik-plan" className="mt-12">
        <h3 id="haftalik-plan" className="font-display text-3xl">
          Haftalık plan
        </h3>
        <ol className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">
          {result.weeklyPlan.map((d, i) => (
            <li key={`${d.day}-${i}`} className="relative overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 p-5">
              <DecorText text={String(i + 1)} className="absolute -top-3 -right-1 font-display text-7xl text-white/5" />
              <p className="text-xs font-semibold tracking-widest text-red-500 uppercase">{d.day}</p>
              <p className="mt-2 leading-snug font-bold">{d.focus}</p>
            </li>
          ))}
        </ol>
      </section>

      {result.services.length ? (
        <section aria-labelledby="sonuc-hizmet" className="mt-14">
          <h3 id="sonuc-hizmet" className="font-display text-3xl">
            Sana uyan hizmetler
          </h3>
          <ul className="mt-5 grid gap-5 sm:grid-cols-2">
            {result.services.map((s) => (
              <li key={s.id}>
                <ServiceCard service={s} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {result.trainers.length ? (
        <section aria-labelledby="sonuc-egitmen" className="mt-14">
          <h3 id="sonuc-egitmen" className="font-display text-3xl">
            Eğitmenlerin
          </h3>
          <ul className="mt-5 grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:max-w-2xl">
            {result.trainers.map((t) => (
              <li key={t.id}>
                <TrainerCard trainer={t} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {result.plans.length ? (
        <section aria-labelledby="sonuc-paket" className="mt-14">
          <h3 id="sonuc-paket" className="font-display text-3xl">
            Önerilen paketler
          </h3>
          <ul className="mt-8 grid gap-6 md:grid-cols-2">
            {result.plans.map((p) => (
              <li key={p.id}>
                <PlanCard plan={p} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="sonuc-deneme" className="mt-16 grid gap-8 rounded-card border border-red-500/40 bg-ink-900 p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h3 id="sonuc-deneme" className="font-display text-4xl sm:text-5xl">
            Bu programla ücretsiz deneme günü al
          </h3>
          <p className="mt-4 text-ink-200">Test cevapların talebinle birlikte iletilir; eğitmenin ilk gün seni hazırlıklı karşılar.</p>
          <button type="button" onClick={onRestart} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-ink-200 underline underline-offset-4 hover:text-white">
            Testi yeniden çöz
          </button>
        </div>
        <LeadForm source="QUIZ" context={JSON.stringify(answers)} compact showSchedule submitLabel="Deneme günümü planla" />
      </section>

      <p className="mt-8 text-sm text-ink-400">
        Bu sonuç genel bir öneridir; sağlık durumun varsa başlamadan önce uzmanına danış. Sorun mu var?{" "}
        <Link href="/iletisim" className={cx(buttonClass("ghost", "sm"), "h-auto px-0 underline")}>
          Bize yaz
        </Link>
      </p>
    </div>
  );
}
