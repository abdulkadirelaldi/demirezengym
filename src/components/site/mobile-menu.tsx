"use client";

import Link from "next/link";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ADDRESS, ALL_LINKS } from "@/content/site";
import { buttonClass } from "@/components/ui/button";
import { ArrowUpRightIcon, CloseIcon, MenuIcon, UserIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";
import { isActive } from "./nav-links";

/** Mobil tam ekran menü: odak tuzağı, Esc ile kapanma, açıkken sayfa kaydırması kilitli. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  useEffect(() => {
    if (!open) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = [buttonRef.current, ...panelRef.current.querySelectorAll<HTMLElement>("a[href]")].filter(Boolean) as HTMLElement[];
      e.preventDefault();
      const idx = focusables.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? focusables[(idx - 1 + focusables.length) % focusables.length] : focusables[(idx + 1) % focusables.length];
      next.focus();
    };
    const onResize = () => {
      if (window.matchMedia("(min-width: 1024px)").matches) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.documentElement.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const close = () => setOpen(false);

  const panel = (
    <div id={panelId} ref={panelRef} hidden={!open} className="bg-hero fixed inset-0 z-[35] overflow-y-auto px-4 pt-24 pb-10 lg:hidden">
      <nav aria-label="Mobil menü">
        <ul className="border-t border-white/10">
          {[{ href: "/", label: "Ana Sayfa" }, ...ALL_LINKS].map((l, i) => {
            const active = isActive(pathname, l.href);
            return (
              <li key={l.href} className={cx("border-b border-white/10", open && "dg-rise")} style={{ "--d": `${i * 30}ms` } as CSSProperties}>
                <Link
                  href={l.href}
                  onClick={close}
                  aria-current={active ? "page" : undefined}
                  className={cx("flex items-center justify-between py-3.5 font-display text-3xl transition-colors", active ? "text-red-500" : "text-white hover:text-red-500")}
                >
                  {l.label}
                  <ArrowUpRightIcon size={20} className="text-ink-400" />
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Link href="/ucretsiz-deneme" onClick={close} className={buttonClass("primary", "lg", "w-full")}>
            Ücretsiz Deneme
          </Link>
          {SALON_MODULE_ACTIVE ? (
            <Link href="/uye/giris" onClick={close} className={buttonClass("outline", "lg", "w-full text-white")}>
              <UserIcon size={18} />
              Üye Girişi
            </Link>
          ) : null}
        </div>
        <p className="mt-8 text-sm text-ink-400">{ADDRESS.full}</p>
      </nav>
    </div>
  );

  return (
    <div className="lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        onClick={() => setOpen((v) => !v)}
        className="relative z-[36] inline-flex size-11 items-center justify-center rounded-full border border-white/15 bg-ink-950/60 text-white backdrop-blur transition-colors hover:border-red-500"
      >
        {open ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
      </button>
      {mounted ? createPortal(panel, document.body) : null}
    </div>
  );
}
