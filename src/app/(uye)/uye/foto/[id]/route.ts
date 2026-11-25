// ÖZEL üye fotoğrafı: yalnızca sahibi üye veya oturumu açık personel görebilir. Önbelleğe alınmaz.
import { getCurrentAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { resolveStorageKey } from "@/lib/media";
import { getCurrentMember } from "@/lib/member-auth";
import { audit } from "@/server/audit";
import { fileResponse } from "@/server/file-response";

type Ctx = { params: Promise<{ id: string }> };

const NOT_FOUND = () => new Response("Bulunamadı", { status: 404, headers: { "Cache-Control": "private, no-store" } });

async function handle(request: Request, { params }: Ctx): Promise<Response> {
  const { id } = await params;
  if (!/^[a-z0-9]{1,40}$/i.test(id)) return NOT_FOUND();
  const [member, admin] = await Promise.all([getCurrentMember(), getCurrentAdmin()]);
  if (!member && !admin) return new Response("Yetkisiz", { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const media = await db.privateMedia.findUnique({ where: { id }, select: { storageKey: true, mimeType: true, ownerMemberId: true } });
  // Başkasının fotoğrafında da 404 (varlığı sızdırılmaz).
  if (!media || (!admin && media.ownerMemberId !== member?.id)) return NOT_FOUND();
  const file = resolveStorageKey("private", media.storageKey);
  if (!file) return NOT_FOUND();
  // Personel görüntülemesi iz kaydına yazılır (A-13); aynı kişi + foto için 10 dk içinde tekrar yazılmaz.
  if (admin && media.ownerMemberId !== member?.id && request.method === "GET") {
    const recent = await db.auditLog.findFirst({
      where: { actorId: admin.id, action: "member.photo.view", targetId: id, createdAt: { gt: new Date(Date.now() - 10 * 60 * 1000) } },
      select: { id: true },
    });
    if (!recent) await audit(admin.id, "member.photo.view", { type: "PrivateMedia", id }, { memberId: media.ownerMemberId });
  }
  return fileResponse(request, file, media.mimeType, {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Cross-Origin-Resource-Policy": "same-origin",
  });
}

export const GET = handle;
export const HEAD = handle;
