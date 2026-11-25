import type { Metadata } from "next";
import { Suspense } from "react";
import { getMemberMe } from "@/server/queries/member";
import { PasswordForm, ProfileForm } from "@/components/member/profile-forms";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Profil" };

async function Content() {
  const me = await getMemberMe();
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="bilgiler" className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8">
        <h2 id="bilgiler" className="font-display text-3xl">
          Bilgilerin
        </h2>
        <dl className="mt-5 mb-8 grid gap-3 text-sm">
          <div className="flex justify-between gap-4 border-b border-ink-800 pb-3">
            <dt className="text-ink-400">Ad soyad</dt>
            <dd className="font-semibold">
              {me.firstName} {me.lastName}
            </dd>
          </div>
          <div className="flex justify-between gap-4 border-b border-ink-800 pb-3">
            <dt className="text-ink-400">Telefon</dt>
            <dd className="font-semibold">{me.phone}</dd>
          </div>
        </dl>
        <p className="-mt-4 mb-6 text-xs text-ink-400">Ad ve telefon değişikliği için salonla görüş.</p>
        <ProfileForm email={me.email} goals={me.goals} />
      </section>
      <section aria-labelledby="sifre" className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8">
        <h2 id="sifre" className="mb-6 font-display text-3xl">
          Şifre değiştir
        </h2>
        <PasswordForm />
      </section>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="space-y-10">
      <h1 className="font-display text-6xl">Profil</h1>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </div>
  );
}
