"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/content/site";
import { cx } from "@/components/ui/cx";

export function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function DesktopNavLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="flex items-center gap-0.5 xl:gap-1">
      {NAV_LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative px-2 py-2 text-xs font-bold tracking-wide whitespace-nowrap uppercase transition-colors xl:px-4 xl:tracking-widest",
                active ? "text-white" : "text-ink-200 hover:text-red-500",
              )}
            >
              {l.label}
              <span aria-hidden="true" className={cx("absolute inset-x-2 -bottom-0.5 h-0.5 xl:inset-x-4 bg-red-600 transition-transform duration-300", active ? "scale-x-100" : "scale-x-0")} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActiveDesktopNavLinks() {
  return <DesktopNavLinks pathname={usePathname()} />;
}
