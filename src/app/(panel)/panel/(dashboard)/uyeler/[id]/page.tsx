import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, buttonBase, buttonVariants, ConfirmButton, SubmitButton } from "@/components/panel/action-form";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/panel/fields";
import { InviteBox } from "@/components/panel/invite-box";
import { BOOKING_STATUS, GENDER, LEAD_SOURCE, MEMBER_STATUS, MEMBERSHIP_STATUS, REWARD_STATUS } from "@/components/panel/labels";
import { MembershipFields } from "@/components/panel/member-forms";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, isId } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { formatTrMobile } from "@/lib/phone";
import { dbDateToKey, formatDateKeyTR, formatDateTimeTR, formatKurus, todayKey } from "@/lib/time";
import {
  addAdminProgressAction, addMembershipAction, deleteMemberAction, deleteMembershipAction, deleteProgressAdminAction,
  extendMembershipAction, freezeMembershipAction, unfreezeMembershipAction, updateMemberAction,
} from "@/server/actions/panel/members";
import { getMemberDetail, getPlanOptions, getTrainerOptions } from "@/server/queries/panel";

export const metadata = { title: "Üye" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const num = (d: { toNumber(): number } | null) => (d === null ? null : d.toNumber());
const fmt = (n: number | null, unit: string) => (n === null ? "—" : `${n.toLocaleString("tr-TR")} ${unit}`);

export default async function MemberPage({ params }: PageProps<"/panel/uyeler/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (!isId(id)) notFound();
  const [data, trainers, plans] = await Promise.all([getMemberDetail(id), getTrainerOptions(), getPlanOptions()]);
  if (!data) notFound();
  const { member: m, memberships } = data;
  const st = MEMBER_STATUS[m.status];
  const pendingInvite = m.tokens.find((t) => t.purpose === "INVITE");
  const progress = m.progressEntries;
  const first = progress.at(-1);
  const last = progress[0];
  const weightDiff = first && last && first.id !== last.id && first.weightKg && last.weightKg ? last.weightKg.toNumber() - first.weightKg.toNumber() : null;

  return (
    <>
      <PageHeader
        title={`${m.firstName} ${m.lastName}`}
        description={<><a href={`tel:${m.phone}`} className="text-red-300 hover:underline">{formatTrMobile(m.phone)}</a> · Davet kodu <span className="font-mono text-white">{m.referralCode}</span> · <Badge tone={st.tone}>{st.label}</Badge></>}
        actions={<ButtonLink href="/panel/uyeler" secondary>← Üyeler</ButtonLink>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Üyelikler">
            {memberships.length ? (
              <ul className="space-y-3">
                {memberships.map((ms) => (
                  <li key={ms.id} className="rounded-xl border border-ink-700 bg-ink-950 p-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-medium text-white">{ms.planName}</p>
                        <p className="text-xs text-ink-400">
                          {formatDateKeyTR(ms.startsOn)} – {formatDateKeyTR(ms.endsOn)}
                          {ms.priceKurus !== null ? ` · ${formatKurus(ms.priceKurus)}` : ""}
                          {ms.frozenDays ? ` · toplam ${ms.frozenDays} gün donduruldu` : ""}
                        </p>
                        {ms.frozenNow && ms.frozenUntil ? <p className="text-xs text-ink-200">Dondurma: {formatDateKeyTR(ms.frozenUntil)} tarihine kadar</p> : null}
                        {ms.note ? <p className="mt-1 text-xs text-ink-300">{ms.note}</p> : null}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge tone={MEMBERSHIP_STATUS[ms.status].tone}>{MEMBERSHIP_STATUS[ms.status].label}</Badge>
                        {ms.status !== "EXPIRED" ? <span className="text-xs text-ink-400">{ms.daysLeft} gün</span> : null}
                      </div>
                    </div>
                    <details className="mt-2">
                      <summary className="cursor-pointer text-xs text-red-300">Uzat / dondur / sil</summary>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        <ActionForm action={extendMembershipAction} className="flex items-end gap-2" aria-label="Uzat">
                          <input type="hidden" name="membershipId" value={ms.id} />
                          <TextField id={`ext-${ms.id}`} name="days" label="Uzat (gün)" type="number" min={1} max={730} defaultValue="30" className="w-28" />
                          <SubmitButton variant="secondary" size="sm">Uzat</SubmitButton>
                        </ActionForm>
                        {ms.status !== "EXPIRED" ? (
                          ms.frozenNow ? (
                            <form action={unfreezeMembershipAction} className="flex items-end">
                              <input type="hidden" name="membershipId" value={ms.id} />
                              <button type="submit" className={`${buttonBase} ${buttonVariants.secondary} min-h-8 px-3 py-1 text-xs`}>Dondurmayı bitir</button>
                            </form>
                          ) : (
                            <ActionForm action={freezeMembershipAction} className="flex items-end gap-2" aria-label="Dondur">
                              <input type="hidden" name="membershipId" value={ms.id} />
                              <TextField id={`frz-${ms.id}`} name="days" label="Dondur (gün)" type="number" min={1} max={180} defaultValue="7" className="w-28" />
                              <SubmitButton variant="secondary" size="sm">Dondur</SubmitButton>
                            </ActionForm>
                          )
                        ) : null}
                        <form action={deleteMembershipAction}>
                          <input type="hidden" name="membershipId" value={ms.id} />
                          <ConfirmButton size="sm" message="Bu üyelik kaydı silinsin mi?">Üyeliği sil</ConfirmButton>
                        </form>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>Henüz üyelik yok.</EmptyState>}
            <details className="mt-4 rounded-xl border border-ink-700 p-3">
              <summary className="cursor-pointer text-sm font-medium text-white">+ Üyelik ekle</summary>
              <ActionForm action={addMembershipAction} className="mt-3 space-y-4" aria-label="Üyelik ekle" resetOnSuccess>
                <input type="hidden" name="memberId" value={m.id} />
                <MembershipFields plans={plans} today={todayKey()} prefix="add-" />
                <SubmitButton>Üyeliği ekle</SubmitButton>
              </ActionForm>
            </details>
          </Card>

          <Card title="İlerleme">
            {progress.length ? (
              <>
                {weightDiff !== null ? (
                  <p className="mb-3 text-sm text-ink-200">İlk kayda göre kilo farkı: <strong className="text-white">{weightDiff > 0 ? "+" : ""}{weightDiff.toLocaleString("tr-TR", { maximumFractionDigits: 1 })} kg</strong></p>
                ) : null}
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs uppercase text-ink-400"><tr><th className="py-2 pr-3">Tarih</th><th className="pr-3">Kilo</th><th className="pr-3">Yağ</th><th className="pr-3">Bel</th><th className="pr-3">Kalça</th><th className="pr-3">Foto</th><th className="pr-3">Giren</th><th /></tr></thead>
                    <tbody className="divide-y divide-ink-700">
                      {progress.map((e) => (
                        <tr key={e.id}>
                          <td className="py-2 pr-3 text-white">{formatDateKeyTR(dbDateToKey(e.recordedOn))}</td>
                          <td className="pr-3">{fmt(num(e.weightKg), "kg")}</td>
                          <td className="pr-3">{fmt(num(e.bodyFatPct), "%")}</td>
                          <td className="pr-3">{fmt(num(e.waistCm), "cm")}</td>
                          <td className="pr-3">{fmt(num(e.hipCm), "cm")}</td>
                          <td className="pr-3">{e.photoId ? <a href={`/uye/foto/${e.photoId}`} target="_blank" rel="noopener noreferrer" className="text-red-300 hover:underline">Gör</a> : "—"}</td>
                          <td className="pr-3 text-ink-400">{e.createdByAdmin ? "Personel" : "Üye"}</td>
                          <td className="text-right">
                            <form action={deleteProgressAdminAction}>
                              <input type="hidden" name="entryId" value={e.id} />
                              <ConfirmButton size="sm" variant="ghost" message="Bu ölçüm kaydı (ve varsa fotoğrafı) silinsin mi?">Sil</ConfirmButton>
                            </form>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : <EmptyState>Ölçüm kaydı yok.</EmptyState>}
            <details className="mt-4 rounded-xl border border-ink-700 p-3">
              <summary className="cursor-pointer text-sm font-medium text-white">+ Ölçüm ekle</summary>
              <ActionForm action={addAdminProgressAction} className="mt-3 space-y-3" aria-label="Ölçüm ekle" resetOnSuccess>
                <input type="hidden" name="memberId" value={m.id} />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <TextField id="pg-date" name="recordedOn" label="Tarih" type="date" defaultValue={todayKey()} required className="col-span-2" />
                  <TextField id="pg-w" name="weightKg" label="Kilo (kg)" inputMode="decimal" />
                  <TextField id="pg-f" name="bodyFatPct" label="Yağ (%)" inputMode="decimal" />
                  <TextField id="pg-m" name="muscleKg" label="Kas (kg)" inputMode="decimal" />
                  <TextField id="pg-c" name="chestCm" label="Göğüs (cm)" inputMode="decimal" />
                  <TextField id="pg-wa" name="waistCm" label="Bel (cm)" inputMode="decimal" />
                  <TextField id="pg-h" name="hipCm" label="Kalça (cm)" inputMode="decimal" />
                  <TextField id="pg-a" name="armCm" label="Kol (cm)" inputMode="decimal" />
                  <TextField id="pg-t" name="thighCm" label="Bacak (cm)" inputMode="decimal" />
                </div>
                <TextField id="pg-note" name="note" label="Not" maxLength={500} />
                <SubmitButton>Kaydet</SubmitButton>
              </ActionForm>
            </details>
          </Card>

          <Card title="Rezervasyonlar (son 40)">
            {m.bookings.length ? (
              <ul className="divide-y divide-ink-700 text-sm">
                {m.bookings.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-2 py-2">
                    <Link href={`/panel/dersler/${b.sessionId}`} className="text-white hover:underline">{b.session.classType.name} · {formatDateTimeTR(b.session.startsAt)}</Link>
                    <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>
                  </li>
                ))}
              </ul>
            ) : <EmptyState>Rezervasyon yok.</EmptyState>}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Portal erişimi">
            <p className="mb-3 text-sm text-ink-200">
              {m.status === "INVITED"
                ? pendingInvite
                  ? `Davet gönderildi; üye henüz şifre belirlemedi (link ${formatDateTimeTR(pendingInvite.expiresAt)} tarihine kadar geçerli).`
                  : "Üye henüz şifre belirlemedi. Yeni davet linki üretin."
                : m.lastLoginAt ? `Son giriş: ${formatDateTimeTR(m.lastLoginAt)}` : "Henüz giriş yapmadı."}
            </p>
            {m.status !== "DISABLED" ? (
              <InviteBox memberId={m.id} hasEmail={Boolean(m.email)} label={m.status === "INVITED" ? "Davet linki üret" : "Şifre belirleme linki üret"} />
            ) : <p className="text-sm text-ink-400">Hesap kapalı.</p>}
          </Card>

          <Card title="Bilgiler">
            <ActionForm action={updateMemberAction} className="space-y-3" aria-label="Üye bilgileri">
              <input type="hidden" name="id" value={m.id} />
              <TextField name="firstName" label="Ad" required maxLength={60} defaultValue={m.firstName} />
              <TextField name="lastName" label="Soyad" required maxLength={60} defaultValue={m.lastName} />
              <TextField name="phone" label="Cep telefonu" required maxLength={25} defaultValue={formatTrMobile(m.phone)} />
              <TextField name="email" label="E-posta" type="email" maxLength={254} defaultValue={m.email ?? ""} />
              <TextField name="birthDate" label="Doğum tarihi" type="date" defaultValue={m.birthDate ? dbDateToKey(m.birthDate) : ""} />
              <SelectField name="gender" label="Cinsiyet" defaultValue={m.gender ?? ""} options={[{ value: "", label: "Belirtilmedi" }, ...Object.entries(GENDER).map(([v, l]) => ({ value: v, label: l }))]} />
              <SelectField name="trainerId" label="Eğitmen" defaultValue={m.trainer?.id ?? ""} options={[{ value: "", label: "Atanmadı" }, ...trainers.map((t) => ({ value: t.id, label: t.name }))]} />
              <TextAreaField name="notes" label="İç not" rows={3} maxLength={2000} defaultValue={m.notes ?? ""} hint="Üyeye gösterilmez. Sağlık detayı yazmayın." />
              <CheckboxField name="disabled" label="Hesabı kapat (giriş ve rezervasyon engellenir)" defaultChecked={m.status === "DISABLED"} />
              <SubmitButton>Kaydet</SubmitButton>
            </ActionForm>
            {m.goals ? <p className="mt-4 text-xs text-ink-400">Üyenin hedef notu: <span className="text-ink-100">{m.goals}</span></p> : null}
          </Card>

          <Card title="Arkadaşını getir">
            {m.referredBy ? <p className="mb-2 text-sm text-ink-200">Davet eden: <Link className="text-red-300 hover:underline" href={`/panel/uyeler/${m.referredBy.id}`}>{m.referredBy.firstName} {m.referredBy.lastName}</Link></p> : null}
            {m.sourceLead ? <p className="mb-2 text-sm text-ink-200">Kaynak: <Link className="text-red-300 hover:underline" href={`/panel/adaylar/${m.sourceLead.id}`}>{LEAD_SOURCE[m.sourceLead.source]}</Link></p> : null}
            {m.referralRewards.length ? (
              <ul className="space-y-1 text-sm">
                {m.referralRewards.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-2">
                    <Link href={`/panel/adaylar/${r.lead.id}`} className="truncate text-ink-100 hover:underline">{r.lead.fullName}</Link>
                    <Badge tone={REWARD_STATUS[r.status].tone}>{REWARD_STATUS[r.status].label}</Badge>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-ink-400">Bu üyenin davetiyle gelen aday yok.</p>}
          </Card>

          {admin.role === "OWNER" ? (
            <Card title="Tehlikeli bölge">
              <form action={deleteMemberAction} className="space-y-3">
                <input type="hidden" name="id" value={m.id} />
                <p className="text-sm text-ink-200">Üye, üyelikleri, ölçümleri, özel fotoğrafları (diskten de) ve rezervasyonları KALICI olarak silinir (KVKK).</p>
                <ConfirmButton message={`${m.firstName} ${m.lastName} ve tüm verileri kalıcı olarak silinsin mi? Bu işlem geri alınamaz.`}>Üyeyi kalıcı sil</ConfirmButton>
              </form>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
