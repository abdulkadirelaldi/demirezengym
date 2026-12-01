import Link from "next/link";
import { LEAD_SOURCE } from "@/components/panel/labels";
import { Badge, ButtonLink, Card, EmptyState, Notice, PageHeader, Stat, sp } from "@/components/panel/ui";
import { formatTrMobile } from "@/lib/phone";
import { formatDateKeyTR, formatShortDateTR, formatTimeTR } from "@/lib/time";
import { dbDateToKey } from "@/lib/time";
import { getDashboardData } from "@/server/queries/panel";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { isPanelOpen } from "@/lib/auth/open-panel";

export const metadata = { title: "Özet" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

export default async function DashboardPage({ searchParams }: PageProps<"/panel">) {
  const d = await getDashboardData();
  const noPermission = sp((await searchParams).yetki) === "yok";
  return (
    <>
      <PageHeader
        title={`Merhaba, ${d.admin.name.split(" ")[0]}`}
        description="Bugünün özeti"
        actions={SALON_MODULE_ACTIVE ? <><ButtonLink href="/panel/uyeler/yeni">+ Yeni üye</ButtonLink><ButtonLink href="/panel/dersler" secondary>Ders programı</ButtonLink></> : undefined}
      />
      {noPermission ? <Notice tone="warn">Bu sayfa için yetkiniz yok (yalnızca yönetici).</Notice> : null}
      {!d.twoFactorEnabled && !isPanelOpen() ? (
        <Notice tone="warn">
          Hesabınızda iki aşamalı doğrulama kapalı. <Link className="underline" href="/panel/hesap">Hesap</Link> sayfasından açmanız önerilir.
        </Notice>
      ) : null}

      <div className={`grid grid-cols-2 gap-3 ${SALON_MODULE_ACTIVE ? "lg:grid-cols-4" : ""}`}>
        <Stat label="Yeni aday" value={d.newLeadCount} href="/panel/adaylar?durum=NEW" />
        {SALON_MODULE_ACTIVE ? <Stat label="Aktif üye" value={d.activeMembers} href="/panel/uyeler" /> : null}
        <Stat
          label="Dönüşüm oranı (90 gün)"
          value={d.conversion.rate === null ? "—" : `%${d.conversion.rate}`}
          hint={`${d.conversion.converted} / ${d.conversion.leads} aday`}
        />
        {SALON_MODULE_ACTIVE ? <Stat label="Verilecek ödül" value={d.earnedRewards} href="/panel/referanslar?durum=EARNED" /> : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Yeni adaylar" actions={<Link href="/panel/adaylar" className="text-sm text-red-300 hover:underline">Tümü →</Link>}>
          {d.newLeads.length ? (
            <ul className="divide-y divide-ink-700">
              {d.newLeads.map((l) => (
                <li key={l.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/panel/adaylar/${l.id}`} className="font-medium text-white hover:underline">{l.fullName}</Link>
                    <p className="text-xs text-ink-400">{LEAD_SOURCE[l.source]} · {formatShortDateTR(l.createdAt)}</p>
                  </div>
                  <a href={`tel:${l.phone}`} className="shrink-0 text-sm text-red-300 hover:underline">{formatTrMobile(l.phone)}</a>
                </li>
              ))}
            </ul>
          ) : <EmptyState>Yeni aday yok.</EmptyState>}
        </Card>

        {SALON_MODULE_ACTIVE ? <>
        <Card title="Bugünkü dersler" actions={<Link href="/panel/dersler" className="text-sm text-red-300 hover:underline">Program →</Link>}>
          {d.todaySessions.length ? (
            <ul className="divide-y divide-ink-700">
              {d.todaySessions.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/panel/dersler/${s.id}`} className="font-medium text-white hover:underline">
                      {formatTimeTR(s.startsAt)} · {s.classType.name}
                    </Link>
                    <p className="text-xs text-ink-400">{s.trainer?.name ?? "Eğitmen atanmadı"}</p>
                  </div>
                  {s.status === "CANCELLED" ? <Badge tone="muted">İptal</Badge> : <Badge tone={s._count.bookings >= s.capacity ? "red" : "neutral"}>{s._count.bookings}/{s.capacity}</Badge>}
                </li>
              ))}
            </ul>
          ) : <EmptyState>Bugün ders yok.</EmptyState>}
        </Card>

        <Card title="Bitmek üzere olan üyelikler (7 gün)" className="lg:col-span-2">
          {d.expiring.length ? (
            <ul className="divide-y divide-ink-700">
              {d.expiring.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link href={`/panel/uyeler/${m.member.id}`} className="font-medium text-white hover:underline">{m.member.firstName} {m.member.lastName}</Link>
                    <p className="text-xs text-ink-400">{m.planName} · bitiş {formatDateKeyTR(dbDateToKey(m.endsOn))}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={m.daysLeft <= 2 ? "red" : "neutral"}>{m.daysLeft === 0 ? "Bugün bitiyor" : `${m.daysLeft} gün`}</Badge>
                    <a href={`tel:${m.member.phone}`} className="text-sm text-red-300 hover:underline">Ara</a>
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState>Önümüzdeki 7 günde biten üyelik yok.</EmptyState>}
        </Card>
        </> : null}
      </div>
    </>
  );
}
