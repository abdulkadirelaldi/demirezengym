"use client";

// İlerleme kaydı formu. Fotoğraf istemcide de denetlenir (boyut ≤ 8 MB, JPEG/PNG/WebP): Next'in 9 MB action gövde
// sınırına takılıp portalın hata ekranına düşmesin diye (BUG-04 / A-09). Sunucu yine sihirli baytlarla doğrular.
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";
import { addProgressEntry } from "@/server/actions/member";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";
import { CameraIcon, PlusIcon } from "@/components/ui/icons";
import { useFormValues } from "@/components/site/forms/shared";
import { METRICS } from "./metrics";

const MAX_PHOTO = 8 * 1024 * 1024;
// HEIC kabul listesinde yok: iOS, accept'te HEIC olmadığında fotoğrafı otomatik JPEG'e çevirir.
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const SIZE_MSG = "Fotoğraf en fazla 8 MB olabilir.";
const TYPE_MSG = "Yalnızca JPG, PNG veya WebP fotoğraf yükleyebilirsin.";

function checkPhoto(file: File | null): string | null {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_PHOTO) return SIZE_MSG;
  if (file.type && !ACCEPT.includes(file.type)) return TYPE_MSG;
  return null;
}

async function submit(prev: ActionState, formData: FormData): Promise<ActionState> {
  const photo = formData.get("photo");
  const err = checkPhoto(photo instanceof File ? photo : null);
  if (err) return { ok: false, message: "Lütfen fotoğrafı kontrol et.", fieldErrors: { photo: [err] } };
  const hasPhoto = photo instanceof File && photo.size > 0;
  if (photo instanceof File && !hasPhoto) formData.delete("photo");
  try {
    return await addProgressEntry(prev, formData);
  } catch {
    // Gövde sınırı (413), ağ kesintisi vb. — portal hata ekranına düşmeden satır içi göster
    return { ok: false, message: "Kayıt gönderilemedi. Fotoğraf çok büyük olabilir ya da bağlantı kesildi; tekrar dene.", fieldErrors: hasPhoto ? { photo: [SIZE_MSG] } : undefined };
  }
}

export function ProgressForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(submit, null);
  const { values, onSubmit } = useFormValues();
  const [photoError, setPhotoError] = useState<string | null>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const fe = state?.ok ? undefined : state?.fieldErrors;
  const photoMsg = photoError ?? fe?.photo?.join(" ") ?? null;
  // Başarıda değerler temizlenir; hatada korunur
  const v = state?.ok ? {} : values;

  // Tarih alanı: bugün (İstanbul) varsayılan ve üst sınır — prerender'da "şimdi" kullanılmaz
  useEffect(() => {
    const el = dateRef.current;
    if (!el) return;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    el.max = today;
    if (!el.value) el.value = today;
  }, [state]);

  const onPhoto = (e: ChangeEvent<HTMLInputElement>) => setPhotoError(checkPhoto(e.currentTarget.files?.[0] ?? null));

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (photoError) {
          e.preventDefault();
          document.getElementById("progress-photo")?.focus();
          return;
        }
        onSubmit(e);
      }}
      className="space-y-5 rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8"
    >
      <h2 className="font-display text-3xl">Yeni ölçüm ekle</h2>
      {state ? <FormAlert ok={state.ok} message={state.message ?? (state.ok ? "Kaydedildi." : "Lütfen işaretli alanları kontrol et.")} /> : null}
      <Input ref={dateRef} label="Tarih" name="recordedOn" type="date" defaultValue={v.recordedOn} errors={fe?.recordedOn} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {METRICS.map((m) => (
          <Input key={m.key} label={`${m.label} (${m.unit})`} name={m.key} type="number" inputMode="decimal" step="0.1" min="0" max="500" optional defaultValue={v[m.key]} errors={fe?.[m.key]} />
        ))}
      </div>
      {fe?._form ? <FormAlert ok={false} message={fe._form.join(" ")} /> : null}
      <Textarea label="Not" name="note" optional rows={2} maxLength={500} defaultValue={v.note} errors={fe?.note} placeholder="Nasıl hissediyorsun? (sağlık detayı yazma)" />
      <div>
        <label htmlFor="progress-photo" className="mb-1.5 flex items-center gap-2 text-sm font-medium">
          <CameraIcon size={16} /> Fotoğraf <span className="text-xs font-normal text-ink-400">(isteğe bağlı · JPG/PNG/WebP · en fazla 8 MB)</span>
        </label>
        <input
          id="progress-photo"
          name="photo"
          type="file"
          accept={ACCEPT.join(",")}
          onChange={onPhoto}
          aria-invalid={photoMsg ? true : undefined}
          aria-describedby={photoMsg ? "progress-photo-hint progress-photo-error" : "progress-photo-hint"}
          className="block w-full text-sm text-ink-200 file:mr-4 file:h-10 file:rounded-full file:border-0 file:bg-white file:px-4 file:font-semibold file:text-ink-950 hover:file:bg-ink-100"
        />
        <p id="progress-photo-hint" className="mt-1.5 text-xs text-ink-400">Fotoğrafların yalnızca sana ve eğitmenine görünür; konum bilgisi silinir.</p>
        {photoMsg ? (
          <p id="progress-photo-error" role="alert" className="mt-1.5 text-sm text-red-300">
            {photoMsg}
          </p>
        ) : null}
      </div>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? <Spinner /> : <PlusIcon size={18} />}
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </Button>
    </form>
  );
}
