import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main id="icerik" className="flex min-h-screen items-center justify-center bg-hero px-4 py-12">
      {children}
    </main>
  );
}
