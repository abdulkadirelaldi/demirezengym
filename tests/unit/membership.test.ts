import { describe, expect, it } from "vitest";
import { canAttendOn, daysLeft, membershipStatusOn, pickCurrentMembership } from "@/lib/membership";

const m = (startsOn: string, endsOn: string, frozenFrom: string | null = null, frozenUntil: string | null = null) => ({ startsOn, endsOn, frozenFrom, frozenUntil });

describe("üyelik durumu", () => {
  it("aktif / bitmiş / dondurulmuş", () => {
    expect(membershipStatusOn(m("2026-11-01", "2026-11-30"), "2026-11-25")).toBe("ACTIVE");
    expect(membershipStatusOn(m("2026-10-01", "2026-10-31"), "2026-11-25")).toBe("EXPIRED");
    expect(membershipStatusOn(m("2026-11-01", "2026-12-30", "2026-11-20", "2026-11-27"), "2026-11-25")).toBe("FROZEN");
    expect(membershipStatusOn(m("2026-11-01", "2026-12-30", "2026-11-20", "2026-11-25"), "2026-11-25")).toBe("ACTIVE");
  });
  it("kalan gün bugün hariç; geçmişse 0", () => {
    expect(daysLeft(m("2026-11-01", "2026-11-30"), "2026-11-25")).toBe(5);
    expect(daysLeft(m("2026-11-01", "2026-11-25"), "2026-11-25")).toBe(0);
    expect(daysLeft(m("2026-10-01", "2026-10-31"), "2026-11-25")).toBe(0);
  });
  it("gösterilecek üyelik seçimi", () => {
    const list = [m("2026-09-01", "2026-09-30"), m("2026-11-01", "2026-11-30"), m("2026-12-01", "2026-12-30")];
    expect(pickCurrentMembership(list, "2026-11-25")?.endsOn).toBe("2026-11-30");
    expect(pickCurrentMembership(list, "2026-10-15")?.startsOn).toBe("2026-11-01");
    expect(pickCurrentMembership([m("2026-09-01", "2026-09-30")], "2026-11-25")?.endsOn).toBe("2026-09-30");
    expect(pickCurrentMembership([], "2026-11-25")).toBeNull();
  });
  it("rezervasyon günü kapsama ve dondurma", () => {
    const list = [m("2026-11-01", "2026-12-30", "2026-11-20", "2026-11-27")];
    expect(canAttendOn(list, "2026-11-22")).toBe(false);
    expect(canAttendOn(list, "2026-11-28")).toBe(true);
    expect(canAttendOn(list, "2027-01-02")).toBe(false);
  });
});
