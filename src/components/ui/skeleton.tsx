import { cx } from "./cx";

/** Yükleme yer tutucusu (dekoratif). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded-xl bg-current/8", className)} />;
}

/** Ekran okuyucu için durum metni + görsel iskelet */
export function LoadingBlock({ label = "Yükleniyor…", className }: { label?: string; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <Skeleton className="h-full min-h-24 w-full" />
    </div>
  );
}
