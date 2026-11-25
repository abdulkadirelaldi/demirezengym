import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/**
 * İki proje:
 * - unit: saf modüller (DB yok)
 * - integration: test veritabanı `demirezen_test` (globalSetup: migrate deploy + seed),
 *   Next istek API'leri tests/setup/next-mocks.ts ile taklit edilir.
 * `pnpm test` ikisini de çalıştırır; `pnpm test:unit` / `pnpm test:integration` ayrı ayrı.
 */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/stubs/server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 60_000,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          setupFiles: ["./tests/setup/vitest-env.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          setupFiles: ["./tests/setup/vitest-env.ts", "./tests/setup/next-mocks.ts"],
          globalSetup: ["./tests/setup/vitest-global-setup.ts"],
          // Dosyalar aynı test DB'sini kullanır; sırayla çalışsın.
          fileParallelism: false,
        },
      },
    ],
  },
});
