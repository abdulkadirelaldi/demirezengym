// KVKK saklama süreleri — süresi dolan kayıtları siler. Çalıştırma: pnpm retention
// Üretimde günde bir çalışır (deploy/README.md → "Saklama süreleri").
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { runRetention } from "../src/server/retention";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[saklama] DATABASE_URL tanımlı değil");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });

runRetention(db, new Date(), { uploadDir: process.env.UPLOAD_DIR || "./uploads" })
  .then((r) => {
    console.log(`[saklama] ${new Date().toISOString()} tamamlandı:`, JSON.stringify(r));
  })
  .catch((err: unknown) => {
    // Yalnızca hata adı/kodu (kişisel veri sızmasın).
    const e = err as { name?: string; code?: string };
    console.error("[saklama] hata:", e?.name ?? "Error", e?.code ?? "");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
