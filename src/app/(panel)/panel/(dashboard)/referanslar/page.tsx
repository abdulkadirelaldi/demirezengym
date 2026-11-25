import Link from "next/link";
import { buttonBase, buttonVariants, ConfirmButton } from "@/components/panel/action-form";
import { LEAD_STATUS, REWARD_STATUS } from "@/components/panel/labels";
import { Badge, Card, EmptyState, FilterTabs, PageHeader, Pagination, pageParam, sp } from "@/components/panel/ui";
import { formatTrMobile } from "@/lib/phone";
import { formatShortDateTR } from "@/lib/time";
import { markRewardGivenAction, undoRewardGivenAction, voidRewardAction } from "@/server/actions/panel/referrals";
import { listRewards, PAGE_SIZE } from "@/server/queries/panel";

export const metadata = { title: "Referanslar" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const STATUSES = ["EARNED", "PENDING", "GIVEN", "VOID"] as const;

export default async function ReferralsPage({ searchParams }: PageProps<"/panel/referanslar">) {
  const params = await searchParams;
  const raw = sp(params.durum);
  const status = (STATUSES as readonly string[]).includes(raw ?? "") ? (raw as (typeof STATUSES)[number]) : undefined;
  const page = pageParam(params.sayfa);
  const { items, total, counts, top } = await listRewards({ status, page });
  const href = (s?: string, p?: number) => {
    const u = new URLSearchParams();
    if (s) u.set("durum", s);
    if (p && p > 1) u.set("sayfa", String(p));
    const q = u.toString();
    return `/panel/referanslar${q ? `?${q}` : ""}`;
  };
  return (
    <>
      <PageHeader title="Referanslar" description="Arkadaşını getir: davetle gelen aday üye olunca ödül “hak edildi” olur; ödülü verince işaretleyin." />
      <div className="grid gap-6 lg:grid-cols-[1fr,18rem]">
        <div>
          <FilterTabs
            active={status ?? "ALL"}
            items={[{ key: "ALL", label: "Tümü", href: href() }, ...STATUSES.map((s) => ({ key: s, label: REWARD_STATUS[s].label, href: href(s), count: counts[s] ?? 0 }))]}
          />
          {items.length ? (
            <ul className="space-y-2">
              {items.map((r) => (
                <li key={r.id} className="rounded-card border border-ink-700 bg-ink-900 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 text-sm">
                      <p className="text-white">
                        <Link className="font-medium hover:underline" href={`/panel/uyeler/${r.referrer.id}`}>{r.referrer.firstName} {r.referrer.lastName}</Link>
                        <span className="text-ink-400"> → </span>
                        <Link className="hover:underline" href={`/panel/adaylar/${r.lead.id}`}>{r.lead.fullName}</Link>
                      </p>
                      <p className="text-xs text-ink-400">{formatTrMobile(r.referrer.phone)} · {formatShortDateTR(r.createdAt)} · aday: {LEAD_STATUS[r.lead.status].label}</p>
                      {r.rewardText ? <p className="mt-1 text-xs text-ink-200">Ödül: {r.rewardText}</p> : null}
                      {r.givenAt ? <p className="text-xs text-ink-400">Verildi: {formatShortDateTR(r.givenAt)}</p> : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={REWARD_STATUS[r.status].tone}>{REWARD_STATUS[r.status].label}</Badge>
                      {r.status === "EARNED" ? (
                        <form action={markRewardGivenAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <button type="submit" className={`${buttonBase} ${buttonVariants.primary} min-h-8 px-3 py-1 text-xs`}>Verildi işaretle</button>
                        </form>
                      ) : null}
                      {r.status === "GIVEN" ? (
                        <form action={undoRewardGivenAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <button type="submit" className={`${buttonBase} ${buttonVariants.ghost} min-h-8 px-3 py-1 text-xs`}>Geri al</button>
                        </form>
                      ) : null}
                      {r.status === "PENDING" || r.status === "EARNED" ? (
                        <form action={voidRewardAction}>
                          <input type="hidden" name="id" value={r.id} />
                          <ConfirmButton size="sm" variant="ghost" message="Bu ödül geçersiz sayılsın mı?">Geçersiz</ConfirmButton>
                        </form>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState>Kayıt yok.</EmptyState>}
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} hrefFor={(p) => href(status, p)} />
        </div>
        <Card title="En çok getirenler" className="h-fit">
          {top.length ? (
            <ol className="space-y-2 text-sm">
              {top.map((t, i) => (
                <li key={t.member?.id ?? i} className="flex justify-between gap-2">
                  {t.member ? <Link className="truncate text-white hover:underline" href={`/panel/uyeler/${t.member.id}`}>{i + 1}. {t.member.firstName} {t.member.lastName}</Link> : <span>—</span>}
                  <span className="text-ink-400">{t.count} üye</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-ink-400">Henüz yok.</p>}
        </Card>
      </div>
    </>
  );
}
