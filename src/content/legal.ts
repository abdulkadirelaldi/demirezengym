/*
 * TASLAK — HUKUKİ İNCELEME GEREKTİRİR.
 * KVKK aydınlatma metni, gizlilik ve çerez politikaları 6698 sayılı Kanun ve ikincil mevzuat dikkate alınarak hazırlanmış
 * genel taslaklardır. Yayına almadan önce hukuk danışmanınca incelenmeli; veri sorumlusunun ticari unvanı, MERSİS/vergi no,
 * KEP adresi (varsa) ve VERBİS kayıt durumu tamamlanmalıdır. Bu not yalnızca koddadır; sayfada gösterilmez.
 */
import { ADDRESS, SITE } from "./site";

export const LEGAL_UPDATED_AT = "2026-11-25";

const CONTROLLER = `**${SITE.name}** (Adres: ${ADDRESS.full})`;

export const KVKK_TEXT = `Bu aydınlatma metni, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") madde 10 ve Aydınlatma Yükümlülüğünün Yerine Getirilmesinde Uyulacak Usul ve Esaslar Hakkında Tebliğ uyarınca, veri sorumlusu sıfatıyla ${CONTROLLER} ("Demirezen Gym") tarafından hazırlanmıştır.

## 1. Hangi kişisel verileri işliyoruz?

Web sitemizi ve üye portalımızı kullanımınıza bağlı olarak aşağıdaki veriler işlenebilir:

- **Kimlik ve iletişim:** ad soyad, telefon numarası, e-posta adresi
- **Talep bilgileri:** ücretsiz deneme / paket / iletişim formlarında seçtiğiniz tarih ve saat tercihi, ilgilendiğiniz paket, mesajınız, varsa davet kodu
- **Program testi ve hesaplayıcı girdileri:** hedef, seviye, haftalık gün sayısı, tercih edilen saat; hesaplayıcılarda girdiğiniz boy, kilo, yaş, cinsiyet, aktivite düzeyi ve kaldırış bilgileri (yalnızca sonucun e-postanıza gönderilmesini istediğinizde kaydedilir)
- **Üyelik bilgileri (üyeler için):** üyelik paketi ve süresi, ders rezervasyonları, davet (arkadaşını getir) kayıtları
- **İlerleme kayıtları (üyeler için, isteğe bağlı):** kilo ve vücut ölçüleri, notlar ve yüklediğiniz ilerleme fotoğrafları
- **İşlem güvenliği:** oturum kayıtları, form gönderim zamanı ve kötüye kullanımı önlemek için geri döndürülemez biçimde özetlenmiş (hash) IP bilgisi

Formlarımızda **hastalık, tanı, ilaç gibi sağlık verisi talep edilmez.** Lütfen bu tür bilgileri mesaj alanlarına yazmayınız. Program testinde yer alan "kısıt" sorusu yalnızca genel bir seçenektir; ayrıntı istenmez.

## 2. Hangi amaçlarla işliyoruz?

- Ücretsiz deneme, paket ve iletişim taleplerinizi almak, sizinle iletişime geçmek
- Program testi sonucunu ve hesaplayıcı raporunu size sunmak
- Üyelik ilişkisini yürütmek: üye portalı hesabı, ders rezervasyonu, üyelik süresi takibi
- İlerleme takibini (yalnızca sizin ve eğitmenlerimizin görebileceği şekilde) sağlamak
- Arkadaşını getir programını yürütmek ve ödülleri takip etmek
- Ayrıca onay vermeniz hâlinde kampanya ve duyurularla ilgili ticari elektronik ileti göndermek
- Bilgi güvenliğini sağlamak, kötüye kullanımı önlemek ve hukuki yükümlülükleri yerine getirmek

## 3. Hukuki sebepler ve toplama yöntemi

Verileriniz web sitesi, üye portalı ve salon içinde elektronik ortamda toplanır ve KVKK madde 5/2 kapsamında; bir sözleşmenin kurulması veya ifasıyla doğrudan ilgili olması, hukuki yükümlülüğün yerine getirilmesi ve temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaatimiz (site güvenliği) hukuki sebeplerine dayanılarak işlenir. Bu sebeplerin bulunmadığı işlemler (örneğin form üzerinden iletişime geçilmesi, ilerleme fotoğraflarının saklanması) için **açık rızanıza** dayanırız. Ticari elektronik ileti onayı ayrı ve isteğe bağlıdır; hizmet almanız bu onaya bağlı değildir.

## 4. Kimlere aktarıyoruz?

Kişisel verileriniz satılmaz. Yalnızca hizmetin sunulması için zorunlu olduğu ölçüde ve KVKK madde 8 ve 9'a uygun olarak;

- web sitesinin barındırıldığı sunucu hizmet sağlayıcısına,
- e-posta gönderimi için kullanılan e-posta hizmet sağlayıcısına,
- talep edilmesi hâlinde yetkili kamu kurum ve kuruluşlarına

aktarılabilir. Hizmet sağlayıcının yurt dışında bulunması hâlinde aktarım KVKK madde 9'daki şartlara uygun yapılır.

## 5. Ne kadar süre saklıyoruz?

- Üyeliğe dönüşmeyen deneme ve iletişim talepleri: **12 ay** sonunda otomatik olarak silinir.
- Üyelik ve rezervasyon kayıtları: üyelik ilişkisi süresince ve ilgili mevzuattaki zamanaşımı süreleri boyunca.
- İlerleme fotoğrafları: üyeliğiniz sona erdiğinde veya talebiniz üzerine diskten de silinir.
- Güvenlik kayıtları: amacın gerektirdiği makul süre boyunca.

## 6. Haklarınız (KVKK madde 11)

Demirezen Gym'e başvurarak; kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK madde 7 kapsamında silinmesini veya yok edilmesini isteme, bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz edilmesi suretiyle aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme sebebiyle zarara uğramanız hâlinde zararın giderilmesini talep etme haklarına sahipsiniz.

## 7. Başvuru

Taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ'e uygun olarak yazılı şekilde **${ADDRESS.full}** adresine iletebilir ya da salonumuza şahsen başvurabilirsiniz. Başvurunuz en geç 30 gün içinde ücretsiz olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi hâlinde Kurul'ca belirlenen tarife uygulanabilir.

Açık rızanızı dilediğiniz zaman geri alabilirsiniz; geri alma, önceki işlemlerin hukuka uygunluğunu etkilemez.`;

