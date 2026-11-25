"use server";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { memberInviteEmail, sendEmail } from "@/lib/email";
import { logError } from "@/lib/log";
import { deletePrivateFiles } from "@/lib/media";
import { issueMemberToken } from "@/lib/member-auth/tokens";
import { addDaysToKey, dbDateToKey, diffDays, keyToDbDate, todayKey } from "@/lib/time";
import {
  adminProgressSchema, extendSchema, freezeSchema, leadConvertSchema, memberCreateSchema, membershipAddSchema, memberUpdateSchema,
} from "@/lib/validation";
import { audit } from "@/server/audit";
import { TAGS } from "@/server/cache-tags";
import { addMembership, uniqueReferralCode } from "@/server/members";
import { FAILED, formId, formString, invalidate, isUniqueViolation, NOT_FOUND, parseForm, type PanelActionState } from "@/server/panel-helpers";

const PHONE_TAKEN = "Bu telefon numarasıyla kayıtlı bir üye zaten var.";
const EMAIL_TAKEN = "Bu e-posta başka bir üyede kayıtlı.";

function uniqueError(err: unknown): PanelActionState | null {
  if (!isUniqueViolation(err)) return null;
  const target = String((err as { meta?: { target?: unknown } }).meta?.target ?? "");
  if (target.includes("email")) return { ok: false, message: EMAIL_TAKEN, fieldErrors: { email: [EMAIL_TAKEN] } };
  return { ok: false, message: PHONE_TAKEN, fieldErrors: { phone: [PHONE_TAKEN] } };
}

/** Yeni üye (+ isteğe bağlı üyelik) → davet linki döner (yalnızca bir kez gösterilir). */
export async function createMemberAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(memberCreateSchema, formData);
  if (!p.ok) return p.state;
  const d = p.data;
  try {
    const { member, invite } = await db.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          firstName: d.firstName, lastName: d.lastName, phone: d.phone, email: d.email,
          birthDate: d.birthDate ? keyToDbDate(d.birthDate) : null, gender: d.gender, trainerId: d.trainerId, notes: d.notes,
          referralCode: await uniqueReferralCode(tx), status: "INVITED",
        },
      });
      await addMembership(tx, member.id, d);
      const invite = await issueMemberToken(member.id, "INVITE", tx);
      return { member, invite };
    });
    await audit(admin.id, "member.create", { type: "Member", id: member.id });
    invalidate();
    return {
      ok: true,
      message: "Üye oluşturuldu. Davet linkini üyeye iletin.",
      data: { memberId: member.id, inviteUrl: invite.url, firstName: member.firstName, phone: member.phone, email: member.email ?? "" },
    };
  } catch (err) {
    const u = uniqueError(err);
    if (u) return u;
    logError("uye-olustur", err);
    return { ok: false, message: FAILED };
  }
}

export async function updateMemberAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(memberUpdateSchema, formData);
  if (!p.ok) return p.state;
  const { id, disabled, ...d } = p.data;
  const current = await db.member.findUnique({ where: { id }, select: { status: true } });
  if (!current) return { ok: false, message: NOT_FOUND };
  const status = disabled ? "DISABLED" : current.status === "DISABLED" ? "ACTIVE" : current.status;
  try {
    await db.member.update({
      where: { id },
      data: {
        ...d, birthDate: d.birthDate ? keyToDbDate(d.birthDate) : null, status,
        ...(current.status === "DISABLED" && !disabled ? { failedLoginCount: 0, lockedUntil: null } : {}),
      },
    });
    if (disabled) await db.memberSession.deleteMany({ where: { memberId: id } });
  } catch (err) {
    const u = uniqueError(err);
    if (u) return u;
    logError("uye-guncelle", err);
    return { ok: false, message: FAILED };
  }
  await audit(admin.id, "member.update", { type: "Member", id }, { status });
  invalidate(TAGS.referrers);
  return { ok: true, message: "Üye bilgileri kaydedildi." };
}

/** Davet linki üret (önceki linkler geçersiz olur). intent=email ise e-postayla da gönderilir. */
export async function issueInviteAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const id = formId(formData, "memberId");
  if (!id) return { ok: false, message: NOT_FOUND };
  const m = await db.member.findUnique({ where: { id }, select: { id: true, firstName: true, phone: true, email: true, status: true, passwordHash: true } });
  if (!m) return { ok: false, message: NOT_FOUND };
  if (m.status === "DISABLED") return { ok: false, message: "Hesabı kapalı üyeye davet gönderilemez." };
  const intent = formString(formData, "intent", 10);
  // Şifresi olan üyeye "davet" yerine sıfırlama bağlantısı üretilir (aynı amaç: şifre belirleme).
  const purpose = m.passwordHash && m.status !== "INVITED" ? "PASSWORD_RESET" : "INVITE";
  const invite = await issueMemberToken(m.id, purpose);
  let message = purpose === "INVITE" ? "Yeni davet linki oluşturuldu (önceki linkler geçersiz)." : "Şifre belirleme linki oluşturuldu (1 saat geçerli).";
  if (intent === "email") {
    if (!m.email) return { ok: false, message: "Üyenin kayıtlı e-postası yok." };
    const sent = await sendEmail({ to: m.email, ...memberInviteEmail(m.firstName, invite.url) });
    message = sent ? "Davet e-postası gönderildi." : "E-posta gönderilemedi; linki kopyalayıp WhatsApp ile iletebilirsiniz.";
  }
  await audit(admin.id, "member.invite", { type: "Member", id: m.id }, { purpose, via: intent === "email" ? "email" : "link" });
  return { ok: true, message, data: { inviteUrl: invite.url, firstName: m.firstName, phone: m.phone, email: m.email ?? "", memberId: m.id } };
}

