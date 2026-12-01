/**
 * Özellik anahtarları (derleme anında sabit — public sayfalar statik/önbellekli olduğu için env değil kod).
 *
 * SALON MODÜLÜ: panelde Üyeler / Dersler / Referanslar ve sitede üye portalı (/uye), ders rezervasyonu,
 * "arkadaşını getir" davet sayfası (/davet). 2026-12-01 proje sahibinin kararı: salon kayıtlarını Maksigym'de
 * tutuyor; bu bölüm Maksigym düzenine göre yeniden tasarlanacak → şimdilik KAPALI. Kod ve veri yerinde;
 * açmak için `true` yapıp yeniden derlemek yeterli. Adaylar (site formları) bu anahtardan BAĞIMSIZ, hep açık.
 */
export const SALON_MODULE_ACTIVE = false;

/** Salon modülüne ait panel yolları (menüde "Yakında", sayfa yerine bilgi kutusu). */
export const SALON_PANEL_PATHS = ["/panel/uyeler", "/panel/dersler", "/panel/referanslar"] as const;