export const PRIVACY_TEXT = `Bu gizlilik politikası, ${CONTROLLER} tarafından işletilen **${SITE.domain}** web sitesi ve üye portalının kişisel verilerinizi nasıl koruduğunu açıklar. Kişisel verilerin işlenmesine ilişkin ayrıntılı bilgi için [KVKK Aydınlatma Metni](/kvkk)'ni inceleyebilirsiniz.

## 1. Temel ilkelerimiz

- Yalnızca hizmet için gerekli veriyi isteriz; sağlık verisi talep etmeyiz.
- Verilerinizi satmayız, reklam amacıyla üçüncü kişilerle paylaşmayız.
- Sitemizde üçüncü taraf reklam veya izleme (tracking) betiği kullanmayız.

## 2. Formlar

Ücretsiz deneme, paket talebi, iletişim ve hesaplayıcı formlarında paylaştığınız bilgiler yalnızca talebinizi yanıtlamak için kullanılır. Formlarda otomatik gönderimleri (spam) engellemek amacıyla görünmez bir tuzak alan ve gönderim sınırlaması uygulanır; bu amaçla IP adresiniz **ham hâliyle saklanmaz**, yalnızca geri döndürülemez bir özeti tutulur.

## 3. Program testi

"Sana Uygun Program" testi sonucunu görmek için kişisel bilgi vermeniz gerekmez. Yanıtlarınız yalnızca, sonucun altındaki formu doldurarak deneme günü talep ederseniz talebinizle birlikte kaydedilir.

## 4. Üye portalı

- Üye hesabınız salonumuz tarafından açılır; şifrenizi siz belirlersiniz. Şifreler geri döndürülemez biçimde (bcrypt) saklanır.
- Oturumunuz güvenli, yalnızca HTTP üzerinden erişilebilen bir çerezle tutulur.
- İlerleme fotoğraflarınız **herkese açık değildir**; yalnızca siz ve yetkili personelimiz görebilir. Fotoğraflar yüklenirken konum (GPS) ve cihaz bilgisi (EXIF) silinir.
- Başka bir üyenin verisine erişim teknik olarak engellenmiştir.

## 5. Dönüşüm hikâyeleri

Sitede yayımlanan önce/sonra görselleri yalnızca ilgili üyenin **açık yazılı onayıyla** paylaşılır. Onay dilediğiniz zaman geri alınabilir; bu durumda içerik yayından kaldırılır. Sonuçlar kişiden kişiye değişir.

## 6. Güvenlik

Site HTTPS ile şifrelenir; sıkı güvenlik başlıkları (CSP, HSTS vb.) kullanılır. Yönetim paneli iki aşamalı doğrulama ile korunur. Hiçbir sistem %100 güvenli olmasa da verilerinizi korumak için makul teknik ve idari tedbirleri alırız.

## 7. Dış bağlantılar

Sitemiz Instagram, WhatsApp ve Google Haritalar gibi dış hizmetlere bağlantı verebilir. Bu hizmetlerin kendi gizlilik politikaları geçerlidir.

## 8. İletişim ve değişiklikler

Bu politika güncellenebilir; güncel sürüm her zaman bu sayfada yayımlanır. Sorularınız için [iletişim sayfamızdan](/iletisim) bize ulaşabilirsiniz.`;

