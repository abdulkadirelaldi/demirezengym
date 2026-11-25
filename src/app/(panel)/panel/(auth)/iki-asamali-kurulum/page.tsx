import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthCard } from "@/components/panel/auth-card";
import { TwoFactorSection } from "@/components/panel/two-factor-section";
import { PanelLoading } from "@/components/panel/ui";
import { mustSetUpTwoFactor, requireAdmin } from "@/lib/auth";
import { adminLogoutAction } from "@/server/actions/panel/auth";
import { getTwoFactorView } from "@/server/queries/panel";

export const metadata: Metadata = { title: "İki aşamalı doğrulama kurulumu", robots: { index: false, follow: false } };

/** OWNER hesapları için zorunlu ilk kurulum ekranı. */
export default function SetupPage() {
  return (
    <AuthCard wide title="2FA kurulumu" subtitle="Yönetici hesabınız için iki aşamalı doğrulama zorunludur. Devam etmek için kurulumu tamamlayın.">
      <div className="mt-6">
        <Suspense fallback={<PanelLoading />}>
          <SetupContent />
        </Suspense>
      </div>
      <form action={adminLogoutAction} className="mt-6 border-t border-ink-700 pt-4">
        <button type="submit" className="text-sm text-ink-400 underline-offset-2 hover:underline">Çıkış yap</button>
      </form>
    </AuthCard>
  );
}

async function SetupContent() {
  const admin = await requireAdmin(undefined, { allowWithoutTwoFactor: true });
  const view = await getTwoFactorView();
  const done = !mustSetUpTwoFactor(admin);
  // Kurulum gerekmiyorsa (STAFF / zaten etkin) ve kurulum sürmüyorsa panele dön.
  if (done && view.status === "unavailable") redirect("/panel");
  // Aynı ağaç yapısı korunur: etkinleştirme sonrası tazelemede kurtarma kodları (istemci durumu) kaybolmaz.
  return (
    <div className="space-y-4">
      <TwoFactorSection view={view} onDoneHref="/panel" />
      {done && view.status === "on" ? (
        <a href="/panel" className="inline-flex rounded-full border border-ink-700 px-4 py-2 text-sm text-white hover:bg-ink-800">Panele geç</a>
      ) : null}
    </div>
  );
}
