"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, ChartIcon, GiftIcon, HomeIcon, UserIcon, CheckIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";

export const MEMBER_LINKS = [
  { href: "/uye", label: "Özet", Icon: HomeIcon },
  { href: "/uye/ilerleme", label: "İlerleme", Icon: ChartIcon },
  { href: "/uye/dersler", label: "Dersler", Icon: CalendarIcon },
  { href: "/uye/rezervasyonlarim", label: "Rezervasyonlarım", Icon: CheckIcon },
  { href: "/uye/davet-et", label: "Davet et", Icon: GiftIcon },
  { href: "/uye/profil", label: "Profil", Icon: UserIcon },
] as const;

export function MemberNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Üye menüsü" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
      <ul className="flex gap-1.5">
        {MEMBER_LINKS.map(({ href, label, Icon }) => {
          const active = href === "/uye" ? pathname === "/uye" : pathname?.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition-colors",
                  active ? "bg-red-600 text-white" : "text-ink-200 hover:bg-white/8 hover:text-white",
                )}
              >
                <Icon size={16} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
