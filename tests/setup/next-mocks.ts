// Next'in istek bağlamına bağlı API'lerini entegrasyon testleri için taklit eder.
import { vi } from "vitest";

vi.mock("next/headers", async () => {
  const c = await import("../helpers/request-context");
  return { headers: async () => c.fakeHeaders(), cookies: async () => c.fakeCookies() };
});

vi.mock("next/navigation", async () => {
  const c = await import("../helpers/request-context");
  return {
    redirect: (url: string) => {
      throw new c.RedirectError(url);
    },
    permanentRedirect: (url: string) => {
      throw new c.RedirectError(url);
    },
    notFound: () => {
      throw new Error("NEXT_NOT_FOUND");
    },
  };
});

vi.mock("next/cache", async () => {
  const c = await import("../helpers/request-context");
  return {
    cacheTag: () => {},
    cacheLife: () => {},
    updateTag: (t: string) => void c.ctx.updatedTags.push(t),
    revalidateTag: (t: string) => void c.ctx.updatedTags.push(t),
    revalidatePath: () => {},
    refresh: () => void c.ctx.refreshCount++,
  };
});

vi.mock("next/server", async (importOriginal) => {
  const c = await import("../helpers/request-context");
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    after: (task: (() => unknown) | Promise<unknown>) => {
      c.ctx.afterTasks.push(Promise.resolve(typeof task === "function" ? task() : task).catch(() => {}));
    },
  };
});
