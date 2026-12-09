import type { Article, RichContent } from "@/types";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** "Warhammer 40.000" → "warhammer 40.000". */
export const topicKey = (tag: string) => fold(tag.trim());

/** Short, stable reference code derived from the id — reads like a dispatch number. */
export function reportCode(id: string): string {
  return id.replace(/-/g, "").slice(0, 6).toUpperCase();
}

/** "9 de diciembre de 2026". */
export function newsDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

/** "9 dic 2026" — for cards. */
export function newsShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}

function countWords(node: unknown): number {
  if (!node || typeof node !== "object") return 0;
  const n = node as { text?: unknown; content?: unknown };
  let words = typeof n.text === "string" ? n.text.split(/\s+/).filter(Boolean).length : 0;
  if (Array.isArray(n.content)) for (const child of n.content) words += countWords(child);
  return words;
}

/** Minutes to read the article (title excluded), at ~200 words a minute; at least 1. */
export function readingMinutes(excerpt: string, content: RichContent): number {
  const words = excerpt.split(/\s+/).filter(Boolean).length + countWords(content);
  return Math.max(1, Math.round(words / 200));
}

export interface NewsTopic {
  /** Lower-case, accent-free: what the filter and the URL use. */
  key: string;
  /** The most used spelling, capitalised. */
  label: string;
  count: number;
}

/**
 * Topics in use, most used first (ties alphabetically). Tags are typed by
 * hand, so "COMPETITIVO", "Competitivo" and "competitivo" are one topic.
 */
export function newsTopics(articles: Article[]): NewsTopic[] {
  const byKey = new Map<string, { count: number; spellings: Map<string, number> }>();
  for (const a of articles) {
    const seen = new Set<string>();
    for (const raw of a.tags.map((t) => t.trim()).filter(Boolean)) {
      const key = topicKey(raw);
      const entry = byKey.get(key) ?? { count: 0, spellings: new Map() };
      entry.spellings.set(raw, (entry.spellings.get(raw) ?? 0) + 1);
      if (!seen.has(key)) entry.count += 1; // once per article
      seen.add(key);
      byKey.set(key, entry);
    }
  }
  return [...byKey.entries()]
    .map(([key, { count, spellings }]) => {
      // Prefer the most used spelling; on a tie, the one that isn't all caps.
      const best = [...spellings.entries()].sort(
        (a, b) => b[1] - a[1] || Number(a[0] === a[0].toUpperCase()) - Number(b[0] === b[0].toUpperCase()),
      )[0]![0];
      const label = best === best.toUpperCase() && best.length > 4 ? best.charAt(0) + best.slice(1).toLowerCase() : best;
      return { key, label: label.charAt(0).toUpperCase() + label.slice(1), count };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "es"));
}

/** Filters by topic key and by free text over title, excerpt and tags, ignoring case and accents. */
export function filterNews(articles: Article[], { tag, search }: { tag?: string | null; search?: string }): Article[] {
  const q = fold(search?.trim() ?? "");
  return articles.filter(
    (a) =>
      (!tag || a.tags.some((t) => topicKey(t) === tag)) &&
      (!q || fold(`${a.title} ${a.excerpt} ${a.tags.join(" ")}`).includes(q)),
  );
}

/**
 * Stories related to `article`: shared topics count more the rarer they are
 * ("Dawn of War IV" says more than "40K", which almost every story has);
 * ties and stories with nothing in common go newest first.
 */
export function relatedNews(article: Article, all: Article[], n: number): Article[] {
  const others = all.filter((a) => a.id !== article.id);
  const weight = new Map(newsTopics(all).map((t) => [t.key, 1 / t.count]));
  const mine = new Set(article.tags.map(topicKey));
  const score = (a: Article) => [...new Set(a.tags.map(topicKey))].reduce((s, k) => s + (mine.has(k) ? (weight.get(k) ?? 0) : 0), 0);
  return others
    .map((a) => ({ a, s: score(a) }))
    .sort((x, y) => y.s - x.s || new Date(y.a.createdAt).getTime() - new Date(x.a.createdAt).getTime())
    .slice(0, n)
    .map(({ a }) => a);
}
