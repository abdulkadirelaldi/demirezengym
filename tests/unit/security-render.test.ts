// QA-01 / SEC-01 regresyonları: açık yönlendirme fuzz, markdown XSS, JSON-LD kaçışı.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/redirect";
import { Markdown } from "@/components/markdown";
import { JsonLd } from "@/components/site/json-ld";

describe("safeNextPath fuzz — dış hosta asla çıkmaz", () => {
  const payloads = [
    "//evil.com", "/\\evil.com", "/panel/..//evil.com", "/panel/\t/evil.com", "https://evil.com/panel", "http:evil.com",
    "/panel//evil.com", "/panel/\\\\evil.com", "\\\\evil.com", "/panel%2f%2fevil.com", "/%2f%2fevil.com", "//%5cevil.com",
    "/panel/\n//evil.com", "/panel@evil.com", "javascript:alert(1)", "/panel/../../evil", " //evil.com", "/panel?x=//evil.com",
    "%2F%2Fevil.com", "/panel#//evil.com", "data:text/html,<script>", "/uye/../panel",
  ];
  it.each(payloads.map((p) => [p]))("%j", (p) => {
    for (const base of ["/panel", "/uye"] as const) {
      const out = safeNextPath(p, base);
      // Tarayıcının çözeceği hedef aynı kökende kalmalı
      const resolved = new URL(out, "https://demirezengym.com");
      expect(resolved.host).toBe("demirezengym.com");
      expect(out.startsWith(base)).toBe(true);
      expect(out.startsWith("//")).toBe(false);
      expect(out).not.toMatch(/[\\\t\n]/);
    }
  });
});

const md = (s: string) => renderToStaticMarkup(createElement(Markdown, null, s));

describe("Markdown — tehlikeli bağlantı/HTML üretmez", () => {
  it.each([
    ["[x](javascript:alert(1))"],
    ["[x](JaVaScRiPt:alert(1))"],
    ["<java\tscript:alert(1)>"],
    ["[x](java\tscript:alert(1))"],
    ["[x](&#106;avascript:alert(1))"],
    ["[x](&#x6A;avascript:alert(1))"],
    ["[x](data:text/html;base64,PHNjcmlwdD4=)"],
    ["[x](vbscript:msgbox(1))"],
    ["[x]( javascript:alert(1))"],
  ])("%s", (src) => {
    const html = md(src);
    expect(html).not.toMatch(/href="\s*(javascript|vbscript|data):/i);
    expect(html.toLowerCase()).not.toContain("javascript:");
  });

  it("ham HTML render edilmez (<img onerror>, <script>, <iframe>)", () => {
    const html = md('<img src=x onerror="alert(1)">\n\n<script>alert(1)</script>\n\n<iframe src="https://evil.com"></iframe>\n\nmetin');
    expect(html).not.toMatch(/<img|<script|<iframe|onerror/i);
    expect(html).toContain("metin");
  });

  it("//evil.com ve /\\evil.com iç bağlantı sayılmaz → dış bağlantı noopener", () => {
    for (const src of ["[x](//evil.com)", "[x](/\\evil.com)"]) {
      const html = md(src);
      // Bağlantı ya hiç üretilmez ya da href tarayıcıda aynı kökende çözülür ("/%5Cevil.com")
      const href = /href="([^"]*)"/.exec(html)?.[1];
      if (href) expect(new URL(href, "https://demirezengym.com").host).toBe("demirezengym.com");
    }
  });

  it("dış http(s) bağlantısı noopener noreferrer nofollow + yeni sekme; mailto izinli", () => {
    const html = md("[a](https://example.com) [b](mailto:a@b.co)");
    expect(html).toMatch(/href="https:\/\/example.com"[^>]*target="_blank"[^>]*rel="noopener noreferrer nofollow"/);
    expect(html).toContain('href="mailto:a@b.co"');
  });

  // HATA (BUG-02, Frontend, düşük): CLAUDE.md "http/https/mailto/tel/göreli" diyor ama safeUrl önce
  // react-markdown defaultUrlTransform'u çağırıyor; o tel:'i boşaltıyor → telefon bağlantısı düz metne dönüşüyor.
  it.fails("tel: bağlantısı korunur (src/components/markdown.tsx:16)", () => {
    expect(md("[Ara](tel:+905321234567)")).toContain('href="tel:+905321234567"');
  });

  it("görsel yalnızca /media/ önekli; dış görsel <img> üretmez", () => {
    expect(md("![x](https://evil.com/a.png)")).not.toContain("<img");
    expect(md("![x](/media/2026/11/" + "a".repeat(32) + ".webp)")).toContain("<img");
  });

  it("::video[] dışında özel sözdizimi yok; bilinmeyen video kimliği render edilmez", () => {
    expect(md("::video[yok]")).not.toContain("<video");
    expect(md("::iframe[https://evil.com]")).not.toContain("<iframe");
  });
});

describe("JSON-LD", () => {
  it("</script> içeren içerik < kaçışlanır, JSON olarak geçerli kalır", () => {
    const html = renderToStaticMarkup(createElement(JsonLd, { data: { name: "</script><script>alert(1)</script>", x: "<!--" } }));
    const inner = html.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "");
    expect(inner).not.toContain("<");
    expect(JSON.parse(inner)).toEqual({ name: "</script><script>alert(1)</script>", x: "<!--" });
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });
});
