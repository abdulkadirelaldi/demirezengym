"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { MediaRef } from "@/server/queries/types";
import { buttonBase, buttonVariants } from "./action-form";
import { inputClass } from "./fields";

export type PickedMedia = MediaRef & { originalName?: string; createdAt?: string };

const ACCEPT = {
  IMAGE: "image/jpeg,image/png,image/webp",
  VIDEO: "video/mp4,video/webm",
  ALL: "image/jpeg,image/png,image/webp,video/mp4,video/webm",
} as const;

/** XHR ile yükleme (fetch yükleme ilerlemesi vermez). Ham dosya gövdesi → /panel/api/media */
export function uploadMedia(file: File, alt: string, onProgress: (pct: number) => void): Promise<PickedMedia> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const qs = new URLSearchParams({ name: file.name.slice(0, 120), alt: alt.slice(0, 200) });
    xhr.open("POST", `/panel/api/media?${qs.toString()}`);
    xhr.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      let body: { ok?: boolean; message?: string; media?: PickedMedia } = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        /* yok say */
      }
      if (xhr.status >= 200 && xhr.status < 300 && body.ok && body.media) resolve(body.media);
      else reject(new Error(body.message ?? (xhr.status === 413 ? "Dosya çok büyük." : "Yükleme başarısız oldu.")));
    };
    xhr.onerror = () => reject(new Error("Bağlantı hatası. Lütfen tekrar deneyin."));
    xhr.send(file);
  });
}

/** Yükleme alanı: dosya seç + alt metin + ilerleme çubuğu */
export function MediaUploader({ kind = "ALL", onUploaded }: { kind?: "IMAGE" | "VIDEO" | "ALL"; onUploaded: (m: PickedMedia) => void }) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function start() {
    const files = Array.from(fileRef.current?.files ?? []);
    if (!files.length) {
      setError("Önce bir dosya seçin.");
      return;
    }
    setError(null);
    for (const [i, file] of files.entries()) {
      setStatus(files.length > 1 ? `${i + 1}/${files.length}: ${file.name}` : file.name);
      setProgress(0);
      try {
        const m = await uploadMedia(file, alt, setProgress);
        onUploaded(m);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
        break;
      }
    }
    setProgress(null);
    setStatus(null);
    setAlt("");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="space-y-3 rounded-xl border border-dashed border-ink-700 p-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-file`} className="mb-1 block text-sm font-medium text-ink-200">Dosya</label>
          <input
            ref={fileRef}
            id={`${id}-file`}
            type="file"
            multiple
            accept={ACCEPT[kind]}
            className="block w-full text-sm text-ink-200 file:mr-3 file:rounded-full file:border-0 file:bg-ink-800 file:px-4 file:py-2 file:text-white hover:file:bg-ink-700"
          />
          <p className="mt-1 text-xs text-ink-400">Görsel: JPEG/PNG/WebP, en fazla 10 MB (otomatik WebP&apos;ye çevrilir, konum bilgisi silinir). Video: MP4/WebM, en fazla 100 MB.</p>
        </div>
        <div>
          <label htmlFor={`${id}-alt`} className="mb-1 block text-sm font-medium text-ink-200">Alt metin (görseli tarif edin)</label>
          <input id={`${id}-alt`} value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={200} className={inputClass} placeholder="ör. Salonda serbest ağırlık alanı" />
        </div>
      </div>
      {progress !== null ? (
        <div>
          <div className="mb-1 flex justify-between text-xs text-ink-400"><span className="truncate">{status}</span><span>%{progress}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Yükleme ilerlemesi">
            <div className="h-full bg-red-600 transition-[width]" style={{ width: `${progress}%` }} />
          </div>
          {progress === 100 ? <p className="mt-1 text-xs text-ink-400">İşleniyor…</p> : null}
        </div>
      ) : null}
      {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
      <button type="button" onClick={start} disabled={progress !== null} className={`${buttonBase} ${buttonVariants.primary}`}>
        Yükle
      </button>
    </div>
  );
}

export function MediaThumb({ m, className = "" }: { m: PickedMedia; className?: string }) {
  if (m.kind === "VIDEO") {
    return m.posterUrl ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={m.posterUrl} alt="" className={`object-cover ${className}`} />
    ) : (
      <div className={`flex items-center justify-center bg-ink-800 text-xs text-ink-400 ${className}`}>🎬 Video</div>
    );
  }
  const src = m.srcSet[0]?.url ?? m.url;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={m.alt} className={`object-cover ${className}`} loading="lazy" />;
}

