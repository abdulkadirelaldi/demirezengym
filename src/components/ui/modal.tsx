"use client";

// Erişilebilir modal / alt çekmece (Sheet). Native <dialog> + showModal(): odak tuzağı, Esc ile kapanma,
// arka plan "inert" davranışı tarayıcı tarafından sağlanır. Kapanınca odak tetikleyiciye döner.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";
import { cx } from "./cx";

export type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** "center" (varsayılan) veya mobilde alttan açılan "sheet" */
  variant?: "center" | "sheet";
  className?: string;
};

export function Modal({ open, onClose, title, description, children, variant = "center", className }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      const prev = document.activeElement as HTMLElement | null;
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.documentElement.style.overflow = "";
        if (dialog.open) dialog.close();
        prev?.focus?.();
      };
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onCloseRef.current();
      }}
      onClick={(e) => {
        // Arka plana (dialog'un kendisine) tıklanınca kapat
        if (e.target === e.currentTarget) onCloseRef.current();
      }}
      className={cx(
        "m-0 max-h-[100dvh] w-full max-w-none bg-transparent p-0 text-white backdrop:bg-ink-950/75 backdrop:backdrop-blur-sm open:flex",
        variant === "sheet" ? "items-end justify-center sm:items-center" : "items-center justify-center",
        "h-[100dvh] max-w-[100vw]",
      )}
    >
      {open ? (
        <div
          className={cx(
            "surface-dark relative max-h-[92dvh] w-full overflow-y-auto border border-ink-700 bg-ink-900 p-6 text-white shadow-card sm:p-8",
            variant === "sheet" ? "rounded-t-card sm:max-w-lg sm:rounded-card" : "mx-4 max-w-lg rounded-card",
            "animate-[dg-pop_0.25s_ease-out]",
            className,
          )}
        >
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="font-display text-xl text-white sm:text-2xl">
                {title}
              </h2>
              {description ? (
                <p id={descId} className="mt-2 text-sm leading-relaxed text-ink-400">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => onCloseRef.current()}
              className="dg-chip inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-ink-700 text-ink-200 transition-colors hover:border-red-500 hover:text-white"
              aria-label="Kapat"
            >
              <CloseIcon size={18} />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}

/** Alttan açılan çekmece kısayolu */
export function Sheet(props: Omit<ModalProps, "variant">) {
  return <Modal {...props} variant="sheet" />;
}
