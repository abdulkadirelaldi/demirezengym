import Link from "next/link";

/** Tasarım sayfalarının altında sabit duran küçük gezinme: seçim sayfasına dön + diğer seçenekler. */
export function DesignSwitcher({ current }: { current: 1 | 2 | 3 }) {
  const items = [
    { n: 1, href: "/", label: "Kurumsal" },
    { n: 2, href: "/tasarim/2", label: "Atletik" },
    { n: 3, href: "/tasarim/3", label: "Modern" },
  ] as const;
  return (
    <nav
      aria-label="Tasarım seçenekleri"
      className="fixed bottom-4 left-1/2 z-[60] flex -translate-x-1/2 items-center gap-1 rounded-full border border-black/10 bg-white/95 p-1 text-sm shadow-[0_10px_40px_-10px_rgb(0_0_0/0.45)] backdrop-blur"
    >
      <Link href="/tasarim" className="rounded-full px-3 py-1.5 font-medium text-neutral-600 hover:text-black">
        ← Seçenekler
      </Link>
      {items.map((i) => (
        <Link
          key={i.n}
          href={i.href}
          aria-current={i.n === current ? "page" : undefined}
          className={`rounded-full px-3 py-1.5 font-semibold ${i.n === current ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-100"}`}
        >
          {i.n} · {i.label}
        </Link>
      ))}
    </nav>
  );
}
