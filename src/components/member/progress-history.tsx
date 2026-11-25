"use client";

/* eslint-disable @next/next/no-img-element */
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { deleteProgressEntry } from "@/server/actions/member";
import type { ProgressPoint } from "@/server/queries/types";
import { formatPlainDate } from "@/components/site/format";
import { Badge } from "@/components/ui/badge";
import { TrashIcon } from "@/components/ui/icons";
import { useToast } from "@/components/ui/toast";
import { METRICS, nf1 } from "./metrics";

export function ProgressHistory({ points }: { points: ProgressPoint[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const [list, removeOptimistic] = useOptimistic(points, (cur, id: string) => cur.filter((p) => p.id !== id));
  const sorted = [...list].reverse();

  const remove = (p: ProgressPoint) => {
    if (!window.confirm(`${formatPlainDate(p.recordedOn)} tarihli kaydı silmek istediğine emin misin?`)) return;
    start(async () => {
      removeOptimistic(p.id);
      const res = await deleteProgressEntry(p.id);
      toast.show(res?.message ?? (res?.ok ? "Kayıt silindi." : "Silinemedi."), res?.ok ? "success" : "error");
      router.refresh();
    });
  };

  if (!sorted.length) return <p className="text-ink-400">Henüz kayıt yok.</p>;
  return (
    <ul className="space-y-3" aria-busy={pending}>
      {sorted.map((p) => (
        <li key={p.id} className="flex flex-col gap-4 rounded-2xl border border-ink-700 bg-ink-900 p-5 sm:flex-row">
          {p.photoUrl && p.photoUrl.startsWith("/uye/foto/") ? (
            <a href={p.photoUrl} target="_blank" rel="noopener" className="block shrink-0">
              <img src={p.photoUrl} alt={`${formatPlainDate(p.recordedOn)} ilerleme fotoğrafı`} loading="lazy" className="h-32 w-24 rounded-xl object-cover" />
            </a>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-bold">{formatPlainDate(p.recordedOn)}</p>
              {p.createdByAdmin ? <Badge tone="red">Eğitmen kaydı</Badge> : null}
            </div>
            <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {METRICS.filter((m) => p[m.key] != null).map((m) => (
                <div key={m.key} className="flex gap-1.5">
                  <dt className="text-ink-400">{m.label}</dt>
                  <dd className="font-semibold">
                    {nf1.format(p[m.key] as number)} {m.unit}
                  </dd>
                </div>
              ))}
            </dl>
            {p.note ? <p className="mt-2 text-sm text-ink-200">{p.note}</p> : null}
          </div>
          {!p.createdByAdmin ? (
            <button type="button" onClick={() => remove(p)} disabled={pending} className="inline-flex size-10 shrink-0 items-center justify-center self-start rounded-full border border-ink-700 text-ink-200 hover:border-red-500 hover:text-red-400" aria-label={`${formatPlainDate(p.recordedOn)} kaydını sil`}>
              <TrashIcon size={17} />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
