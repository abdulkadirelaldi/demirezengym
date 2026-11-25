"use client";
import { useId, useRef, useState } from "react";
import { useFormCtx } from "./action-form";
import { inputClass } from "./fields";
import { MarkdownPreview } from "./markdown-preview";
import { MediaPickerDialog, type PickedMedia } from "./media-client";

/**
 * Markdown editörü + CANLI önizleme (geniş ekranda yan yana, mobilde sekmeli).
 * "Görsel ekle" → ![alt](/media/…), "Video ekle" → ::video[id] (imleç konumuna eklenir).
 */
export function MarkdownEditor({
  name, label, defaultValue = "", rows = 18, required, allowMedia = false, maxLength,
}: { name: string; label: string; defaultValue?: string; rows?: number; required?: boolean; allowMedia?: boolean; maxLength?: number }) {
  const [value, setValue] = useState(defaultValue);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [picker, setPicker] = useState<"IMAGE" | "VIDEO" | null>(null);
  const [videoNames, setVideoNames] = useState<Record<string, string>>({});
  const ta = useRef<HTMLTextAreaElement>(null);
  const { errors } = useFormCtx();
  const errs = errors?.[name];
  const baseId = useId();

  function insert(snippet: string) {
    const el = ta.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const before = value.slice(0, start);
    const pre = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const next = `${before}${pre}${snippet}\n\n${value.slice(end)}`;
    setValue(next);
    requestAnimationFrame(() => {
      const pos = (before + pre + snippet).length + 2;
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  }

  function wrap(left: string, right = left) {
    const el = ta.current;
    if (!el) return;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const next = value.slice(0, s) + left + value.slice(s, e) + right + value.slice(e);
    setValue(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + left.length, e + left.length);
    });
  }

  const onPick = (m: PickedMedia) => {
    if (m.kind === "IMAGE") {
      const alt = (m.alt || "Görsel").replace(/[[\]]/g, "");
      insert(`![${alt}](${m.url})`);
    } else {
      setVideoNames((v) => ({ ...v, [m.id]: m.alt || m.originalName || m.id }));
      insert(`::video[${m.id}]`);
    }
  };

  const tool = "rounded-lg border border-ink-700 px-2.5 py-1 text-xs text-ink-200 hover:bg-ink-800";
  const tabBtn = (t: "write" | "preview", text: string) => (
    <button type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-3 py-1 text-xs font-medium lg:hidden ${tab === t ? "bg-red-600 text-white" : "text-ink-200 hover:bg-ink-800"}`}>
      {text}
    </button>
  );

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${baseId}-ta`} className="text-sm font-medium text-ink-200">
          {label}
          {required ? <span className="text-red-400" aria-hidden> *</span> : null}
        </label>
        <div role="tablist" aria-label="Düzenleyici görünümü" className="flex gap-1">
          {tabBtn("write", "Yaz")}
          {tabBtn("preview", "Önizle")}
        </div>
      </div>
      <div className="mb-2 flex flex-wrap gap-1.5" aria-label="Biçimlendirme araçları">
        <button type="button" className={tool} onClick={() => wrap("**")}>Kalın</button>
        <button type="button" className={tool} onClick={() => wrap("*")}>İtalik</button>
        <button type="button" className={tool} onClick={() => insert("## Başlık")}>Başlık</button>
        <button type="button" className={tool} onClick={() => insert("- Madde")}>Liste</button>
        <button type="button" className={tool} onClick={() => wrap("[", "](https://)")}>Bağlantı</button>
        {allowMedia ? (
          <>
            <button type="button" className={tool} onClick={() => setPicker("IMAGE")}>+ Görsel</button>
            <button type="button" className={tool} onClick={() => setPicker("VIDEO")}>+ Video</button>
          </>
        ) : null}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <textarea
          ref={ta}
          id={`${baseId}-ta`}
          name={name}
          rows={rows}
          value={value}
          required={required}
          maxLength={maxLength}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={errs?.length ? true : undefined}
          aria-describedby={`${baseId}-hint${errs?.length ? ` ${baseId}-error` : ""}`}
          className={`${inputClass} font-mono leading-relaxed ${tab === "preview" ? "hidden lg:block" : ""}`}
        />
        <div className={`min-h-48 overflow-auto rounded-xl border border-ink-700 bg-ink-950 px-4 py-2 ${tab === "write" ? "hidden lg:block" : ""}`} aria-label="Önizleme">
          {value.trim() ? <MarkdownPreview source={value} videoNames={videoNames} /> : <p className="py-4 text-sm text-ink-500">Önizlenecek içerik yok.</p>}
        </div>
      </div>
      <p id={`${baseId}-hint`} className="mt-1 text-xs text-ink-400">
        Markdown: **kalın**, *italik*, ## Başlık, - liste, [bağlantı](https://…). HTML etiketleri görüntülenmez.
        {allowMedia ? " Video satırı: ::video[kimlik]." : ""}
      </p>
      {errs?.length ? <p id={`${baseId}-error`} className="mt-1 text-xs font-medium text-red-300">{errs.join(" ")}</p> : null}
      {allowMedia ? <MediaPickerDialog open={picker !== null} kind={picker ?? undefined} onClose={() => setPicker(null)} onSelect={onPick} /> : null}
    </div>
  );
}
