// Panel medya yükleme (büyük video dahil) ve medya seçici listesi.
// Server action gövde sınırı (1 MB) yerine burada gövde diske AKIŞLA yazılır; boyut sayarak kesilir.
// Bu yol proxy.ts eşleştiricisinin DIŞINDADIR (proxy gövdeyi 10 MB'a kadar belleğe alırdı).
// Kimlik: panel oturumu (requireAdmin eşdeğeri) + CSRF için Origin kontrolü. 2FA zorunluluğu da uygulanır.
import { getCurrentAdmin, mustSetUpTwoFactor } from "@/lib/auth";
import { db } from "@/lib/db";
import { LIMITS } from "@/lib/file-type";
import { logError } from "@/lib/log";
import { MediaError, mediaFileKeys, deletePublicFiles, storePanelUpload, streamToTempFile } from "@/lib/media";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/server/audit";
import { mediaRefsByIds } from "@/server/media-refs";
import { isSameOrigin } from "@/server/origin";

const NO_STORE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: NO_STORE });

type Auth = { admin: NonNullable<Awaited<ReturnType<typeof getCurrentAdmin>>>; error?: never } | { error: Response; admin?: never };

async function authorize(): Promise<Auth> {
  const admin = await getCurrentAdmin();
  if (!admin) return { error: json({ ok: false, message: "Oturum süresi doldu. Lütfen yeniden giriş yapın." }, 401) };
  if (mustSetUpTwoFactor(admin)) return { error: json({ ok: false, message: "Önce iki aşamalı doğrulamayı kurun." }, 403) };
  return { admin };
}

/** Ham dosya gövdesi: POST /panel/api/media?name=<orijinal ad>&alt=<alt metin> */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return json({ ok: false, message: "Geçersiz istek kaynağı." }, 403);
  const auth = await authorize();
  if (auth.error) return auth.error;
  const { admin } = auth;

  if (!(await rateLimit(`upload:${admin.id}`, 60, 10 * 60 * 1000)).ok) {
    return json({ ok: false, message: "Çok fazla yükleme yapıldı. Lütfen biraz bekleyin." }, 429);
  }
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > LIMITS.panelVideo) return json({ ok: false, message: "Dosya en fazla 100 MB olabilir." }, 413);
  if (!request.body) return json({ ok: false, message: "Dosya bulunamadı." }, 400);

  const url = new URL(request.url);
  const originalName = (url.searchParams.get("name") ?? "dosya").replace(/[\u0000-\u001f\u007f/\\]/g, "").slice(0, 120) || "dosya";
  const alt = (url.searchParams.get("alt") ?? "").replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);

  let stored: Awaited<ReturnType<typeof storePanelUpload>> | null = null;
  try {
    const { tmpPath, size } = await streamToTempFile(request.body, LIMITS.panelVideo);
    if (size === 0) return json({ ok: false, message: "Dosya boş." }, 400);
    stored = await storePanelUpload(tmpPath, size);
    const media = await db.media.create({
      data: stored.kind === "IMAGE"
        ? {
            kind: "IMAGE", storageKey: stored.storageKey, originalName, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes,
            width: stored.width, height: stored.height, variants: stored.variants, alt, uploadedById: admin.id,
          }
        : { kind: "VIDEO", storageKey: stored.storageKey, originalName, mimeType: stored.mimeType, sizeBytes: stored.sizeBytes, alt, uploadedById: admin.id },
      select: { id: true },
    });
    await audit(admin.id, "media.upload", { type: "Media", id: media.id }, { kind: stored.kind });
    const ref = (await mediaRefsByIds([media.id])).get(media.id);
    return json({ ok: true, media: ref }, 201);
  } catch (err) {
    if (stored) await deletePublicFiles(mediaFileKeys({ storageKey: stored.storageKey, variants: "variants" in stored ? stored.variants : null }));
    if (err instanceof MediaError) return json({ ok: false, message: err.userMessage }, err.status);
    logError("medya-yukleme", err);
    return json({ ok: false, message: "Yükleme başarısız oldu. Lütfen tekrar deneyin." }, 500);
  }
}

/** Medya seçici: GET /panel/api/media?kind=IMAGE|VIDEO&q=…&page=1 */
export async function GET(request: Request): Promise<Response> {
  const auth = await authorize();
  if (auth.error) return auth.error;
  const url = new URL(request.url);
  const kindParam = url.searchParams.get("kind");
  const kind: "IMAGE" | "VIDEO" | undefined = kindParam === "IMAGE" || kindParam === "VIDEO" ? kindParam : undefined;
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 80);
  const page = Math.min(Math.max(Number(url.searchParams.get("page")) || 1, 1), 500);
  const take = 40;
  const where = {
    ...(kind ? { kind } : {}),
    ...(q ? { OR: [{ alt: { contains: q, mode: "insensitive" as const } }, { originalName: { contains: q, mode: "insensitive" as const } }] } : {}),
  };
  const [rows, total] = await Promise.all([
    db.media.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take, select: { id: true, originalName: true, createdAt: true } }),
    db.media.count({ where }),
  ]);
  const refs = await mediaRefsByIds(rows.map((r) => r.id));
  return json({
    ok: true,
    total,
    page,
    pageSize: take,
    items: rows.flatMap((r) => {
      const ref = refs.get(r.id);
      return ref ? [{ ...ref, originalName: r.originalName, createdAt: r.createdAt.toISOString() }] : [];
    }),
  });
}
