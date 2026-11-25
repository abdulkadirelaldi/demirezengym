import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { AuthCard } from "@/components/panel/auth-card";
import { TextField } from "@/components/panel/fields";
import { cancelTwoFactorAction, verifyTwoFactorAction } from "@/server/actions/panel/auth";

export const metadata: Metadata = { title: "İki aşamalı doğrulama", robots: { index: false, follow: false } };

export default function TwoFactorPage() {
  return (
    <AuthCard title="Doğrulama" subtitle="Doğrulama uygulamanızdaki 6 haneli kodu girin. Telefonunuza erişiminiz yoksa kurtarma kodlarınızdan birini kullanın.">
      <ActionForm action={verifyTwoFactorAction} className="mt-6 space-y-4" aria-label="Doğrulama kodu formu">
        <TextField
          name="code"
          label="Doğrulama kodu"
          autoComplete="one-time-code"
          autoFocus
          required
          maxLength={40}
          hint="6 haneli kod veya xxxxx-xxxxx biçiminde kurtarma kodu. Kod 5 dakika içinde girilmelidir."
        />
        <SubmitButton className="w-full">Doğrula</SubmitButton>
      </ActionForm>
      <form action={cancelTwoFactorAction} className="mt-4 text-center">
        <button type="submit" className="text-sm text-ink-400 underline-offset-2 hover:underline">Vazgeç, giriş ekranına dön</button>
      </form>
    </AuthCard>
  );
}
