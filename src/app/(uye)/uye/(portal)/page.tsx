import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getMemberDashboard } from "@/server/queries/member";
import { DaysRing } from "@/components/member/days-ring";
import { BookingList } from "@/components/member/booking";
import { METRICS, diff, nf1 } from "@/components/member/metrics";
import { MediaImage } from "@/components/site/media";
import { formatPlainDate, initials } from "@/components/site/format";
import { buttonClass } from "@/components/ui/button";
import { ArrowRightIcon, GiftIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";
import { cx } from "@/components/ui/cx";

export const metadata: Metadata = { title: "Özet" };

async function Dashboard() {
  const d = await getMemberDashboard();
  const deltas = METRICS.map((m) => ({ m, v: diff(d.firstProgress, d.latestProgress, m.key), cur: d.latestProgress?.[m.key] ?? null })).filter((x) => x.cur != null).slice(0, 4);
  return (
    <div className="space-y-12">
      <div>
        <p className="text-xs font-semibold tracking-[0.22em] text-red-500 uppercase">Üye portalı</p>
        <h1 className="mt-3 font-display text-6xl sm:text-7xl">Selam, {d.me.firstName}</h1>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <DaysRing membership={d.membership} />
        {d.me.trainer ? (
          <div className="flex items-center gap-5 rounded-card border border-ink-700 bg-ink-900 p-6">
            <div className="size-20 shrink-0 overflow-hidden rounded-full bg-ink-800">
              {d.me.trainer.photo ? (
                <MediaImage media={d.me.trainer.photo} alt={d.me.trainer.name} sizes="80px" className="size-full object-cover" />
              ) : (
                <span aria-hidden="true" className="flex size-full items-center justify-center font-display text-3xl text-ink-200">{initials(d.me.trainer.name)}</span>
              )}
            </div>
            <div>
              <p className="text-xs font-semibold tracking-widest text-red-500 uppercase">Eğitmenin</p>
              <p className="mt-1 font-display text-3xl">{d.me.trainer.name}</p>
              <p className="text-sm text-ink-400">{d.me.trainer.title}</p>
            </div>
          </div>
        ) : (
          <div className="rounded-card border border-ink-700 bg-ink-900 p-6">
            <p className="font-display text-3xl">Hedefin</p>
            <p className="mt-2 text-ink-200">{d.me.goals || "Henüz bir hedef yazmadın."}</p>
            <Link href="/uye/profil" className="mt-4 inline-flex text-sm font-semibold text-red-400 underline underline-offset-4">
              Hedefini düzenle
            </Link>
          </div>
        )}
      </div>

      <section aria-labelledby="yaklasan">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="yaklasan" className="font-display text-4xl">Yaklaşan derslerin</h2>
          <Link href="/uye/dersler" className="text-sm font-semibold text-ink-200 hover:text-white">
            Ders programı →
          </Link>
        </div>
        {d.upcomingBookings.length ? (
          <BookingList items={d.upcomingBookings} />
        ) : (
          <div className="rounded-card border border-dashed border-ink-700 p-8 text-center">
            <p className="text-ink-200">Yaklaşan rezervasyonun yok.</p>
            <Link href="/uye/dersler" className={buttonClass("primary", "md", "mt-5")}>
              Ders seç <ArrowRightIcon size={17} />
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="ilerleme-ozet">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="ilerleme-ozet" className="font-display text-4xl">İlerlemen</h2>
          <Link href="/uye/ilerleme" className="text-sm font-semibold text-ink-200 hover:text-white">
            Tüm kayıtlar →
          </Link>
        </div>
        {deltas.length ? (
          <>
            <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              {deltas.map(({ m, v, cur }) => {
                const good = v !== null && v !== 0 && (m.lowerIsBetter ? v < 0 : v > 0);
                return (
                  <li key={m.key} className="rounded-card border border-ink-700 bg-ink-900 p-5">
                    <p className="text-sm text-ink-400">{m.label}</p>
                    <p className="mt-1 font-display text-4xl">
                      {nf1.format(cur as number)} <span className="text-lg">{m.unit}</span>
                    </p>
                    {v !== null ? (
                      <p className={cx("mt-1 text-sm font-semibold", good ? "text-red-400" : "text-ink-200")}>
                        {v > 0 ? "+" : ""}
                        {nf1.format(v)} {m.unit} <span className="font-normal text-ink-400">ilk kayda göre</span>
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {d.latestProgress ? <p className="mt-3 text-xs text-ink-400">Son kayıt: {formatPlainDate(d.latestProgress.recordedOn)}</p> : null}
          </>
        ) : (
          <div className="rounded-card border border-dashed border-ink-700 p-8 text-center">
            <p className="text-ink-200">İlk ölçümünü ekle; değişimini buradan takip et.</p>
            <Link href="/uye/ilerleme" className={buttonClass("primary", "md", "mt-5")}>
              Ölçüm ekle
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="davet-kart" className="bg-red-gradient relative overflow-hidden rounded-card p-8 sm:p-10">
        <GiftIcon size={120} strokeWidth={1} className="pointer-events-none absolute -right-4 -bottom-6 text-white/15" />
        <h2 id="davet-kart" className="font-display text-4xl sm:text-5xl">Arkadaşını getir</h2>
        <p className="mt-3 max-w-xl text-white">{d.referral.rewardText}</p>
        <p className="mt-4 text-sm">
          Kodun: <strong className="font-display text-2xl tracking-wider">{d.referral.code}</strong> · {d.referral.invited} davet · {d.referral.joined} üye oldu
        </p>
        <Link href="/uye/davet-et" className={buttonClass("secondary", "md", "mt-6")}>
          Davet et <ArrowRightIcon size={17} />
        </Link>
      </section>
    </div>
  );
}

export default function MemberHome() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6" role="status">
          <span className="sr-only">Yükleniyor…</span>
          <Skeleton className="h-20 w-2/3" />
          <Skeleton className="h-48" />
          <Skeleton className="h-64" />
        </div>
      }
    >
      <Dashboard />
    </Suspense>
  );
}
