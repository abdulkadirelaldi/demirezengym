"use client";

// Üye kimlik formları: giriş, davet kabul, şifremi unuttum, şifre sıfırla. Hepsi useActionState + JS'siz çalışır.
import Link from "next/link";
import { useActionState } from "react";
import { acceptInvite, memberLogin, requestPasswordReset, resetPassword } from "@/server/actions/member";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Alert, FormAlert } from "@/components/ui/alert";
import { ConsentFields, useFormValues } from "@/components/site/forms/shared";

function Submit({ pending, children }: { pending: boolean; children: string }) {
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full">
      {pending ? <Spinner /> : null}
      {pending ? "Lütfen bekle…" : children}
    </Button>
  );
}

const PASSWORD_HINT = "En az 8 karakter. Tahmin edilmesi kolay şifreler kabul edilmez.";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(memberLogin, null);
  const { values, onSubmit } = useFormValues();
  const fe = state?.fieldErrors;
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-5">
      {next ? <input type="hidden" name="next" value={next} /> : null}
      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Telefon veya şifre hatalı."} /> : null}
      <Input label="Telefon" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="05XX XXX XX XX" maxLength={20} defaultValue={values.phone} errors={fe?.phone} />
      <Input label="Şifre" name="password" type="password" autoComplete="current-password" maxLength={128} errors={fe?.password} />
      <Submit pending={pending}>Giriş yap</Submit>
      <p className="text-center text-sm">
        <Link href="/uye/sifremi-unuttum" className="font-semibold text-ink-200 underline underline-offset-4 hover:text-white">
          Şifremi unuttum
        </Link>
      </p>
    </form>
  );
}

export function InviteForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(acceptInvite, null);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Lütfen işaretli alanları kontrol et."} /> : null}
      <Input label="Şifre" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint={PASSWORD_HINT} errors={fe?.password} />
      <Input label="Şifre (tekrar)" name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} errors={fe?.passwordConfirm} />
      <ConsentFields errors={fe} purpose="üyelik hesabımın oluşturulması ve üye portalının kullanılması" marketing={false} />
      <Submit pending={pending}>Hesabımı oluştur</Submit>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(requestPasswordReset, null);
  if (state?.ok) {
    return (
      <div className="space-y-6">
        <Alert tone="success">{state.message}</Alert>
        <Link href="/uye/giris" className="inline-flex font-semibold underline underline-offset-4">
          Girişe dön
        </Link>
      </div>
    );
  }
  return (
    <form action={action} className="space-y-5">
      {state && !state.ok ? <FormAlert ok={false} message={state.message} /> : null}
      <Input label="Telefon veya e-posta" name="identifier" autoComplete="username" maxLength={120} errors={state?.fieldErrors?.identifier} />
      <Submit pending={pending}>Sıfırlama bağlantısı gönder</Submit>
      <p className="text-center text-sm">
        <Link href="/uye/giris" className="font-semibold text-ink-200 underline underline-offset-4 hover:text-white">
          Girişe dön
        </Link>
      </p>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(resetPassword, null);
  const fe = state?.fieldErrors;
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="token" value={token} />
      {state && !state.ok ? <FormAlert ok={false} message={state.message ?? "Lütfen işaretli alanları kontrol et."} /> : null}
      <Input label="Yeni şifre" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} hint={PASSWORD_HINT} errors={fe?.password} />
      <Input label="Yeni şifre (tekrar)" name="passwordConfirm" type="password" autoComplete="new-password" minLength={8} maxLength={128} errors={fe?.passwordConfirm} />
      <Submit pending={pending}>Şifremi güncelle</Submit>
    </form>
  );
}
