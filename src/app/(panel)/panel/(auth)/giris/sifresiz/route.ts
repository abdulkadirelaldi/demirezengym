import { connection, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_MS, cookieOptions } from "@/lib/auth/constants";
import { completeAdminLogin } from "@/lib/auth/credentials";
import { isPanelOpen } from "@/lib/auth/open-panel";
import { createAdminSession } from "@/lib/auth/session";

/** Şifresiz panel modu (bkz. src/lib/auth/open-panel.ts). Mod kapalıyken 404. */
export async function GET(request: Request) {
  // Derleme anında ön-üretilmesin: mod, çalışma anındaki env'e göre belirlenir.
  await connection();
  if (!isPanelOpen()) return new NextResponse("Bulunamadı", { status: 404 });
  const owner = await db.adminUser.findFirst({
    where: { role: "OWNER", isActive: true },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!owner) return new NextResponse("Yönetici hesabı yok", { status: 503 });

  const { token } = await createAdminSession(owner.id, request.headers.get("user-agent"));
  await completeAdminLogin(owner.id);
  const res = NextResponse.redirect(new URL("/panel", request.url), 303);
  res.cookies.set(ADMIN_SESSION_COOKIE, token, cookieOptions(ADMIN_SESSION_TTL_MS / 1000));
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
