"use client";
import { createContext, startTransition, use, useActionState, useEffect, useRef, type ReactNode } from "react";

export type PanelFormState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: Record<string, string>;
} | null;

type Ctx = { errors?: Record<string, string[]>; pending: boolean };
const FormCtx = createContext<Ctx>({ pending: false });

export const useFormCtx = () => use(FormCtx);

/**
 * useActionState sarmalayıcısı. JS açıkken onSubmit ile gönderir (React'in form sıfırlamasını
 * engeller, hata durumunda girilen değerler kaybolmaz); JS kapalıyken normal form action çalışır.
 */
export function ActionForm<S extends PanelFormState>({
  action,
  children,
  className,
  resetOnSuccess = false,
  controller,
  hideMessage = false,
  encType,
  "aria-label": ariaLabel,
}: {
  action: (prev: S, formData: FormData) => Promise<S>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  controller?: [Awaited<S>, (formData: FormData) => void, boolean];
  hideMessage?: boolean;
  encType?: "multipart/form-data";
  "aria-label"?: string;
}) {
  const own = useActionState(action as (prev: Awaited<S>, formData: FormData) => Promise<S>, null as Awaited<S>);
  const [state, formAction, pending] = controller ?? own;
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <FormCtx value={{ errors: state?.fieldErrors, pending }}>
      <form
        ref={ref}
        action={formAction}
        aria-label={ariaLabel}
        className={className}
        encType={encType}
        onSubmit={(e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null;
          const fd = new FormData(e.currentTarget, submitter);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
        {!hideMessage ? <FormMessage state={state} /> : null}
      </form>
    </FormCtx>
  );
}

export function FormMessage({ state }: { state: PanelFormState }) {
  return (
    <div aria-live="polite" role="status" className="empty:hidden">
      {state?.message ? (
        <p
          className={`mt-3 rounded-xl border px-3 py-2 text-sm ${
            state.ok ? "border-ink-700 bg-ink-800 text-white" : "border-red-800 bg-red-900/30 text-red-100"
          }`}
        >
          {state.ok ? "✓ " : ""}
          {state.message}
        </p>
      ) : null}
    </div>
  );
}

export const buttonVariants = {
  primary: "bg-red-600 text-white hover:bg-red-700",
  secondary: "border border-ink-700 bg-ink-800 text-white hover:bg-ink-700",
  danger: "border border-red-800 bg-transparent text-red-300 hover:bg-red-900/40",
  ghost: "text-ink-400 hover:bg-ink-800 hover:text-white",
} as const;
export type ButtonVariant = keyof typeof buttonVariants;

export const buttonBase =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors disabled:cursor-wait disabled:opacity-60";

export function SubmitButton({
  children, variant = "primary", name, value, confirmMessage, className = "", size = "md",
}: {
  children: ReactNode;
  variant?: ButtonVariant;
  name?: string;
  value?: string;
  confirmMessage?: string;
  className?: string;
  size?: "sm" | "md";
}) {
  const { pending } = useFormCtx();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-disabled={pending}
      onClick={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault();
      }}
      className={`${buttonBase} ${size === "sm" ? "min-h-8 px-3 py-1 text-xs" : ""} ${buttonVariants[variant]} ${className}`}
    >
      {pending ? <span aria-hidden className="size-3 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      {children}
    </button>
  );
}

/** ActionForm dışındaki basit formlar için onaylı gönderim düğmesi. */
export function ConfirmButton({
  children, message, variant = "danger", className = "", size = "md", name, value,
}: {
  children: ReactNode;
  message: string;
  variant?: ButtonVariant;
  className?: string;
  size?: "sm" | "md";
  name?: string;
  value?: string;
}) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={`${buttonBase} ${size === "sm" ? "min-h-8 px-3 py-1 text-xs" : ""} ${buttonVariants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
