import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { Resend } from "resend";
import {
  ACTIVITY_LABELS, BMI_LABELS, CALCULATOR_TITLES, GOAL_LABELS, type CalculatorComputation,
} from "@/lib/calculators";
import { absoluteUrl, getEnv } from "@/lib/env";
import { safeErrorInfo } from "@/lib/log";
import { formatDateTimeTR } from "@/lib/time";

// E-posta gönderimi asla uygulamayı düşürmez: tüm hatalar yakalanır ve loglanır (kişisel veri olmadan).
// Gönderici önceliği: SMTP_HOST → SMTP (nodemailer) · RESEND_API_KEY → Resend · hiçbiri → gönderilmez
// (geliştirmede konsola yazılır).

export type Mail = { to: string; subject: string; html: string; text: string; replyTo?: string };
export type EmailProvider = "smtp" | "resend" | "none";
export type SendFailure = "not_configured" | "config" | "connection" | "timeout" | "tls" | "auth" | "rejected" | "unknown";
export type SendResult = { ok: true; provider: EmailProvider } | { ok: false; provider: EmailProvider; reason: SendFailure };

export function activeEmailProvider(): EmailProvider {
  const env = getEnv();
  if (env.SMTP_HOST) return "smtp";
  if (env.RESEND_API_KEY) return "resend";
  return "none";
}

function fromAddress(provider: EmailProvider): string | undefined {
  const env = getEnv();
  return env.EMAIL_FROM ?? (provider === "smtp" ? env.SMTP_USER : undefined);
}

let smtpTransport: Transporter | null = null;
let resendClient: Resend | null = null;
let warnedUnconfigured = false;

function getSmtpTransport(): Transporter {
  if (smtpTransport) return smtpTransport;
  const env = getEnv();
  smtpTransport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: !env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    tls: { minVersion: "TLSv1.2" },
  });
  return smtpTransport;
}

export function classifyEmailError(err: unknown): SendFailure {
  const e = (err ?? {}) as { code?: string; responseCode?: number };
  const code = typeof e.code === "string" ? e.code : "";
  if (code === "EAUTH" || e.responseCode === 535 || e.responseCode === 534) return "auth";
  if (code === "ETIMEDOUT" || code === "ETIME") return "timeout";
  if (code === "ETLS") return "tls";
  if (["ECONNECTION", "ESOCKET", "EDNS", "ECONNREFUSED", "ENOTFOUND", "ECONNRESET", "EHOSTUNREACH"].includes(code)) return "connection";
  if (code === "EENVELOPE" || code === "EMESSAGE" || (typeof e.responseCode === "number" && e.responseCode >= 500)) return "rejected";
  return "unknown";
}

export const SEND_FAILURE_TEXT: Record<SendFailure, string> = {
  not_configured: "E-posta gönderimi yapılandırılmamış (SMTP veya Resend ayarı yok).",
  config: "Gönderen adresi (EMAIL_FROM) tanımlı değil.",
  connection: "E-posta sunucusuna bağlantı kurulamadı.",
  timeout: "E-posta sunucusu zamanında yanıt vermedi.",
  tls: "Güvenli bağlantı (TLS) kurulamadı.",
  auth: "E-posta sunucusunda kimlik doğrulama başarısız.",
  rejected: "E-posta sunucusu iletiyi reddetti.",
  unknown: "E-posta gönderilemedi (bilinmeyen hata).",
};

/** Ayrıntılı sonuçlu gönderim. Asla fırlatmaz. */
export async function deliverEmail(mail: Mail): Promise<SendResult> {
  let provider: EmailProvider = "none";
  try {
    const env = getEnv();
    provider = activeEmailProvider();
    if (provider === "none") {
      if (env.NODE_ENV === "production") {
        if (!warnedUnconfigured) {
          warnedUnconfigured = true;
          console.error("[e-posta] UYARI: E-posta gönderimi yapılandırılmamış; davet/sıfırlama/bildirim e-postaları GÖNDERİLMİYOR.");
        }
      } else {
        console.info(`[e-posta: geliştirme] Kime: ${mail.to}\nKonu: ${mail.subject}\n${mail.text}`);
      }
      return { ok: false, provider, reason: "not_configured" };
    }
    const from = fromAddress(provider);
    if (!from) {
      console.error("[e-posta] Gönderen adresi (EMAIL_FROM) tanımlı değil; e-posta gönderilmedi.");
      return { ok: false, provider, reason: "config" };
    }
    if (provider === "smtp") {
      await getSmtpTransport().sendMail({ from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, replyTo: mail.replyTo });
      return { ok: true, provider };
    }
    resendClient ??= new Resend(env.RESEND_API_KEY);
    const { error } = await resendClient.emails.send({
      from, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text, replyTo: mail.replyTo,
    });
    if (error) {
      console.error("[e-posta] Resend gönderim hatası:", error.name);
      return { ok: false, provider, reason: "rejected" };
    }
    return { ok: true, provider };
  } catch (err) {
    const reason = classifyEmailError(err);
    console.error(`[e-posta] ${provider} gönderim hatası (${reason}):`, safeErrorInfo(err));
    return { ok: false, provider, reason };
  }
}

