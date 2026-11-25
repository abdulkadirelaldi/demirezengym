import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "./header";
import { SiteFooter } from "./footer";
import { FloatingActions } from "./floating-actions";
import { BusinessJsonLd } from "./business-json-ld";

/** Header + içerik + footer. (site) layout'u ve kök not-found tarafından kullanılır. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="icerik" className="flex-1">
        {children}
      </main>
      <Suspense fallback={<footer className="h-96 bg-ink-950" />}>
        <SiteFooter />
      </Suspense>
      <Suspense fallback={null}>
        <FloatingActions />
        <BusinessJsonLd />
      </Suspense>
    </>
  );
}
