import type { Metadata } from "next";
import { Suspense } from "react";
import { getReferrerByCode, getSiteSettings } from "@/server/queries/public";
import { Container, Eyebrow } from "@/components/site/section";
import { LeadForm } from "@/components/site/forms/lead-form";
import { AthleteSilhouette } from "@/components/site/media";
import { GiftIcon } from "@/components/ui/icons";

export const metadata: Metadata = {
  title: "Davetlisin",
  description: "Demirezen Gym'e davet edildin: ücretsiz deneme günü ve davetlilere özel avantaj.",
  robots: { index: false, follow: false },
};

const CODE_RE = /^[A-Za-z0-9_-]{3,32}$/;

async function Invite({ params }: { params: PageProps<"/davet/[kod]">["params"] }) {
  const { kod } = await params;
  const code = decodeURIComponent(kod);
  const [ref, s] = await Promise.all([CODE_RE.test(code) ? getReferrerByCode(code) : Promise.resolve(null), getSiteSettings()]);
  return (
    <Container className="relative grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
      <div>
        <Eyebrow>{ref ? "Arkadaşını getir" : "Ücretsiz deneme"}</Eyebrow>
        <h1 className="mt-5 font-display text-3xl sm:text-4xl lg:text-5xl text-balance">
          {ref ? (
            <>
              <span className="text-red-600">{ref.firstName}</span> seni Demirezen&apos;e davet ediyor
            </>
          ) : (
            <>Demirezen&apos;e hoş geldin</>
          )}
        </h1>
        {ref && s.referralEnabled ? (
          <p className="mt-6 inline-flex items-start gap-3 rounded-2xl border border-red-500/40 bg-red-600/10 px-5 py-4 text-lg">
            <GiftIcon size={24} className="mt-0.5 shrink-0 text-red-500" />
            {s.referralFriendText}
          </p>
        ) : (
          <p className="mt-6 max-w-xl text-lg text-ink-200">Bu davet bağlantısı artık geçerli değil — ama kapımız açık. Ücretsiz deneme gününü yine de alabilirsin.</p>
        )}
        <AthleteSilhouette className="mt-10 hidden h-72 w-auto opacity-70 lg:block" />
      </div>
      <div className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-10">
        <h2 className="mb-6 font-display text-3xl">Deneme gününü al</h2>
        <LeadForm source={ref ? "REFERRAL" : "TRIAL"} referralCode={ref ? ref.code : undefined} />
      </div>
    </Container>
  );
}

export default function InvitePage({ params }: PageProps<"/davet/[kod]">) {
  return (
    <section className="bg-hero relative overflow-hidden pt-32 pb-20 sm:pt-40">
      {/* Fallback statik kabukta: JS kapalıyken de deneme formu görünür (davet kodu JS ile eklenir) */}
      <Suspense
        fallback={
          <Container className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl">Demirezen&apos;e davetlisin</h1>
            <div className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-10">
              <LeadForm source="TRIAL" />
            </div>
          </Container>
        }
      >
        <Invite params={params} />
      </Suspense>
    </section>
  );
}
