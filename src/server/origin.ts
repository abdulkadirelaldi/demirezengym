import "server-only";
import { getEnv } from "@/lib/env";

/**
 * Route handler'lar için CSRF önlemi (server action'lardaki yerleşik kontrolün karşılığı):
 * Origin başlığı zorunlu ve uygulamanın kendi kökeniyle (APP_URL veya Host / X-Forwarded-Host) aynı olmalı.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const allowed = new Set<string>();
  try {
    allowed.add(new URL(getEnv().APP_URL).host);
  } catch {
    /* yok say */
  }
  const fwd = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = request.headers.get("host")?.trim();
  if (fwd) allowed.add(fwd);
  else if (host) allowed.add(host);
  return allowed.has(originHost);
}
