import Link from "next/link";
import { Markdown } from "@/components/markdown";
import { LEGAL_LINKS } from "@/content/site";
import { LEGAL_UPDATED_AT } from "@/content/legal";
import { cx } from "@/components/ui/cx";
import { FooterBrush } from "./brush";
import { Container, PageHero } from "./section";
import { formatPlainDate } from "./format";

export function LegalPage({ title, path, content }: { title: string; path: string; content: string }) {
  return (
    <>
      <PageHero eyebrow="Yasal bilgilendirme" title={title}>
        <p className="mt-6 text-sm text-ink-200">
          Son güncelleme: <time dateTime={LEGAL_UPDATED_AT}>{formatPlainDate(LEGAL_UPDATED_AT)}</time>
        </p>
      </PageHero>
      <section className="surface-light bg-ink-50 pt-14 pb-20 text-ink-900 sm:pt-20 sm:pb-28">
        <Container>
          <div className="grid gap-12 lg:grid-cols-[15rem_1fr] lg:gap-16">
            <nav aria-label="Yasal metinler" className="lg:sticky lg:top-28 lg:self-start">
              <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
                {LEGAL_LINKS.map((l) => {
                  const active = l.href === path;
                  return (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        aria-current={active ? "page" : undefined}
                        className={cx("block px-4 py-2.5 text-sm transition-colors", active ? "bg-red-600 font-semibold text-white" : "text-ink-700 hover:bg-ink-100")}
                      >
                        {l.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="max-w-3xl min-w-0 [&>div>p:first-child]:mt-0">
              <Markdown>{content}</Markdown>
            </div>
          </div>
        </Container>
      </section>
      <FooterBrush />
    </>
  );
}
