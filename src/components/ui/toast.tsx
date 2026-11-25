"use client";

// Hafif bildirim (toast). <ToastProvider> içinde useToast().show("Mesaj") ile kullanılır.
// aria-live="polite" bölgesinde duyurulur; 4 sn sonra kaybolur.
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertIcon, CheckIcon } from "./icons";
import { cx } from "./cx";

type Toast = { id: number; message: string; tone: "success" | "error" };
const Ctx = createContext<{ show: (message: string, tone?: Toast["tone"]) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);
  const show = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = ++seq.current;
    setItems((list) => [...list.slice(-2), { id, message, tone }]);
    setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 4000);
  }, []);
  const value = useMemo(() => ({ show }), [show]);
  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 sm:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              "pointer-events-auto flex max-w-md items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm text-white shadow-card animate-[dg-pop_0.25s_ease-out]",
              t.tone === "error" ? "border-red-500/60 bg-red-800" : "border-ink-700 bg-ink-800",
            )}
          >
            {t.tone === "error" ? <AlertIcon size={18} className="mt-0.5 shrink-0" /> : <CheckIcon size={18} className="mt-0.5 shrink-0 text-red-400" />}
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const ctx = useContext(Ctx);
  // Sağlayıcı yoksa sessizce yok say (bileşenler bağımsız kullanılabilsin)
  return ctx ?? { show: () => {} };
}
