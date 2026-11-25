import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/panel/action-form";
import { TextField } from "@/components/panel/fields";
import { MediaField } from "@/components/panel/media-client";
import { LibraryUploader } from "@/components/panel/media-library";
import { Badge, Card, EmptyState, FilterTabs, PageHeader, Pagination, isId, pageParam, sp } from "@/components/panel/ui";
import { requireAdmin } from "@/lib/auth";
import { formatShortDateTR } from "@/lib/time";
import { deleteMediaAction, updateMediaAction } from "@/server/actions/panel/media";
import { listMediaPanel } from "@/server/queries/panel";

export const metadata = { title: "Medya" };
// Panel tamamen kişiye özel ve istek anında (oturum + DB) render edilir; anlık gezinme doğrulaması kapalı.
export const instant = false;

const sizeText = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`);

export default async function MediaPage({ searchParams }: PageProps<"/panel/medya">) {
  const admin = await requireAdmin();
  const params = await searchParams;
  const kindRaw = sp(params.tur);
  const kind = kindRaw === "IMAGE" || kindRaw === "VIDEO" ? kindRaw : undefined;
  const page = pageParam(params.sayfa);
  const selectedRaw = sp(params.secili);
  const selectedId = selectedRaw && isId(selectedRaw) ? selectedRaw : undefined;
  const { rows, total, take, refs, selected } = await listMediaPanel({ kind, page, selectedId });
  const href = (extra: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ tur: kind, sayfa: page > 1 ? String(page) : undefined, ...extra })) if (v) u.set(k, v);
    const s = u.toString();
    return `/panel/medya${s ? `?${s}` : ""}`;
  };

  return (
    <>
      <PageHeader title="Medya kütüphanesi" description="Görseller otomatik olarak WebP'ye dönüştürülür (640/1280/1920 px) ve konum/EXIF bilgisi silinir." />
      <Card title="Yükle" className="mb-6"><LibraryUploader /></Card>

      <div className="grid gap-6 lg:grid-cols-[1fr,22rem]">
        <div>
          <FilterTabs
            active={kind ?? "ALL"}
            items={[
              { key: "ALL", label: "Tümü", href: href({ tur: undefined, sayfa: undefined }) },
              { key: "IMAGE", label: "Görseller", href: href({ tur: "IMAGE", sayfa: undefined }) },
              { key: "VIDEO", label: "Videolar", href: href({ tur: "VIDEO", sayfa: undefined }) },
            ]}
          />
          {rows.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {rows.map((r) => {
                const ref = refs.get(r.id);
                const thumb = r.kind === "IMAGE" ? ref?.srcSet[0]?.url ?? ref?.url : ref?.posterUrl;
                return (
                  <li key={r.id}>
                    <Link href={href({ secili: r.id })} className={`block overflow-hidden rounded-xl border ${selectedId === r.id ? "border-red-600" : "border-ink-700"} bg-ink-900 hover:border-red-600`}>
                      {thumb ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumb} alt={r.alt} className="aspect-square w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex aspect-square w-full items-center justify-center text-sm text-ink-400">🎬 Video</div>
                      )}
                      <span className="block truncate px-2 py-1 text-xs text-ink-300">{r.alt || r.originalName}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyState>Henüz dosya yok.</EmptyState>}
          <Pagination page={page} total={total} pageSize={take} hrefFor={(p) => href({ sayfa: String(p) })} />
        </div>

        <div>
          {selected ? (
            <Card title="Dosya ayrıntısı" className="lg:sticky lg:top-6">
              {selected.row.kind === "IMAGE" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={selected.ref.url} alt={selected.row.alt} className="mb-3 w-full rounded-xl" />
              ) : (
                <video src={selected.ref.url} poster={selected.ref.posterUrl ?? undefined} controls preload="metadata" className="mb-3 w-full rounded-xl" />
              )}
              <dl className="mb-4 grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-xs">
                <dt className="text-ink-400">Dosya</dt><dd className="truncate text-ink-100">{selected.row.originalName}</dd>
                <dt className="text-ink-400">Tür</dt><dd className="text-ink-100">{selected.row.mimeType}</dd>
                <dt className="text-ink-400">Boyut</dt><dd className="text-ink-100">{sizeText(selected.row.sizeBytes)}{selected.row.width ? ` · ${selected.row.width}×${selected.row.height}` : ""}</dd>
                <dt className="text-ink-400">Yüklenme</dt><dd className="text-ink-100">{formatShortDateTR(selected.row.createdAt)}</dd>
                <dt className="text-ink-400">Adres</dt><dd className="select-all break-all font-mono text-ink-100">{selected.ref.url}</dd>
              </dl>
              <ActionForm action={updateMediaAction} className="space-y-3" aria-label="Medya bilgisi">
                <input type="hidden" name="id" value={selected.row.id} />
                <TextField name="alt" label="Alt metin" maxLength={200} defaultValue={selected.row.alt} hint="Görme engelli ziyaretçiler ve SEO için görseli kısaca tarif edin." />
                {selected.row.kind === "VIDEO" ? <MediaField name="posterId" label="Kapak görseli (isteğe bağlı)" initial={selected.poster} /> : null}
                <SubmitButton>Kaydet</SubmitButton>
              </ActionForm>
              <div className="mt-4 border-t border-ink-700 pt-4">
                <p className="mb-2 text-sm font-medium text-white">Kullanıldığı yerler</p>
                {selected.usage.length ? (
                  <ul className="space-y-1 text-sm">
                    {selected.usage.map((u, i) => <li key={i}><Link className="text-red-300 hover:underline" href={u.href}>{u.label}</Link></li>)}
                  </ul>
                ) : <p className="text-sm text-ink-400">Hiçbir yerde kullanılmıyor.</p>}
              </div>
              {admin.role === "OWNER" ? (
                <ActionForm action={deleteMediaAction} className="mt-4 border-t border-ink-700 pt-4" aria-label="Medyayı sil">
                  <input type="hidden" name="id" value={selected.row.id} />
                  {selected.usage.length ? <Badge tone="muted">Kullanımdayken silinemez</Badge> : (
                    <SubmitButton variant="danger" confirmMessage="Dosya kalıcı olarak silinsin mi?">Dosyayı sil</SubmitButton>
                  )}
                </ActionForm>
              ) : null}
            </Card>
          ) : (
            <p className="text-sm text-ink-400">Ayrıntı ve düzenleme için bir dosya seçin.</p>
          )}
        </div>
      </div>
    </>
  );
}
