import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  getLatestPosts, getPublicSchedule, getPublishedFaqs, getPublishedPlans, getPublishedServices, getPublishedTestimonials,
  getPublishedTransformations, getSiteSettings,
} from "@/server/queries/public";
import { SITE } from "@/content/site";
import { Hero } from "@/components/site/home/hero";
import {
  BlogSection, CalculatorsCard, ContactSection, FaqSection, FeaturesSection, PlansSection, QuizBand, SchedulePreview, ServicesSection,
  StatsBand, TestimonialsSection, TransformationsPreview,
} from "@/components/site/home/sections";
import { nextDays } from "@/components/site/schedule-days";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = pageMetadata({
  title: SITE.title,
  description: SITE.description,
  path: "/",
});

async function HeroData() {
  return <Hero settings={await getSiteSettings()} />;
}
async function Services() {
  return <ServicesSection services={await getPublishedServices()} />;
}
async function Stats() {
  return <StatsBand stats={(await getSiteSettings()).heroStats} />;
}
async function Transformations() {
  return <TransformationsPreview items={await getPublishedTransformations()} />;
}
async function Plans() {
  return <PlansSection plans={await getPublishedPlans()} />;
}
async function Schedule() {
  // Kontenjan anlık olduğundan istek anında okunur
  await connection();
  const now = new Date();
  const days = nextDays(now, 7);
  const sessions = await getPublicSchedule({ from: now, to: new Date(now.getTime() + 7 * 86400000) });
  return <SchedulePreview days={days} sessions={sessions} />;
}
async function Testimonials() {
  return <TestimonialsSection items={await getPublishedTestimonials()} />;
}
async function Blog() {
  return <BlogSection posts={await getLatestPosts(3)} />;
}
async function Faqs() {
  return <FaqSection faqs={await getPublishedFaqs()} />;
}
async function Contact() {
  return <ContactSection settings={await getSiteSettings()} />;
}

const block = (h: string, light = false) => (
  <div className={light ? "surface-light bg-ink-50 text-ink-900" : "bg-ink-950 text-white"}>
    <div className={`mx-auto max-w-7xl px-4 py-20 ${h}`}>
      <Skeleton className="size-full" />
    </div>
  </div>
);

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<div aria-hidden="true" className="bg-hero min-h-[100svh]" />}>
        <HeroData />
      </Suspense>
      <Suspense fallback={block("h-[40rem]", true)}>
        <Services />
      </Suspense>
      <FeaturesSection />
      <Suspense fallback={<div className="h-96 bg-ink-950" />}>
        <Stats />
      </Suspense>
      <Suspense fallback={block("h-[36rem]", true)}>
        <Plans />
      </Suspense>
      <QuizBand />
      <Suspense fallback={null}>
        <Transformations />
      </Suspense>
      {SALON_MODULE_ACTIVE ? (
        <Suspense fallback={block("h-[32rem]", true)}>
          <Schedule />
        </Suspense>
      ) : null}
      <Suspense fallback={null}>
        <Testimonials />
      </Suspense>
      <CalculatorsCard />
      <Suspense fallback={null}>
        <Blog />
      </Suspense>
      <Suspense fallback={block("h-[28rem]", true)}>
        <Faqs />
      </Suspense>
      <Suspense fallback={block("h-[40rem]")}>
        <Contact />
      </Suspense>
    </>
  );
}
