import type { MetadataRoute } from "next";
import { getGalleryItems, getPublishedPosts, getPublishedServices, getPublishedTrainers, getPublishedTransformations, getSiteSettings } from "@/server/queries/public";
import { siteUrl } from "@/content/site";
import { SALON_MODULE_ACTIVE } from "@/lib/features";

type Freq = MetadataRoute.Sitemap[number]["changeFrequency"];
const STATIC: { path: string; priority: number; changeFrequency: Freq }[] = [
  { path: "", priority: 1, changeFrequency: "weekly" },
  { path: "/hizmetler", priority: 0.9, changeFrequency: "monthly" },
  { path: "/paketler", priority: 0.9, changeFrequency: "monthly" },
  { path: "/ucretsiz-deneme", priority: 0.9, changeFrequency: "monthly" },
  ...(SALON_MODULE_ACTIVE ? [{ path: "/ders-programi", priority: 0.8, changeFrequency: "daily" as Freq }] : []),
  { path: "/program-testi", priority: 0.8, changeFrequency: "monthly" },
  { path: "/hesaplayicilar", priority: 0.7, changeFrequency: "monthly" },
  { path: "/egitmenler", priority: 0.7, changeFrequency: "monthly" },
  { path: "/hakkimizda", priority: 0.7, changeFrequency: "monthly" },
  { path: "/blog", priority: 0.7, changeFrequency: "weekly" },
  { path: "/iletisim", priority: 0.7, changeFrequency: "yearly" },
  { path: "/kvkk", priority: 0.2, changeFrequency: "yearly" },
  { path: "/gizlilik-politikasi", priority: 0.2, changeFrequency: "yearly" },
  { path: "/cerez-politikasi", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = siteUrl();
  const [settings, services, trainers, posts, transformations, gallery] = await Promise.all([
    getSiteSettings(),
    getPublishedServices(),
    getPublishedTrainers(),
    getPublishedPosts({ page: 1, pageSize: 200 }),
    getPublishedTransformations(),
    getGalleryItems(),
  ]);
  const img = (u: string | null | undefined) => (u ? [`${url}${u}`] : undefined);
  // İçeriği olmayan sayfalar (noindex) haritaya girmez; ilk kayıt yayınlanınca eklenir.
  const optional = [
    ...(transformations.length ? [{ path: "/donusumler", priority: 0.7, changeFrequency: "weekly" as Freq }] : []),
    ...(gallery.length ? [{ path: "/galeri", priority: 0.6, changeFrequency: "monthly" as Freq }] : []),
  ];
  return [
    ...[...STATIC, ...optional].map((s) => ({
      url: `${url}${s.path}`,
      changeFrequency: s.changeFrequency,
      priority: s.priority,
      ...(s.path === "" ? { images: img(settings.heroImage?.url) } : {}),
    })),
    ...services.map((s) => ({ url: `${url}/hizmetler/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.8, images: img(s.cover?.url) })),
    ...trainers.map((t) => ({ url: `${url}/egitmenler/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.6, images: img(t.photo?.url) })),
    ...posts.items.map((p) => ({ url: `${url}/blog/${p.slug}`, lastModified: p.publishedAt, changeFrequency: "monthly" as const, priority: 0.6, images: img(p.cover?.url) })),
  ];
}
