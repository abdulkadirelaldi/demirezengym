import Link from "next/link";
import type { PostListItem, ServiceListItem, TestimonialItem, TrainerListItem } from "@/server/queries/types";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRightIcon, InstagramIcon, QuoteIcon, StarIcon } from "@/components/ui/icons";
import { GOAL_LABELS } from "@/content/site";
import { formatDate, initials, safeExternalUrl } from "./format";
import { MediaImage, MediaPlaceholder } from "./media";
import { ServiceIcon } from "./service-icon";

export type HeadingLevel = 2 | 3;

/** Siyah-beyaz 4:5 fotoğraf + altta başlık. `detailed`: özet metni de gösterilir (Hizmetler sayfası). */
export function ServiceCard({ service, level = 3, detailed = false }: { service: ServiceListItem; level?: HeadingLevel; detailed?: boolean }) {
  const H = `h${level}` as const;
  return (
    <Link href={`/hizmetler/${service.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-ink-950 text-white">
      {service.cover ? (
        <MediaImage media={service.cover} alt="" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="photo-bw size-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center pb-16 text-white/15">
          <ServiceIcon icon={service.icon} size={150} strokeWidth={1} />
        </span>
      )}
      <span aria-hidden="true" className={`absolute inset-0 bg-gradient-to-t to-transparent ${detailed ? "from-ink-950 via-ink-950/55" : "from-ink-950/85 via-ink-950/10"}`} />
      <div className="absolute inset-x-5 bottom-5 sm:inset-x-6 sm:bottom-6">
        <H className="font-display text-3xl">{service.title}</H>
        {detailed ? <p className="mt-2 text-sm leading-relaxed text-ink-200">{service.summary}</p> : null}
        <ArrowUpRightIcon size={22} className="mt-3 text-red-500 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
      </div>
    </Link>
  );
}

export function TrainerCard({ trainer, level = 3 }: { trainer: TrainerListItem; level?: HeadingLevel }) {
  const H = `h${level}` as const;
  const ig = safeExternalUrl(trainer.instagramUrl);
  return (
    <article className="group relative overflow-hidden bg-ink-950 text-white">
      <Link href={`/egitmenler/${trainer.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden">
          {trainer.photo ? (
            <MediaImage media={trainer.photo} alt={trainer.photo.alt || trainer.name} sizes="(min-width: 1024px) 300px, 50vw" className="photo-bw size-full object-cover transition-transform duration-500 group-hover:scale-105" />
          ) : (
            <div className="bg-hero flex size-full items-center justify-center">
              <span aria-hidden="true" className="font-display text-5xl text-white/40">{initials(trainer.name)}</span>
            </div>
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/10 to-transparent" />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <H className="font-display text-2xl">{trainer.name}</H>
          <p className="mt-1 text-sm text-ink-200">{trainer.title}</p>
          {trainer.specialties.length ? (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Uzmanlıklar">
              {trainer.specialties.slice(0, 3).map((t) => (
                <li key={t}>
                  <Badge tone="neutral">{GOAL_LABELS[t]}</Badge>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Link>
      {ig ? (
        <a href={ig} target="_blank" rel="noopener noreferrer" aria-label={`${trainer.name} Instagram (yeni sekmede açılır)`} className="glass absolute top-4 right-4 inline-flex size-11 items-center justify-center text-white hover:bg-red-600">
          <InstagramIcon size={18} />
        </a>
      ) : null}
    </article>
  );
}

export function PostCard({ post, level = 3 }: { post: PostListItem; level?: HeadingLevel }) {
  const H = `h${level}` as const;
  return (
    <Link href={`/blog/${post.slug}`} className="group flex h-full flex-col overflow-hidden border-2 border-ink-950 bg-white transition-colors hover:border-red-600">
      <div className="relative aspect-[16/10] overflow-hidden">
        {post.cover ? (
          <MediaImage media={post.cover} alt="" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="photo-bw size-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <MediaPlaceholder className="size-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center gap-2 text-xs font-semibold text-current/75">
          {post.category ? <Badge tone="red">{post.category}</Badge> : null}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </p>
        <H className="mt-4 font-display text-2xl text-balance group-hover:text-red-600 [.surface-light_&]:group-hover:text-red-700">{post.title}</H>
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-current/70">{post.excerpt}</p>
      </div>
    </Link>
  );
}

export function TestimonialCard({ item }: { item: TestimonialItem }) {
  const rating = item.rating ? Math.max(0, Math.min(5, Math.round(item.rating))) : 0;
  return (
    <figure className="flex h-full flex-col border-2 border-ink-950 bg-white p-7">
      <QuoteIcon size={30} className="text-red-600" />
      {rating ? (
        <p className="mt-4 flex gap-0.5 text-red-600" role="img" aria-label={`5 üzerinden ${rating} puan`}>
          {Array.from({ length: 5 }, (_, i) => (
            <StarIcon key={i} size={16} className={i < rating ? "" : "opacity-20"} />
          ))}
        </p>
      ) : null}
      <blockquote className="mt-4 flex-1 leading-relaxed text-current/85">“{item.content}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3">
        <span aria-hidden="true" className="inline-flex size-10 items-center justify-center bg-red-600 text-sm font-bold text-white">
          {initials(item.name)}
        </span>
        <span>
          <span className="block font-semibold">{item.name}</span>
          {item.role ? <span className="block text-sm text-current/75">{item.role}</span> : null}
        </span>
      </figcaption>
    </figure>
  );
}
