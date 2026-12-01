import { ButtonLink, Card, PageHeader } from "./ui";

/** Salon modülü kapalıyken (lib/features.ts) Üyeler/Dersler/Referanslar sayfaları yerine gösterilir. */
export function SalonSoon() {
  return (
    <>
      <PageHeader title="Yakında" description="Bu bölüm Maksigym kullanımınıza göre yeniden düzenleniyor." />
      <Card>
        <p className="text-sm text-ink-200">
          Üye kayıtları, dersler ve referans ödülleri şimdilik Maksigym üzerinden yürütülüyor. Bu bölüm, Maksigym ile
          birlikte nasıl çalışacağı netleşince açılacak. Siteden gelen deneme talepleri ve mesajlar
          <strong className="text-white"> Adaylar</strong> bölümünde görünmeye devam ediyor.
        </p>
        <div className="mt-4">
          <ButtonLink href="/panel/adaylar">Adaylara git →</ButtonLink>
        </div>
      </Card>
    </>
  );
}
