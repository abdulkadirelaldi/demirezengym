import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLink } from "@/components/site/logo";
import { AthleteSilhouette } from "@/components/site/media";

export default function MemberAuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="bg-hero relative flex min-h-[100svh] flex-1 flex-col overflow-hidden">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <BrandLink />
        <Link href="/" className="text-sm font-medium text-ink-200 hover:text-white">
          Siteye dön
        </Link>
      </header>
      <AthleteSilhouette className="pointer-events-none absolute -right-10 bottom-0 hidden h-[80%] w-auto opacity-25 lg:block" />
      <main id="icerik" className="relative flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-card border border-ink-700 bg-ink-900/90 p-6 shadow-card backdrop-blur sm:p-10">{children}</div>
      </main>
    </div>
  );
}
