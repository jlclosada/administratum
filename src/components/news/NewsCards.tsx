import { newsShortDate, readingMinutes, reportCode } from "@/lib/news";
import { timeAgo } from "@/lib/time";
import { cn } from "@/lib/utils";
import type { Article } from "@/types";
import { motion } from "framer-motion";
import { ArrowRight, Clock, Heart, Newspaper } from "lucide-react";
import { Link } from "react-router-dom";

const MotionLink = motion.create(Link);
const EASE = [0.23, 1, 0.32, 1] as const;

function Cover({ article, className, sizes }: { article: Article; className?: string; sizes?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-primary/25 via-card to-background", className)}>
      {article.coverImage ? (
        <img
          src={article.coverImage}
          alt=""
          loading="lazy"
          sizes={sizes}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out [@media(hover:hover)]:group-hover:scale-[1.04]"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <Newspaper className="h-12 w-12 text-primary/25" />
        </div>
      )}
      {!article.published && (
        <span className="absolute left-3 top-3 rounded-full bg-amber-500/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
          Borrador
        </span>
      )}
    </div>
  );
}

function Tags({ tags, max = 3, className }: { tags: string[]; max?: number; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap gap-x-2.5 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-emerald-600 dark:text-emerald-400", className)}>
      {tags.slice(0, max).map((t) => (
        <span key={t}>[{t}]</span>
      ))}
    </div>
  );
}

function Meta({ article, className }: { article: Article; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground", className)}>
      <time dateTime={article.createdAt}>{newsShortDate(article.createdAt)}</time>
      <span className="flex items-center gap-1">
        <Clock className="h-3 w-3" />
        {readingMinutes(article.excerpt, article.content)} min
      </span>
      {article.likeCount > 0 && (
        <span className="flex items-center gap-1">
          <Heart className="h-3 w-3" />
          {article.likeCount}
        </span>
      )}
    </div>
  );
}

