import Link from "next/link";
import type { ReactNode } from "react";
import type { MediaRef } from "@/server/queries/types";
import { deleteContentAction, moveContentAction } from "@/server/actions/panel/content";
import { ConfirmButton } from "./action-form";
import { Badge, Card, EmptyState } from "./ui";

export type ContentKind = "service" | "trainer" | "plan" | "transformation" | "testimonial" | "faq" | "gallery";

export type ContentRow = {
  id: string;
  title: string;
  subtitle?: ReactNode;
  published: boolean;
  thumb?: MediaRef | null;
  badges?: ReactNode;
};

const arrow = "inline-flex size-8 items-center justify-center rounded-full border border-ink-700 text-ink-200 hover:bg-ink-800 disabled:opacity-30";

/** Sıralanabilir içerik listesi (yukarı/aşağı düğmeleri JS gerektirmez). */
export function ContentList({ kind, rows, base }: { kind: ContentKind; rows: ContentRow[]; base: string }) {
  if (!rows.length) return <EmptyState>Henüz kayıt yok.</EmptyState>;
  return (
    <ul className="space-y-2">
      {rows.map((r, i) => (
        <li key={r.id} className="flex items-center gap-3 rounded-card border border-ink-700 bg-ink-900 p-3">
          <form action={moveContentAction} className="flex shrink-0 flex-col gap-1">
            <input type="hidden" name="kind" value={kind} />
            <input type="hidden" name="id" value={r.id} />
            <button className={arrow} name="dir" value="up" disabled={i === 0} aria-label={`${r.title} yukarı taşı`}>↑</button>
            <button className={arrow} name="dir" value="down" disabled={i === rows.length - 1} aria-label={`${r.title} aşağı taşı`}>↓</button>
          </form>
          {r.thumb !== undefined ? (
            <div className="size-14 shrink-0 overflow-hidden rounded-xl bg-ink-800">
              {r.thumb ? (
                r.thumb.kind === "IMAGE" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.thumb.srcSet[0]?.url ?? r.thumb.url} alt="" className="size-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex size-full items-center justify-center text-xs text-ink-400">🎬</div>
                )
              ) : null}
            </div>
          ) : null}
          <div className="min-w-0 flex-1">
            <Link href={`${base}/${r.id}`} className="font-medium text-white hover:underline">{r.title}</Link>
            {r.subtitle ? <p className="truncate text-xs text-ink-400">{r.subtitle}</p> : null}
          </div>
          <div className="hidden shrink-0 flex-wrap items-center gap-1.5 sm:flex">
            {r.badges}
            {r.published ? <Badge tone="white">Yayında</Badge> : <Badge tone="muted">Gizli</Badge>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function DeleteContentBox({ kind, id, message }: { kind: ContentKind; id: string; message: string }) {
  return (
    <Card title="Tehlikeli bölge" className="mt-6">
      <form action={deleteContentAction} className="flex flex-wrap items-center justify-between gap-3">
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <p className="text-sm text-ink-200">Bu kayıt kalıcı olarak silinir ve sitede görünmez.</p>
        <ConfirmButton message={message}>Kalıcı olarak sil</ConfirmButton>
      </form>
    </Card>
  );
}
