import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";

const key = `test:rl:${Date.now()}`;

afterAll(async () => {
  await db.rateLimit.deleteMany({ where: { key: { startsWith: "test:rl:" } } });
});

describe("rateLimit (DB)", () => {
  it("sınırı aşınca ok=false; eşzamanlı isteklerde sayım kaybolmaz", async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => rateLimit(key, 5, 60_000)));
    expect(results.filter((r) => r.ok)).toHaveLength(5);
    expect(Math.max(...results.map((r) => r.count))).toBe(8);
  });
  it("pencere dolunca sıfırlanır", async () => {
    const k = `${key}:w`;
    await rateLimit(k, 1, 1);
    await new Promise((r) => setTimeout(r, 20));
    expect((await rateLimit(k, 1, 60_000)).ok).toBe(true);
  });
  it("resetRateLimit", async () => {
    await resetRateLimit(key);
    expect((await rateLimit(key, 5, 60_000)).count).toBe(1);
  });
});
