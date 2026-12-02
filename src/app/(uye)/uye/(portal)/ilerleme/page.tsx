import type { Metadata } from "next";
import { Suspense } from "react";
import { getMemberProgress } from "@/server/queries/member";
import { ProgressChart } from "@/components/member/progress-chart";
import { ProgressForm } from "@/components/member/progress-form";
import { ProgressHistory } from "@/components/member/progress-history";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "İlerleme" };

async function Data() {
  const points = await getMemberProgress();
  return (
    <>
      <ProgressChart points={points} />
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <ProgressForm />
        <section aria-labelledby="gecmis">
          <h2 id="gecmis" className="mb-5 font-display text-2xl">
            Geçmiş
          </h2>
          <ProgressHistory points={points} />
        </section>
      </div>
    </>
  );
}

export default function ProgressPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-5xl">İlerleme</h1>
        <p className="mt-2 text-ink-400">Ölçümlerini ve fotoğraflarını kaydet; değişimini grafikte gör. Kayıtların yalnızca sana ve eğitmenine görünür.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Data />
      </Suspense>
    </div>
  );
}
