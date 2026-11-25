// QA-01: rezervasyon kuralları — kapasite, iptal 2 saat, dondurulmuş/bitmiş üyelik, iptal edilmiş ders, yeniden rezervasyon.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { bookClass, cancelBooking } from "@/server/actions/member";
import { cancelOwnBooking, reserveSpot } from "@/server/booking";
import { getPublicSchedule } from "@/server/queries/public";
import { actAsMember, cleanupQa, createMember, createSession } from "../helpers/fixtures";
import { ctx, resetRequest } from "../helpers/request-context";

beforeAll(cleanupQa);
afterAll(cleanupQa);
beforeEach(() => void resetRequest());

const H = 3600_000;

describe("rezervasyon kuralları", () => {
  it("kapasite 3: 6 eşzamanlı istekten tam 3'ü başarılı", async () => {
    const { session } = await createSession({ capacity: 3 });
    const members = await Promise.all(Array.from({ length: 6 }, () => createMember()));
    const rs = await Promise.all(members.map((m) => reserveSpot(m.id, session.id)));
    expect(rs.filter((r) => r.ok)).toHaveLength(3);
    expect(rs.filter((r) => !r.ok).every((r) => !r.ok && r.code === "full")).toBe(true);
    expect(await db.classBooking.count({ where: { sessionId: session.id, status: "BOOKED" } })).toBe(3);
  });

  it("aynı üye aynı derse eşzamanlı iki istek → tek kayıt", async () => {
    const { session } = await createSession({ capacity: 5 });
    const m = await createMember();
    const rs = await Promise.all([reserveSpot(m.id, session.id), reserveSpot(m.id, session.id)]);
    expect(rs.filter((r) => r.ok)).toHaveLength(1);
    expect(await db.classBooking.count({ where: { sessionId: session.id, memberId: m.id } })).toBe(1);
  });

  it("iptal: 2 saatten fazla kala olur, az kala olmaz", async () => {
    const m = await createMember();
    const { session } = await createSession({ startsInMs: 3 * H });
    expect(await reserveSpot(m.id, session.id)).toMatchObject({ ok: true });
    const b = await db.classBooking.findFirstOrThrow({ where: { sessionId: session.id, memberId: m.id } });
    // 1 saat 59 dk kala
    expect(await cancelOwnBooking(m.id, b.id, session.startsAt.getTime() - (2 * H - 60_000))).toMatchObject({ ok: false, code: "too_late" });
    // tam 2 saat kala → izinli
    expect(await cancelOwnBooking(m.id, b.id, session.startsAt.getTime() - 2 * H)).toMatchObject({ ok: true });
    // iptal edileni tekrar iptal → bulunamadı
    expect(await cancelOwnBooking(m.id, b.id)).toMatchObject({ ok: false });
    // iptal sonrası yeniden rezervasyon (kayıt yeniden etkinleşir)
    expect(await reserveSpot(m.id, session.id)).toMatchObject({ ok: true });
    expect(await db.classBooking.count({ where: { sessionId: session.id, memberId: m.id } })).toBe(1);
  });

  it("server action: derse <2 saat kala iptal reddedilir", async () => {
    const m = await createMember();
    const { session } = await createSession({ startsInMs: 90 * 60_000 });
    await actAsMember(m.id);
    expect(await bookClass(session.id)).toMatchObject({ ok: true });
    expect(ctx.updatedTags).toContain("schedule");
    const b = await db.classBooking.findFirstOrThrow({ where: { sessionId: session.id, memberId: m.id } });
    expect(await cancelBooking(b.id)).toMatchObject({ ok: false, message: expect.stringMatching(/2 saat/) });
  });

  it("süresi dolmuş, dondurulmuş, hiç üyeliği olmayan ve kapalı hesap rezervasyon yapamaz", async () => {
    const { session } = await createSession({ startsInMs: 2 * 24 * H });
    const expired = await createMember({ membership: "expired" });
    const frozen = await createMember({ membership: "frozen" });
    const none = await createMember({ membership: "none" });
    const disabled = await createMember({ status: "DISABLED" });
    expect(await reserveSpot(expired.id, session.id)).toMatchObject({ ok: false, code: "membership" });
    expect(await reserveSpot(frozen.id, session.id)).toMatchObject({ ok: false, code: "membership" });
    expect(await reserveSpot(none.id, session.id)).toMatchObject({ ok: false, code: "membership" });
    expect(await reserveSpot(disabled.id, session.id)).toMatchObject({ ok: false, code: "member" });
  });

  it("iptal edilmiş ders, pasif ders tipi, geçmiş ders ve olmayan ders", async () => {
    const m = await createMember();
    const c = await createSession({ status: "CANCELLED" });
    expect(await reserveSpot(m.id, c.session.id)).toMatchObject({ ok: false, code: "closed" });
    const p = await createSession();
    await db.classType.update({ where: { id: p.type.id }, data: { isActive: false } });
    expect(await reserveSpot(m.id, p.session.id)).toMatchObject({ ok: false, code: "closed" });
    const past = await createSession({ startsInMs: -H });
    expect(await reserveSpot(m.id, past.session.id)).toMatchObject({ ok: false, code: "too_late" });
    expect(await reserveSpot(m.id, "yokboyleders")).toMatchObject({ ok: false, code: "not_found" });
    await actAsMember(m.id);
    expect(await bookClass("../x")).toMatchObject({ ok: false });
  });

  it("public ders programı kalan kontenjanı doğru gösterir; iptal edilmiş/pasif dersleri göstermez", async () => {
    const { session, type } = await createSession({ capacity: 4, startsInMs: 26 * H });
    const m = await createMember();
    await reserveSpot(m.id, session.id);
    const cancelled = await createSession({ status: "CANCELLED", startsInMs: 27 * H });
    const list = await getPublicSchedule({ from: new Date(), to: new Date(Date.now() + 7 * 24 * H) });
    const row = list.find((s) => s.id === session.id);
    expect(row).toBeDefined();
    expect(row).toMatchObject({ capacity: 4, spotsLeft: 3 });
    expect(list.some((s) => s.id === cancelled.session.id)).toBe(false);
    expect(JSON.stringify(list)).not.toMatch(new RegExp(m.phone.replace("+", "\\+")));
    void type;
  });
});
