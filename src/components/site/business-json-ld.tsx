import { getPublishedServices, getPublishedTrainers, getSiteSettings } from "@/server/queries/public";
import { ADDRESS, SITE, siteUrl } from "@/content/site";
import { safeExternalUrl } from "./format";
import { JsonLd } from "./json-ld";

const DAY_MAP: Record<string, string> = {
  pazartesi: "Monday", salı: "Tuesday", çarşamba: "Wednesday", perşembe: "Thursday", cuma: "Friday", cumartesi: "Saturday", pazar: "Sunday",
};

/**
 * Yerel SEO: ExerciseGym (LocalBusiness alt türü) + WebSite, tek @graph içinde her sayfada.
 * Yalnızca gerçek veriler: telefon, saatler, sosyal hesaplar panelden girilince kendiliğinden eklenir; fiyat/puan uydurulmaz.
 */
export async function BusinessJsonLd() {
  const [s, services, trainers] = await Promise.all([getSiteSettings(), getPublishedServices(), getPublishedTrainers()]);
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
  const founder = trainers.find((t) => /kurucu/i.test(t.title));
  const images = [...new Set([s.heroImage?.url, ...services.map((x) => x.cover?.url)].filter((u): u is string => Boolean(u)))].slice(0, 4).map((u) => `${url}${u}`);

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["ExerciseGym", "LocalBusiness"],
            "@id": `${url}/#isletme`,
            name: SITE.name,
            description: s.seoDescription || SITE.description,
            url,
            logo: `${url}/apple-icon.png`,
            image: images.length ? images : [`${url}/opengraph-image`],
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
            ...(founder ? { founder: { "@type": "Person", "@id": `${url}/egitmenler/${founder.slug}#kisi`, name: founder.name } } : {}),
            ...(services.length
              ? {
                  hasOfferCatalog: {
                    "@type": "OfferCatalog",
                    name: "Hizmetler",
                    itemListElement: services.map((x) => ({
                      "@type": "Offer",
                      itemOffered: { "@type": "Service", name: x.title, url: `${url}/hizmetler/${x.slug}` },
                    })),
                  },
                }
              : {}),
          },
          {
            "@type": "WebSite",
            "@id": `${url}/#site`,
            url,
            name: SITE.name,
            inLanguage: "tr-TR",
            publisher: { "@id": `${url}/#isletme` },
          },
        ],
      }}
    />
  );
}
