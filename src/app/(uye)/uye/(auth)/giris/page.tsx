import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/member/auth-forms";

export const metadata: Metadata = { title: "Üye Girişi" };

/** Yalnızca /uye ile başlayan güvenli dönüş yolları (açık yönlendirme yok) */
function safeNext(v: string | string[] | undefined) {
  const s = Array.isArray(v) ? v[0] : v;
  return s && /^\/uye(\/[A-Za-z0-9\-/]*)?$/.test(s) ? s : undefined;
}

async function Form({ searchParams }: { searchParams: PageProps<"/uye/giris">["searchParams"] }) {
  const sp = await searchParams;
  return <LoginForm next={safeNext(sp.next)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/uye/giris">) {
  return (
    <>
      <h1 className="font-display text-4xl">Üye girişi</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">Salonda kayıtlı telefon numaran ve şifrenle giriş yap.</p>
      <Suspense fallback={<LoginForm />}>
        <Form searchParams={searchParams} />
      </Suspense>
      <p className="mt-8 border-t border-ink-700 pt-6 text-center text-sm text-ink-400">
        Hesabın yok mu? Üyelik hesabını salon açar; sana gelen davet bağlantısıyla şifreni belirleyebilirsin.
      </p>
    </>
  );
}
