"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Sabit header: kaydırınca koyu cam zemin belirir (yerleşim değişmez, CLS yok). */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      setScrolled(window.scrollY > 24);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <header data-scrolled={scrolled ? "true" : "false"} className="group/header fixed inset-x-0 top-0 z-40">
      <div
        aria-hidden="true"
        className="absolute inset-0 border-b border-white/8 bg-ink-950/80 opacity-0 backdrop-blur-xl transition-opacity duration-300 group-data-[scrolled=true]/header:opacity-100"
      />
      {children}
    </header>
  );
}
