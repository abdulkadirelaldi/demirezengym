import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { checkMemberToken } from "@/server/queries/member";
import { ResetForm } from "@/components/member/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Şifre sıfırla" };

async function Content({ params }: { params: PageProps<"/uye/sifre-sifirla/[token]">["params"] }) {
  const { token } = await params;
  const res = await checkMemberToken(token, "PASSWORD_RESET");
  if (!res.valid) {
    return (
      <>
        <h1 className="font-display text-4xl">Bağlantı geçersiz</h1>
        <p className="mt-3 text-ink-200">Sıfırlama bağlantısının süresi (1 saat) dolmuş ya da kullanılmış olabilir.</p>
        <Link href="/uye/sifremi-unuttum" className={buttonClass("primary", "md", "mt-8")}>
          Yeni bağlantı iste
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-5xl">Yeni şifre</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">Şifreni değiştirdiğinde diğer cihazlardaki oturumların kapatılır.</p>
      <ResetForm token={token} />
    </>
  );
}

export default function ResetPage({ params }: PageProps<"/uye/sifre-sifirla/[token]">) {
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Content params={params} />
    </Suspense>
  );
}
