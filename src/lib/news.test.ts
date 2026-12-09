import { describe, expect, it } from "vitest";
import type { Article } from "@/types";
import { filterNews, newsTopics, readingMinutes, relatedNews, reportCode } from "./news";

const art = (id: string, title: string, tags: string[], excerpt = ""): Article => ({
  id,
  title,
  excerpt,
  tags,
  content: null,
  coverImage: null,
  published: true,
  likeCount: 0,
  authorId: null,
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
});

describe("news helpers", () => {
  const list = [
    art("1", "Nuevo Codex de Orkos", ["codex", "orkos"]),
    art("2", "Cambios de puntos de diciembre", ["puntos"], "Balance dataslate"),
    art("3", "Torneo en Málaga", ["torneos", "codex"]),
  ];

  it("lists topics by use, merging spellings that only differ in case or accents", () => {
    expect(newsTopics(list).map((t) => [t.key, t.label, t.count])).toEqual([
      ["codex", "Codex", 2],
      ["orkos", "Orkos", 1],
      ["puntos", "Puntos", 1],
      ["torneos", "Torneos", 1],
    ]);
    const messy = [art("a", "x", ["COMPETITIVO"]), art("b", "y", ["Competitivo"]), art("c", "z", ["Competitivo", "competitivo"]), art("d", "w", ["Reglas"])];
    expect(newsTopics(messy)).toEqual([
      { key: "competitivo", label: "Competitivo", count: 3 },
      { key: "reglas", label: "Reglas", count: 1 },
    ]);
    expect(newsTopics([art("e", "v", ["VIDEOJUEGOS"])])[0]!.label).toBe("Videojuegos");
    expect(newsTopics([art("f", "u", ["40K"])])[0]!.label).toBe("40K");
  });

  it("filters by tag and by text, ignoring accents and case", () => {
    expect(filterNews(list, { tag: "codex" }).map((a) => a.id)).toEqual(["1", "3"]);
    expect(filterNews([art("9", "t", ["Málaga GT"])], { tag: "malaga gt" })).toHaveLength(1);
    expect(filterNews(list, { search: "malaga" }).map((a) => a.id)).toEqual(["3"]);
    expect(filterNews(list, { search: "DATASLATE" }).map((a) => a.id)).toEqual(["2"]);
    expect(filterNews(list, { tag: "codex", search: "orkos" }).map((a) => a.id)).toEqual(["1"]);
    expect(filterNews(list, { search: "  " })).toHaveLength(3);
  });

  it("estimates reading time from the excerpt and the rich text", () => {
    const words = (n: number) => Array.from({ length: n }, () => "palabra").join(" ");
    const content = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: words(390) }] }] };
    expect(readingMinutes(words(10), content)).toBe(2);
    expect(readingMinutes("", null)).toBe(1);
  });

  it("ranks related stories by rare shared topics, then by date", () => {
    const at = (a: Article, d: string) => ({ ...a, createdAt: d });
    const dow = art("dow", "Dawn of War IV", ["40K", "Videojuegos", "Dawn of War IV"]);
    const all = [
      dow,
      at(art("f1", "Tiránidos", ["40K", "Competitivo"]), "2026-12-09T10:00:00Z"),
      at(art("f2", "Orkos", ["40K", "Competitivo"]), "2026-12-09T09:00:00Z"),
      at(art("v1", "Darktide", ["40K", "videojuegos"]), "2026-11-20T10:00:00Z"),
      at(art("d1", "DoW demo", ["40K", "Videojuegos", "dawn of war iv"]), "2026-11-01T10:00:00Z"),
    ];
    expect(relatedNews(dow, all, 3).map((a) => a.id)).toEqual(["d1", "v1", "f1"]);
  });

  it("derives a stable dispatch reference", () => {
    expect(reportCode("ab12cd34-0000-4000-8000-000000000000")).toBe("AB12CD");
  });
});
