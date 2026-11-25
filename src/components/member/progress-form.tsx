"use client";

import { useActionState, useEffect, useRef } from "react";
import { addProgressEntry } from "@/server/actions/member";
import type { ActionState } from "@/server/queries/types";
import { Button, Spinner } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/alert";
import { CameraIcon, PlusIcon } from "@/components/ui/icons";
import { METRICS } from "./metrics";

export function ProgressForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(addProgressEntry, null);
  const dateRef = useRef<HTMLInputElement>(null);
  const fe = state?.ok ? undefined : state?.fieldErrors;

  // Tarih alanı: bugün (İstanbul) varsayılan ve üst sınır — prerender'da "şimdi" kullanılmaz
  useEffect(() => {
    const el = dateRef.current;
    if (!el) return;
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    el.max = today;
    if (!el.value) el.value = today;
  }, [state]);

  return (
    <form action={action} className="space-y-5 rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8">
      <h2 className="font-display text-3xl">Yeni ölçüm ekle</h2>
      {state ? <FormAlert ok={state.ok} message={state.message ?? (state.ok ? "Kaydedildi." : "Lütfen işaretli alanları kontrol et.")} /> : null}
      <Input ref={dateRef} label="Tarih" name="recordedOn" type="date" errors={fe?.recordedOn} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {METRICS.map((m) => (
          <Input key={m.key} label={`${m.label} (${m.unit})`} name={m.key} type="number" inputMode="decimal" step="0.1" min="0" max="500" optional errors={fe?.[m.key]} />
        ))}
      </div>
      {fe?._form ? <FormAlert ok={false} message={fe._form.join(" ")} /> : null}
      <Textarea label="Not" name="note" optional rows={2} maxLength={500} errors={fe?.note} placeholder="Nasıl hissediyorsun? (sağlık detayı yazma)" />
      <div>
        <label htmlFor="progress-photo" className="mb-1.5 flex items-center gap-2 text-sm font-medium">
          <CameraIcon size={16} /> Fotoğraf <span className="text-xs font-normal text-ink-400">(isteğe bağlı · JPG/PNG/WebP/HEIC · en fazla 8 MB)</span>
        </label>
        <input
          id="progress-photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          aria-describedby={fe?.photo ? "progress-photo-error" : "progress-photo-hint"}
          className="block w-full text-sm text-ink-200 file:mr-4 file:h-10 file:rounded-full file:border-0 file:bg-white file:px-4 file:font-semibold file:text-ink-950 hover:file:bg-ink-100"
        />
        <p id="progress-photo-hint" className="mt-1.5 text-xs text-ink-400">Fotoğrafların yalnızca sana ve eğitmenine görünür; konum bilgisi silinir.</p>
        {fe?.photo ? (
          <p id="progress-photo-error" className="mt-1.5 text-sm text-red-300">
            {fe.photo.join(" ")}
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
