import { Suspense, type ReactNode } from "react";
import { PanelNav } from "@/components/panel/nav";
import { PanelLoading } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { adminLogoutAction } from "@/server/actions/panel/auth";

// Oturum okuması istek anında yapılır; statik kabuk yalnızca iskeleti içerir, içerik <Suspense> içinde akar.
// Her sayfa ayrıca kendi requireAdmin() kontrolünü yapar (layout tek başına güvenlik sınırı değildir).
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-ink-950 lg:flex">
      <Suspense
        fallback={
          <>
            <div className="h-[57px] border-b border-ink-700 bg-ink-950 lg:hidden" />
            <div className="hidden w-64 shrink-0 border-r border-ink-700 bg-ink-950 lg:block lg:h-screen" />
          </>
        }
      >
        <NavWithRole />
      </Suspense>
      <main id="icerik" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-6xl">
          <Suspense fallback={<PanelLoading />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}

async function NavWithRole() {
  const admin = await requireAdmin();
  return (
    <PanelNav
      isOwner={admin.role === "OWNER"}
      footer={
        <div className="space-y-2">
          <p className="truncate text-sm font-medium text-white" title={admin.email}>{admin.name}</p>
          <p className="text-xs text-ink-400">{admin.role === "OWNER" ? "Yönetici" : "Personel"}</p>
          <form action={adminLogoutAction}>
            <button type="submit" className="text-sm text-red-300 underline-offset-2 hover:underline">Çıkış yap</button>
          </form>
        </div>
      }
    />
  );
}
