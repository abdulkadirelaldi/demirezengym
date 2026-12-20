-- Atletik tasarıma geçiş (2026-12-20): ana sayfa açılışı müşterinin seçtiği tasarımdaki gibi olsun.
-- Tekrar çalıştırılabilir. Yalnızca bizim girdiğimiz eski değerleri değiştirir; panelden elle değiştirilmiş alana dokunmaz.
BEGIN;
-- Açılış fotoğrafı: Fitness hizmetinin kapağı (kettlebell)
UPDATE "SiteSettings" SET
  "heroTitle" = 'Güçlü antrenman',
  "heroImageId" = COALESCE((SELECT "coverId" FROM "Service" WHERE slug = 'fitness'), "heroImageId")
 WHERE id = 'singleton' AND "heroTitle" = 'Atakum''da modern antrenman merkezi';
-- Gerçek üye sayısı gelene kadar "1.4K+ Topluluk" istatistiği kalkar
UPDATE "SiteSettings" SET "heroStats" = (
  SELECT COALESCE(jsonb_agg(e), '[]'::jsonb) FROM jsonb_array_elements("heroStats"::jsonb) e
   WHERE NOT (e->>'value' = '1.4K+' AND e->>'label' = 'Topluluk'))
 WHERE id = 'singleton';
COMMIT;
