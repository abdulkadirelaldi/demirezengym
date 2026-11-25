import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getMemberSchedule } from "@/server/queries/member";
import { MemberSchedule } from "@/components/member/booking";
import { nextDays } from "@/components/site/schedule-days";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Dersler" };

async function Week() {
  await connection();
  const now = new Date();
  const days = nextDays(now, 7);
  const sessions = await getMemberSchedule({ from: now, to: new Date(now.getTime() + 7 * 86400000) });
  if (!sessions.length) return <p className="rounded-card border border-dashed border-ink-700 p-8 text-center text-ink-200">Bu hafta için rezervasyona açık ders yok.</p>;
  return <MemberSchedule days={days} sessions={sessions} />;
}

export default function ClassesPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-6xl">Dersler</h1>
        <p className="mt-2 text-ink-400">Rezervasyon ders başlangıcından en geç 30 dakika önce yapılır; iptal için en az 2 saat kalmalı.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-[28rem]" />}>
        <Week />
      </Suspense>
    </div>
  );
}
