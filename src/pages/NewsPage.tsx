import { NewsCard, NewsHero } from "@/components/news/NewsCards";
import { EmptyState } from "@/components/shared/EmptyState";
import { PageTransition } from "@/components/shared/PageTransition";
import { Seo } from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { getArticles } from "@/db";
import { useIsAdmin } from "@/lib/admin";
import { filterNews, newsTopics } from "@/lib/news";
import { SEO_NOTICIAS } from "@/lib/seoCopy";
import { cn } from "@/lib/utils";
import type { Article } from "@/types";
import { ChevronDown, Newspaper, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

const PAGE = 12;
const TOPICS = 8;

/** Every published story: the latest one large, the rest in a grid, filterable by tag. */
export function NewsPage() {
  const navigate = useNavigate();
  const isAdmin = useIsAdmin();
  const [params, setParams] = useSearchParams();
  const tag = params.get("tema");
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  // "Cargar más" resets when the filter changes.
  const filterKey = `${tag ?? ""}|${search}`;
  const [pager, setPager] = useState({ key: filterKey, n: PAGE });
  const shown = pager.key === filterKey ? pager.n : PAGE;

  useEffect(() => {
    // Admins also see their drafts, marked as such.
    getArticles(!isAdmin)
      .then(setArticles)
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const topics = useMemo(() => newsTopics(articles), [articles]);
  const [allTopics, setAllTopics] = useState(false);
  // The selected topic stays visible even when it isn't among the top ones.
  const visibleTopics = allTopics
    ? topics
    : [...topics.slice(0, TOPICS), ...topics.slice(TOPICS).filter((t) => t.key === tag)];
  const results = useMemo(() => filterNews(articles, { tag, search }), [articles, tag, search]);
  const filtering = !!tag || search.trim() !== "";
  // The hero is the latest story only on the unfiltered view.
  const lead = filtering ? undefined : results[0];
  const rest = filtering ? results : results.slice(1);
  const grid = rest.slice(0, shown);

  function pickTag(t: string | null) {
    const next = new URLSearchParams(params);
    if (t) next.set("tema", t);
    else next.delete("tema");
    setParams(next, { replace: true });
  }

  return (
    <PageTransition>
      <Seo {...SEO_NOTICIAS} path="/noticias" />
      <div className="space-y-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/60 pb-6">
          <div className="space-y-2">
            <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-primary">
              <Newspaper className="h-3.5 w-3.5" />
              Transmisiones del Munitorum
            </span>
            <h1 className="font-display text-3xl font-black tracking-tight sm:text-5xl">Noticias</h1>
            <p className="max-w-2xl text-muted-foreground">
              Novedades de Warhammer 40K y de Administratum: reglas, puntos, lanzamientos, torneos y comunidad.
            </p>
          </div>
          {isAdmin && (
            <Button variant="gradient" className="gap-2" onClick={() => navigate("/articulos/nuevo")}>
              <Plus className="h-4 w-4" />
              Nueva noticia
            </Button>
          )}
        </header>

        {articles.length > 0 && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative lg:w-80 lg:shrink-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar noticias..."
                aria-label="Buscar noticias"
                className="h-11 w-full rounded-xl border border-input bg-background/40 pl-11 pr-10 text-sm outline-none transition-all placeholder:text-muted-foreground/60 focus:border-primary/60 focus:ring-4 focus:ring-primary/15"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Borrar búsqueda"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {topics.length > 0 && (
              <div
                className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0 lg:pb-0 [&::-webkit-scrollbar]:hidden"
                role="group"
                aria-label="Filtrar por tema"
              >
                {[null, ...visibleTopics].map((t) => {
                  const active = (t?.key ?? null) === tag;
                  return (
                    <button
                      key={t?.key ?? "_all"}
                      type="button"
                      aria-pressed={active}
                      onClick={() => pickTag(active || !t ? null : t.key)}
                      className={cn(
                        "flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors",
                        active
                          ? "border-transparent bg-brand-gradient text-brand-foreground shadow"
                          : "border-border/60 text-muted-foreground hover:border-primary/40 hover:text-foreground",
                      )}
                    >
                      {t ? t.label : "Todas"}
                      <span className={cn("text-xs tabular-nums", active ? "opacity-80" : "text-muted-foreground/60")}>
                        {t ? t.count : articles.length}
                      </span>
                    </button>
                  );
                })}
                {topics.length > TOPICS && (
                  <button
                    type="button"
                    onClick={() => setAllTopics((v) => !v)}
                    aria-expanded={allTopics}
                    className="flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    {allTopics ? "Menos temas" : `${topics.length - TOPICS} temas más`}
                    <ChevronDown className={cn("h-4 w-4 transition-transform", allTopics && "rotate-180")} />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {loading ? (
          <div className="space-y-6" aria-busy>
            <div className="h-[380px] animate-pulse rounded-3xl border border-border/40 bg-card/30" />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-80 animate-pulse rounded-2xl border border-border/40 bg-card/30" />
              ))}
            </div>
          </div>
        ) : results.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="h-8 w-8" />}
            title={filtering ? "Ninguna noticia coincide" : "Aún no hay noticias"}
            description={filtering ? "Prueba con otro tema o con otras palabras." : "Pronto publicaremos las primeras novedades."}
            action={
              filtering
                ? {
                    label: "Ver todas",
                    onClick: () => {
                      setSearch("");
                      pickTag(null);
                    },
                  }
                : undefined
            }
          />
        ) : (
          <>
            {lead && <NewsHero article={lead} />}
            {grid.length > 0 && (
              <section aria-label={lead ? "Más noticias" : "Noticias"} className="space-y-5">
                {lead && (
                  <div className="flex items-center gap-3">
                    <h2 className="font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground">Archivo</h2>
                    <span className="h-px flex-1 bg-border/60" />
                  </div>
                )}
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {grid.map((a, i) => (
                    <NewsCard key={a.id} article={a} index={i} />
                  ))}
                </div>
              </section>
            )}
            {rest.length > shown && (
              <div className="flex justify-center">
                <Button variant="outline" onClick={() => setPager({ key: filterKey, n: shown + PAGE })}>
                  Cargar más noticias
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </PageTransition>
  );
}
