// Test veritabanı: .env'deki DATABASE_URL'in veritabanı adı `demirezen_test` ile değiştirilir.
// Geliştirme veritabanı (demirezen_dev) ASLA kullanılmaz; adı `_test` ile bitmeyen bir DB'ye bağlanmayı reddeder.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "../..");

/** .env dosyasını (varsa) okur; process.env'deki değerleri EZMEZ. */
export function loadDotEnv(): void {
  const file = path.join(ROOT, ".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (!m || line.trim().startsWith("#")) continue;
    let v = m[2];
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    if (process.env[m[1]] === undefined) process.env[m[1]] = v;
  }
}

export function testDatabaseUrl(): string {
  loadDotEnv();
  if (process.env.TEST_DATABASE_URL) return assertTestDb(process.env.TEST_DATABASE_URL);
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL tanımlı değil (.env)");
  const u = new URL(base);
  u.pathname = "/demirezen_test";
  return assertTestDb(u.toString());
}

function assertTestDb(url: string): string {
  const name = new URL(url).pathname.replace(/^\//, "");
  if (!name.endsWith("_test")) throw new Error(`Testler yalnızca *_test veritabanında çalışır (verilen: ${name})`);
  return url;
}

/** process.env.DATABASE_URL'i test DB'ye çevirir (db.ts ilk importta bunu okur). */
export function selectTestDatabase(): string {
  const url = testDatabaseUrl();
  process.env.DATABASE_URL = url;
  return url;
}

/** Migration + seed (ikisi de idempotent). Seed demo üye ve OWNER yöneticiyi .env'deki gizlilerle oluşturur. */
export function prepareTestDatabase(opts: { quiet?: boolean } = {}): void {
  const url = selectTestDatabase();
  const env = { ...process.env, DATABASE_URL: url, NODE_ENV: "development" } as NodeJS.ProcessEnv;
  const stdio = opts.quiet ? "pipe" : "inherit";
  execSync("pnpm exec prisma migrate deploy", { cwd: ROOT, env, stdio });
  execSync("pnpm exec prisma db seed", { cwd: ROOT, env, stdio });
}
