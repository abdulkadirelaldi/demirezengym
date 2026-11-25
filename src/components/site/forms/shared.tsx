"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/field";
import { CheckIcon } from "@/components/ui/icons";

/**
 * React 19, action tamamlanınca formu sıfırlar. Hata durumunda kullanıcı yazdıklarını kaybetmesin diye
 * gönderilen değerleri saklayıp defaultValue olarak geri veririz (form.reset() bu değerlere döner).
 */
export function useFormValues() {
  const [values, setValues] = useState<Record<string, string>>({});
  const onSubmit = useCallback((e: FormEvent<HTMLFormElement>) => {
    const fd = new FormData(e.currentTarget);
    const next: Record<string, string> = {};
    fd.forEach((v, k) => {
      if (typeof v === "string") next[k] = v;
    });
    setValues(next);
  }, []);
  return { values, onSubmit };
}

/** KVKK açık rıza (zorunlu) + ticari ileti onayı (ayrı, isteğe bağlı) */
export function ConsentFields({
  errors,
  values,
  purpose = "talebimin değerlendirilmesi ve benimle iletişime geçilmesi",
  marketing = true,
}: {
  errors?: Record<string, string[]>;
  values?: Record<string, string>;
  purpose?: string;
  marketing?: boolean;
}) {
  return (
    <div className="space-y-3">
      <Checkbox
        name="kvkkConsent"
        required
        errors={errors?.kvkkConsent}
        defaultChecked={values?.kvkkConsent === "on"}
        label={
          <>
            <Link href="/kvkk" target="_blank" className="font-semibold underline underline-offset-4 hover:text-red-500">
              KVKK Aydınlatma Metni
            </Link>
            &apos;ni okudum; kişisel verilerimin {purpose} amacıyla işlenmesine açık rıza veriyorum.
          </>
        }
      />
      {marketing ? (
        <Checkbox
          name="marketingConsent"
          defaultChecked={values?.marketingConsent === "on"}
          label="Kampanya ve duyurulardan SMS / e-posta ile haberdar olmak istiyorum. (isteğe bağlı)"
        />
      ) : null}
    </div>
  );
}

/** Başarı paneli — odak buraya taşınır ki ekran okuyucu duyursun */
export function SuccessPanel({ title, message, children }: { title: string; message?: string; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div ref={ref} tabIndex={-1} role="status" className="rounded-card border border-red-500/30 bg-red-600/[0.06] p-8 text-center outline-none animate-[dg-pop_0.3s_ease-out] sm:p-10">
      <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full bg-red-600 text-white shadow-glow">
        <CheckIcon size={26} strokeWidth={2.6} />
      </span>
      <h3 className="mt-6 font-display text-3xl sm:text-4xl">{title}</h3>
      {message ? <p className="mx-auto mt-3 max-w-md leading-relaxed text-current/75">{message}</p> : null}
      {children}
    </div>
  );
}

/** Tarih alanına istemcide min/max ver (sunucu prerender'ında "şimdi" kullanılmaz) */
export function useDateBounds(daysAhead = 30) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" });
    const now = new Date();
    el.min = fmt.format(now);
    el.max = fmt.format(new Date(now.getTime() + daysAhead * 86400000));
  }, [daysAhead]);
  return ref;
}

/** Yalnızca JS kapalıyken gönderilen işaret alanı (bkz. app/(site)/form-actions.ts) */
export function NoJsFlag() {
  return (
    <noscript>
      <input type="hidden" name="_nojs" value="1" />
    </noscript>
  );
}
