import { NextResponse, type NextRequest } from "next/server";
import { isPanelOpen, OPEN_PANEL_LOGIN_PATH } from "@/lib/auth/open-panel";
import { SALON_MODULE_ACTIVE } from "@/lib/features";
import {
  ADMIN_SESSION_COOKIE, ADMIN_SESSION_TTL_MS, cookieOptions, MEMBER_SESSION_COOKIE, MEMBER_SESSION_TTL_MS,
} from "@/lib/auth/constants";

/**
 * Yalnızca İYİMSER kontrol: çerez yoksa giriş sayfasına yönlendirir. Asıl yetkilendirme her panel/üye
 * sayfası ve server action'ında requireAdmin()/requireMember() ile DB'den yapılır.
 * Çerez varsa ömrü yenilenir (kayan süre; DB tarafı oturum doğrulamasında kayar).
 *
 * Eşleştirici bilerek /panel/api/** (büyük dosya yükleme — proxy gövdeyi belleğe alırdı) ve
 * /uye/foto/** (kendi yetki kontrolü olan route handler) yollarını DIŞARIDA bırakır.
 */
const MEMBER_PUBLIC = [/^\/uye\/giris\/?$/, /^\/uye\/davet\/[^/]+\/?$/, /^\/uye\/sifremi-unuttum\/?$/, /^\/uye\/sifre-sifirla\/[^/]+\/?$/];

function privateHeaders(res: NextResponse) {
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

function toLogin(request: NextRequest, loginPath: string, home: string) {
  const { pathname, search } = request.nextUrl;
  const url = request.nextUrl.clone();
  url.pathname = loginPath;
  url.search = "";
  if (pathname !== home) url.searchParams.set("next", `${pathname}${search}`.slice(0, 200));
  return privateHeaders(NextResponse.redirect(url));
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Salon modülü kapalı (lib/features.ts): üye portalı, davet ve ders programı geçici olarak yönlendirilir.
  if (!SALON_MODULE_ACTIVE) {
    const target =
      pathname === "/uye" || pathname.startsWith("/uye/") ? "/"
      : pathname.startsWith("/davet/") || pathname === "/ders-programi" ? "/ucretsiz-deneme"
      : null;
    if (target) return privateHeaders(NextResponse.redirect(new URL(target, request.url), 307));
  }

  if (pathname === "/panel" || pathname.startsWith("/panel/")) {
    const token = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const isLogin = pathname === "/panel/giris" || pathname.startsWith("/panel/giris/");
    // Şifresiz önizleme modu: giriş formu yerine otomatik oturum (bkz. lib/auth/open-panel.ts)
    if (isPanelOpen() && (pathname === "/panel/giris" || (!token && !isLogin))) {
      return privateHeaders(NextResponse.redirect(new URL(OPEN_PANEL_LOGIN_PATH, request.url)));
    }
    if (!token && !isLogin) return toLogin(request, "/panel/giris", "/panel");
    const res = privateHeaders(NextResponse.next());
    if (token && !isLogin && request.method === "GET") {
      res.cookies.set(ADMIN_SESSION_COOKIE, token, cookieOptions(ADMIN_SESSION_TTL_MS / 1000));
    }
    return res;
  }

  if (pathname === "/uye" || pathname.startsWith("/uye/")) {
    const token = request.cookies.get(MEMBER_SESSION_COOKIE)?.value;
    const isPublic = MEMBER_PUBLIC.some((re) => re.test(pathname));
    if (!token && !isPublic) return toLogin(request, "/uye/giris", "/uye");
    const res = privateHeaders(NextResponse.next());
    if (token && !isPublic && request.method === "GET") {
      res.cookies.set(MEMBER_SESSION_COOKIE, token, cookieOptions(MEMBER_SESSION_TTL_MS / 1000));
    }
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/panel", "/panel/((?!api(?:/|$)).*)", "/uye", "/uye/((?!foto(?:/|$)).*)", "/davet/:path*", "/ders-programi"],
};