/** Medya seçici diyaloğu (yerel <dialog>): kütüphaneden seç veya yükle. */
export function MediaPickerDialog({
  open, onClose, onSelect, kind,
}: { open: boolean; onClose: () => void; onSelect: (m: PickedMedia) => void; kind?: "IMAGE" | "VIDEO" }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<PickedMedia[]>([]);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (p: number, query: string) => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({ page: String(p), ...(kind ? { kind } : {}), ...(query ? { q: query } : {}) });
      const res = await fetch(`/panel/api/media?${qs.toString()}`, { cache: "no-store" });
      const body = await res.json();
      if (!res.ok || !body.ok) throw new Error(body.message ?? "Liste alınamadı.");
      setItems((prev) => (p === 1 ? body.items : [...prev, ...body.items]));
      setTotal(body.total);
      setPage(p);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      void load(1, "");
    } else if (!open && d.open) d.close();
  }, [open, load]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(56rem,calc(100vw-1.5rem))] rounded-card border border-ink-700 bg-ink-950 p-0 text-white backdrop:bg-black/70"
      aria-label="Medya seç"
    >
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-ink-700 p-4">
          <h2 className="text-base font-semibold">{kind === "VIDEO" ? "Video seç" : kind === "IMAGE" ? "Görsel seç" : "Medya seç"}</h2>
          <button type="button" onClick={onClose} className={`${buttonBase} ${buttonVariants.ghost}`}>Kapat</button>
        </div>
        <div className="space-y-4 overflow-y-auto p-4">
          <details className="rounded-xl border border-ink-700 p-3">
            <summary className="cursor-pointer text-sm font-medium">Yeni dosya yükle</summary>
            <div className="mt-3">
              <MediaUploader kind={kind ?? "ALL"} onUploaded={(m) => setItems((prev) => [m, ...prev])} />
            </div>
          </details>
          {/* <form> değil: diyalog çoğunlukla başka bir formun içinde açılır (iç içe form geçersiz). */}
          <div className="flex gap-2" role="search">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void load(1, q);
                }
              }}
              placeholder="Alt metin veya dosya adında ara"
              className={inputClass}
              aria-label="Medya ara"
            />
            <button type="button" onClick={() => void load(1, q)} className={`${buttonBase} ${buttonVariants.secondary}`}>Ara</button>
          </div>
          {error ? <p role="alert" className="text-sm text-red-300">{error}</p> : null}
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(m);
                    onClose();
                  }}
                  className="group block w-full overflow-hidden rounded-xl border border-ink-700 text-left hover:border-red-600 focus-visible:border-red-600"
                >
                  <MediaThumb m={m} className="aspect-square w-full" />
                  <span className="block truncate px-2 py-1 text-xs text-ink-300">{m.alt || m.originalName || "—"}</span>
                </button>
              </li>
            ))}
          </ul>
          {!loading && !items.length ? <p className="text-sm text-ink-400">Henüz medya yok. Yukarıdan yükleyebilirsiniz.</p> : null}
          {items.length < total ? (
            <button type="button" disabled={loading} onClick={() => void load(page + 1, q)} className={`${buttonBase} ${buttonVariants.secondary}`}>
              {loading ? "Yükleniyor…" : "Daha fazla"}
            </button>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}

/** Formda tek medya seçimi (gizli alan + önizleme). */
export function MediaField({
  name, label, kind = "IMAGE", initial, hint, required,
}: { name: string; label: string; kind?: "IMAGE" | "VIDEO"; initial?: PickedMedia | null; hint?: string; required?: boolean }) {
  const [value, setValue] = useState<PickedMedia | null>(initial ?? null);
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <p id={`${id}-label`} className="mb-1 block text-sm font-medium text-ink-200">
        {label}
        {required ? <span className="text-red-400" aria-hidden> *</span> : null}
      </p>
      <input type="hidden" name={name} value={value?.id ?? ""} />
      <div className="flex items-center gap-3">
        <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-ink-700 bg-ink-950">
          {value ? <MediaThumb m={value} className="size-full" /> : <div className="flex size-full items-center justify-center text-xs text-ink-500">Yok</div>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-describedby={`${id}-label`} onClick={() => setOpen(true)} className={`${buttonBase} ${buttonVariants.secondary}`}>
            {value ? "Değiştir" : "Seç / yükle"}
          </button>
          {value && !required ? (
            <button type="button" onClick={() => setValue(null)} className={`${buttonBase} ${buttonVariants.ghost}`}>Kaldır</button>
          ) : null}
        </div>
      </div>
      {hint ? <p className="mt-1 text-xs text-ink-400">{hint}</p> : null}
      <MediaPickerDialog open={open} onClose={() => setOpen(false)} onSelect={setValue} kind={kind} />
    </div>
  );
}
