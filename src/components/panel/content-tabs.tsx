import Link from "next/link";

const TABS = [
  ["hizmetler", "Hizmetler"], ["egitmenler", "Eğitmenler"], ["paketler", "Paketler"], ["donusumler", "Dönüşümler"],
  ["yorumlar", "Yorumlar"], ["sss", "SSS"], ["galeri", "Galeri"],
] as const;

export function ContentTabs({ active }: { active: (typeof TABS)[number][0] }) {
  return (
    <nav aria-label="İçerik türleri" className="-mx-1 mb-5 flex gap-1 overflow-x-auto pb-1">
      {TABS.map(([k, l]) => (
        <Link key={k} href={`/panel/icerik/${k}`} aria-current={active === k ? "page" : undefined}
          className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${active === k ? "bg-white font-medium text-ink-950" : "border border-ink-700 text-ink-200 hover:bg-ink-800"}`}>
          {l}
        </Link>
      ))}
    </nav>
  );
}
