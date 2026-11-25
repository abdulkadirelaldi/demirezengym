// Entegrasyon testlerinden önce test DB'yi hazırlar (migrate deploy + seed). SKIP_DB_PREPARE=1 ile atlanır.
import { prepareTestDatabase } from "./test-db";

export default function setup() {
  if (process.env.SKIP_DB_PREPARE === "1") return;
  prepareTestDatabase({ quiet: true });
}
