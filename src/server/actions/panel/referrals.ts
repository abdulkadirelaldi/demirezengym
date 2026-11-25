"use server";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/server/audit";
import { formId, invalidate } from "@/server/panel-helpers";

export async function markRewardGivenAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.referralReward.updateMany({ where: { id, status: "EARNED" }, data: { status: "GIVEN", givenAt: new Date() } });
  if (r.count) await audit(admin.id, "referral.given", { type: "ReferralReward", id });
  invalidate();
}

export async function voidRewardAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.referralReward.updateMany({ where: { id, status: { in: ["PENDING", "EARNED"] } }, data: { status: "VOID" } });
  if (r.count) await audit(admin.id, "referral.void", { type: "ReferralReward", id });
  invalidate();
}

export async function undoRewardGivenAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData);
  if (!id) return;
  const r = await db.referralReward.updateMany({ where: { id, status: "GIVEN" }, data: { status: "EARNED", givenAt: null } });
  if (r.count) await audit(admin.id, "referral.undo_given", { type: "ReferralReward", id });
  invalidate();
}
