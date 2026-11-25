import { getSiteSettings } from "@/server/queries/public";
import { ADDRESS, SITE, siteUrl } from "@/content/site";
import { safeExternalUrl } from "./format";
import { JsonLd } from "./json-ld";

const DAY_MAP: Record<string, string> = {
  pazartesi: "Monday", salı: "Tuesday", çarşamba: "Wednesday", perşembe: "Thursday", cuma: "Friday", cumartesi: "Saturday", pazar: "Sunday",
};

/** ExerciseGym (LocalBusiness alt türü) — yerel SEO */
export async function BusinessJsonLd() {
  const s = await getSiteSettings();
  const url = siteUrl();
  const sameAs = [s.instagramUrl ?? SITE.instagram, s.youtubeUrl, s.tiktokUrl].map(safeExternalUrl).filter(Boolean);
  const hours = s.openingHours
    .map((h) => {
      const days = Object.entries(DAY_MAP)
        .filter(([tr]) => h.days.toLocaleLowerCase("tr-TR").includes(tr))
        .map(([, en]) => `https://schema.org/${en}`);
      return days.length ? { "@type": "OpeningHoursSpecification", dayOfWeek: days, opens: h.open, closes: h.close } : null;
    })
    .filter(Boolean);
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": ["ExerciseGym", "LocalBusiness"],
        "@id": `${url}/#isletme`,
        name: SITE.name,
        description: s.seoDescription || SITE.description,
        url,
        image: `${url}/opengraph-image`,
        ...(s.phone ? { telephone: s.phone } : {}),
        ...(s.email ? { email: s.email } : {}),
        address: {
          "@type": "PostalAddress",
          streetAddress: ADDRESS.street,
          postalCode: ADDRESS.postalCode,
          addressLocality: ADDRESS.locality,
          addressRegion: ADDRESS.region,
          addressCountry: ADDRESS.country,
        },
        areaServed: [
          { "@type": "City", name: "Samsun" },
          { "@type": "AdministrativeArea", name: "Atakum" },
        ],
        hasMap: ADDRESS.mapsSearchUrl,
        ...(hours.length ? { openingHoursSpecification: hours } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      }}
    />
  );
}
