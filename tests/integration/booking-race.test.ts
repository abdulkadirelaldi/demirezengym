// DB testi: yerel veritabanını kullanır, oluşturduğu kayıtları temizler.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { addDaysToKey, keyToDbDate, todayKey } from "@/lib/time";
import { cancelOwnBooking, reserveSpot } from "@/server/booking";

const tag = `t${Date.now().toString(36)}`;
let typeId = "";
let sessionId = "";
const members: string[] = [];

beforeAll(async () => {
  const type = await db.classType.create({ data: { slug: `${tag}-type`, name: "Test Dersi", capacity: 1 } });
  typeId = type.id;
  const start = new Date(Date.now() + 3 * 24 * 3600_000);
  const s = await db.classSession.create({ data: { classTypeId: type.id, startsAt: start, endsAt: new Date(start.getTime() + 3600_000), capacity: 1 } });
  sessionId = s.id;
  for (let i = 0; i < 3; i++) {
    const m = await db.member.create({
      data: { firstName: "Yarış", lastName: String(i), phone: `+90559${tag.slice(-4).replace(/\D/g, "0").padStart(4, "0")}${String(i).padStart(3, "0")}`, referralCode: `${tag}${i}`.toUpperCase().slice(-8), status: "ACTIVE" },
    });
    members.push(m.id);
    if (i < 2) {
      await db.membership.create({ data: { memberId: m.id, planName: "Test", startsOn: keyToDbDate(todayKey()), endsOn: keyToDbDate(addDaysToKey(todayKey(), 30)) } });
    }
  }
});

afterAll(async () => {
  await db.member.deleteMany({ where: { id: { in: members } } });
  await db.classType.deleteMany({ where: { id: typeId } });
});

describe("rezervasyon yarışı", () => {
  it("son yere aynı anda iki istek → yalnızca biri başarılı", async () => {
    const [a, b] = await Promise.all([reserveSpot(members[0], sessionId), reserveSpot(members[1], sessionId)]);
    const oks = [a, b].filter((r) => r.ok);
    expect(oks).toHaveLength(1);
    expect([a, b].find((r) => !r.ok)).toMatchObject({ code: "full" });
    expect(await db.classBooking.count({ where: { sessionId, status: "BOOKED" } })).toBe(1);
  });

  it("aynı üye aynı derse iki kez rezervasyon yapamaz", async () => {
    const winner = (await db.classBooking.findFirstOrThrow({ where: { sessionId, status: "BOOKED" } })).memberId;
    const again = await reserveSpot(winner, sessionId);
    expect(again).toMatchObject({ ok: false, code: "duplicate" });
  });

  it("aktif üyeliği olmayan üye rezervasyon yapamaz", async () => {
    expect(await reserveSpot(members[2], sessionId)).toMatchObject({ ok: false, code: "membership" });
  });

  it("başkasının rezervasyonunu iptal edemez (IDOR); kendi rezervasyonunu iptal edince yer açılır", async () => {
    const booking = await db.classBooking.findFirstOrThrow({ where: { sessionId, status: "BOOKED" } });
    const other = members.find((m) => m !== booking.memberId)!;
    expect(await cancelOwnBooking(other, booking.id)).toMatchObject({ ok: false, code: "not_found" });
    expect(await cancelOwnBooking(booking.memberId, booking.id)).toMatchObject({ ok: true });
    expect(await reserveSpot(other, sessionId)).toMatchObject({ ok: other === members[2] ? false : true });
  });

  it("derse 30 dakikadan az kaldıysa rezervasyon kapanır", async () => {
    const s = await db.classSession.findUniqueOrThrow({ where: { id: sessionId } });
    const r = await reserveSpot(members[0], sessionId, s.startsAt.getTime() - 10 * 60_000);
    expect(r.ok).toBe(false);
  });
});
