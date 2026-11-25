import type { MemberMembership } from "@/server/queries/types";
import { formatPlainDate } from "@/components/site/format";

const STATUS: Record<NonNullable<MemberMembership>["status"], string> = { ACTIVE: "Aktif", FROZEN: "Donduruldu", EXPIRED: "Süresi doldu" };

/** Üyelik kalan gün halkası (kütüphanesiz SVG) */
export function DaysRing({ membership }: { membership: MemberMembership }) {
  if (!membership) {
    return (
      <div className="flex flex-col items-center justify-center rounded-card border border-ink-700 bg-ink-900 p-8 text-center">
        <p className="font-display text-3xl">Aktif üyelik yok</p>
        <p className="mt-2 text-sm text-ink-400">Üyeliğini başlatmak ya da yenilemek için salonla görüş.</p>
      </div>
    );
  }
  const start = new Date(`${membership.startsOn}T00:00:00Z`).getTime();
  const end = new Date(`${membership.endsOn}T00:00:00Z`).getTime();
  const totalDays = Math.max(1, Math.round((end - start) / 86400000));
  const ratio = Math.min(1, Math.max(0, membership.daysLeft / totalDays));
  const R = 52;
  const C = 2 * Math.PI * R;
  const low = membership.daysLeft <= 7;
  return (
    <div className="flex items-center gap-6 rounded-card border border-ink-700 bg-ink-900 p-6">
      <div className="relative size-36 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r={R} fill="none" stroke="var(--color-ink-800)" strokeWidth="10" />
          <circle cx="60" cy="60" r={R} fill="none" stroke={low ? "var(--color-red-400)" : "var(--color-red-600)"} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${ratio * C} ${C}`} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-5xl leading-none">{membership.daysLeft}</span>
          <span className="text-xs font-semibold text-ink-400 uppercase">gün kaldı</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold tracking-widest text-red-500 uppercase">{STATUS[membership.status]}</p>
        <p className="mt-1 font-display text-3xl">{membership.planName}</p>
        <p className="mt-2 text-sm text-ink-400">
          {formatPlainDate(membership.startsOn)} – {formatPlainDate(membership.endsOn)}
        </p>
        {low && membership.status === "ACTIVE" ? <p className="mt-3 text-sm font-semibold text-red-400">Üyeliğin bitmek üzere — yenilemek için salonla görüş.</p> : null}
      </div>
    </div>
  );
}
