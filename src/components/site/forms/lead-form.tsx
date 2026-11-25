"use client";

// Tüm aday formlarının ortak bileşeni (deneme, test sonucu, paket talebi, davet) → requestTrial.
// JS kapalıyken de çalışır (form action = server action).
import { useActionState } from "react";
import { requestTrialForm } from "@/app/(site)/form-actions";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Honeypot, Input, Select, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";
import { ArrowRightIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";
import { TIME_SLOT_LABELS } from "@/content/site";
import { ConsentFields, NoJsFlag, SuccessPanel, useDateBounds, useFormValues } from "./shared";

export type LeadSource = "TRIAL" | "QUIZ" | "PLAN" | "REFERRAL";

export function LeadForm({
  source,
  context,
  referralCode,
  interestedPlanId,
  submitLabel = "Ücretsiz deneme günü al",
  showSchedule = true,
  showMessage = true,
  compact = false,
  successTitle = "Talebin alındı!",
  className,
}: {
  source: LeadSource;
  /** QUIZ → QuizAnswers JSON; PLAN → { planId } JSON */
  context?: string;
  referralCode?: string;
  interestedPlanId?: string;
  submitLabel?: string;
  showSchedule?: boolean;
  showMessage?: boolean;
  compact?: boolean;
  successTitle?: string;
  className?: string;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestTrialForm, null);
  const { values, onSubmit } = useFormValues();
  const dateRef = useDateBounds(30);
  const fe = state?.ok ? undefined : state?.fieldErrors;

  if (state?.ok) {
    return <SuccessPanel title={successTitle} message={state.message ?? "En kısa sürede seni arayıp deneme gününü planlayacağız."} />;
  }

  return (
    <form action={action} onSubmit={onSubmit} noValidate={false} className={cx("relative space-y-5", className)}>
      <input type="hidden" name="source" value={source} />
      {context ? <input type="hidden" name="context" value={context} /> : null}
      {referralCode ? <input type="hidden" name="referralCode" value={referralCode} /> : null}
      {interestedPlanId ? <input type="hidden" name="interestedPlanId" value={interestedPlanId} /> : null}
      <Honeypot />
      <NoJsFlag />

      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Lütfen işaretli alanları kontrol et."} /> : null}

      <div className={cx("grid gap-5", !compact && "sm:grid-cols-2")}>
        <Input label="Ad soyad" name="fullName" autoComplete="name" maxLength={80} defaultValue={values.fullName} errors={fe?.fullName} />
        <Input
          label="Telefon"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="05XX XXX XX XX"
          maxLength={20}
          defaultValue={values.phone}
          errors={fe?.phone}
        />
      </div>
      <Input label="E-posta" name="email" type="email" inputMode="email" autoComplete="email" optional maxLength={120} defaultValue={values.email} errors={fe?.email} />

      {showSchedule ? (
        <div className={cx("grid gap-5", !compact && "sm:grid-cols-2")}>
          <Input ref={dateRef} label="Tercih ettiğin gün" name="preferredDate" type="date" optional defaultValue={values.preferredDate} errors={fe?.preferredDate} />
          <Select
            label="Tercih ettiğin saat"
            name="preferredTimeSlot"
            optional
            placeholder="Fark etmez"
            defaultValue={values.preferredTimeSlot}
            errors={fe?.preferredTimeSlot}
            options={Object.entries(TIME_SLOT_LABELS).map(([value, label]) => ({ value, label }))}
          />
        </div>
      ) : null}

      {showMessage ? (
        <Textarea
          label="Notun"
          name="message"
          optional
          rows={3}
          maxLength={1000}
          placeholder="Hedefin, merak ettiklerin… (sağlık bilgisi paylaşma)"
          defaultValue={values.message}
          errors={fe?.message}
        />
      ) : null}

      <ConsentFields errors={fe} values={values} purpose="deneme / üyelik talebimin değerlendirilmesi ve benimle iletişime geçilmesi" />

      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? <Spinner /> : null}
        {pending ? "Gönderiliyor…" : submitLabel}
        {pending ? null : <ArrowRightIcon size={18} />}
      </Button>
    </form>
  );
}
