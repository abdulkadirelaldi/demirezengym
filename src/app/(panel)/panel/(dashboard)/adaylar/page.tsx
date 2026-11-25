import Link from "next/link";
import { LEAD_SOURCE, LEAD_STATUS, TIME_SLOT } from "@/components/panel/labels";
import { Badge, EmptyState, FilterTabs, Notice, PageHeader, Pagination, Table, pageParam, sp, td, th } from "@/components/panel/ui";
import { inputClass } from "@/components/panel/fields";
import { buttonBase, buttonVariants } from "@/components/panel/action-form";
import { formatTrMobile } from "@/lib/phone";
import { dbDateToKey, formatDateKeyTR, formatShortDateTR } from "@/lib/time";
import { LEAD_STATUSES } from "@/lib/validation";
import { listLeads, PAGE_SIZE } from "@/server/queries/panel";

export const metadata = { title: "Adaylar" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const SOURCES = ["TRIAL", "QUIZ", "CALCULATOR", "REFERRAL", "CONTACT", "PLAN"] as const;

export default async function LeadsPage({ searchParams }: PageProps<"/panel/adaylar">) {
  const params = await searchParams;
  const statusRaw = sp(params.durum);
  const status = (LEAD_STATUSES as readonly string[]).includes(statusRaw ?? "") ? (statusRaw as (typeof LEAD_STATUSES)[number]) : undefined;
  const sourceRaw = sp(params.kaynak);
  const source = (SOURCES as readonly string[]).includes(sourceRaw ?? "") ? (sourceRaw as (typeof SOURCES)[number]) : undefined;
  const q = sp(params.q)?.slice(0, 80) ?? "";
  const page = pageParam(params.sayfa);
  const { items, total, counts } = await listLeads({ status, source, q, page });
  const qs = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    const merged = { durum: status, kaynak: source, q: q || undefined, ...extra };
    for (const [k, v] of Object.entries(merged)) if (v) u.set(k, v);
    const s = u.toString();
    return `/panel/adaylar${s ? `?${s}` : ""}`;
  };
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <>
      <PageHeader title="Adaylar" description="Deneme, test, hesaplayıcı, davet ve iletişim formlarından gelen kişiler. 12 ay içinde üyeye dönüşmeyen adaylar otomatik silinir (KVKK)." />
      {sp(params.silindi) ? <Notice>Aday kaydı silindi.</Notice> : null}
      <FilterTabs
        active={status ?? "ALL"}
        items={[
          { key: "ALL", label: "Tümü", href: qs({ durum: undefined, sayfa: undefined }), count: all },
          ...LEAD_STATUSES.map((s) => ({ key: s, label: LEAD_STATUS[s].label, href: qs({ durum: s, sayfa: undefined }), count: counts[s] ?? 0 })),
        ]}
      />
      <form className="mb-4 flex flex-wrap gap-2" action="/panel/adaylar">
        {status ? <input type="hidden" name="durum" value={status} /> : null}
        <input name="q" defaultValue={q} placeholder="Ad, telefon veya e-posta" className={`${inputClass} max-w-xs`} aria-label="Ara" />
        <select name="kaynak" defaultValue={source ?? ""} className={`${inputClass} max-w-[12rem]`} aria-label="Kaynak">
          <option value="">Tüm kaynaklar</option>
          {SOURCES.map((s) => <option key={s} value={s}>{LEAD_SOURCE[s]}</option>)}
        </select>
        <button type="submit" className={`${buttonBase} ${buttonVariants.secondary}`}>Filtrele</button>
      </form>

      {items.length ? (
        <>
          {/* Mobil: kart listesi */}
          <ul className="space-y-2 md:hidden">
            {items.map((l) => (
              <li key={l.id} className="rounded-card border border-ink-700 bg-ink-900 p-3">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/panel/adaylar/${l.id}`} className="font-medium text-white hover:underline">{l.fullName}</Link>
                  <Badge tone={LEAD_STATUS[l.status].tone}>{LEAD_STATUS[l.status].label}</Badge>
                </div>
                <p className="mt-1 text-xs text-ink-400">{LEAD_SOURCE[l.source]} · {formatShortDateTR(l.createdAt)}</p>
                <a href={`tel:${l.phone}`} className="mt-1 inline-block text-sm text-red-300">{formatTrMobile(l.phone)}</a>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table minWidth={760}>
              <thead className="border-b border-ink-700">
                <tr><th className={th}>Ad soyad</th><th className={th}>Telefon</th><th className={th}>Kaynak</th><th className={th}>Tercih</th><th className={th}>Durum</th><th className={th}>Tarih</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-700">
                {items.map((l) => (
                  <tr key={l.id} className="hover:bg-ink-800/50">
                    <td className={td}><Link href={`/panel/adaylar/${l.id}`} className="font-medium text-white hover:underline">{l.fullName}</Link>{l.interestedPlan ? <span className="block text-xs text-ink-400">{l.interestedPlan.name}</span> : null}</td>
                    <td className={td}><a href={`tel:${l.phone}`} className="text-red-300 hover:underline">{formatTrMobile(l.phone)}</a></td>
                    <td className={`${td} text-ink-200`}>{LEAD_SOURCE[l.source]}</td>
                    <td className={`${td} text-ink-400`}>{l.preferredDate ? formatDateKeyTR(dbDateToKey(l.preferredDate)) : "—"}{l.preferredTimeSlot ? ` · ${TIME_SLOT[l.preferredTimeSlot] ?? ""}` : ""}</td>
                    <td className={td}><Badge tone={LEAD_STATUS[l.status].tone}>{LEAD_STATUS[l.status].label}</Badge></td>
                    <td className={`${td} text-ink-400`}>{formatShortDateTR(l.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} hrefFor={(p) => qs({ sayfa: String(p) })} />
        </>
      ) : (
        <EmptyState>Bu filtrede aday yok.</EmptyState>
      )}
    </>
  );
}
