"use client";

import { useActionState } from "react";
import { sendContactForm } from "@/app/(site)/form-actions";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Honeypot, Input, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";
import { ConsentFields, NoJsFlag, SuccessPanel, useFormValues } from "./shared";

export function ContactForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(sendContactForm, null);
  const { values, onSubmit } = useFormValues();
  const fe = state?.ok ? undefined : state?.fieldErrors;
  if (state?.ok) return <SuccessPanel title="Mesajın ulaştı" message={state.message ?? "En kısa sürede dönüş yapacağız."} />;
  return (
    <form action={action} onSubmit={onSubmit} className="relative space-y-5">
      <Honeypot />
      <NoJsFlag />
      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Lütfen işaretli alanları kontrol et."} /> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input label="Ad soyad" name="fullName" autoComplete="name" maxLength={80} defaultValue={values.fullName} errors={fe?.fullName} />
        <Input label="Telefon" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="05XX XXX XX XX" maxLength={20} defaultValue={values.phone} errors={fe?.phone} />
      </div>
      <Input label="E-posta" name="email" type="email" inputMode="email" autoComplete="email" optional maxLength={120} defaultValue={values.email} errors={fe?.email} />
      <Textarea label="Mesajın" name="message" rows={5} maxLength={1000} defaultValue={values.message} errors={fe?.message} placeholder="Sağlık bilgisi paylaşmamanı rica ederiz." />
      <ConsentFields errors={fe} values={values} purpose="mesajımın yanıtlanması" marketing={false} />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Spinner /> : null}
        {pending ? "Gönderiliyor…" : "Mesajı gönder"}
      </Button>
    </form>
  );
}
