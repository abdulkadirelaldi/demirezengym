import { describe, expect, it } from "vitest";
import { fitTitle, fullDescription, pageMetadata } from "@/lib/seo";

describe("seo yardımcıları", () => {
  it("marka her başlıkta kalır; uzun başlıkta kısa ek kullanılır", () => {
    expect(fitTitle("Kısa başlık")).toBe("Kısa başlık");
    const long = "Yeni Başlayanlar İçin İlk 4 Hafta: Salona Alışma Rehberi";
    expect(fitTitle(long)).toEqual({ absolute: "Yeni Başlayanlar İçin İlk 4 Hafta | Demirezen" });
    const noSub = "Reformer pilates ile duruş bozukluklarını düzeltmenin yolları";
    expect(fitTitle(noSub)).toEqual({ absolute: `${noSub} | Demirezen` });
    expect(fitTitle("Demirezen Gym hakkında")).toEqual({ absolute: "Demirezen Gym hakkında" });
  });

  it("kısa açıklamayı konumla tamamlar, uzunu değiştirmez", () => {
    expect(fullDescription("Antrenman hedefine uygun beslenme düzeni")).toBe("Antrenman hedefine uygun beslenme düzeni. Demirezen Gym, Atakum / Samsun.");
    const ok = "x".repeat(120);
    expect(fullDescription(ok)).toBe(ok);
  });

  it("her sayfada canonical, og:url, tür, dil ve görsel eksiksiz", () => {
    const m = pageMetadata({ title: "Hizmetler", description: "a".repeat(120), path: "/hizmetler" });
    expect(m.alternates?.canonical).toBe("/hizmetler");
    expect(m.openGraph).toMatchObject({ url: "/hizmetler", type: "website", locale: "tr_TR", siteName: "Demirezen Gym", title: "Hizmetler | Demirezen Gym" });
    expect((m.openGraph?.images as { url: string }[])[0].url).toBe("/opengraph-image");
    expect(m.robots).toBeUndefined();
    expect(pageMetadata({ title: "Galeri", description: "b".repeat(120), path: "/galeri", noindex: true }).robots).toEqual({ index: false, follow: true });
  });

  it("ana sayfa başlığı şablonsuz", () => {
    expect(pageMetadata({ title: "Demirezen Gym | Atakum", description: "c".repeat(120), path: "/" }).title).toEqual({ absolute: "Demirezen Gym | Atakum" });
  });
});
