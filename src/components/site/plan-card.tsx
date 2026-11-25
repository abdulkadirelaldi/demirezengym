import type { PlanItem } from "@/server/queries/types";
import { CheckIcon } from "@/components/ui/icons";
import { cx } from "@/components/ui/cx";
import { PERIOD_LABELS } from "@/content/site";
import { formatPrice } from "./format";
import { PlanRequestButton } from "./plan-request";

export function PlanCard({ plan, level = 3 }: { plan: PlanItem; level?: 2 | 3 }) {
  const H = `h${level}` as const;
  const f = plan.isFeatured;
  return (
    <article
      className={cx(
        "relative flex h-full flex-col rounded-card border p-7 sm:p-8",
        f ? "bg-red-gradient border-red-500 text-white shadow-glow lg:-my-4 lg:py-12" : "border-current/12 bg-current/[0.03]",
      )}
      aria-label={`${plan.name}${f ? " — en popüler" : ""}`}
    >
      {f ? (
        <span className="absolute -top-3.5 left-7 inline-flex rounded-full bg-white px-3.5 py-1 text-xs font-bold tracking-wide text-ink-950 uppercase">
          En popüler
        </span>
      ) : null}
      <p className={cx("text-xs font-semibold tracking-[0.2em] uppercase", f ? "text-white" : "text-red-500 [.surface-light_&]:text-red-700")}>{PERIOD_LABELS[plan.period]}</p>
      <H className="mt-3 font-display text-4xl">{plan.name}</H>
      <div className="mt-6 min-h-16">
        {plan.priceKurus !== null ? (
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-5xl">{formatPrice(plan.priceKurus)}</span>
            {plan.oldPriceKurus && plan.oldPriceKurus > plan.priceKurus ? (
              <s className={cx("text-lg", f ? "text-white" : "text-current/75")}>
                <span className="sr-only">Eski fiyat: </span>
                {formatPrice(plan.oldPriceKurus)}
              </s>
            ) : null}
          </p>
        ) : (
          <p className="font-display text-4xl">Fiyat için arayın</p>
        )}
        {plan.period !== "SESSION_PACK" ? (
          <p className={cx("mt-1 text-sm", f ? "text-white" : "text-current/75")}>{plan.durationDays} gün geçerli</p>
        ) : null}
      </div>
      {plan.features.length ? (
        <ul className="mt-7 flex-1 space-y-3 text-sm">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5">
              <CheckIcon size={18} strokeWidth={2.4} className={cx("mt-px shrink-0", f ? "text-white" : "text-red-600")} />
              <span className={f ? "text-white" : "text-current/80"}>{feat}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex-1" />
      )}
      <div className="mt-8">
        <PlanRequestButton planId={plan.id} planName={plan.name} featured={f} />
      </div>
    </article>
  );
}
