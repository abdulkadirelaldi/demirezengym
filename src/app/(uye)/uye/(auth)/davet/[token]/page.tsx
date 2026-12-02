import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { checkMemberToken } from "@/server/queries/member";
import { InviteForm } from "@/components/member/auth-forms";
import { Skeleton } from "@/components/ui/skeleton";
import { buttonClass } from "@/components/ui/button";

export const metadata: Metadata = { title: "Daveti kabul et" };

async function Content({ params }: { params: PageProps<"/uye/davet/[token]">["params"] }) {
  const { token } = await params;
  const res = await checkMemberToken(token, "INVITE");
  if (!res.valid) {
    return (
      <>
        <h1 className="font-display text-3xl">Bağlantı geçersiz</h1>
        <p className="mt-3 text-ink-200">Davet bağlantısının süresi dolmuş ya da daha önce kullanılmış olabilir. Yeni bir bağlantı için salonla iletişime geç.</p>
        <Link href="/uye/giris" className={buttonClass("primary", "md", "mt-8")}>
          Girişe git
        </Link>
      </>
    );
  }
  return (
    <>
      <h1 className="font-display text-4xl">Hoş geldin{res.firstName ? `, ${res.firstName}` : ""}!</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">Üye portalı için bir şifre belirle. Sonraki girişlerde telefon numaran ve bu şifreyi kullanacaksın.</p>
      <InviteForm token={token} />
    </>
  );
}

export default function InvitePage({ params }: PageProps<"/uye/davet/[token]">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Content params={params} />
    </Suspense>
  );
}
