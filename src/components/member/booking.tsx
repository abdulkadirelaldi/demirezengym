"use client";

// Rezervasyon butonları: useTransition + iyimser durum. Sunucu sonucu toast ile bildirilir, ardından veri tazelenir.
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { bookClass, cancelBooking } from "@/server/actions/member";
import type { MemberBookableSession } from "@/server/queries/types";
import { Spinner } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { cx } from "@/components/ui/cx";
import { ScheduleView, type ScheduleDay } from "@/components/site/schedule-view";
import { formatTime, formatWeekday, formatDateShort } from "@/components/site/format";

type View = { booked: boolean; spotsLeft: number };

export function BookingButton({ s, compact = false }: { s: MemberBookableSession; compact?: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [view, setView] = useOptimistic<View, View>({ booked: Boolean(s.myBookingId), spotsLeft: s.spotsLeft }, (_, next) => next);
  const label = `${s.classTypeName}, ${formatWeekday(s.startsAt)} ${formatTime(s.startsAt)}`;

  const act = (kind: "book" | "cancel") =>
    start(async () => {
      setView(kind === "book" ? { booked: true, spotsLeft: Math.max(0, view.spotsLeft - 1) } : { booked: false, spotsLeft: view.spotsLeft + 1 });
      try {
        const res = kind === "book" ? await bookClass(s.id) : await cancelBooking(s.myBookingId ?? "");
        toast.show(res?.message ?? (res?.ok ? (kind === "book" ? "Yerin ayrıldı." : "Rezervasyon iptal edildi.") : "İşlem yapılamadı."), res?.ok ? "success" : "error");
      } catch {
        toast.show("Bağlantı sorunu oluştu. Tekrar dene.", "error");
      }
      router.refresh();
    });

  const btn = cx("inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors disabled:opacity-55", compact ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm");

  if (view.booked) {
    return s.canCancel || !s.myBookingId ? (
      <button type="button" disabled={pending || !s.myBookingId} onClick={() => act("cancel")} aria-label={`İptal et: ${label}`} className={cx(btn, "border border-current/25 hover:border-red-500 hover:text-red-500")}>
        {pending ? <Spinner className="size-3" /> : null}
        {pending ? "…" : "İptal et"}
      </button>
    ) : (
      <Badge tone="solid">Rezerve</Badge>
    );
  }
  if (!s.canBook || view.spotsLeft <= 0) return <span className="text-xs text-current/75">{view.spotsLeft <= 0 ? "Dolu" : "Rezervasyon kapalı"}</span>;
  return (
    <button type="button" disabled={pending} onClick={() => act("book")} aria-label={`Rezerve et: ${label}`} className={cx(btn, "bg-red-600 text-white hover:bg-red-500")}>
      {pending ? <Spinner className="size-3" /> : null}
      Rezerve et
    </button>
  );
}

export function MemberSchedule({ days, sessions }: { days: ScheduleDay[]; sessions: MemberBookableSession[] }) {
  return <ScheduleView days={days} sessions={sessions} renderAction={(s) => <BookingButton s={s} compact />} />;
}

export function BookingList({ items, past = false }: { items: MemberBookableSession[]; past?: boolean }) {
  return (
    <ul className="space-y-3">
      {items.map((s) => (
        <li key={s.id} className={cx("flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink-700 bg-ink-900 p-5", past && "[&_p]:text-ink-400")}>
          <div className="flex items-center gap-5">
            <div className="w-20 shrink-0 text-center">
              <p className="text-xs font-semibold text-red-500 uppercase">{formatWeekday(s.startsAt)}</p>
              <p className="font-display text-2xl">{formatDateShort(s.startsAt)}</p>
            </div>
            <div>
              <p className="font-bold">{s.classTypeName}</p>
              <p className="text-sm text-ink-400">
                <time dateTime={s.startsAt}>{formatTime(s.startsAt)}</time>–<time dateTime={s.endsAt}>{formatTime(s.endsAt)}</time>
                {s.trainerName ? ` · ${s.trainerName}` : ""}
              </p>
            </div>
          </div>
          {past ? null : <BookingButton s={s} />}
        </li>
      ))}
    </ul>
  );
}
