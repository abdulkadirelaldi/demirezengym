import type { Metadata } from "next";
import { ForgotForm } from "@/components/member/auth-forms";

export const metadata: Metadata = { title: "Şifremi unuttum" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-4xl">Şifremi unuttum</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">Kayıtlı bir e-posta adresin varsa sıfırlama bağlantısı göndereceğiz. Yoksa salonla iletişime geçebilirsin.</p>
      <ForgotForm />
    </>
  );
}
