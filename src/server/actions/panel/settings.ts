"use server";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { activeEmailProvider, deliverEmail, SEND_FAILURE_TEXT, testEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { isTimeKey } from "@/lib/time";
import { settingsSchema } from "@/lib/validation";
import { audit } from "@/server/audit";
import { TAGS } from "@/server/cache-tags";
import { FAILED, invalidate, parseForm, type PanelActionState } from "@/server/panel-helpers";

const MULTI = ["statValue", "statLabel", "hourDays", "hourOpen", "hourClose"];

export async function saveSettingsAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  const admin = await requireAdmin("OWNER");
  const p = parseForm(settingsSchema, formData, MULTI);
  if (!p.ok) return p.state;
  const { statValue, statLabel, hourDays, hourOpen, hourClose, ...rest } = p.data;

  const heroStats = statValue
    .map((value, i) => ({ value, label: statLabel[i] ?? "" }))
    .filter((s) => s.value && s.label)
    .slice(0, 4);
  const openingHours: { days: string; open: string; close: string }[] = [];
  for (let i = 0; i < hourDays.length; i++) {
    const days = hourDays[i];
    const open = hourOpen[i] ?? "";
    const close = hourClose[i] ?? "";
    if (!days && !open && !close) continue;
    if (!days || !isTimeKey(open) || !isTimeKey(close)) {
      return { ok: false, message: "Çalışma saatlerinde her satır için gün ve SS:DD biçiminde açılış/kapanış girin.", fieldErrors: { hourDays: ["Satırları kontrol edin."] } };
    }
    openingHours.push({ days, open, close });
  }

  for (const [field, kind] of [["heroImageId", "IMAGE"], ["heroVideoId", "VIDEO"], ["aboutVideoId", "VIDEO"]] as const) {
    const id = rest[field];
    if (id) {
      const m = await db.media.findUnique({ where: { id }, select: { kind: true } });
      if (m?.kind !== kind) return { ok: false, message: "Seçilen medya geçersiz.", fieldErrors: { [field]: ["Geçersiz medya."] } };
    }
  }

  const data = { ...rest, heroStats: heroStats as Prisma.InputJsonValue, openingHours: openingHours as Prisma.InputJsonValue };
  try {
    await db.siteSettings.upsert({ where: { id: "singleton" }, update: data, create: { id: "singleton", ...data } });
  } catch {
    return { ok: false, message: FAILED };
  }
  await audit(admin.id, "settings.update", { type: "SiteSettings", id: "singleton" });
  invalidate(TAGS.settings, TAGS.referrers);
  return { ok: true, message: "Ayarlar kaydedildi." };
}

export async function sendTestEmailAction(_prev: PanelActionState, formData: FormData): Promise<PanelActionState> {
  void formData;
  const admin = await requireAdmin("OWNER");
  if (!(await rateLimit(`testmail:${admin.id}`, 5, 60 * 60 * 1000)).ok) return { ok: false, message: "Çok fazla deneme. Bir saat sonra tekrar deneyin." };
  const s = await db.siteSettings.findUnique({ where: { id: "singleton" }, select: { email: true } });
  const to = s?.email ?? admin.email;
  const r = await deliverEmail({ to, ...testEmail(activeEmailProvider()) });
  await audit(admin.id, "settings.test_email", null, { ok: r.ok });
  return r.ok ? { ok: true, message: `Test e-postası gönderildi: ${to}` } : { ok: false, message: SEND_FAILURE_TEXT[r.reason] };
}
