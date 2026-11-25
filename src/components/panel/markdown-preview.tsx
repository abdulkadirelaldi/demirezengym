"use client";
import ReactMarkdown, { defaultUrlTransform, type Components } from "react-markdown";

/**
 * Panel önizlemesi — sitedeki güvenli markdown kurallarıyla aynı: ham HTML kapalı (skipHtml),
 * yalnızca http/https/mailto/tel/göreli bağlantılar, harici bağlantılarda rel="noopener noreferrer".
 * `::video[id]` satırları önizlemede yer tutucu olarak gösterilir.
 */
const SAFE_URL = /^(https?:|mailto:|tel:|\/(?!\/)|#)/i;

function urlTransform(url: string): string {
  const u = defaultUrlTransform(url);
  return SAFE_URL.test(u) ? u : "";
}

const components: Components = {
  a: ({ href, children }) => (
    <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="text-red-300 underline">
      {children}
    </a>
  ),
  // eslint-disable-next-line @next/next/no-img-element
  img: ({ src, alt }) => <img src={typeof src === "string" ? src : ""} alt={alt ?? ""} className="my-3 max-h-80 rounded-xl" loading="lazy" />,
  h2: ({ children }) => <h2 className="mb-2 mt-5 text-xl font-semibold text-white">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-4 text-lg font-semibold text-white">{children}</h3>,
  p: ({ children }) => <p className="my-2 leading-relaxed text-ink-100">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5 text-ink-100">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5 text-ink-100">{children}</ol>,
  blockquote: ({ children }) => <blockquote className="my-3 border-l-2 border-red-600 pl-3 text-ink-200">{children}</blockquote>,
};

export function MarkdownPreview({ source, videoNames = {} }: { source: string; videoNames?: Record<string, string> }) {
  // ::video[id] satırlarını görünür bir işarete çevir (yalnızca önizleme).
  const prepared = source.replace(/^::video\[([a-z0-9]{1,40})\]\s*$/gim, (_m, id: string) => `> 🎬 Video: ${videoNames[id] ?? id}`);
  return (
    <div className="text-sm">
      <ReactMarkdown skipHtml urlTransform={urlTransform} components={components}>
        {prepared}
      </ReactMarkdown>
    </div>
  );
}
