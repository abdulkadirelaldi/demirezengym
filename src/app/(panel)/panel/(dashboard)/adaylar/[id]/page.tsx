import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/panel/action-form";
import { SelectField, TextAreaField } from "@/components/panel/fields";
import { GOAL_TAG_LABELS, LEAD_SOURCE, LEAD_STATUS, REWARD_STATUS, TIME_SLOT } from "@/components/panel/labels";
import { LeadConvertForm } from "@/components/panel/member-forms";
import { Badge, ButtonLink, Card, Notice, PageHeader, isId } from "@/components/panel/ui";
import { formatTrMobile, whatsappLink } from "@/lib/phone";
import { dbDateToKey, formatDateKeyTR, formatDateTimeTR, todayKey } from "@/lib/time";
import { LEAD_STATUSES } from "@/lib/validation";
import { deleteLeadAction, updateLeadAction } from "@/server/actions/panel/leads";
import { splitFullName } from "@/server/members";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import { getLead, getPlanOptions } from "@/server/queries/panel";
import type { GoalTag } from "@/server/queries/types";

export const metadata = { title: "Aday" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const QUIZ_LABELS: Record<string, Record<string, string>> = {
  level: { beginner: "Yeni başlıyor", intermediate: "Orta", advanced: "İleri" },
  style: { solo: "Kendi başına", pt: "Kişisel antrenör", group: "Grup dersi" },
  limitation: { none: "Yok", injury: "Ağrı/sakatlık", postpartum: "Doğum sonrası", senior: "İleri yaş" },
  preferredTime: TIME_SLOT,
};

function PayloadView({ payload }: { payload: unknown }) {
  if (!payload || typeof payload !== "object") return null;
  const p = payload as Record<string, unknown>;
  const rows: [string, string][] = [];
  const quiz = p.quizAnswers as Record<string, unknown> | undefined;
  if (quiz) {
    rows.push(["Hedef", GOAL_TAG_LABELS[quiz.goal as GoalTag] ?? String(quiz.goal)]);
    rows.push(["Seviye", QUIZ_LABELS.level[String(quiz.level)] ?? String(quiz.level)]);
    rows.push(["Haftada", `${quiz.daysPerWeek} gün`]);
    rows.push(["Zaman", QUIZ_LABELS.preferredTime[String(quiz.preferredTime)] ?? String(quiz.preferredTime)]);
    rows.push(["Tarz", QUIZ_LABELS.style[String(quiz.style)] ?? String(quiz.style)]);
    rows.push(["Kısıt", QUIZ_LABELS.limitation[String(quiz.limitation)] ?? String(quiz.limitation)]);
  }
  if (p.plan && typeof p.plan === "object") rows.push(["İlgilendiği paket", String((p.plan as { name?: string }).name ?? "")]);
  if (typeof p.calculator === "string") {
    const r = p.result as Record<string, unknown> | undefined;
    rows.push(["Hesaplayıcı", p.calculator === "bmi" ? "VKİ" : p.calculator === "calorie" ? "Kalori" : "1RM"]);
    if (r && typeof r.bmi === "number") rows.push(["VKİ", String(r.bmi)]);
    if (r && typeof r.target === "number") rows.push(["Önerilen kalori", `${r.target} kcal`]);
    if (r && typeof r.oneRm === "number") rows.push(["Tahmini 1RM", `${r.oneRm} kg`]);
  }
  if (!rows.length) return null;
  return (
    <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-1 text-sm">
      {rows.flatMap(([k, v]) => [<dt key={`${k}-k`} className="text-ink-400">{k}</dt>, <dd key={`${k}-v`} className="text-white">{v}</dd>])}
    </dl>
  );
}

export default async function LeadPage({ params }: PageProps<"/panel/adaylar/[id]">) {
  const { id } = await params;
  if (!isId(id)) notFound();
  const [data, plans] = await Promise.all([getLead(id), getPlanOptions()]);
  if (!data) notFound();
  const { lead, existingMember, otherLeads } = data;
  const st = LEAD_STATUS[lead.status];
  const { firstName, lastName } = splitFullName(lead.fullName);
  const waText = `Merhaba ${firstName}, Demirezen Gym'den yazıyoruz. Ücretsiz deneme talebin için teşekkürler! Sana uygun gün ve saati birlikte belirleyelim mi?`;

  return (
    <>
      <PageHeader
        title={lead.fullName}
        description={<>{LEAD_SOURCE[lead.source]} · {formatDateTimeTR(lead.createdAt)} <Badge tone={st.tone}>{st.label}</Badge></>}
        actions={<ButtonLink href="/panel/adaylar" secondary>← Adaylar</ButtonLink>}
      />
      {SALON_MODULE_ACTIVE && existingMember && !lead.convertedMember ? (
        <Notice tone="warn">
          Bu telefon numarasıyla kayıtlı bir üye var: <Link className="underline" href={`/panel/uyeler/${existingMember.id}`}>{existingMember.firstName} {existingMember.lastName}</Link>
        </Notice>
      ) : null}
      {otherLeads ? <Notice>Bu numaradan {otherLeads} başka aday kaydı daha var.</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="İletişim">
          <dl className="grid grid-cols-[auto,1fr] gap-x-4 gap-y-2 text-sm">
            <dt className="text-ink-400">Telefon</dt>
            <dd><a href={`tel:${lead.phone}`} className="text-red-300 hover:underline">{formatTrMobile(lead.phone)}</a></dd>
            <dt className="text-ink-400">E-posta</dt>
            <dd className="break-all">{lead.email ? <a className="text-red-300 hover:underline" href={`mailto:${lead.email}`}>{lead.email}</a> : "—"}</dd>
            <dt className="text-ink-400">Deneme tercihi</dt>
            <dd>{lead.preferredDate ? formatDateKeyTR(dbDateToKey(lead.preferredDate)) : "—"}{lead.preferredTimeSlot ? ` · ${TIME_SLOT[lead.preferredTimeSlot] ?? ""}` : ""}</dd>
            <dt className="text-ink-400">Ticari ileti onayı</dt>
            <dd>{lead.marketingConsent ? "Var" : "Yok"}</dd>
            <dt className="text-ink-400">KVKK onayı</dt>
            <dd>{formatDateTimeTR(lead.kvkkConsentAt)}</dd>
            {lead.referralReward ? (
              <>
                <dt className="text-ink-400">Davet eden</dt>
                <dd>
                  <Link className="text-red-300 hover:underline" href={`/panel/uyeler/${lead.referralReward.referrer.id}`}>{lead.referralReward.referrer.firstName} {lead.referralReward.referrer.lastName}</Link>{" "}
                  <Badge tone={REWARD_STATUS[lead.referralReward.status].tone}>{REWARD_STATUS[lead.referralReward.status].label}</Badge>
                </dd>
              </>
            ) : lead.referralCode ? (<><dt className="text-ink-400">Davet kodu</dt><dd>{lead.referralCode} (geçersiz)</dd></>) : null}
          </dl>
          {lead.message ? <p className="mt-4 whitespace-pre-wrap rounded-xl bg-ink-950 p-3 text-sm text-ink-100">{lead.message}</p> : null}
          <div className="mt-4"><PayloadView payload={lead.payload} /></div>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={`tel:${lead.phone}`} className="inline-flex min-h-10 items-center rounded-full bg-red-600 px-4 text-sm font-medium text-white hover:bg-red-700">Ara</a>
            <a href={whatsappLink(lead.phone, waText)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center rounded-full border border-ink-700 bg-ink-800 px-4 text-sm text-white hover:bg-ink-700">WhatsApp</a>
          </div>
        </Card>

        <Card title="Durum ve not">
          <ActionForm action={updateLeadAction} className="space-y-4" aria-label="Aday durumu">
            <input type="hidden" name="id" value={lead.id} />
            <SelectField
              name="status"
              label="Durum"
              defaultValue={lead.status}
              options={LEAD_STATUSES.filter((s) => s !== "CONVERTED" || lead.convertedMember).map((s) => ({ value: s, label: LEAD_STATUS[s].label }))}
            />
            <TextAreaField name="staffNote" label="Personel notu" rows={4} maxLength={2000} defaultValue={lead.staffNote ?? ""} hint="Sağlık detayı yazmayın (KVKK)." />
            <SubmitButton>Kaydet</SubmitButton>
          </ActionForm>
        </Card>

        {SALON_MODULE_ACTIVE ? <Card title="Üyeye dönüştür" className="lg:col-span-2">
          {lead.convertedMember ? (
            <p className="text-sm text-ink-200">
              Bu aday üye oldu: <Link className="text-red-300 hover:underline" href={`/panel/uyeler/${lead.convertedMember.id}`}>{lead.convertedMember.firstName} {lead.convertedMember.lastName}</Link>
            </p>
          ) : (
            <LeadConvertForm
              lead={{ id: lead.id, firstName, lastName, phone: lead.phone, email: lead.email, planId: lead.interestedPlan?.id ?? null }}
              plans={plans}
              today={todayKey()}
            />
          )}
        </Card> : null}
      </div>

      <Card title="Tehlikeli bölge" className="mt-6">
        <form action={deleteLeadAction} className="flex flex-wrap items-center justify-between gap-3">
          <input type="hidden" name="id" value={lead.id} />
          <p className="text-sm text-ink-200">Aday kaydı ve içindeki kişisel veriler kalıcı olarak silinir.</p>
          <ConfirmButton message="Bu aday kaydı kalıcı olarak silinsin mi?">Kalıcı sil</ConfirmButton>
        </form>
      </Card>
    </>
  );
}
