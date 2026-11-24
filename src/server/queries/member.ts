import "server-only";
// SÖZLEŞME — imzalar sabittir. Gövdeler STUB: Backend ajanı uygular.
// Hepsi içeride requireMember() çağırır; oturum yoksa /uye/giris'e redirect eder. ÖNBELLEKLENMEZ (kişisel veri).
import type { MemberBookableSession, MemberDashboard, MemberMe, MemberReferralSummary, ProgressPoint } from "./types";

export async function getMemberDashboard(): Promise<MemberDashboard> { throw new Error("STUB"); }
export async function getMemberMe(): Promise<MemberMe> { throw new Error("STUB"); }
/** recordedOn artan */
export async function getMemberProgress(): Promise<ProgressPoint[]> { return []; }
/** Önümüzdeki 14 gün (from/to verilmezse) */
export async function getMemberSchedule(opts?: { from: Date; to: Date }): Promise<MemberBookableSession[]> { void opts; return []; }
/** Gelecekteki aktif rezervasyonlar + son 30 günün geçmişi */
export async function getMemberBookings(): Promise<{ upcoming: MemberBookableSession[]; past: MemberBookableSession[] }> { return { upcoming: [], past: [] }; }
export async function getMemberReferral(): Promise<MemberReferralSummary> { throw new Error("STUB"); }
/** Davet/şifre sıfırlama token'ı geçerli mi (sayfa render'ı için). Geçerliyse üyenin adı. */
export async function checkMemberToken(token: string, purpose: "INVITE" | "PASSWORD_RESET"): Promise<{ valid: boolean; firstName?: string }> { void token; void purpose; return { valid: false }; }
