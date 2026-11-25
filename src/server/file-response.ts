import "server-only";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { fileStat } from "@/lib/media";

/**
 * Dosyayı (isteğe bağlı Range ile) akış olarak döndürür. Video oynatıcılar için 206 Partial Content.
 * Geçersiz aralıkta 416.
 */
export async function fileResponse(
  request: Request,
  file: string,
  contentType: string,
  extraHeaders: Record<string, string>,
): Promise<Response> {
  const st = await fileStat(file);
  if (!st) return new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "no-store" } });
  const size = st.size;
  const base: Record<string, string> = {
    "Content-Type": contentType,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Last-Modified": st.mtime.toUTCString(),
    "Content-Disposition": "inline",
    ...extraHeaders,
  };
  const head = request.method === "HEAD";
  const range = request.headers.get("range");
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    let start = m && m[1] !== "" ? Number(m[1]) : NaN;
    let end = m && m[2] !== "" ? Number(m[2]) : NaN;
    if (m && m[1] === "" && m[2] !== "") {
      // son N bayt
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    } else if (Number.isNaN(end)) {
      end = size - 1;
    }
    if (!m || Number.isNaN(start) || start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...base, "Content-Range": `bytes */${size}` } });
    }
    end = Math.min(end, size - 1);
    const headers = { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) };
    if (head) return new Response(null, { status: 206, headers });
    const stream = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream<Uint8Array>;
    return new Response(stream, { status: 206, headers });
  }
  const headers = { ...base, "Content-Length": String(size) };
  if (head) return new Response(null, { status: 200, headers });
  const stream = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: 200, headers });
}
