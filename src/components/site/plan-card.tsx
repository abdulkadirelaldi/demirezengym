import type { PlanItem } from "@/server/queries/types";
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
        "relative flex h-full flex-col border-2 p-7 sm:p-8",
        f ? "surface-dark border-red-600 bg-ink-950 text-white" : "border-ink-950 bg-white",
      )}
      aria-label={`${plan.name}${f ? " — en popüler" : ""}`}
    >
      {f ? (
        <span className="absolute -top-3.5 left-7 inline-flex bg-red-600 px-3.5 py-1 text-xs font-bold tracking-widest text-white uppercase">
          En popüler
        </span>
      ) : null}
      <p className={cx("text-xs font-bold tracking-widest uppercase", f ? "text-red-500" : "text-red-700")}>{PERIOD_LABELS[plan.period]}</p>
      <H className="mt-2 font-display text-4xl">{plan.name}</H>
      <div className="mt-6 min-h-16">
        {plan.priceKurus !== null ? (
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-display text-4xl">{formatPrice(plan.priceKurus)}</span>
            {plan.oldPriceKurus && plan.oldPriceKurus > plan.priceKurus ? (
              <s className={cx("text-lg", f ? "text-white" : "text-current/75")}>
                <span className="sr-only">Eski fiyat: </span>
                {formatPrice(plan.oldPriceKurus)}
              </s>
            ) : null}
          </p>
        ) : (
          <p className="font-display text-3xl">Fiyat için arayın</p>
        )}
        {plan.period !== "SESSION_PACK" ? (
          <p className={cx("mt-1 text-sm", f ? "text-white" : "text-current/75")}>{plan.durationDays} gün geçerli</p>
        ) : null}
      </div>
      {plan.features.length ? (
        <ul className="mt-7 flex-1 space-y-3 text-sm">
          {plan.features.map((feat) => (
            <li key={feat} className="flex items-start gap-2.5">
              <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 bg-red-600" />
              <span className={f ? "text-white" : "text-current/80"}>{feat}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex-1" />
      )}
      <div className="mt-8">
        <PlanRequestButton planId={plan.id} planName={plan.name} />
      </div>
    </article>
  );
}
