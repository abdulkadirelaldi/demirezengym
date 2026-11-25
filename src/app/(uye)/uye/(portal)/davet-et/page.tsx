import type { Metadata } from "next";
import { Suspense } from "react";
import { getMemberMe, getMemberReferral } from "@/server/queries/member";
import { ReferralShare } from "@/components/member/referral-share";
import { GiftIcon } from "@/components/ui/icons";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Davet et" };

async function Content() {
  const [r, me] = await Promise.all([getMemberReferral(), getMemberMe()]);
  const stats = [
    { label: "Davet ettiğin", value: r.invited },
    { label: "Üye olan", value: r.joined },
    { label: "Kazandığın ödül", value: r.rewardsEarned },
    { label: "Teslim alınan", value: r.rewardsGiven },
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-8">
        <div className="bg-red-gradient relative overflow-hidden rounded-card p-8">
          <GiftIcon size={110} strokeWidth={1} className="pointer-events-none absolute -right-3 -bottom-5 text-white/15" />
          <p className="text-xs font-semibold tracking-widest text-white/85 uppercase">Senin ödülün</p>
          <p className="mt-2 font-display text-4xl">{r.rewardText}</p>
          <p className="mt-5 text-xs font-semibold tracking-widest text-white/85 uppercase">Arkadaşının avantajı</p>
          <p className="mt-1 text-lg">{r.friendText}</p>
        </div>
        <div className="rounded-card border border-ink-700 bg-ink-900 p-6 sm:p-8">
          <h2 className="mb-5 font-display text-3xl">Linkini paylaş</h2>
          <ReferralShare shareUrl={r.shareUrl} code={r.code} firstName={me.firstName} friendText={r.friendText} />
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-4 self-start">
        {stats.map((s) => (
          <div key={s.label} className="rounded-card border border-ink-700 bg-ink-900 p-5">
            <dt className="text-sm text-ink-400">{s.label}</dt>
            <dd className="mt-1 font-display text-5xl">{s.value}</dd>
          </div>
        ))}
        <p className="col-span-2 text-xs leading-relaxed text-ink-400">Arkadaşın davet linkinden deneme talebi bırakıp üye olduğunda ödülün kazanılır; ödül salonda teslim edilir.</p>
      </dl>
    </div>
  );
}

export default function ReferralPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-6xl">Arkadaşını getir</h1>
        <p className="mt-2 text-ink-400">Birlikte antrenman daha keyifli — üstelik ikiniz de kazanırsınız.</p>
      </div>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </div>
  );
}
