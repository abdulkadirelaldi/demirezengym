import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { SelectField, TextField } from "@/components/panel/fields";
import { Badge, ButtonLink, Card, EmptyState, PageHeader, sp } from "@/components/panel/ui";
import { addDaysToKey, formatDateKeyTR, formatTimeTR, istanbulDateKey, todayKey } from "@/lib/time";
import { createSessionsAction } from "@/server/actions/panel/classes";
import { getWeekSessions } from "@/server/queries/panel";

export const metadata = { title: "Dersler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const DAY_NAMES = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];

export default async function ClassesPage({ searchParams }: PageProps<"/panel/dersler">) {
  const params = await searchParams;
  const { monday, sessions, classTypes, trainers } = await getWeekSessions(sp(params.hafta));
  const days = Array.from({ length: 7 }, (_, i) => addDaysToKey(monday, i));
  const today = todayKey();
  const activeTypes = classTypes.filter((t) => t.isActive);

  return (
    <>
      <PageHeader
        title="Dersler"
        description={`${formatDateKeyTR(monday)} – ${formatDateKeyTR(addDaysToKey(monday, 6))} haftası`}
        actions={
          <>
            <ButtonLink secondary href={`/panel/dersler?hafta=${addDaysToKey(monday, -7)}`}>← Önceki</ButtonLink>
            <ButtonLink secondary href="/panel/dersler">Bu hafta</ButtonLink>
            <ButtonLink secondary href={`/panel/dersler?hafta=${addDaysToKey(monday, 7)}`}>Sonraki →</ButtonLink>
            <ButtonLink href="/panel/dersler/tipler">Ders tipleri</ButtonLink>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr,22rem]">
        <div className="space-y-3">
          {days.map((d, i) => {
            const list = sessions.filter((s) => istanbulDateKey(s.startsAt) === d);
            return (
              <Card key={d} title={`${DAY_NAMES[i]} · ${formatDateKeyTR(d)}${d === today ? " (bugün)" : ""}`}>
                {list.length ? (
                  <ul className="divide-y divide-ink-700">
                    {list.map((s) => (
                      <li key={s.id}>
                        <Link href={`/panel/dersler/${s.id}`} className="flex items-center justify-between gap-3 py-2 hover:text-white">
                          <span className="min-w-0">
                            <span className="font-medium text-white">{formatTimeTR(s.startsAt)} {s.classType.name}</span>
                            <span className="block text-xs text-ink-400">{s.trainer?.name ?? "Eğitmen atanmadı"}{s.seriesId ? " · haftalık seri" : ""}</span>
                          </span>
                          {s.status === "CANCELLED" ? <Badge tone="muted">İptal</Badge> : <Badge tone={s._count.bookings >= s.capacity ? "red" : "neutral"}>{s._count.bookings}/{s.capacity}</Badge>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : <p className="text-sm text-ink-500">Ders yok.</p>}
              </Card>
            );
          })}
        </div>

        <Card title="Ders oluştur" className="h-fit xl:sticky xl:top-6">
          {activeTypes.length ? (
            <ActionForm action={createSessionsAction} className="space-y-3" aria-label="Ders oluştur">
              <SelectField name="classTypeId" label="Ders tipi" required options={activeTypes.map((t) => ({ value: t.id, label: `${t.name} (${t.durationMin} dk, ${t.capacity} kişi)` }))} />
              <SelectField name="trainerId" label="Eğitmen" options={[{ value: "", label: "Atanmadı" }, ...trainers.map((t) => ({ value: t.id, label: t.name }))]} />
              <div className="grid grid-cols-2 gap-3">
                <TextField name="date" label="Tarih" type="date" required defaultValue={monday > today ? monday : today} />
                <TextField name="time" label="Saat" type="time" required defaultValue="18:00" step={300} />
                <TextField name="durationMin" label="Süre (dk)" type="number" min={10} max={240} hint="Boş: ders tipi süresi" />
                <TextField name="capacity" label="Kontenjan" type="number" min={1} max={200} hint="Boş: ders tipi kontenjanı" />
              </div>
              <TextField name="repeatWeeks" label="Haftalık tekrar (hafta sayısı)" type="number" min={1} max={26} defaultValue="1" hint="ör. 8 → aynı gün ve saatte 8 hafta boyunca." />
              <SubmitButton className="w-full">Oluştur</SubmitButton>
            </ActionForm>
          ) : (
            <EmptyState>Önce bir <Link className="underline" href="/panel/dersler/tipler">ders tipi</Link> ekleyin.</EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}
