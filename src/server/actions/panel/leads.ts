"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { leadUpdateSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { formId, invalidate, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

export async function updateLeadAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(leadUpdateSchema, formData);
  if (!p.ok) return p.state;
  const lead = await db.lead.findUnique({ where: { id: p.data.id }, select: { status: true, convertedMemberId: true } });
  if (!lead) return { ok: false, message: NOT_FOUND };
  if (p.data.status === "CONVERTED" && !lead.convertedMemberId) {
    return { ok: false, message: "“Üye oldu” durumu için “Üyeye dönüştür” bölümünü kullanın.", fieldErrors: { status: ["Üyeye dönüştür ile yapılır."] } };
  }
  await db.$transaction(async (tx) => {
    await tx.lead.update({ where: { id: p.data.id }, data: { status: p.data.status, staffNote: p.data.staffNote } });
    // Kaybedilen aday: bekleyen referans ödülü geçersiz
    if (p.data.status === "LOST") await tx.referralReward.updateMany({ where: { leadId: p.data.id, status: "PENDING" }, data: { status: "VOID" } });
  });
  await audit(admin.id, "lead.update", { type: "Lead", id: p.data.id }, { from: lead.status, to: p.data.status });
  invalidate();
  return { ok: true, message: "Aday güncellendi." };
}

/** Hızlı durum değişikliği (liste ekranındaki düğmeler) */
export async function setLeadStatusAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  const status = formData.get("status");
  if (!id || typeof status !== "string" || !["NEW", "CONTACTED", "TRIAL_BOOKED", "TRIAL_DONE", "LOST"].includes(status)) return;
  const r = await db.lead.updateMany({
    where: { id, status: { not: "CONVERTED" } },
    data: { status: status as "NEW" | "CONTACTED" | "TRIAL_BOOKED" | "TRIAL_DONE" | "LOST" },
  });
  if (status === "LOST") await db.referralReward.updateMany({ where: { leadId: id, status: "PENDING" }, data: { status: "VOID" } });
  if (r.count) await audit(admin.id, "lead.status", { type: "Lead", id }, { to: status });
  invalidate();
}

/** KVKK: aday kaydı kalıcı silinir. */
export async function deleteLeadAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.lead.deleteMany({ where: { id } });
  if (r.count) await audit(admin.id, "lead.delete", { type: "Lead", id });
  invalidate();
  redirect("/panel/adaylar?silindi=1");
}
