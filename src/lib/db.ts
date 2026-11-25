import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { getEnv } from "@/lib/env";

// Geliştirmede HMR her yüklemede yeni bağlantı havuzu açmasın diye globalThis'te tekil tutulur.
// `prisma generate` sonrası (şema değişince) istemci sınıfı değişir; eski örnek yeniden kullanılmaz.
const globalForPrisma = globalThis as unknown as {
  __prisma?: PrismaClient;
  __prismaClass?: typeof PrismaClient;
};

function createClient() {
  const adapter = new PrismaPg({ connectionString: getEnv().DATABASE_URL, max: 10 });
  return new PrismaClient({ adapter });
}

function getClient(): PrismaClient {
  if (globalForPrisma.__prisma && globalForPrisma.__prismaClass === PrismaClient) return globalForPrisma.__prisma;
  if (globalForPrisma.__prisma) void globalForPrisma.__prisma.$disconnect().catch(() => {});
  const client = createClient();
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.__prisma = client;
    globalForPrisma.__prismaClass = PrismaClient;
  }
  return client;
}

export const db: PrismaClient = getClient();
