// Güvenli markdown render: ham HTML kapalı (skipHtml, rehype-raw yok), yalnızca http/https/mailto/tel/göreli bağlantılar,
// dış bağlantılar yeni sekmede rel="noopener noreferrer nofollow". Tek özel sözdizimi: ayrı satırda "::video[<mediaId>]".
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import type { MediaRef } from "@/server/queries/types";
import { cx } from "@/components/ui/cx";

function isInternal(href: string) {
  // "/\\evil.com" tarayıcılarda "//evil.com" gibi yorumlanır → dış bağlantı sayılır.
  return href.startsWith("/") && !href.startsWith("//") && !href.startsWith("/\\");
}

/**
 * Yalnızca http/https/mailto/tel, kök-göreli (/...), çapa (#...) ve şemasız göreli bağlantılar.
 * javascript:, data:, vbscript: vb. her şema ve kodlanmış/gizlenmiş varyantlar (kontrol karakteri, ters bölü,
 * %-kodlu şema) boş döner. Markdown varlıkları (&#58; gibi) bu noktada zaten çözülmüş olur.
 */
const SAFE_SCHEME = /^(https?|mailto|tel):/i;
export function safeUrl(url: string): string {
  const v = url.trim();
  if (!v || /[\u0000-\u001F\u007F\\]/.test(v)) return ""; // kontrol karakteri veya ters bölü
  if (v.startsWith("//")) return ""; // protokol-göreli = dış alan
  if (v.startsWith("#") || v.startsWith("/") || v.startsWith("?")) return v;
  const colon = v.indexOf(":");
  const firstDelim = v.search(/[/?#]/);
  // İki nokta yoksa ya da ilk / ? # karakterinden sonra geliyorsa şema yoktur → göreli
  if (colon === -1 || (firstDelim !== -1 && colon > firstDelim)) return v;
  return SAFE_SCHEME.test(v) ? v : "";
}

/** Sunucunun ürettiği medya anahtarları (A-14): /media/YYYY/MM/<32 hex>[_genişlik].uzantı — ".." vb. olamaz */
const MEDIA_IMG = /^\/media\/\d{4}\/\d{2}\/[a-f0-9]{32}(_\d{3,4})?\.webp$/;
const MEDIA_VIDEO = /^\/media\/\d{4}\/\d{2}\/[a-f0-9]{32}(_\d{3,4})?\.(mp4|webm)$/;

function omitNode<T extends { node?: unknown }>(props: T): Omit<T, "node"> {
  const rest = { ...props };
  delete rest.node;
  return rest;
}

const components: Components = {
  h1: (p) => <h2 className="mt-12 mb-4 font-display text-3xl" {...omitNode(p)} />,
  h2: (p) => <h2 className="mt-12 mb-4 scroll-mt-24 font-display text-2xl sm:text-3xl" {...omitNode(p)} />,
  h3: (p) => <h3 className="mt-8 mb-3 text-xl font-bold" {...omitNode(p)} />,
  h4: (p) => <h4 className="mt-6 mb-2 text-lg font-bold" {...omitNode(p)} />,
  p: (p) => <p className="my-5 leading-[1.8] text-current/80" {...omitNode(p)} />,
  ul: (p) => (
    <ul
      className="my-5 space-y-2.5 [&>li]:relative [&>li]:pl-6 [&>li]:before:absolute [&>li]:before:top-[0.72em] [&>li]:before:left-0 [&>li]:before:h-0.5 [&>li]:before:w-3 [&>li]:before:bg-red-600"
      {...omitNode(p)}
    />
  ),
  ol: (p) => <ol className="my-5 list-decimal space-y-2.5 pl-6 marker:font-bold marker:text-red-600" {...omitNode(p)} />,
  li: (p) => <li className="leading-[1.75] text-current/80" {...omitNode(p)} />,
  strong: (p) => <strong className="font-bold text-current" {...omitNode(p)} />,
  blockquote: (p) => <blockquote className="my-8 border-l-4 border-red-600 pl-6 text-lg font-medium [&>p]:my-0" {...omitNode(p)} />,
  hr: () => <hr className="my-10 border-current/10" />,
  code: (p) => <code className="rounded bg-current/8 px-1.5 py-0.5 text-[0.9em]" {...omitNode(p)} />,
  pre: (p) => <pre className="my-6 overflow-x-auto rounded-2xl bg-current/8 p-5 text-sm" {...omitNode(p)} />,
  table: (p) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm" {...omitNode(p)} />
    </div>
  ),
  th: (p) => <th className="border-b border-current/20 px-3 py-2 font-bold" {...omitNode(p)} />,
  td: (p) => <td className="border-b border-current/10 px-3 py-2" {...omitNode(p)} />,
  // Görseller yalnızca kendi medya sunucumuzdan; tembel yüklenir.
  img: ({ src, alt }) =>
    typeof src === "string" && MEDIA_IMG.test(src) ? (
      <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" className="my-8 h-auto w-full rounded-card" />
    ) : alt ? (
      <span className="italic opacity-70">[{alt}]</span>
    ) : null,
  a: ({ href = "", children, title }) => {
    const cls = "font-semibold text-red-500 underline decoration-red-500/40 underline-offset-4 hover:decoration-red-500 [.surface-light_&]:text-red-700";
    if (!href) return <span>{children}</span>;
    if (isInternal(href)) {
      return (
        <Link href={href} className={cls}>
          {children}
        </Link>
      );
    }
    if (href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
      return (
        <a href={href} className={cls} title={title}>
          {children}
        </a>
      );
    }
    return (
      <a href={href} className={cls} target="_blank" rel="noopener noreferrer nofollow">
        {children}
      </a>
    );
  },
};

const VIDEO_LINE = /^::video\[([A-Za-z0-9_-]{1,64})\]\s*$/;

type Segment = { type: "md"; text: string } | { type: "video"; id: string };

function split(body: string): Segment[] {
  const out: Segment[] = [];
  let buf: string[] = [];
  for (const line of body.split(/\r?\n/)) {
    const m = VIDEO_LINE.exec(line.trim());
    if (m) {
      if (buf.length) out.push({ type: "md", text: buf.join("\n") });
      buf = [];
      out.push({ type: "video", id: m[1] });
    } else buf.push(line);
  }
  if (buf.length) out.push({ type: "md", text: buf.join("\n") });
  return out;
}

export function Markdown({
  children,
  videos,
  className,
}: {
  children: string;
  /** PostDetail.embeddedVideos */
  videos?: Record<string, MediaRef>;
  className?: string;
}) {
  const segments = split(children);
  return (
    <div className={cx("text-[1.0625rem]", className)}>
      {segments.map((seg, i) => {
        if (seg.type === "md") {
          return (
            <ReactMarkdown key={i} skipHtml urlTransform={safeUrl} components={components}>
              {seg.text}
            </ReactMarkdown>
          );
        }
        const v = videos?.[seg.id];
        if (!v || v.kind !== "VIDEO" || !MEDIA_VIDEO.test(v.url)) return null;
        return (
          <figure key={i} className="my-8">
            <video
              controls
              preload="metadata"
              playsInline
              poster={v.posterUrl && MEDIA_IMG.test(v.posterUrl) ? v.posterUrl : undefined}
              className="aspect-video w-full rounded-card bg-ink-900"
              aria-label={v.alt || "Video"}
            >
              <source src={v.url} type={v.mimeType} />
            </video>
            {v.alt ? <figcaption className="mt-2 text-sm opacity-70">{v.alt}</figcaption> : null}
          </figure>
        );
      })}
    </div>
  );
}
