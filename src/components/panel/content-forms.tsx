"use client";
import { useState } from "react";
import {
  saveFaqAction, saveGalleryItemAction, savePlanAction, saveServiceAction, saveTestimonialAction, saveTrainerAction,
  saveTransformationAction,
} from "@/server/actions/panel/content";
import { savePostAction } from "@/server/actions/panel/posts";
import { ActionForm, SubmitButton } from "./action-form";
import { CheckboxField, CheckboxGroup, SelectField, TextAreaField, TextField } from "./fields";
import { GOAL_TAG_OPTIONS, PLAN_PERIOD, SERVICE_ICON_LABELS } from "./labels";
import { MarkdownEditor } from "./markdown-editor";
import { MediaField, type PickedMedia } from "./media-client";
import { Card } from "./ui";


const Sort = ({ v }: { v?: number }) => (
  <TextField name="sortOrder" label="Sıra" type="number" min={0} max={9999} defaultValue={String(v ?? 0)} hint="Listedeki oklarla da sıralanabilir." />
);

const kurusToTl = (k: number | null | undefined) => (k === null || k === undefined ? "" : String(k / 100).replace(".", ","));

// ───────────── Hizmet ─────────────
export type ServiceData = { id: string; title: string; slug: string; summary: string; body: string; icon: string | null; tags: string[]; sortOrder: number; isPublished: boolean; cover: PickedMedia | null };

