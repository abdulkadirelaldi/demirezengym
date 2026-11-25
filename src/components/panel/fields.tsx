"use client";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { useFormCtx } from "./action-form";

export const inputClass =
  "block w-full rounded-xl border border-ink-700 bg-ink-950 px-3 py-2 text-sm text-white placeholder:text-ink-500 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-600/40 aria-[invalid=true]:border-red-500 disabled:opacity-60";

function useFieldMeta(id: string, name: string, hint?: ReactNode) {
  const { errors } = useFormCtx();
  const errs = errors?.[name];
  const errorId = errs?.length ? `${id}-error` : undefined;
  const hintId = hint ? `${id}-hint` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return { errs, errorId, hintId, describedBy };
}

function Meta({ hint, hintId, errs, errorId }: { hint?: ReactNode; hintId?: string; errs?: string[]; errorId?: string }) {
  return (
    <>
      {hint ? <p id={hintId} className="mt-1 text-xs text-ink-400">{hint}</p> : null}
      {errs?.length ? <p id={errorId} className="mt-1 text-xs font-medium text-red-300">{errs.join(" ")}</p> : null}
    </>
  );
}

type BaseProps = { name: string; label: string; hint?: ReactNode; className?: string; id?: string };

function Label({ htmlFor, label, required }: { htmlFor: string; label: string; required?: boolean }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-sm font-medium text-ink-200">
      {label}
      {required ? <span className="text-red-400" aria-hidden> *</span> : null}
    </label>
  );
}

export function TextField({ name, label, hint, className = "", id, ...rest }: BaseProps & Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id">) {
  const fid = id ?? name;
  const m = useFieldMeta(fid, name, hint);
  return (
    <div className={className}>
      <Label htmlFor={fid} label={label} required={rest.required} />
      <input id={fid} name={name} aria-invalid={m.errs?.length ? true : undefined} aria-describedby={m.describedBy} className={inputClass} {...rest} />
      <Meta hint={hint} {...m} />
    </div>
  );
}

export function TextAreaField({ name, label, hint, className = "", id, ...rest }: BaseProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name" | "id">) {
  const fid = id ?? name;
  const m = useFieldMeta(fid, name, hint);
  return (
    <div className={className}>
      <Label htmlFor={fid} label={label} required={rest.required} />
      <textarea id={fid} name={name} aria-invalid={m.errs?.length ? true : undefined} aria-describedby={m.describedBy} className={inputClass} {...rest} />
      <Meta hint={hint} {...m} />
    </div>
  );
}

export function SelectField({
  name, label, hint, className = "", options, id, ...rest
}: BaseProps & { options: { value: string; label: string }[] } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "name" | "id">) {
  const fid = id ?? name;
  const m = useFieldMeta(fid, name, hint);
  return (
    <div className={className}>
      <Label htmlFor={fid} label={label} required={rest.required} />
      <select id={fid} name={name} aria-invalid={m.errs?.length ? true : undefined} aria-describedby={m.describedBy} className={inputClass} {...rest}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Meta hint={hint} {...m} />
    </div>
  );
}

export function CheckboxField({
  name, label, hint, defaultChecked, className = "", value, id,
}: BaseProps & { defaultChecked?: boolean; value?: string }) {
  const fid = id ?? (value ? `${name}-${value}` : name);
  const m = useFieldMeta(fid, name, hint);
  return (
    <div className={className}>
      <label htmlFor={fid} className="inline-flex min-h-8 cursor-pointer items-center gap-2 text-sm text-ink-200">
        <input id={fid} type="checkbox" name={name} value={value} defaultChecked={defaultChecked} aria-describedby={m.describedBy} className="size-4 rounded border-ink-700 accent-red-600" />
        {label}
      </label>
      <Meta hint={hint} {...m} />
    </div>
  );
}

/** Çoklu seçim (ör. hedef etiketleri) */
export function CheckboxGroup({
  name, legend, options, defaultValues = [], hint,
}: { name: string; legend: string; options: { value: string; label: string }[]; defaultValues?: string[]; hint?: ReactNode }) {
  const { errors } = useFormCtx();
  const errs = errors?.[name];
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-ink-200">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-ink-700 bg-ink-950 px-3 py-1.5 text-xs text-ink-200 has-[:checked]:border-red-600 has-[:checked]:bg-red-600/15 has-[:checked]:text-white">
            <input type="checkbox" name={name} value={o.value} defaultChecked={defaultValues.includes(o.value)} className="size-3.5 accent-red-600" />
            {o.label}
          </label>
        ))}
      </div>
      {hint ? <p className="mt-1 text-xs text-ink-400">{hint}</p> : null}
      {errs?.length ? <p className="mt-1 text-xs font-medium text-red-300">{errs.join(" ")}</p> : null}
    </fieldset>
  );
}

export function FieldError({ name }: { name: string }) {
  const { errors } = useFormCtx();
  const errs = errors?.[name];
  if (!errs?.length) return null;
  return <p id={`${name}-error`} className="mt-1 text-xs font-medium text-red-300">{errs.join(" ")}</p>;
}
