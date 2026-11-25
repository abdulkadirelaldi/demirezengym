import "server-only";
import { db } from "@/lib/db";
import { mediaFileKeys } from "@/lib/media";

export type MediaUsage = { label: string; href: string }[];

/** Medyanın kullanıldığı yerler (silme engeli ve kütüphane görünümü için). */
export async function mediaUsage(m: { id: string; storageKey: string; variants: unknown }): Promise<MediaUsage> {
  const keys = mediaFileKeys(m);
  const bodyMatches = [{ body: { contains: `::video[${m.id}]` } }, ...keys.map((k) => ({ body: { contains: `/media/${k}` } }))];
  const [services, trainers, postCovers, postBodies, before, after, gallery, settings, posterOf] = await Promise.all([
    db.service.findMany({ where: { coverId: m.id }, select: { id: true, title: true } }),
    db.trainer.findMany({ where: { photoId: m.id }, select: { id: true, name: true } }),
    db.post.findMany({ where: { coverId: m.id }, select: { id: true, title: true } }),
    db.post.findMany({ where: { OR: bodyMatches }, select: { id: true, title: true } }),
    db.transformation.findMany({ where: { beforeId: m.id }, select: { id: true, displayName: true } }),
    db.transformation.findMany({ where: { afterId: m.id }, select: { id: true, displayName: true } }),
    db.galleryItem.findMany({ where: { mediaId: m.id }, select: { id: true, caption: true } }),
    db.siteSettings.findFirst({ where: { OR: [{ heroImageId: m.id }, { heroVideoId: m.id }, { aboutVideoId: m.id }] }, select: { id: true } }),
    db.media.findMany({ where: { posterId: m.id }, select: { id: true, originalName: true } }),
  ]);
  return [
    ...services.map((s) => ({ label: `Hizmet: ${s.title}`, href: `/panel/icerik/hizmetler/${s.id}` })),
    ...trainers.map((t) => ({ label: `Eğitmen: ${t.name}`, href: `/panel/icerik/egitmenler/${t.id}` })),
    ...postCovers.map((p) => ({ label: `Blog kapağı: ${p.title}`, href: `/panel/blog/${p.id}` })),
    ...postBodies.map((p) => ({ label: `Blog içeriği: ${p.title}`, href: `/panel/blog/${p.id}` })),
    ...before.map((t) => ({ label: `Dönüşüm (önce): ${t.displayName}`, href: `/panel/icerik/donusumler/${t.id}` })),
    ...after.map((t) => ({ label: `Dönüşüm (sonra): ${t.displayName}`, href: `/panel/icerik/donusumler/${t.id}` })),
    ...gallery.map((g) => ({ label: `Galeri${g.caption ? `: ${g.caption}` : ""}`, href: `/panel/icerik/galeri/${g.id}` })),
    ...(settings ? [{ label: "Site ayarları (hero / hakkımızda)", href: "/panel/ayarlar" }] : []),
    ...posterOf.map((v) => ({ label: `Video kapağı: ${v.originalName}`, href: `/panel/medya?secili=${v.id}` })),
  ];
}
