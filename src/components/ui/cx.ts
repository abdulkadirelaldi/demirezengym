/** Basit sınıf birleştirici (falsy değerleri atar). */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
