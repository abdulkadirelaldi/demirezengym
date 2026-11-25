import { ActionForm, ConfirmButton, SubmitButton } from "@/components/panel/action-form";
import { CheckboxField, SelectField, TextAreaField, TextField } from "@/components/panel/fields";
import { CLASS_COLOR_LABELS } from "@/components/panel/labels";
import { Badge, ButtonLink, Card, PageHeader } from "@/components/panel/ui";
import { deleteClassTypeAction, saveClassTypeAction } from "@/server/actions/panel/classes";
import { getClassTypes } from "@/server/queries/panel";

export const metadata = { title: "Ders tipleri" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const COLOR_OPTIONS = [{ value: "", label: "Varsayılan" }, ...Object.entries(CLASS_COLOR_LABELS).map(([v, l]) => ({ value: v, label: l }))];

function TypeFields({ t, idp }: { t?: Awaited<ReturnType<typeof getClassTypes>>[number]; idp: string }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {t ? <input type="hidden" name="id" value={t.id} /> : null}
      <TextField id={`${idp}-name`} name="name" label="Ders adı" required maxLength={80} defaultValue={t?.name} />
      <TextField id={`${idp}-slug`} name="slug" label="Adres (slug)" maxLength={80} defaultValue={t?.slug} hint="Boş: addan üretilir" />
      <TextField id={`${idp}-dur`} name="durationMin" label="Süre (dk)" type="number" min={10} max={240} defaultValue={String(t?.durationMin ?? 50)} />
      <TextField id={`${idp}-cap`} name="capacity" label="Varsayılan kontenjan" type="number" min={1} max={200} defaultValue={String(t?.capacity ?? 10)} />
      <SelectField id={`${idp}-color`} name="color" label="Takvim rengi" defaultValue={t?.color ?? ""} options={COLOR_OPTIONS} />
      <TextField id={`${idp}-sort`} name="sortOrder" label="Sıra" type="number" min={0} max={9999} defaultValue={String(t?.sortOrder ?? 0)} />
      <TextAreaField id={`${idp}-desc`} name="description" label="Açıklama" rows={2} maxLength={1000} defaultValue={t?.description ?? ""} className="sm:col-span-2" />
      <CheckboxField id={`${idp}-active`} name="isActive" label="Aktif (programda ve rezervasyonda görünür)" defaultChecked={t?.isActive ?? true} />
    </div>
  );
}

export default async function ClassTypesPage() {
  const types = await getClassTypes();
  return (
    <>
      <PageHeader title="Ders tipleri" actions={<ButtonLink href="/panel/dersler" secondary>← Dersler</ButtonLink>} />
      <div className="space-y-4">
        {types.map((t) => (
          <Card key={t.id} title={t.name} actions={<div className="flex gap-2">{t.isActive ? <Badge tone="white">Aktif</Badge> : <Badge tone="muted">Pasif</Badge>}<Badge>{t._count.sessions} ders</Badge></div>}>
            <details>
              <summary className="cursor-pointer text-sm text-red-300">Düzenle</summary>
              <ActionForm action={saveClassTypeAction} className="mt-3 space-y-3" aria-label={`${t.name} düzenle`}>
                <TypeFields t={t} idp={t.id} />
                <SubmitButton>Kaydet</SubmitButton>
              </ActionForm>
              <form action={deleteClassTypeAction} className="mt-3">
                <input type="hidden" name="id" value={t.id} />
                <ConfirmButton size="sm" message="Ders tipi silinsin mi? Rezervasyonlu dersleri varsa silinmez, pasife alınır.">Sil / pasife al</ConfirmButton>
              </form>
            </details>
          </Card>
        ))}
        <Card title="Yeni ders tipi">
          <ActionForm action={saveClassTypeAction} className="space-y-3" aria-label="Yeni ders tipi" resetOnSuccess>
            <TypeFields idp="new" />
            <SubmitButton>Ekle</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