export async function addMembershipAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(membershipAddSchema, formData);
  if (!p.ok) return p.state;
  const { memberId, ...input } = p.data;
  if (!input.planId && !input.durationDays) return { ok: false, message: "Paket seçin veya süre (gün) girin.", fieldErrors: { planId: ["Paket seçin veya süre girin."] } };
  if (!input.planId && !input.planName) return { ok: false, message: "Üyelik adı girin.", fieldErrors: { planName: ["Üyelik adı zorunlu."] } };
  const exists = await db.member.findUnique({ where: { id: memberId }, select: { status: true } });
  if (!exists) return { ok: false, message: NOT_FOUND };
  const ms = await db.$transaction(async (tx) => {
    const created = await addMembership(tx, memberId, input);
    if (created && (exists.status === "EXPIRED" || exists.status === "FROZEN")) {
      await tx.member.update({ where: { id: memberId }, data: { status: "ACTIVE" } });
    }
    return created;
  });
  if (!ms) return { ok: false, message: FAILED };
  await audit(admin.id, "membership.create", { type: "Membership", id: ms.id }, { memberId });
  invalidate();
  return { ok: true, message: "Üyelik eklendi." };
}

export async function extendMembershipAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(extendSchema, formData);
  if (!p.ok) return p.state;
  const m = await db.membership.findUnique({ where: { id: p.data.membershipId } });
  if (!m) return { ok: false, message: NOT_FOUND };
  await db.membership.update({ where: { id: m.id }, data: { endsOn: keyToDbDate(addDaysToKey(dbDateToKey(m.endsOn), p.data.days)) } });
  await audit(admin.id, "membership.extend", { type: "Membership", id: m.id }, { days: p.data.days });
  invalidate();
  return { ok: true, message: `Üyelik ${p.data.days} gün uzatıldı.` };
}

/** Bugünden itibaren N gün dondur: bitiş N gün ileri alınır; bu aralıkta rezervasyon yapılamaz. */
export async function freezeMembershipAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(freezeSchema, formData);
  if (!p.ok) return p.state;
  const m = await db.membership.findUnique({ where: { id: p.data.membershipId } });
  if (!m) return { ok: false, message: NOT_FOUND };
  const today = todayKey();
  if (dbDateToKey(m.endsOn) < today) return { ok: false, message: "Süresi dolmuş üyelik dondurulamaz." };
  if (m.frozenUntil && dbDateToKey(m.frozenUntil) > today) return { ok: false, message: "Üyelik zaten dondurulmuş." };
  const from = dbDateToKey(m.startsOn) > today ? dbDateToKey(m.startsOn) : today;
  await db.$transaction([
    db.membership.update({
      where: { id: m.id },
      data: {
        frozenFrom: keyToDbDate(from),
        frozenUntil: keyToDbDate(addDaysToKey(from, p.data.days)),
        frozenDays: { increment: p.data.days },
        endsOn: keyToDbDate(addDaysToKey(dbDateToKey(m.endsOn), p.data.days)),
      },
    }),
    db.member.update({ where: { id: m.memberId }, data: { status: from === today ? "FROZEN" : undefined } }),
  ]);
  await audit(admin.id, "membership.freeze", { type: "Membership", id: m.id }, { days: p.data.days });
  invalidate();
  return { ok: true, message: `Üyelik ${p.data.days} gün donduruldu.` };
}

/** Dondurmayı erken bitir: kullanılmayan günler bitişten geri alınır. */
export async function unfreezeMembershipAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData, "membershipId");
  if (!id) return;
  const m = await db.membership.findUnique({ where: { id } });
  if (!m || !m.frozenUntil || !m.frozenFrom) return;
  const today = todayKey();
  const until = dbDateToKey(m.frozenUntil);
  if (until <= today) return;
  const start = dbDateToKey(m.frozenFrom) > today ? dbDateToKey(m.frozenFrom) : today;
  const unused = diffDays(start, until);
  await db.$transaction([
    db.membership.update({
      where: { id },
      data: {
        frozenUntil: keyToDbDate(start),
        frozenDays: Math.max(0, m.frozenDays - unused),
        endsOn: keyToDbDate(addDaysToKey(dbDateToKey(m.endsOn), -unused)),
      },
    }),
    db.member.updateMany({ where: { id: m.memberId, status: "FROZEN" }, data: { status: "ACTIVE" } }),
  ]);
  await audit(admin.id, "membership.unfreeze", { type: "Membership", id }, { returnedDays: unused });
  invalidate();
}

