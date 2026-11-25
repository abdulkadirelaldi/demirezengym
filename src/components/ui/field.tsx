// Erişilebilir form alanları. Hatalar ve ipuçları aria-describedby ile alana bağlanır.
// Renkler CSS değişkenleriyle temalanır: varsayılan koyu; `.surface-light` kapsayıcısı içinde açık.
import { useId, type ComponentProps, type ReactNode } from "react";
import { AlertIcon, CheckIcon, ChevronDownIcon } from "./icons";
import { cx } from "./cx";

export const controlClass =
  "block w-full rounded-xl border border-[var(--field-border)] bg-[var(--field-bg)] px-4 text-[0.95rem] text-[var(--field-fg)] placeholder:text-[var(--field-muted)] transition-colors hover:border-[var(--field-border-hover)] focus:border-red-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-red-500/60 aria-invalid:border-red-500 disabled:opacity-60";

export type FieldProps = {
  label: ReactNode;
  /** Alan adı — id ve hata eşlemesi için */
  name: string;
  errors?: string[];
  hint?: ReactNode;
  optional?: boolean;
  className?: string;
  /** Etiketi görsel olarak gizle (ekran okuyucuda kalır) */
  hideLabel?: boolean;
};

export function describedBy(id: string, errors?: string[], hint?: ReactNode) {
  const ids: string[] = [];
  if (hint) ids.push(`${id}-hint`);
  if (errors?.length) ids.push(`${id}-error`);
  return ids.length ? ids.join(" ") : undefined;
}

export function FieldMessages({ id, errors, hint }: { id: string; errors?: string[]; hint?: ReactNode }) {
  return (
    <>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs leading-relaxed text-[var(--field-muted)]">
          {hint}
        </p>
      ) : null}
      {errors?.length ? (
        <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-sm text-[var(--field-error)]">
          <AlertIcon size={16} className="mt-0.5 shrink-0" />
          <span>{errors.join(" ")}</span>
        </p>
      ) : null}
    </>
  );
}

function FieldLabel({ htmlFor, label, optional, hideLabel }: { htmlFor: string; label: ReactNode; optional?: boolean; hideLabel?: boolean }) {
  return (
    <label htmlFor={htmlFor} className={cx("mb-1.5 flex items-baseline gap-2 text-sm font-medium text-[var(--field-fg)]", hideLabel && "sr-only")}>
      {label}
      {optional ? <span className="text-xs font-normal text-[var(--field-muted)]">(isteğe bağlı)</span> : null}
    </label>
  );
}

/** Genel sarmalayıcı — kendi kontrolünü children olarak ver; `id` children'a elle verilmeli. */
export function Field({ label, name, errors, hint, optional, className, hideLabel, id, children }: FieldProps & { id: string; children: ReactNode }) {
  void name;
  return (
    <div className={className}>
      <FieldLabel htmlFor={id} label={label} optional={optional} hideLabel={hideLabel} />
      {children}
      <FieldMessages id={id} errors={errors} hint={hint} />
    </div>
  );
}

function useFieldId(name: string, explicit?: string) {
  const auto = useId();
  return explicit ?? `${name}-${auto.replace(/:/g, "")}`;
}

export function Input({
  label, name, errors, hint, optional, className, hideLabel, id, ...props
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  const fid = useFieldId(name, id);
  return (
    <Field label={label} name={name} errors={errors} hint={hint} optional={optional} className={className} hideLabel={hideLabel} id={fid}>
      <input
        id={fid}
        name={name}
        required={!optional}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={describedBy(fid, errors, hint)}
        className={cx(controlClass, "h-12")}
        {...props}
      />
    </Field>
  );
}

export function Textarea({
  label, name, errors, hint, optional, className, hideLabel, id, rows = 4, ...props
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  const fid = useFieldId(name, id);
  return (
    <Field label={label} name={name} errors={errors} hint={hint} optional={optional} className={className} hideLabel={hideLabel} id={fid}>
      <textarea
        id={fid}
        name={name}
        rows={rows}
        required={!optional}
        aria-invalid={errors?.length ? true : undefined}
        aria-describedby={describedBy(fid, errors, hint)}
        className={cx(controlClass, "resize-y py-3 leading-relaxed")}
        {...props}
      />
    </Field>
  );
}

export function Select({
  label, name, errors, hint, optional, className, hideLabel, id, options, placeholder, ...props
}: FieldProps & Omit<ComponentProps<"select">, "name"> & { options: { value: string; label: string }[]; placeholder?: string }) {
  const fid = useFieldId(name, id);
  return (
    <Field label={label} name={name} errors={errors} hint={hint} optional={optional} className={className} hideLabel={hideLabel} id={fid}>
      <div className="relative">
        <select
          id={fid}
          name={name}
          required={!optional}
          aria-invalid={errors?.length ? true : undefined}
          aria-describedby={describedBy(fid, errors, hint)}
          className={cx(controlClass, "h-12 appearance-none pr-10")}
          {...props}
        >
          {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon size={18} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-[var(--field-muted)]" />
      </div>
    </Field>
  );
}

export function Checkbox({
  name, label, errors, required, className, id, ...props
}: { name: string; label: ReactNode; errors?: string[]; className?: string } & Omit<ComponentProps<"input">, "name" | "type">) {
  const fid = useFieldId(name, id);
  return (
    <div className={className}>
      <div className="flex items-start gap-3">
        <span className="relative mt-0.5 inline-flex size-5 shrink-0">
          <input
            id={fid}
            type="checkbox"
            name={name}
            required={required}
            aria-invalid={errors?.length ? true : undefined}
            aria-describedby={errors?.length ? `${fid}-error` : undefined}
            className="peer size-5 cursor-pointer appearance-none rounded-md border border-[var(--field-border-hover)] bg-[var(--field-bg)] transition-colors checked:border-red-600 checked:bg-red-600 hover:border-red-500 aria-invalid:border-red-500"
            {...props}
          />
          <CheckIcon size={14} strokeWidth={2.6} className="pointer-events-none absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100" />
        </span>
        <label htmlFor={fid} className="text-sm leading-relaxed text-[var(--field-soft)]">
          {label}
        </label>
      </div>
      <FieldMessages id={fid} errors={errors} />
    </div>
  );
}

/** Botlar için tuzak alan: ekran okuyucudan ve klavyeden gizli, otomatik doldurma kapalı. */
export function Honeypot({ name = "website" }: { name?: string }) {
  const id = `hp-${name}-${useId().replace(/:/g, "")}`;
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden" inert>
      <label htmlFor={id}>Bu alanı boş bırakın</label>
      <input id={id} type="text" name={name} tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}
