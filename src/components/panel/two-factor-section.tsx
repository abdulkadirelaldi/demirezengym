"use client";
import { useActionState, useState } from "react";
import { ActionForm, buttonBase, buttonVariants, SubmitButton } from "@/components/panel/action-form";
import { TextField } from "@/components/panel/fields";
import {
  cancelTotpSetupAction, confirmTotpSetupAction, disableTotpAction, regenerateRecoveryCodesAction, startTotpSetupAction,
  type TwoFactorState,
} from "@/server/actions/panel/two-factor";
import type { TwoFactorView } from "@/server/queries/panel";

/**
 * İki aşamalı doğrulama bölümü. Tek istemci bileşeni: etkinleştirme sonrası sayfa tazelense de
 * tek seferlik kurtarma kodları (istemci durumu) kaybolmaz.
 */
export function TwoFactorSection({ view, onDoneHref }: { view: TwoFactorView; onDoneHref?: string }) {
  const confirm = useActionState<TwoFactorState, FormData>(confirmTotpSetupAction, null);
  const regen = useActionState<TwoFactorState, FormData>(regenerateRecoveryCodesAction, null);
  const latest = regen[0]?.recoveryCodes?.length ? regen[0] : confirm[0];
  const [dismissed, setDismissed] = useState<TwoFactorState>(null);
  const codes = latest?.recoveryCodes?.length && dismissed !== latest ? latest.recoveryCodes : null;

  return (
    <div className="space-y-4">
      {codes ? <RecoveryCodes codes={codes} onDone={() => setDismissed(latest)} doneHref={onDoneHref} /> : null}

      {view.status === "unavailable" ? (
        <p className="text-sm text-ink-200">Sunucuda <code>TOTP_ENC_KEY</code> tanımlı olmadığı için iki aşamalı doğrulama şu an kullanılamıyor.</p>
      ) : null}

      {view.status === "off" ? (
        <>
          <p className="text-sm text-ink-200">
            Şifrenize ek olarak telefonunuzdaki doğrulama uygulamasından (Google Authenticator, Microsoft Authenticator, 1Password, Aegis vb.)
            alınan 6 haneli kod istenir. Şifreniz ele geçirilse bile hesabınız korunur.
          </p>
          <form action={startTotpSetupAction}>
            <button type="submit" className={`${buttonBase} ${buttonVariants.primary}`}>Kurulumu başlat</button>
          </form>
        </>
      ) : null}

      {view.status === "setup" ? (
        <>
          <ol className="list-decimal space-y-1 pl-5 text-sm text-ink-200">
            <li>Doğrulama uygulamanızla aşağıdaki QR kodu okutun.</li>
            <li>Uygulamanın gösterdiği 6 haneli kodu girip doğrulayın.</li>
          </ol>
          <div className="flex flex-wrap items-start gap-4">
            <div
              className="size-44 shrink-0 rounded-xl bg-white p-2 [&>svg]:h-full [&>svg]:w-full"
              role="img"
              aria-label="İki aşamalı doğrulama kurulum QR kodu"
              // Sunucuda qrcode kütüphanesiyle üretilmiş SVG (kullanıcı girdisi içermez).
              dangerouslySetInnerHTML={{ __html: view.qrSvg }}
            />
            <div className="min-w-0 text-sm">
              <p className="text-ink-400">QR okutamıyorsanız anahtarı elle girin:</p>
              <p className="mt-1 select-all break-all rounded-lg bg-ink-800 px-2 py-1 font-mono text-white">{view.secret.replace(/(.{4})/g, "$1 ").trim()}</p>
              <p className="mt-1 text-xs text-ink-400">Tür: zamana dayalı (TOTP), 6 hane, 30 saniye.</p>
            </div>
          </div>
          <ActionForm action={confirmTotpSetupAction} controller={confirm} className="space-y-3" aria-label="2FA kurulum doğrulaması">
            <TextField name="code" label="Doğrulama kodu" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required className="max-w-48" />
            <SubmitButton>Doğrula ve etkinleştir</SubmitButton>
          </ActionForm>
          <form action={cancelTotpSetupAction}>
            <button type="submit" className="text-sm text-ink-400 underline-offset-2 hover:underline">Kurulumu iptal et</button>
          </form>
        </>
      ) : null}

      {view.status === "on" ? (
        <>
          <p className="text-sm text-ink-200">
            <span className="font-medium text-white">Etkin.</span> Kullanılmamış kurtarma kodu: <strong>{view.remaining}</strong>
            {view.remaining <= 2 ? <span className="text-red-300"> — kodlarınızı yenilemeniz önerilir.</span> : null}
          </p>
          <details className="rounded-xl border border-ink-700 p-4">
            <summary className="cursor-pointer text-sm font-medium text-ink-100">Kurtarma kodlarını yenile</summary>
            <ActionForm action={regenerateRecoveryCodesAction} controller={regen} resetOnSuccess className="mt-3 space-y-3" aria-label="Kurtarma kodlarını yenile">
              <TextField name="code" id="regen-code" label="Uygulamadaki güncel kod" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required className="max-w-48" />
              <SubmitButton variant="secondary">Yeni kodlar oluştur</SubmitButton>
            </ActionForm>
          </details>
          {view.canDisable ? (
            <details className="rounded-xl border border-ink-700 p-4">
              <summary className="cursor-pointer text-sm font-medium text-ink-100">İki aşamalı doğrulamayı kapat</summary>
              <ActionForm action={disableTotpAction} resetOnSuccess className="mt-3 space-y-3" aria-label="2FA kapatma">
                <TextField name="password" id="disable-pw" label="Şifre" type="password" autoComplete="current-password" required />
                <TextField name="code" id="disable-code" label="Doğrulama kodu veya kurtarma kodu" autoComplete="one-time-code" maxLength={40} required className="max-w-64" />
                <SubmitButton variant="danger" confirmMessage="İki aşamalı doğrulama kapatılsın mı? Hesabınız yalnızca şifreyle korunacak.">Kapat</SubmitButton>
              </ActionForm>
            </details>
          ) : (
            <p className="text-xs text-ink-400">Yönetici (OWNER) hesaplarında iki aşamalı doğrulama zorunludur.</p>
          )}
        </>
      ) : null}
    </div>
  );
}

function RecoveryCodes({ codes, onDone, doneHref }: { codes: string[]; onDone: () => void; doneHref?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-red-700 bg-red-900/20 p-4" role="alert">
      <p className="text-sm font-medium text-white">Kurtarma kodlarınız (yalnızca şimdi gösterilir)</p>
      <p className="mt-1 text-xs text-ink-200">
        Telefonunuza erişemezseniz bu kodlardan biriyle giriş yapabilirsiniz. Her kod bir kez kullanılır. Parola yöneticisine veya çevrimdışı güvenli bir yere kaydedin.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-4">
        {codes.map((c) => <li key={c} className="select-all rounded-lg bg-ink-950 px-2 py-1 text-center text-white">{c}</li>)}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={`${buttonBase} ${buttonVariants.secondary}`}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(codes.join("\n"));
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "Kopyalandı ✓" : "Kopyala"}
        </button>
        {doneHref ? (
          <a href={doneHref} className={`${buttonBase} ${buttonVariants.primary}`}>Kaydettim, panele geç</a>
        ) : (
          <button type="button" className={`${buttonBase} ${buttonVariants.secondary}`} onClick={onDone}>Kaydettim, gizle</button>
        )}
      </div>
    </div>
  );
}
