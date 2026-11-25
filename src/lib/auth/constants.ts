// proxy.ts tarafından da kullanılır — sunucuya özel modül import ETME.

const isProd = process.env.NODE_ENV === "production";

/**
 * Üretimde `__Host-` öneki (Secure + Path=/ + Domain yok zorunlu). Geliştirmede http://localhost'ta
 * Secure çerez her tarayıcıda (ör. Safari) kabul edilmediğinden öneksiz ad kullanılır (Yaren kalıbı).
 */
export const ADMIN_SESSION_COOKIE = isProd ? "__Host-dg_admin" : "dg_admin";
export const ADMIN_PENDING_COOKIE = isProd ? "__Host-dg_admin_2fa" : "dg_admin_2fa";
export const MEMBER_SESSION_COOKIE = isProd ? "__Host-dg_member" : "dg_member";

export const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 saat (kayan)
/** Oturum süresi en fazla bu sıklıkla uzatılır (DB yazımlarını azaltmak için). */
export const ADMIN_SESSION_REFRESH_AFTER_MS = 5 * 60 * 1000;

export const MEMBER_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 gün (kayan)
export const MEMBER_SESSION_REFRESH_AFTER_MS = 24 * 60 * 60 * 1000;

export const MAX_FAILED_LOGINS = 5;
export const LOCK_DURATION_MS = 15 * 60 * 1000;

export const PENDING_LOGIN_TTL_MS = 5 * 60 * 1000;
export const PENDING_LOGIN_MAX_ATTEMPTS = 5;

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const RESET_TTL_MS = 60 * 60 * 1000;

export function cookieOptions(maxAgeSeconds: number) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax" as const,
    path: "/",
    maxAge: Math.floor(maxAgeSeconds),
  };
}

export function deleteCookieOptions(name: string) {
  return { name, path: "/", secure: isProd };
}