export const COOKIE_TEXT = `Bu çerez politikası, ${CONTROLLER} tarafından işletilen **${SITE.domain}** web sitesinde kullanılan çerezleri açıklar.

## 1. Çerez nedir?

Çerezler, ziyaret ettiğiniz web sitesinin tarayıcınıza kaydettiği küçük metin dosyalarıdır.

## 2. Hangi çerezleri kullanıyoruz?

Sitemizde **yalnızca zorunlu çerezler** kullanılır. Reklam, analitik veya üçüncü taraf izleme çerezi kullanılmaz; bu nedenle bir çerez onay penceresi gösterilmez.

- **\`__Host-dg_member\`** — Üye portalında oturumunuzu güvenli şekilde açık tutar. Süre: 30 gün (her kullanımda yenilenir).
- **\`__Host-dg_admin\`** — Yalnızca salon personelinin yönetim paneli oturumu. Süre: 8 saat.

Bu çerezler yalnızca giriş yaptığınızda oluşturulur, JavaScript ile okunamaz (HttpOnly) ve yalnızca güvenli bağlantı üzerinden gönderilir.

## 3. Gömülü içerikler

İletişim sayfasında Google Haritalar gömülü olarak gösterilirse, Google kendi çerezlerini kullanabilir. Harita yerine "Haritada aç" bağlantısını kullanarak bu çerezlerden kaçınabilirsiniz.

## 4. Çerezleri nasıl yönetebilirsiniz?

Tarayıcınızın ayarlarından çerezleri silebilir veya engelleyebilirsiniz. Zorunlu çerezleri engellemeniz hâlinde üye portalına giriş yapamayabilirsiniz.

Ayrıntılı bilgi için [KVKK Aydınlatma Metni](/kvkk) ve [Gizlilik Politikası](/gizlilik-politikasi) sayfalarına bakabilirsiniz.`;
