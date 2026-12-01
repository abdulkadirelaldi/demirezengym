"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { SALON_MODULE_ACTIVE } from "@/lib/features";

type Item = { href: string; label: string; owner?: boolean; soon?: boolean };
type Group = { title?: string; items: Item[] };

const GROUPS: Group[] = [
  { items: [{ href: "/panel", label: "Özet" }] },
  {
    title: "Salon",
    items: [
      { href: "/panel/adaylar", label: "Adaylar" },
      { href: "/panel/uyeler", label: "Üyeler", soon: !SALON_MODULE_ACTIVE },
      { href: "/panel/dersler", label: "Dersler", soon: !SALON_MODULE_ACTIVE },
      { href: "/panel/referanslar", label: "Referanslar", soon: !SALON_MODULE_ACTIVE },
    ],
  },
  {
    title: "İçerik",
    items: [
      { href: "/panel/icerik/hizmetler", label: "Hizmetler" },
      { href: "/panel/icerik/egitmenler", label: "Eğitmenler" },
      { href: "/panel/icerik/paketler", label: "Paketler" },
      { href: "/panel/icerik/donusumler", label: "Dönüşümler" },
      { href: "/panel/icerik/yorumlar", label: "Yorumlar" },
      { href: "/panel/icerik/sss", label: "SSS" },
      { href: "/panel/icerik/galeri", label: "Galeri" },
      { href: "/panel/blog", label: "Blog" },
      { href: "/panel/medya", label: "Medya" },
    ],
  },
  {
    title: "Yönetim",
    items: [
      { href: "/panel/ayarlar", label: "Site ayarları", owner: true },
      { href: "/panel/personel", label: "Personel", owner: true },
      { href: "/panel/hesap", label: "Hesabım" },
    ],
  },
];

const DESKTOP_QUERY = "(min-width: 1024px)";
function subscribeDesktop(cb: () => void) {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/**
 * Sol menü; mobilde üst çubuktaki düğmeyle açılır. Kapalıyken ekran dışı menü `inert`.
 * Açılınca odak ilk bağlantıya, kapatınca menü düğmesine döner; Escape kapatır.
 */
export function PanelNav({ footer, isOwner }: { footer: ReactNode; isOwner: boolean }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP_QUERY).matches, () => true);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const returnFocus = useRef(false);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  if (isDesktop && open) setOpen(false);

  useEffect(() => {
    if (open) {
      asideRef.current?.querySelector<HTMLElement>("a[href], button")?.focus();
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          returnFocus.current = true;
          setOpen(false);
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    if (returnFocus.current) {
      returnFocus.current = false;
      toggleRef.current?.focus();
    }
  }, [open]);

  const hiddenOffscreen = !isDesktop && !open;
  const isActive = (href: string) => (href === "/panel" ? pathname === "/panel" : pathname === href || pathname.startsWith(`${href}/`));

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-700 bg-ink-950/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/panel" className="text-base font-black italic tracking-wide text-white">
          DEMİREZEN <span className="text-red-600">GYM</span>
        </Link>
        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls="panel-sidebar"
          onClick={() => {
            returnFocus.current = open;
            setOpen(!open);
          }}
          className="rounded-full border border-ink-700 px-4 py-1.5 text-sm text-white"
        >
          {open ? "Kapat" : "Menü"}
        </button>
      </div>

      {open ? <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" aria-hidden onClick={() => setOpen(false)} /> : null}

      <aside
        ref={asideRef}
        id="panel-sidebar"
        inert={hiddenOffscreen}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-ink-700 bg-ink-950 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="px-5 py-5">
          <Link href="/panel" className="text-lg font-black italic tracking-wide text-white">
            DEMİREZEN <span className="text-red-600">GYM</span>
          </Link>
          <p className="text-xs text-ink-400">Yönetim Paneli</p>
        </div>
        <nav aria-label="Panel menüsü" className="flex-1 overflow-y-auto px-3 pb-4">
          {GROUPS.map((g, gi) => {
            const items = g.items.filter((i) => !i.owner || isOwner);
            if (!items.length) return null;
            return (
              <div key={gi} className="mb-3">
                {g.title ? <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-widest text-ink-500">{g.title}</p> : null}
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const active = isActive(item.href);
                    if (item.soon) {
                      return (
                        <li key={item.href}>
                          <span aria-disabled="true" title="Maksigym düzenine göre hazırlanıyor" className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-2 text-sm text-ink-500">
                            {item.label}
                            <span className="rounded-full border border-ink-700 px-2 py-0.5 text-[10px] uppercase tracking-wide text-ink-400">Yakında</span>
                          </span>
                        </li>
                      );
                    }
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                          className={`block rounded-xl px-3 py-2 text-sm transition-colors ${
                            active ? "bg-red-600 font-medium text-white" : "text-ink-200 hover:bg-ink-800 hover:text-white"
                          }`}
                        >
                          {item.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="border-t border-ink-700 p-4">{footer}</div>
      </aside>
    </>
  );
}