export async function sendEmail(mail: Mail): Promise<boolean> {
  return (await deliverEmail(mail)).ok;
}

/** Yalnızca testler için. */
export function __resetEmailStateForTests(): void {
  smtpTransport = null;
  resendClient = null;
  warnedUnconfigured = false;
}

// ───────────── Şablonlar ─────────────

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Konu satırı: satır sonları ve kontrol karakterleri temizlenir (başlık enjeksiyonu önlemi). */
function cleanSubject(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").slice(0, 150);
}

const p = (text: string) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#d9d9de;">${escapeHtml(text)}</p>`;

function layout(title: string, bodyHtml: string): string {
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#070707;font-family:Arial,Helvetica,sans-serif;color:#ffffff;">
<div style="max-width:560px;margin:0 auto;background:#18181a;border:1px solid #26262a;border-radius:20px;padding:28px;">
<p style="margin:0 0 18px;font-size:18px;font-weight:bold;letter-spacing:1px;font-style:italic;">DEMİREZEN <span style="color:#e01e22;">GYM</span></p>
<h1 style="margin:0 0 16px;font-size:20px;color:#ffffff;">${escapeHtml(title)}</h1>
${bodyHtml}
<p style="margin:24px 0 0;font-size:12px;color:#9a9aa3;">Demirezen Gym · Körfez, Çilingiroğlu Cd. No:12/A, Atakum/Samsun</p>
</div></body></html>`;
}

function button(link: string, label: string): string {
  return `<p style="margin:22px 0;"><a href="${escapeHtml(link)}" style="display:inline-block;background:#e01e22;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:999px;font-size:15px;font-weight:bold;">${escapeHtml(label)}</a></p>`;
}

export function memberInviteEmail(firstName: string, link: string): Omit<Mail, "to"> {
  const title = "Üye portalına davetlisin";
  const lines = [
    `Merhaba ${firstName},`,
    "Demirezen Gym üye portalı hesabın oluşturuldu. Aşağıdaki bağlantıdan şifreni belirleyerek giriş yapabilirsin.",
    "Portalda üyelik süreni, ders programını ve rezervasyonlarını, ilerleme kayıtlarını ve davet kodunu görebilirsin.",
  ];
  return {
    subject: cleanSubject("Demirezen Gym üye portalı davetin"),
    html: layout(title, lines.map(p).join("") + button(link, "Şifremi belirle") + p("Bağlantı 7 gün geçerlidir ve tek kullanımlıktır. Bu e-postayı sen istemediysen dikkate alma.")),
    text: `${title}\n\n${lines.join("\n")}\n\nŞifreni belirle: ${link}\n\nBağlantı 7 gün geçerlidir ve tek kullanımlıktır.`,
  };
}

export function passwordResetEmail(firstName: string, link: string): Omit<Mail, "to"> {
  const title = "Şifre sıfırlama";
  const lines = [`Merhaba ${firstName},`, "Üye portalı şifreni sıfırlamak için bir istek aldık."];
  return {
    subject: cleanSubject("Demirezen Gym şifre sıfırlama"),
    html: layout(title, lines.map(p).join("") + button(link, "Yeni şifre belirle") + p("Bağlantı 1 saat geçerlidir ve tek kullanımlıktır. Bu isteği sen yapmadıysan bu e-postayı dikkate alma; şifren değişmez.")),
    text: `${title}\n\n${lines.join("\n")}\n\nYeni şifre belirle: ${link}\n\nBağlantı 1 saat geçerlidir. Bu isteği sen yapmadıysan dikkate alma.`,
  };
}

const fmt = (n: number, digits = 0) => n.toLocaleString("tr-TR", { maximumFractionDigits: digits });

/** Hesaplayıcı raporu: satırlar (etiket, değer) */
function calculatorRows(c: CalculatorComputation): [string, string][] {
  if (c.calculator === "bmi") {
    return [
      ["Boy", `${fmt(c.inputs.heightCm)} cm`],
      ["Kilo", `${fmt(c.inputs.weightKg, 1)} kg`],
      ["VKİ", `${fmt(c.result.bmi, 1)} — ${BMI_LABELS[c.result.category]}`],
      ["Bu boy için normal VKİ aralığı", `${fmt(c.result.healthyWeightKg.min, 1)} – ${fmt(c.result.healthyWeightKg.max, 1)} kg`],
    ];
  }
  if (c.calculator === "calorie") {
    return [
      ["Cinsiyet / yaş", `${c.inputs.sex === "male" ? "Erkek" : "Kadın"} / ${c.inputs.age}`],
      ["Boy / kilo", `${fmt(c.inputs.heightCm)} cm / ${fmt(c.inputs.weightKg, 1)} kg`],
      ["Aktivite", ACTIVITY_LABELS[c.inputs.activity]],
      ["Hedef", GOAL_LABELS[c.inputs.goal]],
      ["Bazal metabolizma", `${fmt(c.result.bmr)} kcal`],
      ["Günlük harcama", `${fmt(c.result.tdee)} kcal`],
      ["Önerilen günlük kalori", `${fmt(c.result.target)} kcal`],
      ["Protein / yağ / karbonhidrat", `${c.result.macros.proteinG} g / ${c.result.macros.fatG} g / ${c.result.macros.carbsG} g`],
    ];
  }
  return [
    ["Kaldırılan ağırlık × tekrar", `${fmt(c.inputs.weightKg, 1)} kg × ${c.inputs.reps}`],
    ["Tahmini 1RM", `${fmt(c.result.oneRm, 1)} kg`],
    ["Epley / Brzycki", `${fmt(c.result.epley, 1)} kg / ${fmt(c.result.brzycki, 1)} kg`],
    ...c.result.table.map((r): [string, string] => [`%${r.percent}`, `${fmt(r.weightKg, 1)} kg (~${r.reps} tekrar)`]),
  ];
}

export function calculatorReportEmail(firstName: string, c: CalculatorComputation): Omit<Mail, "to"> {
  const title = CALCULATOR_TITLES[c.calculator];
  const rows = calculatorRows(c);
  const table = `<table style="width:100%;border-collapse:collapse;margin:8px 0 18px;">${rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 0;border-bottom:1px solid #26262a;color:#9a9aa3;font-size:14px;">${escapeHtml(k)}</td><td style="padding:8px 0;border-bottom:1px solid #26262a;text-align:right;font-size:14px;color:#ffffff;">${escapeHtml(v)}</td></tr>`,
    )
    .join("")}</table>`;
  const note =
    "Bu sonuçlar genel formüllere dayanan tahminlerdir ve tıbbi tavsiye değildir; ihtiyaçlar kişiden kişiye değişir. Sağlık durumun varsa hekimine danış.";
  const link = absoluteUrl("/ucretsiz-deneme");
  return {
    subject: cleanSubject(`Hesaplama sonucun: ${title}`),
    html: layout(title, p(`Merhaba ${firstName}, hesaplama sonucun aşağıda.`) + table + p(note) + button(link, "Ücretsiz deneme günü al")),
    text: [title, "", `Merhaba ${firstName}, hesaplama sonucun:`, ...rows.map(([k, v]) => `${k}: ${v}`), "", note, `Ücretsiz deneme: ${link}`].join("\n"),
  };
}

export const LEAD_SOURCE_LABELS: Record<string, string> = {
  TRIAL: "Ücretsiz deneme talebi",
  QUIZ: "Program testi sonrası deneme talebi",
  CALCULATOR: "Hesaplayıcı raporu",
  REFERRAL: "Davet (arkadaşını getir) talebi",
  CONTACT: "İletişim mesajı",
  PLAN: "Paket talebi",
};

// KVKK: personele giden bildirimler HİÇBİR kişisel veri içermez (ad, telefon, e-posta, mesaj yok);
// ayrıntılar yalnızca panelde görülür.
export function newLeadNotification(source: string, createdAt: Date): Omit<Mail, "to"> {
  const label = LEAD_SOURCE_LABELS[source] ?? "Yeni aday";
  const link = absoluteUrl("/panel/adaylar");
  const title = "Yeni aday";
  const line = `${label} (${formatDateTimeTR(createdAt)}).`;
  return {
    subject: cleanSubject(`Yeni aday: ${label}`),
    html: layout(title, p(line) + p("Ayrıntıları görmek için panele giriş yapın.") + button(link, "Panelde görüntüle")),
    text: `${title}\n\n${line}\nAyrıntılar için panele giriş yapın: ${link}`,
  };
}

export function testEmail(provider: EmailProvider): Omit<Mail, "to"> {
  const title = "Test e-postası";
  const line = `Bu bir test e-postasıdır (${formatDateTimeTR(new Date())}). Site bildirimleri bu adrese ulaşabiliyor.`;
  const via = provider === "smtp" ? "SMTP" : provider === "resend" ? "Resend" : "—";
  return {
    subject: cleanSubject(title),
    html: layout(title, p(line) + p(`Gönderici: ${via}`)),
    text: `${title}\n\n${line}\nGönderici: ${via}`,
  };
}
