import { siteUrl } from "@/content/site";
import { JsonLd } from "./json-ld";

/** Arama sonucunda "Demirezen Gym › Hizmetler › Reformer Pilates" yolunu gösteren BreadcrumbList (görünmez veri). */
export function Breadcrumbs({ items }: { items: { name: string; path: string }[] }) {
  const url = siteUrl();
  const list = [{ name: "Ana sayfa", path: "" }, ...items];
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: list.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${url}${it.path}` })),
      }}
    />
  );
}
