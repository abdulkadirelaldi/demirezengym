import { ActionForm, ConfirmButton, SubmitButton } from "@/components/panel/action-form";
import { CheckboxField, SelectField, TextField } from "@/components/panel/fields";
import { Badge, Card, PageHeader } from "@/components/panel/ui";
import { ADMIN_PASSWORD_MIN } from "@/lib/passwords";
import { formatDateTimeTR } from "@/lib/time";
import { createStaffAction, resetStaffPasswordAction, resetStaffTwoFactorAction, updateStaffAction } from "@/server/actions/panel/staff";
import { listStaff } from "@/server/queries/panel";

export const metadata = { title: "Personel" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const ROLE_OPTIONS = [{ value: "STAFF", label: "Personel (STAFF)" }, { value: "OWNER", label: "Yönetici (OWNER)" }];

export default async function StaffPage() {
  const { admin, users } = await listStaff();
  return (
    <>
      <PageHeader title="Personel" description="Personel: üyeler, adaylar, dersler ve içerik. Yönetici: ek olarak site ayarları, personel ve medya silme. Yöneticiler için 2FA zorunludur." />
      <div className="space-y-4">
        {users.map((u) => (
          <Card
            key={u.id}
            title={`${u.name}${u.id === admin.id ? " (siz)" : ""}`}
            actions={
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={u.role === "OWNER" ? "red" : "neutral"}>{u.role === "OWNER" ? "Yönetici" : "Personel"}</Badge>
                {!u.isActive ? <Badge tone="muted">Pasif</Badge> : null}
                {u.totpEnabledAt ? <Badge tone="white">2FA</Badge> : <Badge tone="redSoft">2FA yok</Badge>}
                {u.lockedUntil && u.lockedUntil > new Date() ? <Badge tone="redSoft">Kilitli</Badge> : null}
              </div>
            }
          >
            <p className="mb-3 text-sm text-ink-400">{u.email} · Son giriş: {u.lastLoginAt ? formatDateTimeTR(u.lastLoginAt) : "—"}</p>
            <details>
              <summary className="cursor-pointer text-sm text-red-300">Düzenle</summary>
              <div className="mt-3 grid gap-4 md:grid-cols-2">
                <ActionForm action={updateStaffAction} className="space-y-3" aria-label={`${u.name} düzenle`}>
                  <input type="hidden" name="id" value={u.id} />
                  <TextField id={`n-${u.id}`} name="name" label="Ad soyad" required maxLength={100} defaultValue={u.name} />
                  <SelectField id={`r-${u.id}`} name="role" label="Rol" defaultValue={u.role} options={ROLE_OPTIONS} />
                  <CheckboxField id={`a-${u.id}`} name="isActive" label="Hesap aktif" defaultChecked={u.isActive} />
                  <SubmitButton>Kaydet</SubmitButton>
                </ActionForm>
                <div className="space-y-4">
                  <ActionForm action={resetStaffPasswordAction} className="space-y-3" aria-label="Geçici şifre" resetOnSuccess>
                    <input type="hidden" name="id" value={u.id} />
                    <TextField id={`p-${u.id}`} name="password" label="Geçici şifre ata" type="password" autoComplete="new-password" minLength={ADMIN_PASSWORD_MIN} maxLength={128} required hint={`En az ${ADMIN_PASSWORD_MIN} karakter. Kilidi de açar.`} />
                    <SubmitButton variant="secondary">Şifreyi ata</SubmitButton>
                  </ActionForm>
                  {u.totpEnabledAt && u.id !== admin.id ? (
                    <form action={resetStaffTwoFactorAction}>
                      <input type="hidden" name="id" value={u.id} />
                      <ConfirmButton message="Bu kişinin iki aşamalı doğrulaması sıfırlansın mı? (Telefon kaybı vb.)">2FA sıfırla</ConfirmButton>
                    </form>
                  ) : null}
                </div>
              </div>
            </details>
          </Card>
        ))}
        <Card title="Yeni personel">
          <ActionForm action={createStaffAction} className="grid gap-4 md:grid-cols-2" aria-label="Yeni personel" resetOnSuccess>
            <TextField id="new-name" name="name" label="Ad soyad" required maxLength={100} />
            <TextField id="new-email" name="email" label="E-posta" type="email" required maxLength={254} />
            <SelectField id="new-role" name="role" label="Rol" defaultValue="STAFF" options={ROLE_OPTIONS} />
            <TextField id="new-pw" name="password" label="Geçici şifre" type="password" autoComplete="new-password" required minLength={ADMIN_PASSWORD_MIN} maxLength={128} />
            <div className="md:col-span-2"><SubmitButton>Hesap oluştur</SubmitButton></div>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
