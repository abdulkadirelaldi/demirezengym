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
    <ul className="flex items-center gap-1">
      {NAV_LINKS.map((l) => {
        const active = isActive(pathname, l.href);
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors xl:px-4",
                active ? "text-white" : "text-ink-200 hover:text-white",
              )}
            >
              {l.label}
              <span aria-hidden="true" className={cx("absolute inset-x-3.5 -bottom-0.5 h-0.5 rounded-full bg-red-600 transition-transform duration-300", active ? "scale-x-100" : "scale-x-0")} />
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
