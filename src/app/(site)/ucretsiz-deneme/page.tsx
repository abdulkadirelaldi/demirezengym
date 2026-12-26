import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { getPublishedPlans } from "@/server/queries/public";
import { Container, PageHero, Section } from "@/components/site/section";
import { FooterBrush } from "@/components/site/brush";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { LeadForm } from "@/components/site/forms/lead-form";
import { CheckIcon } from "@/components/ui/icons";

export const metadata: Metadata = pageMetadata({
  title: "Ücretsiz Deneme Günü – Atakum Spor Salonu",
  description: "Atakum'daki Demirezen Gym'de ücretsiz deneme günü al: salonu gez, ekipmanları dene, hedefini eğitmenle konuş. Taahhüt yok.",
  path: "/ucretsiz-deneme",
});

const STEPS = ["Formu doldur", "Seni arayıp günü planlayalım", "Salona gel, antrenmanını yap"];

/** ?paket=<id> ile gelindiyse (JS kapalı paket butonu) talebi o pakete bağla */
async function Form({ searchParams }: { searchParams: PageProps<"/ucretsiz-deneme">["searchParams"] }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.paket) ? sp.paket[0] : sp.paket;
  const plan = raw ? (await getPublishedPlans()).find((p) => p.id === raw) : undefined;
  return plan ? (
    <>
      <p className="mb-6 rounded-xl border border-red-500/40 bg-red-600/10 px-4 py-3 text-sm">
        Seçilen paket: <strong>{plan.name}</strong>
      </p>
      <LeadForm source="PLAN" interestedPlanId={plan.id} context={JSON.stringify({ planId: plan.id })} submitLabel="Talep gönder" />
    </>
  ) : (
    <LeadForm source="TRIAL" />
  );
}

export default function TrialPage({ searchParams }: PageProps<"/ucretsiz-deneme">) {
  return (
    <>
      <PageHero eyebrow="Ücretsiz deneme" title="İlk antrenman bizden" backdrop={<HeroBackdrop slug="fitness" priority />} description="Salonu gez, ekipmanları dene, hedefini eğitmenle konuş. Karar vermek için acele yok." />
      <Section tone="light" dots>
        <Container className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <ol className="space-y-4">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-4 border-2 border-ink-950 bg-white p-5">
                  <span className="font-display text-3xl text-red-600">{String(i + 1).padStart(2, "0")}</span>
                  <span className="font-semibold">{s}</span>
                </li>
              ))}
            </ol>
            <ul className="mt-8 space-y-3 text-sm text-ink-700">
              {["Ücretsiz, taahhütsüz", "Yanına spor kıyafeti, havlu ve su al", "Sağlık bilgisi paylaşmana gerek yok"].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <CheckIcon size={18} className="text-red-600" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="surface-dark bg-ink-950 p-6 text-white sm:p-10 lg:self-start">
            {/* Fallback statik kabukta: JS kapalıyken de form görünür ve gönderilebilir */}
            <Suspense fallback={<LeadForm source="TRIAL" />}>
              <Form searchParams={searchParams} />
            </Suspense>
          </div>
        </Container>
      </Section>
      <FooterBrush />
    </>
  );
}
