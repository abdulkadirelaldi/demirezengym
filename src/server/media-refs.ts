import "server-only";
import { db } from "@/lib/db";
import type { MediaRef } from "@/server/queries/types";

// Media kaydı → herkese açık MediaRef (url daima "/media/..." ile başlar).

export const mediaUrl = (key: string) => `/media/${key}`;

type MediaRow = {
  id: string;
  kind: "IMAGE" | "VIDEO";
  storageKey: string;
  alt: string;
  width: number | null;
  height: number | null;
  variants: unknown;
  mimeType: string;
  posterId: string | null;
};

export const mediaSelect = {
  id: true, kind: true, storageKey: true, alt: true, width: true, height: true, variants: true, mimeType: true, posterId: true,
} as const;

export function srcSetOf(variants: unknown): { width: number; url: string }[] {
  if (!variants || typeof variants !== "object") return [];
  return Object.entries(variants as Record<string, unknown>)
    .filter((e): e is [string, string] => typeof e[1] === "string" && /^\d+$/.test(e[0]))
    .map(([w, key]) => ({ width: Number(w), url: mediaUrl(key) }))
    .sort((a, b) => a.width - b.width);
}

/** Posterin URL'si için en küçük ≥1280 varyant (yoksa ana anahtar). */
function posterUrlOf(p: MediaRow | undefined): string | null {
  if (!p || p.kind !== "IMAGE") return null;
  const set = srcSetOf(p.variants);
  return (set.find((s) => s.width >= 1280) ?? set.at(-1))?.url ?? mediaUrl(p.storageKey);
}

export function toMediaRef(m: MediaRow, poster?: MediaRow): MediaRef {
  return {
    id: m.id,
    kind: m.kind,
    url: mediaUrl(m.storageKey),
    alt: m.alt,
    width: m.width,
    height: m.height,
    srcSet: m.kind === "IMAGE" ? srcSetOf(m.variants) : [],
    posterUrl: m.kind === "VIDEO" ? posterUrlOf(poster) : null,
    mimeType: m.mimeType,
  };
}

/** Kimlik listesi → MediaRef haritası (video posterleri dahil, 2 sorgu). */
export async function mediaRefsByIds(ids: (string | null | undefined)[]): Promise<Map<string, MediaRef>> {
  const unique = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  const out = new Map<string, MediaRef>();
  if (!unique.length) return out;
  const rows = await db.media.findMany({ where: { id: { in: unique } }, select: mediaSelect });
  const posterIds = rows.map((r) => r.posterId).filter((x): x is string => Boolean(x));
  const posters = posterIds.length ? await db.media.findMany({ where: { id: { in: posterIds } }, select: mediaSelect }) : [];
  const posterMap = new Map(posters.map((p) => [p.id, p]));
  for (const r of rows) out.set(r.id, toMediaRef(r, r.posterId ? posterMap.get(r.posterId) : undefined));
  return out;
}

/** Markdown içindeki ::video[id] kimlikleri */
export function extractVideoIds(markdown: string): string[] {
  const ids = new Set<string>();
  for (const m of markdown.matchAll(/::video\[([a-z0-9]{1,40})\]/gi)) ids.add(m[1]);
  return [...ids].slice(0, 50);
}
