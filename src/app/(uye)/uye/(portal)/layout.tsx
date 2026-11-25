import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { getMemberMe } from "@/server/queries/member";
import { memberLogout } from "@/server/actions/member";
import { BrandLink } from "@/components/site/logo";
import { MemberNav } from "@/components/member/member-nav";
import { LogoutIcon } from "@/components/ui/icons";

async function Greeting() {
  const me = await getMemberMe();
  return <span className="hidden text-sm text-ink-200 sm:inline">Merhaba, <strong className="text-white">{me.firstName}</strong></span>;
}

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100svh] flex-1 flex-col bg-ink-950">
      <a href="#icerik" className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-red-600 focus:px-4 focus:py-2 focus:text-sm">
        İçeriğe geç
      </a>
      <header className="sticky top-0 z-30 border-b border-ink-800 bg-ink-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <BrandLink />
          <div className="flex items-center gap-4">
            <Suspense fallback={null}>
              <Greeting />
            </Suspense>
            <form action={memberLogout}>
              <button type="submit" className="inline-flex h-10 items-center gap-2 rounded-full border border-ink-700 px-4 text-sm font-semibold text-ink-200 hover:border-red-500 hover:text-white">
                <LogoutIcon size={16} /> Çıkış
              </button>
            </form>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-3 sm:px-6">
          <MemberNav />
        </div>
      </header>
      <main id="icerik" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </main>
      <footer className="border-t border-ink-800 py-6 text-center text-xs text-ink-400">
        <Link href="/" className="hover:text-white">demirezengym.com</Link> · <Link href="/kvkk" className="hover:text-white">KVKK</Link>
      </footer>
    </div>
  );
}
