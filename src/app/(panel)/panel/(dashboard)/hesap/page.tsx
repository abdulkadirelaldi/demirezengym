import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { TextField } from "@/components/panel/fields";
import { TwoFactorSection } from "@/components/panel/two-factor-section";
import { Badge, Card, PageHeader } from "@/components/panel/ui";
import { buttonBase, buttonVariants } from "@/components/panel/action-form";
import { requireAdmin } from "@/lib/auth";
import { ADMIN_PASSWORD_MIN } from "@/lib/passwords";
import { formatDateTimeTR } from "@/lib/time";
import { changeAdminPasswordAction, endOtherAdminSessionsAction } from "@/server/actions/panel/account";
import { adminLogoutAction } from "@/server/actions/panel/auth";
import { getAccountData, getTwoFactorView } from "@/server/queries/panel";

export const metadata = { title: "Hesabım" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function AccountPage() {
  await requireAdmin();
  const [{ user, sessions, currentSessionId }, twoFactor] = await Promise.all([getAccountData(), getTwoFactorView()]);
  return (
    <>
      <PageHeader title="Hesabım" description={`${user.name} · ${user.email} · ${user.role === "OWNER" ? "Yönetici" : "Personel"}`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Şifre değiştir">
          <ActionForm action={changeAdminPasswordAction} resetOnSuccess className="space-y-4" aria-label="Şifre değiştirme">
            <TextField name="currentPassword" label="Mevcut şifre" type="password" autoComplete="current-password" required />
            <TextField name="newPassword" label="Yeni şifre" type="password" autoComplete="new-password" required minLength={ADMIN_PASSWORD_MIN} maxLength={128} hint={`En az ${ADMIN_PASSWORD_MIN} karakter. Uzun bir parola cümlesi önerilir.`} />
            <TextField name="confirmPassword" label="Yeni şifre (tekrar)" type="password" autoComplete="new-password" required />
            <p className="text-xs text-ink-400">Şifre değiştiğinde bu cihaz dışındaki tüm oturumlar sonlandırılır.</p>
            <SubmitButton>Şifreyi değiştir</SubmitButton>
          </ActionForm>
        </Card>
        <Card title="Açık oturumlar">
          <ul className="divide-y divide-ink-700 text-sm">
            {sessions.map((s) => (
              <li key={s.id} className="py-2">
                <p className="flex flex-wrap items-center gap-2 text-white">
                  <span className="truncate">{s.userAgent ? s.userAgent.slice(0, 80) : "Bilinmeyen cihaz"}</span>
                  {s.id === currentSessionId ? <Badge tone="white">Bu cihaz</Badge> : null}
                </p>
                <p className="text-xs text-ink-400">Son etkinlik: {formatDateTimeTR(s.lastSeenAt)}</p>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            {sessions.length > 1 ? (
              <form action={endOtherAdminSessionsAction}>
                <button type="submit" className={`${buttonBase} ${buttonVariants.secondary}`}>Diğer oturumları sonlandır</button>
              </form>
            ) : null}
            <form action={adminLogoutAction}>
              <button type="submit" className={`${buttonBase} ${buttonVariants.primary}`}>Çıkış yap</button>
            </form>
          </div>
          {user.lastLoginAt ? <p className="mt-3 text-xs text-ink-400">Son giriş: {formatDateTimeTR(user.lastLoginAt)}</p> : null}
        </Card>
        <Card title="İki aşamalı doğrulama (2FA)" className="lg:col-span-2">
          <TwoFactorSection view={twoFactor} />
        </Card>
      </div>
    </>
  );
}
