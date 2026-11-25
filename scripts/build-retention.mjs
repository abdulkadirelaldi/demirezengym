// scripts/retention.ts → dist/retention.mjs (tek dosya, bağımlılıklar gömülü).
// Üretim imajı (standalone) TypeScript çalıştıramaz; saklama betiği bu paketle `node retention.mjs` olarak çalışır.
import { build } from "esbuild";

await build({
  entryPoints: ["scripts/retention.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  outfile: "dist/retention.mjs",
  logLevel: "warning",
  banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" },
});
console.log("dist/retention.mjs hazır");
