// Herkese açık medya: yalnızca UPLOAD_DIR/public altı; anahtar biçimi sıkı (yol geçişi yok), Range destekli.
import { CONTENT_TYPE_BY_EXT, resolveStorageKey } from "@/lib/media";
import { fileResponse } from "@/server/file-response";

type Ctx = { params: Promise<{ key: string[] }> };

async function handle(request: Request, { params }: Ctx): Promise<Response> {
  const { key } = await params;
  const joined = Array.isArray(key) ? key.join("/") : "";
  const file = resolveStorageKey("public", joined);
  if (!file) return new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "no-store" } });
  const ext = joined.slice(joined.lastIndexOf(".") + 1);
  return fileResponse(request, file, CONTENT_TYPE_BY_EXT[ext] ?? "application/octet-stream", {
    // Dosya adları içerik başına benzersiz ve değişmez → kalıcı önbellek.
    "Cache-Control": "public, max-age=31536000, immutable",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
}

export const GET = handle;
export const HEAD = handle;