/** The latest story, at the top of /noticias: wide image and the full excerpt. */
export function NewsHero({ article }: { article: Article }) {
  return (
    <MotionLink
      to={`/articulos/${article.id}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE }}
      className="group grid overflow-hidden rounded-3xl border border-border/60 bg-card/50 transition-[border-color,box-shadow] duration-300 hover:border-primary/40 hover:shadow-[0_30px_80px_-40px_hsl(var(--primary)/0.45)] lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]"
    >
      <Cover article={article} className="aspect-[16/9] lg:aspect-auto lg:min-h-[380px]" sizes="(min-width: 1024px) 60vw, 100vw" />
      <div className="flex flex-col justify-center gap-4 p-6 sm:p-8 2xl:p-10">
        <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60 motion-reduce:hidden" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
          Última transmisión · Ref. {reportCode(article.id)}
        </span>
        <Tags tags={article.tags} />
        <h2 className="font-display text-2xl font-black leading-[1.05] tracking-tight text-balance sm:text-4xl 2xl:text-5xl">
          {article.title}
        </h2>
        {article.excerpt && (
          <p className="line-clamp-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{article.excerpt}</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/50 pt-4">
          <Meta article={article} />
          <span className="flex items-center gap-1.5 text-sm font-semibold text-primary">
            Leer noticia
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </MotionLink>
  );
}

/** Grid card in /noticias and "Más noticias". */
export function NewsCard({ article, index = 0 }: { article: Article; index?: number }) {
  return (
    <MotionLink
      to={`/articulos/${article.id}`}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay: (index % 4) * 0.05, ease: EASE }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/40 transition-[border-color,box-shadow,transform] duration-300 [@media(hover:hover)]:hover:-translate-y-1 [@media(hover:hover)]:hover:border-primary/40 [@media(hover:hover)]:hover:shadow-xl"
    >
      <Cover article={article} className="aspect-[16/9]" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">
          Ref. {reportCode(article.id)}
        </span>
        <h3 className="line-clamp-3 font-display text-lg font-bold leading-snug tracking-tight transition-colors group-hover:text-primary">
          {article.title}
        </h3>
        {article.excerpt && <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{article.excerpt}</p>}
        <div className="mt-auto space-y-2 pt-2">
          <Tags tags={article.tags} max={2} />
          <Meta article={article} />
        </div>
      </div>
    </MotionLink>
  );
}

/** A story in the home feed, between photos and lists. */
export function NewsFeedCard({ article }: { article: Article }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="overflow-hidden rounded-2xl border border-primary/25 bg-card/50"
    >
      <Link to={`/articulos/${article.id}`} className="group block">
        <header className="flex items-center gap-2.5 px-4 py-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft">
            <Newspaper className="h-4 w-4 text-primary" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Noticias de Administratum</span>
            <span className="block text-xs text-muted-foreground">{timeAgo(article.createdAt)}</span>
          </span>
          <span className="rounded-full border border-primary/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-primary">
            Noticia
          </span>
        </header>
        <Cover article={article} className="aspect-[16/9]" sizes="(min-width: 640px) 640px, 100vw" />
        <div className="space-y-2.5 px-4 pb-4 pt-4">
          <Tags tags={article.tags} />
          <h3 className="font-display text-xl font-bold leading-tight tracking-tight transition-colors group-hover:text-primary sm:text-2xl">
            {article.title}
          </h3>
          {article.excerpt && <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">{article.excerpt}</p>}
          <div className="flex items-center justify-between gap-3 pt-1">
            <Meta article={article} />
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">
              Leer
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

/**
 * Several stories published together (e.g. one per faction after a balance
 * update): one card with the latest large and the rest as a list, so a burst
 * of news doesn't bury the community posts.
 */
export function NewsDigestCard({ articles, max = 5 }: { articles: Article[]; max?: number }) {
  const [lead, ...rest] = articles;
  if (!lead) return null;
  const listed = rest.slice(0, max - 1);
  const hidden = articles.length - 1 - listed.length;
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.5, ease: EASE }}
      className="overflow-hidden rounded-2xl border border-primary/25 bg-card/50"
    >
      <header className="flex items-center gap-2.5 px-4 py-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft">
          <Newspaper className="h-4 w-4 text-primary" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">Noticias de Administratum</span>
          <span className="block text-xs text-muted-foreground">
            {articles.length} noticias · {timeAgo(lead.createdAt)}
          </span>
        </span>
        <Link
          to="/noticias"
          className="rounded-full border border-primary/30 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-primary transition-colors hover:bg-primary/10"
        >
          Ver todas
        </Link>
      </header>
      <Link to={`/articulos/${lead.id}`} className="group block">
        <Cover article={lead} className="aspect-[16/9]" sizes="(min-width: 640px) 640px, 100vw" />
        <div className="space-y-2 px-4 pt-4">
          <Tags tags={lead.tags} />
          <h3 className="font-display text-xl font-bold leading-tight tracking-tight transition-colors group-hover:text-primary sm:text-2xl">
            {lead.title}
          </h3>
          {lead.excerpt && <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{lead.excerpt}</p>}
        </div>
      </Link>
      <ul className="mt-3 divide-y divide-border/50 border-t border-border/50">
        {listed.map((a) => (
          <li key={a.id}>
            <Link to={`/articulos/${a.id}`} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40">
              <Cover article={a} className="h-14 w-20 shrink-0 rounded-lg" sizes="80px" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sm font-medium leading-snug transition-colors group-hover:text-primary">{a.title}</span>
                <span className="text-xs text-muted-foreground">{timeAgo(a.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <Link
          to="/noticias"
          className="group flex items-center justify-center gap-1.5 border-t border-border/50 px-4 py-3 text-sm font-semibold text-primary transition-colors hover:bg-primary/5"
        >
          Ver {hidden} {hidden === 1 ? "noticia más" : "noticias más"}
          <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </motion.article>
  );
}
