import { cleanupE2E, closeDb, resetLocks } from "./helpers";

export default async function globalTeardown() {
  await cleanupE2E();
  await resetLocks();
  await closeDb();
}
