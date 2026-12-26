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

-- 2026-12-25 Hakkımızda → "Hakkımda" (kurucu) taslak metni. Yalnız boşsa yazılır; panelden (Ayarlar → Kurucu) değiştirilir.
-- İçerik yalnızca bilinen gerçeklerden (CLAUDE.md "Gerçek bilgiler"): unvan/başarı uydurulmaz.
UPDATE "SiteSettings" SET "founderBody" = $md$Merhaba, ben **Gökhun Demirezen**. Demirezen Gym'in kurucusu ve baş antrenörüyüm.

Spor bilimleri eğitimimi Gaziosmanpaşa Üniversitesi Spor Bilimleri Fakültesi'nde aldım. 3. Kademe Vücut Geliştirme ve Fitness Antrenörü ve 3. Kademe Güreş Antrenörüyüm. 2021'de 100 kg kategorisinde Türkiye Vücut Geliştirme Şampiyonu oldum.

Salonda kişisel antrenman, vücut geliştirme ve müsabaka hazırlığı programlarını bizzat yönetiyorum. Demirezen Gym'de fitness, reformer pilates, crossfit, fizyoterapi ve sporcu beslenmesini de aynı çatı altında topladık. Burada amacımız, Atakum'da salona gelen herkesin hedefine planlı bir programla, doğru teknikle ve düzenli takiple ilerlemesi.$md$
WHERE id = 'singleton' AND "founderBody" IS NULL;
