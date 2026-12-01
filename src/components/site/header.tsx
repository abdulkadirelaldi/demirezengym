import Link from "next/link";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { UserIcon } from "@/components/ui/icons";
import { HeaderFrame } from "./header-frame";
import { BrandLink } from "./logo";
import { MobileMenu } from "./mobile-menu";
import { ActiveDesktopNavLinks, DesktopNavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <HeaderFrame>
      <a
        href="#icerik"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-red-600 focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        İçeriğe geç
      </a>
      <div className="relative mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-20 lg:px-8">
        <BrandLink />
        <nav aria-label="Ana menü" className="hidden lg:block">
          <Suspense fallback={<DesktopNavLinks pathname={null} />}>
            <ActiveDesktopNavLinks />
          </Suspense>
        </nav>
        <div className="flex items-center gap-2">
          {SALON_MODULE_ACTIVE ? (
            <Link href="/uye/giris" className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-medium text-ink-200 transition-colors hover:text-white sm:inline-flex">
              <UserIcon size={17} />
              Üye Girişi
            </Link>
          ) : null}
          <span className="hidden sm:contents">
            <Link href="/ucretsiz-deneme" className={buttonClass("primary", "sm")}>
              Ücretsiz Deneme
            </Link>
          </span>
          <Suspense fallback={<span className="inline-block size-11 lg:hidden" />}>
            <MobileMenu />
          </Suspense>
        </div>
      </div>
    </HeaderFrame>
  );
}
