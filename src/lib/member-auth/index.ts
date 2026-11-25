import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { MEMBER_SESSION_COOKIE } from "@/lib/auth/constants";
import { assertSameSiteAction } from "@/lib/auth/fetch-site";
import { validateMemberSession, type SessionMember } from "./session";

export type CurrentMember = SessionMember & { sessionId: string };

/** Data Access Layer: geçerli üye oturumu (yoksa null). İstek başına bir kez çalışır. */
export const getCurrentMember = cache(async (): Promise<CurrentMember | null> => {
  const token = (await cookies()).get(MEMBER_SESSION_COOKIE)?.value;
  if (!token) return null;
  const valid = await validateMemberSession(token);
  if (!valid) return null;
  return { ...valid.member, sessionId: valid.sessionId };
});

/**
 * Her üye sayfası, sorgusu ve server action'ı bunu çağırır. Oturum yoksa /uye/giris.
 * Sorgularda daima `memberId = member.id` kullanılmalıdır (IDOR önlemi).
 */
export async function requireMember(): Promise<CurrentMember> {
  await assertSameSiteAction();
  const m = await getCurrentMember();
  if (!m) redirect("/uye/giris");
  return m;
}