export async function deleteMembershipAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData, "membershipId");
  if (!id) return;
  const r = await db.membership.deleteMany({ where: { id } });
  if (r.count) await audit(admin.id, "membership.delete", { type: "Membership", id });
  invalidate();
}

/** Personel tarafından ölçüm (fotoğrafsız; özel fotoğrafları üye kendi yükler). */
export async function addAdminProgressAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(adminProgressSchema, formData);
  if (!p.ok) return p.state;
  const { memberId, recordedOn, note, ...measures } = p.data;
  if (!(await db.member.findUnique({ where: { id: memberId }, select: { id: true } }))) return { ok: false, message: NOT_FOUND };
  await db.progressEntry.create({
    data: { memberId, recordedOn: keyToDbDate(recordedOn), note: note ?? null, createdByAdmin: true, ...measures },
  });
  await audit(admin.id, "progress.create", { type: "Member", id: memberId });
  invalidate();
  return { ok: true, message: "Ölçüm kaydedildi." };
}

export async function deleteProgressAdminAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = formId(formData, "entryId");
  if (!id) return;
  const e = await db.progressEntry.findUnique({ where: { id }, include: { photo: true } });
  if (!e) return;
  await db.$transaction(async (tx) => {
    await tx.progressEntry.delete({ where: { id } });
    if (e.photo && !(await tx.progressEntry.count({ where: { photoId: e.photo.id } }))) await tx.privateMedia.delete({ where: { id: e.photo.id } });
  });
  if (e.photo && !(await db.privateMedia.findUnique({ where: { id: e.photo.id } }))) await deletePrivateFiles([e.photo.storageKey]);
  await audit(admin.id, "progress.delete", { type: "Member", id: e.memberId });
  invalidate();
}

/** KVKK: üye ve tüm kişisel verisi kalıcı silinir; özel fotoğraflar diskten de silinir. Yalnızca OWNER. */
export async function deleteMemberAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin("OWNER");
  const id = formId(formData);
  if (!id) return;
  const photos = await db.privateMedia.findMany({ where: { ownerMemberId: id }, select: { id: true, storageKey: true } });
  const deleted = await db.$transaction(async (tx) => {
    await tx.privateMedia.deleteMany({ where: { ownerMemberId: id } });
    // Aday kaydındaki dönüşüm bağlantısı SetNull ile çözülür; kişisel veri aday kaydında da kalmasın diye aday silinir.
    await tx.lead.deleteMany({ where: { convertedMemberId: id } });
    const r = await tx.member.deleteMany({ where: { id } });
    return r.count;
  });
  if (!deleted) redirect("/panel/uyeler");
  await deletePrivateFiles(photos.map((p) => p.storageKey));
  await audit(admin.id, "member.delete", { type: "Member", id }, { privatePhotos: photos.length });
  invalidate(TAGS.referrers);
  redirect("/panel/uyeler?silindi=1");
}

// ───────────── Adaylar ─────────────

/** Aday → üye: Member + (ops.) Membership + ReferralReward EARNED + davet linki. */
export async function convertLeadAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin();
  const p = parseForm(leadConvertSchema, formData);
  if (!p.ok) return p.state;
  const d = p.data;
  const lead = await db.lead.findUnique({ where: { id: d.leadId }, include: { referralReward: true } });
  if (!lead) return { ok: false, message: NOT_FOUND };
  if (lead.convertedMemberId) return { ok: false, message: "Bu aday zaten üyeye dönüştürülmüş." };
  try {
    const { member, invite } = await db.$transaction(async (tx) => {
      const member = await tx.member.create({
        data: {
          firstName: d.firstName, lastName: d.lastName, phone: d.phone, email: d.email,
          referralCode: await uniqueReferralCode(tx), status: "INVITED",
          referredById: lead.referrerId ?? null,
        },
      });
      await addMembership(tx, member.id, { ...d, planId: d.planId ?? lead.interestedPlanId ?? null });
      await tx.lead.update({ where: { id: lead.id }, data: { status: "CONVERTED", convertedMemberId: member.id } });
      if (lead.referralReward && lead.referralReward.status === "PENDING") {
        await tx.referralReward.update({ where: { id: lead.referralReward.id }, data: { status: "EARNED" } });
      }
      const invite = await issueMemberToken(member.id, "INVITE", tx);
      return { member, invite };
    });
    await audit(admin.id, "lead.convert", { type: "Lead", id: lead.id }, { memberId: member.id });
    // Sayfa tazelenmez: tazelenirse dönüştürme formu "üye oldu" görünümüne geçer ve tek seferlik davet linki kaybolur.
    return {
      ok: true,
      message: "Aday üyeye dönüştürüldü. Davet linkini üyeye iletin.",
      data: { memberId: member.id, inviteUrl: invite.url, firstName: member.firstName, phone: member.phone, email: member.email ?? "" },
    };
  } catch (err) {
    const u = uniqueError(err);
    if (u) return u;
    logError("aday-donustur", err);
    return { ok: false, message: FAILED };
  }
}
