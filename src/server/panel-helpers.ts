import "server-only";
import { refresh, updateTag } from "next/cache";
import type { z } from "zod";
import { formDataToObject, toFieldErrors } from "@/lib/validation";

export type PanelActionState = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  /** Bir kez gösterilecek değerler (ör. davet linki) */
  data?: Record<string, string>;
} | null;

export const SAVED = "Kaydedildi.";
export const INVALID = "Lütfen işaretli alanları kontrol edin.";
export const FAILED = "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
export const NOT_FOUND = "Kayıt bulunamadı.";

export function parseForm<T extends z.ZodType>(
  schema: T,
  formData: FormData,
  multi: string[] = [],
): { ok: true; data: z.infer<T> } | { ok: false; state: PanelActionState } {
  const parsed = schema.safeParse(formDataToObject(formData, multi));
  if (!parsed.success) {
    return { ok: false, state: { ok: false, message: INVALID, fieldErrors: toFieldErrors(parsed.error) } };
  }
  return { ok: true, data: parsed.data };
}

export function formId(formData: FormData, name = "id"): string | null {
  const v = formData.get(name);
  if (typeof v !== "string") return null;
  const id = v.trim();
  return /^[a-z0-9]{1,40}$/i.test(id) ? id : null;
}

export function formString(formData: FormData, name: string, max = 200): string {
  const v = formData.get(name);
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/** Public önbellek etiketlerini anında geçersiz kılar (read-your-own-writes) ve paneldeki sayfayı tazeler. */
export function invalidate(...tags: string[]) {
  for (const t of new Set(tags)) updateTag(t);
  refresh();
}

export function isUniqueViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: string }).code === "P2002";
}

export function isForeignKeyViolation(err: unknown): boolean {
  return typeof err === "object" && err !== null && "code" in err && ["P2003", "P2014"].includes((err as { code?: string }).code ?? "");
}
