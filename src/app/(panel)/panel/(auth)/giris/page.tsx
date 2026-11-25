import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { AuthCard } from "@/components/panel/auth-card";
import { TextField } from "@/components/panel/fields";
import { QueryParamInput } from "@/components/panel/query-param-input";
import { getCurrentAdmin } from "@/lib/auth";
import { adminLoginAction } from "@/server/actions/panel/auth";

// Form statik kabuktadır (JS kapalıyken de görünür). `next` parametresi tarayıcıda gizli alana yazılır.
export const metadata: Metadata = { title: "Panel girişi", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <AuthCard title="Panel girişi" subtitle="Yalnızca salon personeli içindir.">
      <ActionForm action={adminLoginAction} className="mt-6 space-y-4" aria-label="Giriş formu">
        <QueryParamInput name="next" />
        <TextField name="email" label="E-posta" type="email" autoComplete="username" required maxLength={254} />
        <TextField name="password" label="Şifre" type="password" autoComplete="current-password" required maxLength={200} />
        <SubmitButton className="w-full">Giriş yap</SubmitButton>
      </ActionForm>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
    </AuthCard>
  );
}

async function RedirectIfSignedIn() {
  if (await getCurrentAdmin()) redirect("/panel");
  return null;
}
