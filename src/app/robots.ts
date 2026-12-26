import type { MetadataRoute } from "next";
import { siteUrl } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  const url = siteUrl();
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/panel/", "/uye", "/uye/", "/davet/", "/media/private/", "/tesekkurler", "/form-hatasi"] }],
    sitemap: `${url}/sitemap.xml`,
  };
}
