import { afterEach, describe, expect, it, vi } from "vitest";
import { isPanelOpen } from "@/lib/auth/open-panel";
import { mustSetUpTwoFactor } from "@/lib/auth";

afterEach(() => vi.unstubAllEnvs());

describe("geçici şifresiz panel modu", () => {
  it("varsayılan kapalı; yalnızca PANEL_SIFRESIZ=1 açar", () => {
    vi.stubEnv("PANEL_SIFRESIZ", "");
    expect(isPanelOpen()).toBe(false);
    vi.stubEnv("PANEL_SIFRESIZ", "true");
    expect(isPanelOpen()).toBe(false);
    vi.stubEnv("PANEL_SIFRESIZ", "1");
    expect(isPanelOpen()).toBe(true);
  });

  it("kapalıyken üretimde OWNER için 2FA zorunlu, açıkken atlanır", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("PANEL_SIFRESIZ", "");
    expect(mustSetUpTwoFactor({ role: "OWNER", totpEnabled: false })).toBe(true);
    vi.stubEnv("PANEL_SIFRESIZ", "1");
    expect(mustSetUpTwoFactor({ role: "OWNER", totpEnabled: false })).toBe(false);
  });
});
