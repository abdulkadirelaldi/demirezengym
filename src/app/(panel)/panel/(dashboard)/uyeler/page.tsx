import Link from "next/link";
import { buttonBase, buttonVariants } from "@/components/panel/action-form";
import { inputClass } from "@/components/panel/fields";
import { MEMBER_STATUS, MEMBERSHIP_STATUS } from "@/components/panel/labels";
import { Badge, ButtonLink, EmptyState, FilterTabs, Notice, PageHeader, Pagination, Table, pageParam, sp, td, th } from "@/components/panel/ui";
import { formatTrMobile } from "@/lib/phone";
import { formatDateKeyTR } from "@/lib/time";
import { listMembers, PAGE_SIZE } from "@/server/queries/panel";

export const metadata = { title: "Üyeler" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const FILTERS = ["ACTIVE", "INVITED", "FROZEN", "EXPIRED", "DISABLED"] as const;

export default async function MembersPage({ searchParams }: PageProps<"/panel/uyeler">) {
  const params = await searchParams;
  const raw = sp(params.durum);
  const status = raw === "EXPIRING" ? "EXPIRING" : (FILTERS as readonly string[]).includes(raw ?? "") ? (raw as (typeof FILTERS)[number]) : undefined;
  const q = sp(params.q)?.slice(0, 80) ?? "";
  const page = pageParam(params.sayfa);
  const { items, total, counts } = await listMembers({ status, q, page });
  const qs = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ durum: status, q: q || undefined, ...extra })) if (v) u.set(k, v);
    const s = u.toString();
    return `/panel/uyeler${s ? `?${s}` : ""}`;
  };
  const all = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <>
      <PageHeader title="Üyeler" actions={<ButtonLink href="/panel/uyeler/yeni">+ Yeni üye</ButtonLink>} />
      {sp(params.silindi) ? <Notice>Üye ve tüm kişisel verileri silindi.</Notice> : null}
      <FilterTabs
        active={status ?? "ALL"}
        items={[
          { key: "ALL", label: "Tümü", href: qs({ durum: undefined, sayfa: undefined }), count: all },
          { key: "EXPIRING", label: "7 günde bitiyor", href: qs({ durum: "EXPIRING", sayfa: undefined }) },
          ...FILTERS.map((s) => ({ key: s, label: MEMBER_STATUS[s].label, href: qs({ durum: s, sayfa: undefined }), count: counts[s] ?? 0 })),
        ]}
      />
      <form className="mb-4 flex flex-wrap gap-2" action="/panel/uyeler">
        {status ? <input type="hidden" name="durum" value={status} /> : null}
        <input name="q" defaultValue={q} placeholder="Ad, telefon, e-posta veya davet kodu" className={`${inputClass} max-w-sm`} aria-label="Üye ara" />
        <button type="submit" className={`${buttonBase} ${buttonVariants.secondary}`}>Ara</button>
      </form>
      {items.length ? (
        <>
          <ul className="space-y-2 md:hidden">
            {items.map((m) => (
              <li key={m.id}>
                <Link href={`/panel/uyeler/${m.id}`} className="block rounded-card border border-ink-700 bg-ink-900 p-3 hover:border-red-600">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-white">{m.firstName} {m.lastName}</span>
                    <Badge tone={MEMBER_STATUS[m.status].tone}>{MEMBER_STATUS[m.status].label}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-400">{formatTrMobile(m.phone)}</p>
                  {m.current ? <p className="mt-1 text-xs text-ink-200">{m.current.planName} · {m.current.status === "EXPIRED" ? "bitti" : `${m.current.daysLeft} gün kaldı`}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <Table minWidth={720}>
              <thead className="border-b border-ink-700">
                <tr><th className={th}>Üye</th><th className={th}>Telefon</th><th className={th}>Hesap</th><th className={th}>Üyelik</th><th className={th}>Bitiş</th></tr>
              </thead>
              <tbody className="divide-y divide-ink-700">
                {items.map((m) => (
                  <tr key={m.id} className="hover:bg-ink-800/50">
                    <td className={td}><Link href={`/panel/uyeler/${m.id}`} className="font-medium text-white hover:underline">{m.firstName} {m.lastName}</Link></td>
                    <td className={`${td} text-ink-200`}>{formatTrMobile(m.phone)}</td>
                    <td className={td}><Badge tone={MEMBER_STATUS[m.status].tone}>{MEMBER_STATUS[m.status].label}</Badge></td>
                    <td className={td}>
                      {m.current ? (<><span className="text-ink-100">{m.current.planName}</span> <Badge tone={MEMBERSHIP_STATUS[m.current.status].tone}>{MEMBERSHIP_STATUS[m.current.status].label}</Badge></>) : <span className="text-ink-500">—</span>}
                    </td>
                    <td className={`${td} text-ink-400`}>{m.current ? `${formatDateKeyTR(m.current.endsOn)}${m.current.status !== "EXPIRED" ? ` (${m.current.daysLeft} gün)` : ""}` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          <Pagination page={page} total={total} pageSize={PAGE_SIZE} hrefFor={(p) => qs({ sayfa: String(p) })} />
        </>
      ) : (
        <EmptyState>Üye bulunamadı.</EmptyState>
      )}
    </>
  );
}
