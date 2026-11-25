"use client";
import { useActionState, useState } from "react";
import { convertLeadAction, createMemberAction } from "@/server/actions/panel/members";
import { ActionForm, SubmitButton, type PanelFormState } from "./action-form";
import { SelectField, TextAreaField, TextField } from "./fields";
import { InviteResult } from "./invite-box";

type Opt = { id: string; name: string; durationDays?: number };

/** Üyelik alanları (paket seçilince süre otomatik dolar) */
export function MembershipFields({ plans, today, defaultPlanId, prefix = "" }: { plans: Opt[]; today: string; defaultPlanId?: string | null; prefix?: string }) {
  const [planId, setPlanId] = useState(defaultPlanId ?? "");
  const plan = plans.find((p) => p.id === planId);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField
        id={`${prefix}planId`}
        name="planId"
        label="Paket"
        value={planId}
        onChange={(e) => setPlanId(e.target.value)}
        options={[{ value: "", label: "Paket yok / elle gir" }, ...plans.map((p) => ({ value: p.id, label: `${p.name}${p.durationDays ? ` (${p.durationDays} gün)` : ""}` }))]}
      />
      {!planId ? <TextField id={`${prefix}planName`} name="planName" label="Üyelik adı" maxLength={120} placeholder="ör. Aylık üyelik" /> : <input type="hidden" name="planName" value="" />}
      <TextField id={`${prefix}startsOn`} name="startsOn" label="Başlangıç" type="date" defaultValue={today} />
      <TextField
        id={`${prefix}durationDays`}
        name="durationDays"
        key={planId}
        label="Süre (gün)"
        type="number"
        min={1}
        max={1100}
        placeholder={plan?.durationDays ? String(plan.durationDays) : "ör. 30"}
        hint={plan ? "Boş bırakılırsa paket süresi kullanılır." : "Paket seçilmediyse zorunlu."}
      />
      <TextField id={`${prefix}priceTl`} name="priceTl" label="Ödenen ücret (₺, isteğe bağlı)" inputMode="decimal" maxLength={15} hint="Bilgi amaçlı; ödeme salonda alınır." />
      <TextField id={`${prefix}membershipNote`} name="membershipNote" label="Not" maxLength={500} />
    </div>
  );
}

export function MemberCreateForm({ trainers, plans, today }: { trainers: Opt[]; plans: Opt[]; today: string }) {
  const controller = useActionState<PanelFormState, FormData>(createMemberAction, null);
  const [state] = controller;
  if (state?.ok && state.data?.inviteUrl) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-white">✓ {state.message}</p>
        <InviteResult data={state.data} showMemberLink />
        <button type="button" onClick={() => window.location.reload()} className="inline-block text-sm text-red-300 underline-offset-2 hover:underline">+ Başka bir üye ekle</button>
      </div>
    );
  }
  return (
    <ActionForm action={createMemberAction} controller={controller} className="space-y-6" aria-label="Yeni üye formu">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-sm font-semibold text-white">Kişisel bilgiler</legend>
        <TextField name="firstName" label="Ad" required maxLength={60} autoComplete="off" />
        <TextField name="lastName" label="Soyad" required maxLength={60} autoComplete="off" />
        <TextField name="phone" label="Cep telefonu" required inputMode="tel" maxLength={25} placeholder="0532 123 45 67" hint="Üye portalına giriş kimliği." />
        <TextField name="email" label="E-posta (isteğe bağlı)" type="email" maxLength={254} hint="Davet ve şifre sıfırlama e-postası için." />
        <TextField name="birthDate" label="Doğum tarihi (isteğe bağlı)" type="date" />
        <SelectField name="gender" label="Cinsiyet (isteğe bağlı)" options={[{ value: "", label: "Belirtilmedi" }, { value: "FEMALE", label: "Kadın" }, { value: "MALE", label: "Erkek" }, { value: "OTHER", label: "Diğer" }]} />
        <SelectField name="trainerId" label="Eğitmen (isteğe bağlı)" options={[{ value: "", label: "Atanmadı" }, ...trainers.map((t) => ({ value: t.id, label: t.name }))]} />
        <TextAreaField name="notes" label="İç not (üyeye gösterilmez)" rows={2} maxLength={2000} className="sm:col-span-2" hint="Sağlık detayı yazmayın (KVKK)." />
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-white">Üyelik (isteğe bağlı)</legend>
        <MembershipFields plans={plans} today={today} />
      </fieldset>
      <SubmitButton>Üyeyi oluştur ve davet linki üret</SubmitButton>
    </ActionForm>
  );
}

export function LeadConvertForm({
  lead, plans, today,
}: { lead: { id: string; firstName: string; lastName: string; phone: string; email: string | null; planId: string | null }; plans: Opt[]; today: string }) {
  const controller = useActionState<PanelFormState, FormData>(convertLeadAction, null);
  const [state] = controller;
  if (state?.ok && state.data?.inviteUrl) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-white">✓ {state.message}</p>
        <InviteResult data={state.data} showMemberLink />
      </div>
    );
  }
  return (
    <ActionForm action={convertLeadAction} controller={controller} className="space-y-4" aria-label="Üyeye dönüştür">
      <input type="hidden" name="leadId" value={lead.id} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="cv-firstName" name="firstName" label="Ad" required maxLength={60} defaultValue={lead.firstName} />
        <TextField id="cv-lastName" name="lastName" label="Soyad" required maxLength={60} defaultValue={lead.lastName} />
        <TextField id="cv-phone" name="phone" label="Cep telefonu" required maxLength={25} defaultValue={lead.phone} />
        <TextField id="cv-email" name="email" label="E-posta" type="email" maxLength={254} defaultValue={lead.email ?? ""} />
      </div>
      <MembershipFields plans={plans} today={today} defaultPlanId={lead.planId} prefix="cv-" />
      <SubmitButton>Üyeye dönüştür</SubmitButton>
    </ActionForm>
  );
}
