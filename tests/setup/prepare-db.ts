// `pnpm test:db` → test veritabanını hazırlar.
import { prepareTestDatabase, testDatabaseUrl } from "./test-db";

prepareTestDatabase();
console.log(`Test veritabanı hazır: ${new URL(testDatabaseUrl()).pathname.slice(1)}`);
