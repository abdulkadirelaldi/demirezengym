import Link from "next/link";
import { DecorText } from "./section";
import type { PostListItem, ServiceListItem, TestimonialItem, TrainerListItem } from "@/server/queries/types";
import { Badge } from "@/components/ui/badge";
import { ArrowUpRightIcon, InstagramIcon, QuoteIcon, StarIcon } from "@/components/ui/icons";
import { GOAL_LABELS } from "@/content/site";
import { formatDate, initials, safeExternalUrl } from "./format";
import { MediaImage, MediaPlaceholder } from "./media";
import { ServiceIcon } from "./service-icon";

export type HeadingLevel = 2 | 3;

export function ServiceCard({ service, index, level = 3 }: { service: ServiceListItem; index?: number; level?: HeadingLevel }) {
  const H = `h${level}` as const;
  return (
    <Link
      href={`/hizmetler/${service.slug}`}
      className="group relative flex h-full flex-col overflow-hidden rounded-card border border-ink-700 bg-ink-900 text-white transition-colors hover:border-red-600/70"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {service.cover ? (
          <MediaImage media={service.cover} alt="" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <MediaPlaceholder className="size-full" />
        )}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink-900 via-ink-900/20 to-transparent" />
        {index !== undefined ? (
          <DecorText text={String(index + 1).padStart(2, "0")} className="absolute top-4 left-5 font-display text-5xl text-white/25" />
        ) : null}
        <span className="absolute right-4 bottom-4 inline-flex size-12 items-center justify-center rounded-full bg-red-600 text-white shadow-glow">
          <ServiceIcon icon={service.icon} size={22} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <H className="font-display text-3xl">{service.title}</H>
        <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-400">{service.summary}</p>
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-red-500">
          İncele
          <ArrowUpRightIcon size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </span>
      </div>
    </Link>
  );
}

export function TrainerCard({ trainer, level = 3 }: { trainer: TrainerListItem; level?: HeadingLevel }) {
  const H = `h${level}` as const;
  const ig = safeExternalUrl(trainer.instagramUrl);
  return (
    <article className="group relative overflow-hidden rounded-card border border-ink-700 bg-ink-900 text-white">
      <Link href={`/egitmenler/${trainer.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden">
          {trainer.photo ? (
            <MediaImage media={trainer.photo} alt={trainer.photo.alt || trainer.name} sizes="(min-width: 1024px) 300px, 50vw" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
          ) : (
            <div className="bg-hero flex size-full items-center justify-center">
              <DecorText text={initials(trainer.name)} className="font-display text-8xl text-white/15" />
            </div>
          )}
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/10 to-transparent" />
        </div>
        <div className="absolute inset-x-0 bottom-0 p-5">
          <H className="font-display text-3xl">{trainer.name}</H>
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
        <a href={ig} target="_blank" rel="noopener noreferrer" aria-label={`${trainer.name} Instagram (yeni sekmede açılır)`} className="glass absolute top-4 right-4 inline-flex size-10 items-center justify-center rounded-full text-white hover:text-red-400">
          <InstagramIcon size={18} />
        </a>
      ) : null}
    </article>
  );
}

export function PostCard({ post, level = 3 }: { post: PostListItem; level?: HeadingLevel }) {
  const H = `h${level}` as const;
  return (
    <Link href={`/blog/${post.slug}`} className="group flex h-full flex-col overflow-hidden rounded-card border border-current/12 bg-current/[0.03] transition-colors hover:border-red-600/60">
      <div className="relative aspect-[16/10] overflow-hidden">
        {post.cover ? (
          <MediaImage media={post.cover} alt="" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" className="size-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <MediaPlaceholder className="size-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <p className="flex items-center gap-2 text-xs font-semibold text-current/75">
          {post.category ? <Badge tone="red">{post.category}</Badge> : null}
          <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
        </p>
        <H className="mt-4 text-xl leading-snug font-bold text-balance group-hover:text-red-600 [.surface-light_&]:group-hover:text-red-700">{post.title}</H>
        <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-current/70">{post.excerpt}</p>
      </div>
    </Link>
  );
}

export function TestimonialCard({ item }: { item: TestimonialItem }) {
  const rating = item.rating ? Math.max(0, Math.min(5, Math.round(item.rating))) : 0;
  return (
    <figure className="flex h-full flex-col rounded-card border border-current/12 bg-current/[0.03] p-7">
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
        <span aria-hidden="true" className="inline-flex size-10 items-center justify-center rounded-full bg-red-600 text-sm font-bold text-white">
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
