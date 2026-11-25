import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, buttonBase, buttonVariants, ConfirmButton, SubmitButton } from "@/components/panel/action-form";
import { inputClass, SelectField, TextField } from "@/components/panel/fields";
import { BOOKING_STATUS } from "@/components/panel/labels";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, isId, sp } from "@/components/panel/ui";
import { formatTrMobile } from "@/lib/phone";
import { formatDateTimeTR, formatTimeTR, istanbulDateKey } from "@/lib/time";
import {
  adminBookAction, adminCancelBookingAction, cancelSessionAction, restoreSessionAction, setAttendanceAction, updateSessionAction,
} from "@/server/actions/panel/classes";
import { getSessionDetail, searchMembersForBooking } from "@/server/queries/panel";

export const metadata = { title: "Ders" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function SessionPage({ params, searchParams }: PageProps<"/panel/dersler/[id]">) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const q = sp((await searchParams).uye)?.slice(0, 60) ?? "";
  const [data, found] = await Promise.all([getSessionDetail(id), q ? searchMembersForBooking(q) : Promise.resolve([])]);
  if (!data) notFound();
  const { session: s, trainers, seriesCount, isPast } = data;
  const active = s.bookings.filter((b) => b.status !== "CANCELLED");
  const cancelled = s.bookings.filter((b) => b.status === "CANCELLED");
  const taken = s.bookings.filter((b) => b.status === "BOOKED" || b.status === "ATTENDED").length;

  return (
    <>
      <PageHeader
        title={s.classType.name}
        description={<>{formatDateTimeTR(s.startsAt)} – {formatTimeTR(s.endsAt)} · {s.trainer?.name ?? "Eğitmen atanmadı"} · {s.status === "CANCELLED" ? <Badge tone="muted">İptal</Badge> : <Badge tone={taken >= s.capacity ? "red" : "neutral"}>{taken}/{s.capacity}</Badge>}</>}
        actions={<ButtonLink secondary href={`/panel/dersler?hafta=${istanbulDateKey(s.startsAt)}`}>← Hafta</ButtonLink>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card title={`Katılımcılar (${active.length})`} className="lg:col-span-2">
          {active.length ? (
            <ul className="divide-y divide-ink-700">
              {active.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/panel/uyeler/${b.member.id}`} className="font-medium text-white hover:underline">{b.member.firstName} {b.member.lastName}</Link>
                    <p className="text-xs text-ink-400">{formatTrMobile(b.member.phone)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</Badge>
                    <form action={setAttendanceAction} className="flex gap-1">
                      <input type="hidden" name="bookingId" value={b.id} />
                      {b.status !== "ATTENDED" ? <button name="status" value="ATTENDED" className={`${buttonBase} ${buttonVariants.secondary} min-h-8 px-3 py-1 text-xs`}>Geldi</button> : null}
                      {b.status !== "NO_SHOW" ? <button name="status" value="NO_SHOW" className={`${buttonBase} ${buttonVariants.ghost} min-h-8 px-3 py-1 text-xs`}>Gelmedi</button> : null}
                      {b.status !== "BOOKED" ? <button name="status" value="BOOKED" className={`${buttonBase} ${buttonVariants.ghost} min-h-8 px-3 py-1 text-xs`}>Geri al</button> : null}
                    </form>
                    {b.status === "BOOKED" && !isPast ? (
                      <form action={adminCancelBookingAction}>
                        <input type="hidden" name="bookingId" value={b.id} />
                        <ConfirmButton size="sm" variant="ghost" message="Rezervasyon iptal edilsin mi?">İptal</ConfirmButton>
                      </form>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState>Henüz rezervasyon yok.</EmptyState>}
          {cancelled.length ? <p className="mt-3 text-xs text-ink-400">İptal eden: {cancelled.map((b) => `${b.member.firstName} ${b.member.lastName}`).join(", ")}</p> : null}

          {s.status === "SCHEDULED" ? (
            <div className="mt-5 border-t border-ink-700 pt-4">
              <h3 className="mb-2 text-sm font-semibold text-white">Üye adına rezervasyon</h3>
              <form className="flex flex-wrap gap-2" action={`/panel/dersler/${s.id}`}>
                <input name="uye" defaultValue={q} placeholder="Ad veya telefon (en az 2 karakter)" className={`${inputClass} max-w-xs`} aria-label="Üye ara" />
                <button type="submit" className={`${buttonBase} ${buttonVariants.secondary}`}>Ara</button>
              </form>
              {q ? (
                found.length ? (
                  <ul className="mt-3 space-y-2">
                    {found.map((m) => (
                      <li key={m.id}>
                        <ActionForm action={adminBookAction} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink-700 p-2" aria-label="Rezervasyon ekle">
                          <input type="hidden" name="sessionId" value={s.id} />
                          <input type="hidden" name="memberId" value={m.id} />
                          <span className="text-sm text-white">{m.firstName} {m.lastName} <span className="text-ink-400">{formatTrMobile(m.phone)}</span></span>
                          <SubmitButton size="sm">Ekle</SubmitButton>
                        </ActionForm>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-sm text-ink-400">Üye bulunamadı.</p>
              ) : null}
            </div>
          ) : null}
        </Card>

        <div className="space-y-6">
          {s.status === "SCHEDULED" ? (
            <Card title="Düzenle">
              <ActionForm action={updateSessionAction} className="space-y-3" aria-label="Dersi düzenle">
                <input type="hidden" name="id" value={s.id} />
                <TextField name="capacity" label="Kontenjan" type="number" min={1} max={200} defaultValue={String(s.capacity)} />
                <SelectField name="trainerId" label="Eğitmen" defaultValue={s.trainer?.id ?? ""} options={[{ value: "", label: "Atanmadı" }, ...trainers.map((t) => ({ value: t.id, label: t.name }))]} />
                <SubmitButton>Kaydet</SubmitButton>
              </ActionForm>
            </Card>
          ) : null}
          <Card title={s.status === "CANCELLED" ? "İptal edildi" : "İptal"}>
            {s.status === "SCHEDULED" ? (
              <form action={cancelSessionAction} className="space-y-2">
                <input type="hidden" name="id" value={s.id} />
                <p className="text-sm text-ink-200">İptal edilince rezervasyonlar da iptal olur. Üyeleri ayrıca bilgilendirin.</p>
                <div className="flex flex-wrap gap-2">
                  <ConfirmButton message="Bu ders iptal edilsin mi?">Bu dersi iptal et</ConfirmButton>
                  {s.seriesId && seriesCount > 1 ? (
                    <ConfirmButton name="scope" value="series" message={`Bu ve sonraki ${seriesCount} seri dersi iptal edilsin mi?`}>Seriyi iptal et ({seriesCount})</ConfirmButton>
                  ) : null}
                </div>
              </form>
            ) : !isPast ? (
              <form action={restoreSessionAction}>
                <input type="hidden" name="id" value={s.id} />
                <button type="submit" className={`${buttonBase} ${buttonVariants.secondary}`}>Dersi yeniden aç</button>
              </form>
            ) : <p className="text-sm text-ink-400">Geçmiş ders.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
