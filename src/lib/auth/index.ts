import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { AdminRole } from "@/generated/prisma/client";
import { isTotpKeyConfigured } from "@/lib/crypto";
import { ADMIN_SESSION_COOKIE } from "./constants";
import { isPanelOpen } from "./open-panel";
import { assertSameSiteAction } from "./fetch-site";
import { validateAdminSession, type SessionAdmin } from "./session";

export type CurrentAdmin = SessionAdmin & { sessionId: string };

/**
 * Data Access Layer: geçerli oturumun yöneticisini döndürür (yoksa null).
 * React `cache` ile istek başına bir kez çalışır.
 */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = (await cookies()).get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;
  const valid = await validateAdminSession(token);
  if (!valid) return null;
  return { ...valid.user, sessionId: valid.sessionId };
});

/** OWNER için 2FA zorunlu: kurulmadıysa kurulum ekranına yönlendirilir (geliştirmede anahtar yoksa atlanır). */
export function mustSetUpTwoFactor(admin: Pick<CurrentAdmin, "role" | "totpEnabled">): boolean {
  if (admin.role !== "OWNER" || admin.totpEnabled) return false;
  if (isPanelOpen()) return false; // geçici şifresiz önizleme modu
  if (!isTotpKeyConfigured() && process.env.NODE_ENV !== "production") return false;
  return true;
}

/**
 * Her panel sayfası ve her panel server action'ı bunu çağırır.
 * - Oturum yoksa /panel/giris
 * - role verilirse (ör. "OWNER") rol yetmiyorsa /panel?yetki=yok
 * - OWNER 2FA kurmadıysa /panel/iki-asamali-kurulum (allowWithoutTwoFactor hariç)
 */
export async function requireAdmin(
  role?: AdminRole,
  opts: { allowWithoutTwoFactor?: boolean } = {},
): Promise<CurrentAdmin> {
  await assertSameSiteAction();
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/panel/giris");
  if (!opts.allowWithoutTwoFactor && mustSetUpTwoFactor(admin)) redirect("/panel/iki-asamali-kurulum");
  if (role === "OWNER" && admin.role !== "OWNER") redirect("/panel?yetki=yok");
  return admin;
}
