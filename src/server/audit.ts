import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { safeErrorInfo } from "@/lib/log";

/** Panel işlemlerinin izi. Kişisel veri (e-posta, telefon, not) meta'ya YAZILMAZ. */
export async function audit(
  actorId: string | null,
  action: string,
  target?: { type: string; id?: string | null } | null,
  meta?: Prisma.InputJsonValue,
): Promise<void> {
  try {
    await db.auditLog.create({
      data: { actorId, action, targetType: target?.type ?? null, targetId: target?.id ?? null, meta },
    });
  } catch (err) {
    console.error("[audit] yazılamadı:", safeErrorInfo(err));
  }
}
