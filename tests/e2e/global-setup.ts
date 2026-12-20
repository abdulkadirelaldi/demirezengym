import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, type FullConfig } from "@playwright/test";
import { prepareTestDatabase } from "../setup/test-db";
import { PANEL_STATE, cleanupE2E, closeDb, panelLogin, prepareAdmins, resetLocks } from "./helpers";

export default async function globalSetup(config: FullConfig) {
  // Test DB: migrate deploy + seed (idempotent). E2E sunucusu (serve.sh) da bu DB'yi kullanır.
  if (process.env.SKIP_DB_PREPARE !== "1") prepareTestDatabase({ quiet: true });
  await cleanupE2E();
  await resetLocks();
  await prepareAdmins();
  // Panel oturumu: OWNER şifre + otpauth ile üretilen gerçek TOTP kodu
  const baseURL = config.projects[0].use.baseURL!;
  const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL });
  const ctx = await browser.newContext({ baseURL });
  const page = await ctx.newPage();
  await panelLogin(page);
  mkdirSync(path.dirname(PANEL_STATE), { recursive: true });
  await ctx.storageState({ path: PANEL_STATE });
  await browser.close();
  await closeDb();
}