export function ServiceForm({ s }: { s?: ServiceData }) {
  return (
    <ActionForm action={saveServiceAction} className="space-y-5" aria-label="Hizmet formu">
      {s ? <input type="hidden" name="id" value={s.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="title" label="Başlık" required maxLength={120} defaultValue={s?.title} className="md:col-span-2" />
          <TextField name="slug" label="Adres (slug)" maxLength={80} defaultValue={s?.slug} hint="Boş bırakılırsa başlıktan üretilir (ör. reformer-pilates)." />
          <SelectField name="icon" label="İkon" defaultValue={s?.icon ?? ""} options={[{ value: "", label: "İkon yok" }, ...Object.entries(SERVICE_ICON_LABELS).map(([v, l]) => ({ value: v, label: l }))]} />
          <TextAreaField name="summary" label="Kısa açıklama" required rows={2} maxLength={300} defaultValue={s?.summary} className="md:col-span-2" hint="Kartlarda ve arama motoru açıklamasında kullanılır." />
          <MediaField name="coverId" label="Kapak görseli" initial={s?.cover} />
          <div className="space-y-3">
            <Sort v={s?.sortOrder} />
            <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={s?.isPublished ?? true} />
          </div>
          <div className="md:col-span-2">
            <CheckboxGroup name="tags" legend="Program testi etiketleri" options={GOAL_TAG_OPTIONS} defaultValues={s?.tags} hint="Testte hangi hedeflerle eşleşeceğini belirler." />
          </div>
        </div>
      </Card>
      <Card>
        <MarkdownEditor name="body" label="İçerik" required defaultValue={s?.body ?? ""} allowMedia maxLength={50_000} />
      </Card>
      <p className="text-xs text-ink-400">Sağlık iddiası içeren ifadelerden (garanti, kesin sonuç, en iyi) kaçının.</p>
      <SubmitButton>{s ? "Değişiklikleri kaydet" : "Hizmeti oluştur"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── Eğitmen ─────────────
export type TrainerData = { id: string; name: string; slug: string; title: string; bio: string | null; specialties: string[]; certificates: string[]; instagramUrl: string | null; sortOrder: number; isPublished: boolean; photo: PickedMedia | null };

export function TrainerForm({ t }: { t?: TrainerData }) {
  return (
    <ActionForm action={saveTrainerAction} className="space-y-5" aria-label="Eğitmen formu">
      {t ? <input type="hidden" name="id" value={t.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Ad soyad" required maxLength={100} defaultValue={t?.name} />
          <TextField name="title" label="Unvan" required maxLength={120} defaultValue={t?.title} placeholder="ör. Reformer Pilates Eğitmeni" />
          <TextField name="slug" label="Adres (slug)" maxLength={80} defaultValue={t?.slug} hint="Boş: addan üretilir." />
          <TextField name="instagramUrl" label="Instagram bağlantısı" maxLength={500} defaultValue={t?.instagramUrl ?? ""} placeholder="https://www.instagram.com/…" />
          <MediaField name="photoId" label="Fotoğraf" initial={t?.photo} hint="Dikey (4:5) fotoğraf önerilir." />
          <div className="space-y-3">
            <Sort v={t?.sortOrder} />
            <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={t?.isPublished ?? true} />
          </div>
          <div className="md:col-span-2"><CheckboxGroup name="specialties" legend="Uzmanlık alanları" options={GOAL_TAG_OPTIONS} defaultValues={t?.specialties} /></div>
          <TextAreaField name="certificates" label="Sertifikalar (her satıra bir tane)" rows={4} defaultValue={t?.certificates.join("\n") ?? ""} className="md:col-span-2" />
        </div>
      </Card>
      <Card><MarkdownEditor name="bio" label="Biyografi" defaultValue={t?.bio ?? ""} rows={10} maxLength={10_000} /></Card>
      <SubmitButton>{t ? "Değişiklikleri kaydet" : "Eğitmeni ekle"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── Paket ─────────────
export type PlanData = { id: string; name: string; slug: string; period: string; durationDays: number; priceKurus: number | null; oldPriceKurus: number | null; features: string[]; tags: string[]; isFeatured: boolean; isPublished: boolean; sortOrder: number };

const PERIOD_DAYS: Record<string, number> = { MONTHLY: 30, QUARTERLY: 90, SEMIANNUAL: 180, ANNUAL: 365, SESSION_PACK: 45 };

export function PlanForm({ p }: { p?: PlanData }) {
  const [period, setPeriod] = useState(p?.period ?? "MONTHLY");
  return (
    <ActionForm action={savePlanAction} className="space-y-5" aria-label="Paket formu">
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="Paket adı" required maxLength={120} defaultValue={p?.name} />
          <TextField name="slug" label="Adres (slug)" maxLength={80} defaultValue={p?.slug} hint="Boş: addan üretilir." />
          <SelectField name="period" label="Dönem" value={period} onChange={(e) => setPeriod(e.target.value)} options={Object.entries(PLAN_PERIOD).map(([v, l]) => ({ value: v, label: l }))} />
          <TextField key={period} name="durationDays" label="Süre (gün)" type="number" min={1} max={1100} required defaultValue={String(p && p.period === period ? p.durationDays : PERIOD_DAYS[period])} hint="Üyelik eklerken bitiş tarihi bu süreyle hesaplanır." />
          <TextField name="priceTl" label="Fiyat (₺)" inputMode="decimal" maxLength={15} defaultValue={kurusToTl(p?.priceKurus)} hint="Boş bırakılırsa sitede “Fiyat için arayın” yazar." />
          <TextField name="oldPriceTl" label="Eski fiyat (₺, üstü çizili)" inputMode="decimal" maxLength={15} defaultValue={kurusToTl(p?.oldPriceKurus)} />
          <TextAreaField name="features" label="Özellikler (her satıra bir tane)" rows={5} defaultValue={p?.features.join("\n") ?? ""} className="md:col-span-2" />
          <div className="md:col-span-2"><CheckboxGroup name="tags" legend="Program testi etiketleri" options={GOAL_TAG_OPTIONS} defaultValues={p?.tags} /></div>
          <Sort v={p?.sortOrder} />
          <div className="space-y-2 self-end">
            <CheckboxField name="isFeatured" label="“En popüler” rozeti" defaultChecked={p?.isFeatured ?? false} />
            <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={p?.isPublished ?? true} />
          </div>
        </div>
      </Card>
      <SubmitButton>{p ? "Değişiklikleri kaydet" : "Paketi oluştur"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── Dönüşüm ─────────────
export type TransformationData = { id: string; displayName: string; headline: string; story: string | null; durationWeeks: number | null; tags: string[]; consentConfirmed: boolean; isPublished: boolean; sortOrder: number; before: PickedMedia | null; after: PickedMedia | null };

export function TransformationForm({ t }: { t?: TransformationData }) {
  return (
    <ActionForm action={saveTransformationAction} className="space-y-5" aria-label="Dönüşüm formu">
      {t ? <input type="hidden" name="id" value={t.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="displayName" label="Görünen ad" required maxLength={60} defaultValue={t?.displayName} placeholder="ör. Mert K." hint="Tam ad zorunlu değil; baş harf önerilir." />
          <TextField name="headline" label="Başlık" required maxLength={120} defaultValue={t?.headline} placeholder="ör. 16 haftada güçlenme" />
          <MediaField name="beforeId" label="Önce fotoğrafı" initial={t?.before} required />
          <MediaField name="afterId" label="Sonra fotoğrafı" initial={t?.after} required />
          <TextField name="durationWeeks" label="Süre (hafta)" type="number" min={1} max={520} defaultValue={t?.durationWeeks ? String(t.durationWeeks) : ""} />
          <Sort v={t?.sortOrder} />
          <TextAreaField name="story" label="Kısa hikâye" rows={4} maxLength={5000} defaultValue={t?.story ?? ""} className="md:col-span-2" hint="Sitede “Sonuçlar kişiden kişiye değişir” notu otomatik gösterilir." />
          <div className="md:col-span-2"><CheckboxGroup name="tags" legend="Etiketler" options={GOAL_TAG_OPTIONS} defaultValues={t?.tags} /></div>
        </div>
      </Card>
      <Card title="Açık rıza">
        <div className="space-y-3">
          <CheckboxField name="consentConfirmed" label="Üyenin fotoğraflarının ve hikâyesinin yayınlanmasına YAZILI açık rızası alındı." defaultChecked={t?.consentConfirmed ?? false} />
          <CheckboxField name="isPublished" label="Sitede yayınla (rıza onayı olmadan yayınlanamaz)" defaultChecked={t?.isPublished ?? false} />
        </div>
      </Card>
      <SubmitButton>{t ? "Değişiklikleri kaydet" : "Dönüşümü ekle"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── Yorum ─────────────
export type TestimonialData = { id: string; name: string; role: string | null; content: string; rating: number | null; sortOrder: number; isPublished: boolean };

export function TestimonialForm({ t }: { t?: TestimonialData }) {
  return (
    <ActionForm action={saveTestimonialAction} className="space-y-5" aria-label="Yorum formu">
      {t ? <input type="hidden" name="id" value={t.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="name" label="İsim" required maxLength={80} defaultValue={t?.name} hint="Yalnızca gerçek ve izinli yorumlar. Gizlilik için baş harfler önerilir." />
          <TextField name="role" label="Rol" maxLength={60} defaultValue={t?.role ?? ""} placeholder="ör. 2 yıldır üye" />
          <TextAreaField name="content" label="Yorum" required rows={5} maxLength={1500} defaultValue={t?.content} className="md:col-span-2" />
          <SelectField name="rating" label="Puan" defaultValue={t?.rating ? String(t.rating) : ""} options={[{ value: "", label: "Yok" }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} yıldız` }))]} />
          <Sort v={t?.sortOrder} />
          <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={t?.isPublished ?? true} />
        </div>
      </Card>
      <SubmitButton>{t ? "Değişiklikleri kaydet" : "Yorumu ekle"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── SSS ─────────────
export type FaqData = { id: string; question: string; answer: string; sortOrder: number; isPublished: boolean };

export function FaqForm({ f }: { f?: FaqData }) {
  return (
    <ActionForm action={saveFaqAction} className="space-y-5" aria-label="SSS formu">
      {f ? <input type="hidden" name="id" value={f.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="question" label="Soru" required maxLength={250} defaultValue={f?.question} className="md:col-span-2" />
          <div className="md:col-span-2"><MarkdownEditor name="answer" label="Cevap" required rows={6} defaultValue={f?.answer ?? ""} maxLength={5000} /></div>
          <Sort v={f?.sortOrder} />
          <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={f?.isPublished ?? true} className="self-end" />
        </div>
      </Card>
      <SubmitButton>{f ? "Değişiklikleri kaydet" : "Soruyu ekle"}</SubmitButton>
    </ActionForm>
  );
}

// ───────────── Galeri ─────────────
export type GalleryData = { id: string; caption: string | null; category: string | null; sortOrder: number; isPublished: boolean; media: PickedMedia | null };

export function GalleryForm({ g, categories }: { g?: GalleryData; categories: string[] }) {
  return (
    <ActionForm action={saveGalleryItemAction} className="space-y-5" aria-label="Galeri formu">
      {g ? <input type="hidden" name="id" value={g.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <GalleryMediaField initial={g?.media ?? null} />
          <div className="space-y-3">
            <TextField name="caption" label="Açıklama" maxLength={200} defaultValue={g?.caption ?? ""} />
            <TextField name="category" label="Kategori" maxLength={40} defaultValue={g?.category ?? ""} list="gallery-cats" placeholder="Salon / Antrenman / Etkinlik" />
            <datalist id="gallery-cats">{[...new Set(["Salon", "Antrenman", "Etkinlik", ...categories])].map((c) => <option key={c} value={c} />)}</datalist>
            <Sort v={g?.sortOrder} />
            <CheckboxField name="isPublished" label="Sitede yayında" defaultChecked={g?.isPublished ?? true} />
          </div>
        </div>
      </Card>
      <SubmitButton>{g ? "Değişiklikleri kaydet" : "Galeriye ekle"}</SubmitButton>
    </ActionForm>
  );
}

function GalleryMediaField({ initial }: { initial: PickedMedia | null }) {
  const [kind, setKind] = useState<"IMAGE" | "VIDEO">(initial?.kind ?? "IMAGE");
  return (
    <div className="space-y-2">
      <div role="radiogroup" aria-label="Medya türü" className="flex gap-2 text-sm">
        {(["IMAGE", "VIDEO"] as const).map((k) => (
          <label key={k} className="inline-flex items-center gap-1.5 text-ink-200">
            <input type="radio" checked={kind === k} onChange={() => setKind(k)} className="accent-red-600" /> {k === "IMAGE" ? "Görsel" : "Video"}
          </label>
        ))}
      </div>
      <MediaField key={kind} name="mediaId" label={kind === "IMAGE" ? "Görsel" : "Video"} kind={kind} initial={initial?.kind === kind ? initial : null} required />
    </div>
  );
}

// ───────────── Blog ─────────────
export type PostData = { id: string; title: string; slug: string; excerpt: string; body: string; category: string | null; authorName: string; isPublished: boolean; seoTitle: string | null; seoDescription: string | null; cover: PickedMedia | null };

export function PostForm({ p, categories }: { p?: PostData; categories: string[] }) {
  return (
    <ActionForm action={savePostAction} className="space-y-5" aria-label="Blog yazısı formu">
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <TextField name="title" label="Başlık" required maxLength={160} defaultValue={p?.title} className="md:col-span-2" />
          <TextField name="slug" label="Adres (slug)" maxLength={80} defaultValue={p?.slug} hint="Boş: başlıktan üretilir." />
          <TextField name="category" label="Kategori" maxLength={40} defaultValue={p?.category ?? ""} list="post-cats" placeholder="Antrenman / Beslenme / Salon Haberleri" />
          <datalist id="post-cats">{[...new Set(["Antrenman", "Beslenme", "Salon Haberleri", ...categories])].map((c) => <option key={c} value={c} />)}</datalist>
          <TextAreaField name="excerpt" label="Özet" required rows={3} maxLength={400} defaultValue={p?.excerpt} className="md:col-span-2" />
          <MediaField name="coverId" label="Kapak görseli" initial={p?.cover} />
          <div className="space-y-3">
            <TextField name="authorName" label="Yazar" maxLength={80} defaultValue={p?.authorName ?? "Demirezen Gym"} />
            <CheckboxField name="isPublished" label="Yayında (işaretli değilse taslak)" defaultChecked={p?.isPublished ?? false} />
          </div>
        </div>
      </Card>
      <Card>
        <MarkdownEditor name="body" label="İçerik" required rows={24} defaultValue={p?.body ?? ""} allowMedia maxLength={100_000} />
      </Card>
      <details className="rounded-card border border-ink-700 bg-ink-900 p-4">
        <summary className="cursor-pointer text-sm font-medium text-ink-100">SEO ayarları (isteğe bağlı)</summary>
        <div className="mt-4 grid gap-4">
          <TextField name="seoTitle" label="SEO başlığı" maxLength={70} defaultValue={p?.seoTitle ?? ""} hint="Boş: başlık kullanılır. En fazla 70 karakter." />
          <TextAreaField name="seoDescription" label="SEO açıklaması" rows={2} maxLength={170} defaultValue={p?.seoDescription ?? ""} hint="Boş: özet kullanılır. En fazla 170 karakter." />
        </div>
      </details>
      <SubmitButton>{p ? "Değişiklikleri kaydet" : "Yazıyı oluştur"}</SubmitButton>
    </ActionForm>
  );
}
