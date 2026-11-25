"use server";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/auth/password";
import { db } from "@/lib/db";
import { adminPasswordField, staffCreateSchema, staffUpdateSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { FAILED, formId, formString, invalidate, isUniqueViolation, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

async function activeOwnerCount(excludeId?: string) {
  return db.adminUser.count({ where: { role: "OWNER", isActive: true, ...(excludeId ? { NOT: { id: excludeId } } : {}) } });
}

export async function createStaffAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin("OWNER");
  const p = parseForm(staffCreateSchema, formData);
  if (!p.ok) return p.state;
  try {
    const u = await db.adminUser.create({
      data: { name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await hashPassword(p.data.password) },
    });
    await audit(admin.id, "staff.create", { type: "AdminUser", id: u.id }, { role: u.role });
  } catch (err) {
    if (isUniqueViolation(err)) return { ok: false, message: "Bu e-posta ile bir hesap zaten var.", fieldErrors: { email: ["Kullanılıyor."] } };
    return { ok: false, message: FAILED };
  }
  invalidate();
  return { ok: true, message: "Personel hesabı oluşturuldu. Geçici şifreyi güvenli bir kanaldan iletin; ilk girişte değiştirmesini isteyin." };
}

export async function updateStaffAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin("OWNER");
  const p = parseForm(staffUpdateSchema, formData);
  if (!p.ok) return p.state;
  const target = await db.adminUser.findUnique({ where: { id: p.data.id }, select: { role: true, isActive: true } });
  if (!target) return { ok: false, message: NOT_FOUND };
  if (p.data.id === admin.id && (p.data.role !== "OWNER" || !p.data.isActive)) {
    return { ok: false, message: "Kendi rolünüzü düşüremez veya kendi hesabınızı pasifleştiremezsiniz." };
  }
  if (target.role === "OWNER" && (p.data.role !== "OWNER" || !p.data.isActive) && (await activeOwnerCount(p.data.id)) === 0) {
    return { ok: false, message: "En az bir aktif yönetici (OWNER) kalmalıdır." };
  }
  await db.adminUser.update({ where: { id: p.data.id }, data: { name: p.data.name, role: p.data.role, isActive: p.data.isActive } });
  if (!p.data.isActive || p.data.role !== target.role) await db.adminSession.deleteMany({ where: { userId: p.data.id } });
  await audit(admin.id, "staff.update", { type: "AdminUser", id: p.data.id }, { role: p.data.role, active: p.data.isActive });
  invalidate();
  return { ok: true, message: "Kaydedildi." };
}

/** Geçici şifre ata + kilidi aç + oturumları kapat */
export async function resetStaffPasswordAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin("OWNER");
  const id = formId(formData);
  if (!id) return { ok: false, message: NOT_FOUND };
  const pw = adminPasswordField.safeParse(formString(formData, "password", 200));
  if (!pw.success) return { ok: false, message: pw.error.issues[0]?.message ?? "Geçersiz şifre.", fieldErrors: { password: [pw.error.issues[0]?.message ?? ""] } };
  const r = await db.adminUser.updateMany({ where: { id }, data: { passwordHash: await hashPassword(pw.data), failedLoginCount: 0, lockedUntil: null } });
  if (!r.count) return { ok: false, message: NOT_FOUND };
  await db.adminSession.deleteMany({ where: { userId: id, ...(id === admin.id ? { NOT: { id: admin.sessionId } } : {}) } });
  await audit(admin.id, "staff.password_reset", { type: "AdminUser", id });
  return { ok: true, message: "Geçici şifre atandı; açık oturumları kapatıldı." };
}

/** Kaybedilen telefon için: personelin 2FA'sını sıfırla (bir sonraki girişte yeniden kurar). */
export async function resetStaffTwoFactorAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("OWNER");
  const id = formId(formData);
  if (!id || id === admin.id) return;
  await db.$transaction([
    db.recoveryCode.deleteMany({ where: { userId: id } }),
    db.adminUser.update({ where: { id }, data: { totpSecretEnc: null, totpEnabledAt: null, totpLastUsedStep: null } }),
    db.adminSession.deleteMany({ where: { userId: id } }),
  ]);
  await audit(admin.id, "staff.2fa_reset", { type: "AdminUser", id });
  invalidate();
}
