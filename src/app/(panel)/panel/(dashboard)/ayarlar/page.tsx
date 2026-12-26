import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { CheckboxField, inputClass, TextAreaField, TextField } from "@/components/panel/fields";
import { MarkdownEditor } from "@/components/panel/markdown-editor";
import { MediaField } from "@/components/panel/media-client";
import { Card, PageHeader } from "@/components/panel/ui";
import { activeEmailProvider } from "@/lib/email";
import { formatTrMobile } from "@/lib/phone";
import { saveSettingsAction, sendTestEmailAction } from "@/server/actions/panel/settings";
import { getSettingsPanel } from "@/server/queries/panel";

export const metadata = { title: "Site ayarları" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

type Stat = { value: string; label: string };
type Hour = { days: string; open: string; close: string };

export default async function SettingsPage() {
  const { s, media } = await getSettingsPanel();
  const stats = (Array.isArray(s?.heroStats) ? (s.heroStats as Stat[]) : []).slice(0, 4);
  const hours = (Array.isArray(s?.openingHours) ? (s.openingHours as Hour[]) : []).slice(0, 7);
  const statRows = [...stats, ...Array(4 - stats.length).fill({ value: "", label: "" })] as Stat[];
  const hourRows = [...hours, ...Array(Math.max(0, 4 - hours.length)).fill({ days: "", open: "", close: "" })].slice(0, 7) as Hour[];
  const provider = activeEmailProvider();

  return (
    <>
      <PageHeader title="Site ayarları" description="Yalnızca yönetici. Kaydedince sitede anında güncellenir." />
      <ActionForm action={saveSettingsAction} className="space-y-6" aria-label="Site ayarları">
        <Card title="Ana sayfa (hero)">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField name="heroTitle" label="Dev başlık" required maxLength={60} defaultValue={s?.heroTitle ?? "DEMİREZEN"} />
            <TextField name="heroSubtitle" label="Alt başlık / slogan" required maxLength={200} defaultValue={s?.heroSubtitle ?? ""} />
            <MediaField name="heroImageId" label="Dekupe sporcu görseli" initial={(s?.heroImageId && media.get(s.heroImageId)) || null} hint="Şeffaf arka planlı PNG/WebP önerilir." />
            <MediaField name="heroVideoId" label="Arka plan videosu (isteğe bağlı)" kind="VIDEO" initial={(s?.heroVideoId && media.get(s.heroVideoId)) || null} />
          </div>
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-medium text-ink-200">İstatistik kartları (en fazla 4)</legend>
            <div className="space-y-2">
              {statRows.map((st, i) => (
                <div key={i} className="grid grid-cols-[7rem,1fr] gap-2">
                  <input name="statValue" defaultValue={st.value} maxLength={12} placeholder="1.4K+" aria-label={`${i + 1}. istatistik değeri`} className={inputClass} />
                  <input name="statLabel" defaultValue={st.label} maxLength={40} placeholder="Instagram takipçisi" aria-label={`${i + 1}. istatistik etiketi`} className={inputClass} />
                </div>
              ))}
            </div>
          </fieldset>
        </Card>

        <Card title="Hakkımızda">
          <div className="space-y-4">
            <TextField name="aboutTitle" label="Başlık" maxLength={120} defaultValue={s?.aboutTitle ?? ""} />
            <MarkdownEditor name="aboutBody" label="Metin" rows={8} defaultValue={s?.aboutBody ?? ""} maxLength={20_000} />
            <MediaField name="aboutVideoId" label="Tanıtım videosu (isteğe bağlı)" kind="VIDEO" initial={(s?.aboutVideoId && media.get(s.aboutVideoId)) || null} />
          </div>
        </Card>

        <Card title="Kurucu – Hakkımda">
          <div className="space-y-4">
            <p className="text-sm text-ink-500">
              Hakkımızda sayfasındaki kurucu bölümü. Fotoğraf, unvan, sertifikalar ve Instagram, Eğitmenler&apos;de unvanında &quot;Kurucu&quot; geçen kişiden gelir.
            </p>
            <MarkdownEditor name="founderBody" label="Kurucunun kendi ağzından metin" rows={8} defaultValue={s?.founderBody ?? ""} maxLength={20_000} />
            <TextField name="founderQuote" label="Kısa söz (isteğe bağlı, boşsa gösterilmez)" maxLength={200} defaultValue={s?.founderQuote ?? ""} />
          </div>
        </Card>

        <Card title="İletişim">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField name="phone" label="Telefon (görünen)" maxLength={25} defaultValue={s?.phone ?? ""} placeholder="0362 … veya 0532 …" />
            <TextField name="whatsapp" label="WhatsApp (cep)" maxLength={25} defaultValue={s?.whatsapp ? formatTrMobile(s.whatsapp) : ""} placeholder="0532 123 45 67" />
            <TextField name="email" label="E-posta (bildirimler de buraya gelir)" type="email" maxLength={254} defaultValue={s?.email ?? ""} />
            <TextField name="address" label="Adres" required maxLength={300} defaultValue={s?.address ?? ""} />
            <TextAreaField name="mapEmbedUrl" label="Google Haritalar gömme adresi" rows={2} maxLength={2000} defaultValue={s?.mapEmbedUrl ?? ""} className="md:col-span-2" hint="Google Haritalar → Paylaş → Harita yerleştir → src değerini (https://www.google.com/maps/embed?…) yapıştırın." />
          </div>
          <fieldset className="mt-5">
            <legend className="mb-2 text-sm font-medium text-ink-200">Çalışma saatleri</legend>
            <div className="space-y-2">
              {hourRows.map((h, i) => (
                <div key={i} className="grid grid-cols-[1fr,6rem,6rem] gap-2">
                  <input name="hourDays" defaultValue={h.days} maxLength={40} placeholder="Pzt–Cum" aria-label={`${i + 1}. satır günler`} className={inputClass} />
                  <input name="hourOpen" type="time" defaultValue={h.open} aria-label={`${i + 1}. satır açılış`} className={inputClass} />
                  <input name="hourClose" type="time" defaultValue={h.close} aria-label={`${i + 1}. satır kapanış`} className={inputClass} />
                </div>
              ))}
            </div>
            <p className="mt-1 text-xs text-ink-400">Boş satırlar yok sayılır. Daha fazla satır için kaydedip sayfayı yenileyin.</p>
          </fieldset>
        </Card>

        <Card title="Sosyal medya ve SEO">
          <div className="grid gap-4 md:grid-cols-2">
            <TextField name="instagramUrl" label="Instagram" maxLength={500} defaultValue={s?.instagramUrl ?? ""} />
            <TextField name="youtubeUrl" label="YouTube" maxLength={500} defaultValue={s?.youtubeUrl ?? ""} />
            <TextField name="tiktokUrl" label="TikTok" maxLength={500} defaultValue={s?.tiktokUrl ?? ""} />
            <TextAreaField name="seoDescription" label="Varsayılan SEO açıklaması" rows={2} maxLength={170} defaultValue={s?.seoDescription ?? ""} />
          </div>
        </Card>

        <Card title="Arkadaşını getir">
          <div className="grid gap-4 md:grid-cols-2">
            <CheckboxField name="referralEnabled" label="Davet sistemi açık" defaultChecked={s?.referralEnabled ?? true} className="md:col-span-2" />
            <TextField name="referralRewardText" label="Davet edenin ödülü" required maxLength={160} defaultValue={s?.referralRewardText ?? ""} />
            <TextField name="referralFriendText" label="Davet edilen arkadaşın avantajı" required maxLength={160} defaultValue={s?.referralFriendText ?? ""} />
          </div>
        </Card>

        <SubmitButton>Ayarları kaydet</SubmitButton>
      </ActionForm>

      <Card title="E-posta" className="mt-6">
        <p className="mb-3 text-sm text-ink-200">Gönderici: <strong className="text-white">{provider === "smtp" ? "SMTP" : provider === "resend" ? "Resend" : "Yapılandırılmamış"}</strong>. Test e-postası, yukarıdaki iletişim e-postasına (yoksa sizin adresinize) gönderilir.</p>
        <ActionForm action={sendTestEmailAction} aria-label="Test e-postası">
          <SubmitButton variant="secondary">Test e-postası gönder</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
