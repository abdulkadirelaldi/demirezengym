// Entegrasyon testleri için sahte Next istek bağlamı: headers(), cookies(), redirect(), updateTag(), after().
// tests/setup/next-mocks.ts bu modülü vi.mock ile Next modüllerinin yerine koyar.

type CookieRecord = { name: string; value: string; options?: Record<string, unknown> };

export const ctx = {
  headers: new Map<string, string>(),
  cookies: new Map<string, CookieRecord>(),
  updatedTags: [] as string[],
  afterTasks: [] as Promise<unknown>[],
  refreshCount: 0,
};

let ipCounter = 0;

/** Her test için temiz bağlam; benzersiz IP (hız sınırları testler arası karışmasın). */
export function resetRequest(opts: { ip?: string; headers?: Record<string, string> } = {}) {
  ctx.headers.clear();
  ctx.cookies.clear();
  ctx.updatedTags.length = 0;
  ctx.afterTasks.length = 0;
  ctx.refreshCount = 0;
  ipCounter++;
  const ip = opts.ip ?? `10.${(Date.now() >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
  ctx.headers.set("x-forwarded-for", ip);
  ctx.headers.set("user-agent", "vitest");
  for (const [k, v] of Object.entries(opts.headers ?? {})) ctx.headers.set(k.toLowerCase(), v);
  return ip;
}

export function setCookie(name: string, value: string) {
  ctx.cookies.set(name, { name, value });
}

export function getCookie(name: string): string | undefined {
  return ctx.cookies.get(name)?.value;
}

export class RedirectError extends Error {
  digest: string;
  constructor(public url: string) {
    super(`NEXT_REDIRECT ${url}`);
    this.digest = `NEXT_REDIRECT;replace;${url};307;`;
  }
}

/** Fonksiyon redirect() çağırırsa hedef URL'yi döndürür; çağırmazsa sonucu. */
export async function catchRedirect<T>(fn: () => Promise<T>): Promise<{ redirect: string } | { value: T }> {
  try {
    return { value: await fn() };
  } catch (e) {
    if (e instanceof RedirectError) return { redirect: e.url };
    throw e;
  }
}

export function fakeHeaders() {
  return {
    get: (n: string) => ctx.headers.get(n.toLowerCase()) ?? null,
    has: (n: string) => ctx.headers.has(n.toLowerCase()),
    entries: () => ctx.headers.entries(),
    forEach: (cb: (v: string, k: string) => void) => ctx.headers.forEach((v, k) => cb(v, k)),
  };
}

export function fakeCookies() {
  return {
    get: (n: string) => ctx.cookies.get(n),
    getAll: () => [...ctx.cookies.values()],
    has: (n: string) => ctx.cookies.has(n),
    set: (nameOrObj: string | CookieRecord, value?: string, options?: Record<string, unknown>) => {
      if (typeof nameOrObj === "string") ctx.cookies.set(nameOrObj, { name: nameOrObj, value: value ?? "", options });
      else ctx.cookies.set(nameOrObj.name, nameOrObj);
    },
    delete: (n: string | { name: string }) => ctx.cookies.delete(typeof n === "string" ? n : n.name),
  };
}
