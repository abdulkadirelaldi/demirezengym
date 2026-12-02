import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMemberBookings } from "@/server/queries/member";
import { BookingList } from "@/components/member/booking";
import { buttonClass } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Rezervasyonlarım" };

async function Lists() {
  const { upcoming, past } = await getMemberBookings();
  return (
    <>
      <section aria-labelledby="gelecek">
        <h2 id="gelecek" className="mb-5 font-display text-2xl">
          Yaklaşan
        </h2>
        {upcoming.length ? (
          <BookingList items={upcoming} />
        ) : (
          <div className="rounded-card border border-dashed border-ink-700 p-8 text-center">
            <p className="text-ink-200">Yaklaşan rezervasyonun yok.</p>
            <Link href="/uye/dersler" className={buttonClass("primary", "md", "mt-5")}>
              Ders seç
            </Link>
          </div>
        )}
      </section>
      {past.length ? (
        <section aria-labelledby="gecmis">
          <h2 id="gecmis" className="mb-5 font-display text-2xl">
            Son 30 gün
          </h2>
          <BookingList items={past} past />
        </section>
      ) : null}
    </>
  );
}

export default function BookingsPage() {
  return (
    <div className="space-y-10">
      <h1 className="font-display text-5xl">Rezervasyonlarım</h1>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Lists />
      </Suspense>
    </div>
  );
}
