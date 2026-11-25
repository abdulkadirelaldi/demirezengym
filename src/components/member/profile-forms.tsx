"use client";

import { useActionState } from "react";
import { changeMemberPassword, updateMemberProfile } from "@/server/actions/member";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";

export function ProfileForm({ email, goals }: { email: string | null; goals: string | null }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateMemberProfile, null);
  const fe = state?.ok ? undefined : state?.fieldErrors;
  return (
    <form action={action} className="space-y-5">
      {state ? <FormAlert ok={state.ok} message={state.message ?? (state.ok ? "Bilgilerin güncellendi." : "Lütfen işaretli alanları kontrol et.")} /> : null}
      <Input label="E-posta" name="email" type="email" inputMode="email" autoComplete="email" optional maxLength={120} defaultValue={email ?? ""} errors={fe?.email} hint="Şifre sıfırlama bağlantısı bu adrese gönderilir." />
      <Textarea label="Hedeflerin" name="goals" optional rows={3} maxLength={500} defaultValue={goals ?? ""} errors={fe?.goals} placeholder="Ör. 3 ayda 5 kg vermek, barfiks çekebilmek…" />
      <Button type="submit" disabled={pending}>
        {pending ? <Spinner /> : null}
        Kaydet
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changeMemberPassword, null);
  const fe = state?.ok ? undefined : state?.fieldErrors;
  return (
    <form action={action} className="space-y-5">
      {state ? <FormAlert ok={state.ok} message={state.message ?? (state.ok ? "Şifren değiştirildi. Diğer cihazlardaki oturumlar kapatıldı." : "Lütfen işaretli alanları kontrol et.")} /> : null}
      <Input label="Mevcut şifre" name="currentPassword" type="password" autoComplete="current-password" maxLength={128} errors={fe?.currentPassword} />
      <Input label="Yeni şifre" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} errors={fe?.password} hint="En az 8 karakter." />
      <Input label="Yeni şifre (tekrar)" name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} errors={fe?.passwordConfirm} />
      <Button type="submit" disabled={pending}>
        {pending ? <Spinner /> : null}
        Şifreyi değiştir
      </Button>
    </form>
  );
}
