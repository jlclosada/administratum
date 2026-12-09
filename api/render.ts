// Vercel function behind the public pages (see the rewrites in vercel.json).
//
// The app is a client-rendered SPA: without this, every URL returns the same
// empty index.html, so crawlers that don't run JavaScript (Bing, WhatsApp,
// Discord, X…) see no content and Google has to render each page before it
// can index it. This serves index.html with, for the requested page:
//   - its own <title>, description, canonical, Open Graph / Twitter tags,
//   - JSON-LD (breadcrumbs, articles, events, lists…),
//   - the page's real content as plain HTML inside #root (React replaces it
//     as soon as the app boots, so users get content-first paint),
//   - a 404 status for content that doesn't exist.
//
// Data comes from Supabase with the public anon key (RLS applies), and the
// HTML is cached at the edge for 10 minutes.
//
// Self-contained on purpose: Vercel compiles each function file on its own.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const SITE = 'https://administratum.site';
const NAME = 'Administratum';
const DEFAULT_IMAGE = `${SITE}/og-image.jpg`;
const GAME = 'Warhammer 40,000';


// ---------------------------------------------------------------------------
// SEO copy — mirror of src/lib/factionNames.ts and src/lib/seoCopy.ts
// (scripts/render.test.ts checks they stay identical).
// ---------------------------------------------------------------------------

export const FACTION_ES: Record<string, string> = {
  'black-templars': 'Templarios Negros',
  'blood-angels': 'Ángeles Sangrientos',
  'chaos-daemons': 'Demonios del Caos',
  'chaos-knights': 'Caballeros del Caos',
  'chaos-space-marines': 'Marines Espaciales del Caos',
  'chaos-titan-legions': 'Legiones de Titanes del Caos',
  'dark-angels': 'Ángeles Oscuros',
  'death-guard': 'Guardia de la Muerte',
  'emperors-children': 'Hijos del Emperador',
  'genestealer-cults': 'Cultos Genestealer',
  'grey-knights': 'Caballeros Grises',
  'imperial-agents': 'Agentes Imperiales',
  'imperial-knights': 'Caballeros Imperiales',
  'leagues-of-votann': 'Ligas de Votann',
  necrons: 'Necrones',
  orks: 'Orkos',
  'space-marines': 'Marines Espaciales',
  'space-wolves': 'Lobos Espaciales',
  'tau-empire': "Imperio T'au",
  'thousand-sons': 'Mil Hijos',
  'titan-legions': 'Legiones de Titanes',
  tyranids: 'Tiránidos',
  'world-eaters': 'Devoradores de Mundos',
};

export function factionDisplayName(slug: string, englishName: string): string {
  const es = FACTION_ES[slug];
  return es && es !== englishName ? `${es} (${englishName})` : englishName;
}

export interface SeoCopy {
  title: string;
  description: string;
}

export const SEO_CATALOG: SeoCopy = {
  title: "Puntos de Warhammer 40K actualizados: todas las facciones",
  description:
    "Puntos oficiales de Warhammer 40.000 actualizados cada día desde el Munitorum Field Manual para todas las facciones: Marines Espaciales, Necrones, Mil Hijos, Orkos, Tiránidos y más.",
};

export function seoFaction(slug: string, englishName: string, units: number, detachments: number): SeoCopy {
  const name = factionDisplayName(slug, englishName);
  return {
    title: `Puntos de ${name} · Warhammer 40K`,
    description: `Puntos actualizados de ${name} para Warhammer 40K: ${units} unidades y ${detachments} destacamentos con sus mejoras, al día con el Munitorum Field Manual.`,
  };
}

export const SEO_POINTS_CHANGES: SeoCopy = {
  title: "Cambios de puntos de Warhammer 40K: subidas y bajadas",
  description:
    "Todos los cambios de puntos del Munitorum Field Manual de Warhammer 40K en cuanto se publican: qué unidades suben y cuáles bajan, facción por facción, con el coste anterior y el nuevo.",
};

// Same as src/lib/matrixCopy.ts (a test checks both agree).
export const MATRIX_COPY = {
  title: "Matrices de emparejamientos de Warhammer 40K para torneos por equipos (WTC)",
  description:
    "Haz la matriz de emparejamientos de tu equipo de Warhammer 40K desde el móvil: puntúa cada cruce del 1 al 5 y obtén el defensor, los atacantes, las listas peligrosas y el emparejamiento ideal. Gratis, para 4vs4, 5vs5, 6vs6 y 8vs8 (WTC/ETC).",
  lead:
    "La matriz es la herramienta con la que los equipos de Warhammer 40.000 preparan los emparejamientos de un torneo por equipos: cada jugador puntúa del 1 al 5 cómo le va contra cada lista rival y, con esa tabla, el capitán decide quién defiende, a quién manda como atacante y qué cruces evitar.",
  howItWorks: [
    "Cada equipo presenta en secreto un defensor.",
    "El rival le ofrece dos atacantes y el equipo del defensor elige contra cuál juega; el atacante rechazado vuelve a la reserva.",
    "Se repite hasta completar todas las mesas, así que conviene saber de antemano qué cruces te favorecen y cuáles te hunden.",
  ],
  scale: [
    ["5", "Muy favorable: deberías ganar con claridad."],
    ["4", "Favorable: partida a tu favor."],
    ["3", "Igualado: depende de la misión y del día."],
    ["2", "Desfavorable: vas a sufrir."],
    ["1", "Muy desfavorable: cruce a evitar."],
  ] as [string, string][],
  steps: [
    "Elige el formato (4vs4, 5vs5, 6vs6 u 8vs8) y escribe el nombre y el ejército de cada jugador de los dos equipos.",
    "Puntúa del 1 al 5 cada cruce: jugador a jugador, con botones grandes pensados para el móvil.",
    "Revisa el resumen: defensor recomendado, atacantes contra su defensor más probable, listas peligrosas, bazas y el emparejamiento ideal.",
    "Comparte la matriz con tu equipo por WhatsApp o Discord con un enlace y, después de jugar, guarda el resultado de cada mesa para ver si la matriz acertó.",
  ],
  faq: [
    [
      "¿Qué es una matriz en Warhammer 40K?",
      "Es una tabla en la que cada jugador de tu equipo puntúa sus posibilidades contra cada lista del equipo rival. Se usa en torneos por equipos como el WTC o el ETC para preparar los emparejamientos.",
    ],
    [
      "¿Cómo se elige el defensor?",
      "El rival te ofrecerá sus dos peores cruces para tu defensor, y tú eliges uno, así que te quedas con el segundo peor. El mejor defensor es el jugador cuyo segundo peor cruce es más alto: el más difícil de castigar.",
    ],
    [
      "¿Qué atacantes mando contra su defensor?",
      "Los dos jugadores con mejor puntuación contra esa lista. El rival rechazará al mejor, así que importa que el segundo también sea bueno.",
    ],
    [
      "¿Sirve para 4vs4, 5vs5, 6vs6 y 8vs8?",
      "Sí. Puedes hacer matrices de 3, 4, 5, 6 y 8 jugadores, el formato del WTC.",
    ],
    [
      "¿Necesito cuenta para usarla?",
      "Puedes hacer una matriz sin cuenta, pero no se guarda. Con una cuenta gratuita guardas todas tus matrices y los resultados de cada partida, y ves si la matriz acertó.",
    ],
    [
      "¿Por qué del 1 al 5?",
      "Es una escala rápida de rellenar en el móvil durante un torneo y suficiente para tomar decisiones: 5 es un cruce muy favorable y 1 uno muy desfavorable.",
    ],
  ] as [string, string][],
};

// Same as src/lib/aboutCopy.ts (a test checks both agree).
export interface AboutFeature {
  title: string;
  text: string;
  path: string;
}

export const ABOUT_ES = {
  title: "Qué es Administratum: puntos, listas y torneos de Warhammer 40K en español",
  description:
    "Administratum es una plataforma gratuita y en español para jugadores de Warhammer 40.000: puntos oficiales actualizados cada pocas horas, cambios de puntos, listas, torneos y partidas en España, guías de pintura y gestor de colección.",
  lead:
    "Administratum es una plataforma gratuita y en español para jugadores de Warhammer 40.000. Reúne los puntos oficiales del Munitorum Field Manual siempre actualizados, los cambios de puntos en cuanto se publican, listas de ejército, torneos en España, partidas abiertas cerca de ti, equipos, guías de pintura y un gestor para tu colección de miniaturas.",
  features: [
    {
      title: "Puntos de Warhammer 40K actualizados",
      text: "El coste oficial de cada unidad de todas las facciones, con sus tramos, equipo y destacamentos, sincronizado con el Munitorum Field Manual cada 4 horas.",
      path: "/catalogo-puntos",
    },
    {
      title: "Cambios de puntos al momento",
      text: "Qué sube y qué baja en cada actualización, facción por facción, con el coste anterior y el nuevo. Los usuarios reciben un aviso por correo con las miniaturas de su colección afectadas.",
      path: "/cambios-puntos",
    },
    {
      title: "Torneos de Warhammer 40K en España",
      text: "Calendario de torneos con fechas, lugar, plazas, precio de inscripción y bases completas. Puedes apuntarte y ver quién más va.",
      path: "/competitivo",
    },
    {
      title: "Partidas abiertas cerca de ti",
      text: "Publica una partida (en tienda, club, casa u online) con fecha, nivel y ejército, o busca rival por distancia. Puedes invitar a un rival ya apalabrado.",
      path: "/partidas",
    },
    {
      title: "Listas de ejército",
      text: "Pega la lista exportada de la app oficial de Warhammer 40.000 y compártela con la comunidad, con todas sus unidades y puntos.",
      path: "/comunidad",
    },
    {
      title: "Guías de pintura",
      text: "Guías paso a paso escritas por la comunidad, con las pinturas usadas y valoraciones.",
      path: "/guias",
    },
    {
      title: "Gestor de colección y equipos",
      text: "Registra tus ejércitos y el progreso de pintura de cada miniatura, y crea un equipo con tablón, chat y torneos compartidos.",
      path: "/",
    },
    {
      title: "Descargas oficiales",
      text: "Reglas básicas, faction packs y dataslates de Warhammer 40K, siempre enlazados a su última versión.",
      path: "/descargas",
    },
  ] as AboutFeature[],
  audience:
    "Está pensada para jugadores de Warhammer 40.000 de España y de habla hispana: desde quien empieza su primer ejército hasta jugadores de torneo, pintores, coleccionistas, clubes y organizadores de torneos.",
  howPoints:
    "Los puntos se leen directamente del Munitorum Field Manual oficial de Games Workshop cada 4 horas. Cuando cambia algún coste, aparece en «Cambios de puntos», se actualizan los puntos de las colecciones de los usuarios y se envía un aviso por correo a quien lo tenga activado.",
  faq: [
    ["¿Administratum es gratis?", "Sí. Todas las funciones son gratuitas y no hace falta cuenta para consultar puntos, torneos, listas o guías. La cuenta (gratuita) sirve para guardar tu colección, publicar y apuntarte."],
    ["¿De dónde salen los puntos y cada cuánto se actualizan?", "Del Munitorum Field Manual oficial de Games Workshop. Se comprueba cada 4 horas y los cambios aparecen en cuanto se detectan."],
    ["¿Dónde veo los últimos cambios de puntos de Warhammer 40K en español?", "En la página «Cambios de puntos» de Administratum, con las subidas y bajadas de cada actualización agrupadas por facción."],
    ["¿Dónde encuentro torneos de Warhammer 40K en España?", "En la sección Competitivo, con fechas, lugar, plazas, inscripción y bases. Los organizadores pueden publicar su torneo gratis escribiendo a hola@administratum.site."],
    ["¿Cómo encuentro rival para jugar cerca de mí?", "En «Partidas»: publica una partida abierta o busca las que hay cerca por distancia, día y nivel, en tiendas, clubes, en casa u online."],
    ["¿Puedo importar mi lista de la app oficial?", "Sí. Copia la exportación de la app oficial de Warhammer 40.000 y pégala: se reconocen las unidades, el destacamento y los puntos."],
    ["¿Está relacionado con Games Workshop?", "No. Administratum es un proyecto independiente de la comunidad, sin afiliación con Games Workshop."],
    ["¿Qué juegos cubre?", "Solo Warhammer 40.000."],
  ] as [string, string][],
};

export const ABOUT_EN = {
  title: "Administratum: Warhammer 40K points, army lists and tournaments for Spanish-speaking players",
  description:
    "Administratum is a free Spanish-language platform for Warhammer 40,000: official points updated every few hours, points changes as soon as they are published, army lists, tournaments and pick-up games in Spain, painting guides and a collection tracker.",
  lead:
    "Administratum is a free platform for Warhammer 40,000 players, in Spanish. It brings together the official Munitorum Field Manual points (checked every 4 hours), points changes as soon as Games Workshop publishes them, army lists, a tournament calendar for Spain, open games near you, teams, painting guides and a miniature collection tracker.",
  features: [
    { title: "Up-to-date Warhammer 40K points", text: "Official costs for every unit of every faction, synced with the Munitorum Field Manual every 4 hours.", path: "/catalogo-puntos" },
    { title: "Points changes", text: "What went up and down in each update, faction by faction, with old and new costs.", path: "/cambios-puntos" },
    { title: "Tournaments in Spain", text: "Dates, venues, spots, entry fees and full rules packs.", path: "/competitivo" },
    { title: "Find an opponent", text: "Open games in stores, clubs, at home or online, searchable by distance, day and skill level.", path: "/partidas" },
    { title: "Army lists and painting guides", text: "Lists imported from the official app and step-by-step painting guides from the community.", path: "/comunidad" },
    { title: "Collection tracker", text: "Track your armies and the painting progress of every miniature.", path: "/" },
  ] as AboutFeature[],
  note: "The site is in Spanish and free to use. It is an independent community project, not affiliated with Games Workshop.",
  faq: [
    ["Is Administratum free?", "Yes. Points, tournaments, lists and guides can be browsed without an account; a free account lets you track your collection and post."],
    ["Where do the points come from?", "From Games Workshop's official Munitorum Field Manual, checked every 4 hours."],
    ["Is there an English version?", "The site is in Spanish, but unit names and points use the official English names, so the points catalog is easy to follow."],
  ] as [string, string][],
};

export const SEO_MATCHES: SeoCopy = {
  title: "Partidas de Warhammer 40K cerca de ti",
  description:
    "Encuentra rivales para jugar a Warhammer 40.000 cerca de ti: partidas abiertas en tiendas, clubes, en casa u online, con fecha, nivel y ejército. Publica la tuya gratis.",
};

export const SEO_COMPETITIVO: SeoCopy = {
  title: "Torneos de Warhammer 40K en España y listas competitivas",
  description:
    "Organiza tu torneo de Warhammer 40K con inscripciones, pagos y emparejamientos suizos, inscríbete en torneos en España, prepara las matrices de tu equipo y descubre las listas del meta.",
};

export const SEO_TORNEOS: SeoCopy = {
  title: "Calendario de torneos de Warhammer 40K en España",
  description:
    "Todos los torneos de Warhammer 40K en España: individuales, por parejas y por equipos, con fechas, plazas, precio y bases. Inscríbete en los que se organizan en Administratum.",
};

export const SEO_ORGANIZAR: SeoCopy = {
  title: "Organiza tu torneo de Warhammer 40K gratis",
  description:
    "Crea y gestiona torneos de Warhammer 40K para tu tienda o club: inscripciones individuales, por parejas o por equipos, validación de pagos, listas, rondas suizas, partidas con puntuación de 11ª edición y clasificación en directo.",
};

export const SEO_COMUNIDAD: SeoCopy = {
  title: "Comunidad de Warhammer 40K: ejércitos pintados y listas",
  description:
    "Fotos de ejércitos pintados, proyectos en curso y listas de ejército de Warhammer 40K compartidas por la comunidad hispanohablante.",
};

export const SEO_GUIAS: SeoCopy = {
  title: "Guías de pintura de miniaturas de Warhammer",
  description:
    "Tutoriales paso a paso para pintar miniaturas de Warhammer 40K: esquemas de color, pinturas usadas en cada fase y fotos del proceso.",
};

export const SEO_NOTICIAS: SeoCopy = {
  title: "Noticias de Warhammer 40K en español",
  description:
    "Últimas noticias de Warhammer 40K en español: reglas, cambios de puntos, lanzamientos, torneos y novedades de la comunidad.",
};

export const SEO_DESCARGAS: SeoCopy = {
  title: "Descargas oficiales de Warhammer 40K: reglas, faction packs y dataslates",
  description:
    "Reglas básicas, faction packs, dataslates y documentos oficiales de Warhammer 40K en PDF, siempre en su última versión.",
};

export function seoListTitle(title: string, faction: string | null, points: number | null): string {
  return `${title}: lista de ${faction ?? "Warhammer 40K"}${points ? ` a ${points} pts` : ""} · Warhammer 40K`;
}

export function seoTournamentTitle(name: string, location: string | null): string {
  return `${name}: torneo de Warhammer 40K${location ? ` en ${location}` : ""}`;
}

/** URL segment for a unit: "Sorcerer In Terminator Armour" → "sorcerer-in-terminator-armour". */
export function unitSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Cheapest base option of a unit ("5 miniaturas, 100 pts"), for titles and summaries. */
export function baseCost(pricing: { costs?: { models: number; points: number; addon?: boolean }[] }[] | null | undefined): { models: number; points: number } | null {
  const c = (pricing ?? []).flatMap((t) => t.costs ?? []).find((x) => !x.addon);
  return c ? { models: c.models, points: c.points } : null;
}

export function seoUnit(unitName: string, factionSlug: string, factionEnglish: string, cost: { models: number; points: number } | null): SeoCopy {
  const faction = factionDisplayName(factionSlug, factionEnglish);
  const short = FACTION_ES[factionSlug] ?? factionEnglish;
  const price = cost ? `${cost.points} pts (${cost.models} ${cost.models === 1 ? "miniatura" : "miniaturas"})` : null;
  return {
    title: `Puntos de ${unitName} (${short}) · Warhammer 40K`,
    description: `${unitName} de ${faction} en Warhammer 40K${price ? `: ${price}` : ""}. Coste oficial actualizado del Munitorum Field Manual, opciones de equipo, a quién puede liderar e historial de cambios de puntos.`,
  };
}

// ---------------------------------------------------------------------------
// HTML helpers
// ---------------------------------------------------------------------------

export const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** One-line meta description, cut at a word near `max`. */
export function summarize(text: string | null | undefined, max = 155): string {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max);
  const space = cut.lastIndexOf(' ');
  return `${(space > 80 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Madrid' });
};

const link = (path: string, text: string) => `<a href="${esc(path)}">${esc(text)}</a>`;

// Minimal TipTap/ProseMirror JSON → HTML for articles, guides and rules.
interface PMNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: PMNode[];
}

export function richText(node: PMNode | null | undefined): string {
  if (!node) return '';
  const inner = () => (node.content ?? []).map(richText).join('');
  switch (node.type) {
    case 'doc':
      return inner();
    case 'paragraph':
      return `<p>${inner()}</p>`;
    case 'heading': {
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 2), 4);
      return `<h${level}>${inner()}</h${level}>`;
    }
    case 'bulletList':
      return `<ul>${inner()}</ul>`;
    case 'orderedList':
      return `<ol>${inner()}</ol>`;
    case 'listItem':
      return `<li>${inner()}</li>`;
    case 'blockquote':
      return `<blockquote>${inner()}</blockquote>`;
    case 'codeBlock':
      return `<pre>${inner()}</pre>`;
    case 'horizontalRule':
      return '<hr>';
    case 'hardBreak':
      return '<br>';
    case 'image':
      return node.attrs?.src
        ? `<img src="${esc(node.attrs.src)}" alt="${esc(node.attrs.alt ?? '')}" loading="lazy">`
        : '';
    case 'text': {
      let out = esc(node.text);
      for (const mark of node.marks ?? []) {
        if (mark.type === 'bold') out = `<strong>${out}</strong>`;
        else if (mark.type === 'italic') out = `<em>${out}</em>`;
        else if (mark.type === 'link' && typeof mark.attrs?.href === 'string' && /^https?:\/\//.test(mark.attrs.href))
          out = `<a href="${esc(mark.attrs.href)}" rel="nofollow noopener">${out}</a>`;
      }
      return out;
    }
    default:
      // Custom blocks (e.g. embedded army lists): keep any text they carry.
      return inner();
  }
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Query = (table: string, query: string) => Promise<Row[]>;

function supabaseQuery(): Query {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  return async (table, query) => {
    if (!url || !key) return [];
    const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`${table}: ${res.status}`);
    return res.json();
  };
}

/** Warhammer 40,000 only: guides from before the 40K-only change may have no game. */
const ONLY_40K = `or=${encodeURIComponent('(game_name.is.null,game_name.ilike.*40*)')}`;

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const eq = (v: string) => `eq.${encodeURIComponent(v)}`;

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

export interface Page {
  status: number;
  title: string;
  description: string;
  path: string;
  image?: string | null;
  type?: 'website' | 'article' | 'profile';
  noindex?: boolean;
  breadcrumbs?: [string, string][];
  jsonLd?: Record<string, unknown>[];
  /** Use `title` as the full <title> (home page), without " · Administratum". */
  exactTitle?: boolean;
  /** Page language (default Spanish). */
  lang?: 'es' | 'en';
  /** Same content in other languages, for hreflang. */
  alternates?: { hreflang: string; path: string }[];
  body: string;
}

const notFound = (path: string): Page => ({
  status: 404,
  title: 'Página no encontrada',
  description: 'Este contenido no existe o ya no está disponible.',
  path,
  noindex: true,
  body: `<h1>Página no encontrada</h1><p>Este contenido no existe o ya no está disponible.</p><p>${link('/', 'Volver al inicio')}</p>`,
});

/** App-only URLs (editors…): the plain SPA shell, kept out of the index. */
const appShell = (path: string): Page => ({ status: 200, title: NAME, description: '', path, noindex: true, body: '' });

// Same wording as etiquetaTramo() in src/lib/mfm.ts (the app's catalog).
const TIER_LABELS: [RegExp, string][] = [
  [/1st to 3rd/i, 'Las 3 primeras copias'],
  [/1st to 2nd/i, 'Las 2 primeras copias'],
  [/3rd\s*\+/i, 'Desde la 3.ª copia'],
  [/2nd\s*\+/i, 'Desde la 2.ª copia'],
  [/4th\s*\+/i, 'Desde la 4.ª copia'],
  [/1st unit/i, 'Solo la 1.ª copia'],
];

function tierLabel(label: unknown): string | null {
  const text = String(label ?? '');
  if (!text || /your unit costs/i.test(text)) return null;
  return TIER_LABELS.find(([re]) => re.test(text))?.[1] ?? text;
}

/** "5 miniaturas: 100 pts · 10 miniaturas: 190 pts", per tier when there are several. */
export function pricingText(pricing: Row[] | null | undefined): string {
  const tiers = (pricing ?? []).map((tier: Row) => {
    const costs = (tier.costs ?? [])
      .filter((c: Row) => !c.addon)
      .map((c: Row) => `${c.models} ${c.models === 1 ? 'miniatura' : 'miniaturas'}: ${c.points} pts`)
      .join(', ');
    const label = (pricing ?? []).length > 1 ? tierLabel(tier.label) : null;
    return label ? `${label}: ${costs}` : costs;
  });
  return tiers.filter(Boolean).join(' · ');
}

function armyListHtml(list: Row | null | undefined): string {
  if (!list?.categories?.length) return '';
  return list.categories
    .map(
      (cat: Row) =>
        `<h3>${esc(cat.name)}</h3><ul>${(cat.units ?? [])
          .map(
            (u: Row) =>
              `<li><strong>${esc(u.name)}</strong> — ${esc(u.points)} pts${
                u.bullets?.length ? `<br><small>${u.bullets.map((b: Row) => esc(b.text)).join(' · ')}</small>` : ''
              }</li>`,
          )
          .join('')}</ul>`,
    )
    .join('');
}

async function catalogIndex(q: Query): Promise<Page> {
  const factions = await q('faction_catalog', `select=faction_slug,faction_name,parent_faction&game_name=${eq(GAME)}&order=faction_name`);
  return {
    status: 200,
    ...SEO_CATALOG,
    path: '/catalogo-puntos',
    breadcrumbs: [['Catálogo de puntos', '/catalogo-puntos']],
    jsonLd: [
      {
        '@type': 'CollectionPage',
        name: SEO_CATALOG.title,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: factions.map((f, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: factionDisplayName(f.faction_slug, f.faction_name),
            url: `${SITE}/catalogo-puntos/${f.faction_slug}`,
          })),
        },
      },
    ],
    body: `<h1>Puntos de Warhammer 40K</h1>
<p>Catálogo oficial de puntos de todas las facciones, actualizado cada día con el Munitorum Field Manual: unidades, tamaños de escuadra, destacamentos y mejoras.</p>
<ul class="grid">${factions.map((f) => `<li>${link(`/catalogo-puntos/${f.faction_slug}`, `Puntos de ${factionDisplayName(f.faction_slug, f.faction_name)}`)}</li>`).join('')}</ul>`,
  };
}

async function catalogFaction(q: Query, slug: string): Promise<Page> {
  const path = `/catalogo-puntos/${slug}`;
  const [factions, units] = await Promise.all([
    q('faction_catalog', `select=faction_name,image,detachments,mfm_version,updated_at&faction_slug=${eq(slug)}&game_name=${eq(GAME)}`),
    q('unit_catalog', `select=name,category,pricing,legends,faction_name,mfm_version,updated_at&faction_slug=${eq(slug)}&game_name=${eq(GAME)}&order=name`),
  ]);
  const faction = factions[0];
  if (!faction && units.length === 0) return notFound(path);
  const name = faction?.faction_name ?? units[0].faction_name;
  const spanish = FACTION_ES[slug] && FACTION_ES[slug] !== name ? FACTION_ES[slug] : null;
  const display = factionDisplayName(slug, name);
  const names = [name, spanish].filter(Boolean) as string[];
  const lists = await q(
    'community_lists',
    `select=id,title,total_points,author_name&or=(${encodeURIComponent(names.map((n) => `faction_name.ilike."*${n.replace(/"/g, '')}*"`).join(','))})&order=created_at.desc&limit=12`,
  ).catch(() => [] as Row[]);
  const version = faction?.mfm_version ?? units[0]?.mfm_version;
  const active = units.filter((u) => !u.legends);
  const detachments: Row[] = faction?.detachments ?? [];
  return {
    status: 200,
    ...seoFaction(slug, name, units.length, detachments.length),
    path,
    image: faction?.image,
    breadcrumbs: [
      ['Catálogo de puntos', '/catalogo-puntos'],
      [display, path],
    ],
    jsonLd: [
      {
        '@type': 'ItemList',
        name: `Puntos de ${display}`,
        numberOfItems: units.length,
        itemListElement: active.slice(0, 100).map((u, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: u.name,
          url: `${SITE}/catalogo-puntos/${slug}/${unitSlug(u.name)}`,
          description: pricingText(u.pricing),
        })),
      },
    ],
    body: `<h1>Puntos de ${esc(display)}</h1>
<p>Puntos oficiales de ${esc(display)} para ${GAME}${version ? ` (${esc(version)})` : ''}, actualizados el ${esc(fmtDate(faction?.updated_at ?? units[0]?.updated_at))}.</p>
<h2>Unidades</h2>
<table><thead><tr><th>Unidad</th><th>Puntos</th></tr></thead><tbody>${units
      .map((u) => `<tr><td>${link(`/catalogo-puntos/${slug}/${unitSlug(u.name)}`, u.name)}${u.legends ? ' <small>(Legends)</small>' : ''}</td><td>${esc(pricingText(u.pricing))}</td></tr>`)
      .join('')}</tbody></table>
${
  detachments.length
    ? `<h2>Destacamentos</h2>${detachments
        .map(
          (d) =>
            `<h3>${esc(d.name)}${d.dp != null ? ` · ${esc(d.dp)} DP` : ''}</h3>${
              d.enhancements?.length
                ? `<ul>${d.enhancements.map((e: Row) => `<li>${esc(e.name)} — ${esc(e.points)} pts</li>`).join('')}</ul>`
                : ''
            }`,
        )
        .join('')}`
    : ''
}
<h2>Listas de ${esc(spanish ?? name)} de la comunidad</h2>
${
  lists.length
    ? `<ul>${lists.map((l) => `<li>${link(`/comunidad/listas/${l.id}`, l.title)} — ${esc(l.total_points)} pts <small>por ${esc(l.author_name)}</small></li>`).join('')}</ul>`
    : `<p>Aún no hay listas de ${esc(spanish ?? name)}.</p>`
}
<p>${link('/catalogo-puntos', 'Ver todas las facciones')} · ${link('/competitivo', 'Ver todas las listas')}</p>`,
  };
}

async function article(q: Query, id: string): Promise<Page> {
  const path = `/articulos/${id}`;
  if (id === 'nuevo') return appShell(path);
  if (!uuid.test(id)) return notFound(path);
  const [a] = await q('articles', `select=id,title,excerpt,content,cover_image,tags,created_at,updated_at&id=${eq(id)}&published=eq.true`);
  if (!a) return notFound(path);
  return {
    status: 200,
    title: a.title,
    description: summarize(a.excerpt || `${a.title} — noticias de ${GAME} en ${NAME}.`),
    path,
    image: a.cover_image,
    type: 'article',
    breadcrumbs: [
      ['Noticias', '/noticias'],
      [a.title, path],
    ],
    jsonLd: [
      {
        '@type': 'Article',
        headline: a.title,
        description: summarize(a.excerpt),
        image: a.cover_image ? [a.cover_image] : [DEFAULT_IMAGE],
        datePublished: a.created_at,
        dateModified: a.updated_at,
        author: { '@type': 'Organization', name: NAME, url: SITE },
        publisher: { '@id': `${SITE}/#organization` },
        mainEntityOfPage: `${SITE}${path}`,
        keywords: (a.tags ?? []).join(', ') || undefined,
      },
    ],
    body: `<article><h1>${esc(a.title)}</h1><p><time datetime="${esc(a.created_at)}">${esc(fmtDate(a.created_at))}</time></p>
${a.excerpt ? `<p class="lead">${esc(a.excerpt)}</p>` : ''}
${a.cover_image ? `<img src="${esc(a.cover_image)}" alt="${esc(a.title)}">` : ''}
${richText(a.content)}</article>`,
  };
}

async function newsIndex(q: Query): Promise<Page> {
  const articles = await q('articles', 'select=id,title,excerpt,cover_image,tags,created_at&published=eq.true&order=created_at.desc&limit=100');
  return {
    status: 200,
    ...SEO_NOTICIAS,
    path: '/noticias',
    breadcrumbs: [['Noticias', '/noticias']],
    jsonLd: articles.length
      ? [
          {
            '@type': 'ItemList',
            itemListElement: articles.slice(0, 30).map((a, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              url: `${SITE}/articulos/${a.id}`,
              name: a.title,
            })),
          },
        ]
      : undefined,
    body: `<h1>Noticias</h1><p>Novedades de ${GAME} y de ${NAME}: reglas, puntos, lanzamientos, torneos y comunidad.</p>
${
  articles.length
    ? `<ul>${articles
        .map(
          (a) =>
            `<li>${link(`/articulos/${a.id}`, a.title)} <small><time datetime="${esc(a.created_at)}">${esc(fmtDate(a.created_at))}</time></small>${
              a.excerpt ? `<br><small>${esc(summarize(a.excerpt, 160))}</small>` : ''
            }</li>`,
        )
        .join('')}</ul>`
    : '<p>Aún no hay noticias.</p>'
}`,
  };
}

async function guidesIndex(q: Query): Promise<Page> {
  const guides = await q('painting_guides', `select=id,title,summary,author_name,army_name&published=eq.true&${ONLY_40K}&order=like_count.desc,created_at.desc&limit=60`);
  return {
    status: 200,
    ...SEO_GUIAS,
    path: '/guias',
    breadcrumbs: [['Guías de pintura', '/guias']],
    body: `<h1>Guías de pintura</h1><p>Tutoriales paso a paso de la comunidad, con las pinturas usadas en cada fase.</p>
<ul>${guides
      .map(
        (g) =>
          `<li>${link(`/guias/${g.id}`, g.title)}${g.army_name ? ` · ${esc(g.army_name)}` : ''} — <small>por ${esc(g.author_name)}</small>${
            g.summary ? `<br><small>${esc(summarize(g.summary, 140))}</small>` : ''
          }</li>`,
      )
      .join('')}</ul>`,
  };
}

async function guide(q: Query, id: string): Promise<Page> {
  const path = `/guias/${id}`;
  if (id === 'nueva') return appShell(path);
  if (!uuid.test(id)) return notFound(path);
  const [g] = await q(
    'painting_guides',
    `select=id,title,summary,content,cover_image,author_name,army_name,game_name,paints,rating_sum,rating_count,created_at,updated_at&id=${eq(id)}&published=eq.true`,
  );
  if (!g) return notFound(path);
  const paints: Row[] = Array.isArray(g.paints) ? g.paints : [];
  return {
    status: 200,
    title: `${g.title} · Guía de pintura`,
    description: summarize(g.summary || `Guía de pintura de ${g.author_name}${g.army_name ? ` para ${g.army_name}` : ''}.`),
    path,
    image: g.cover_image,
    type: 'article',
    breadcrumbs: [
      ['Guías de pintura', '/guias'],
      [g.title, path],
    ],
    jsonLd: [
      {
        '@type': 'Article',
        headline: g.title,
        description: summarize(g.summary),
        image: g.cover_image ? [g.cover_image] : [DEFAULT_IMAGE],
        datePublished: g.created_at,
        dateModified: g.updated_at,
        author: { '@type': 'Person', name: g.author_name || NAME },
        publisher: { '@id': `${SITE}/#organization` },
        mainEntityOfPage: `${SITE}${path}`,
      },
    ],
    body: `<article><h1>${esc(g.title)}</h1><p><small>Por ${esc(g.author_name)}${g.army_name ? ` · ${esc(g.army_name)}` : ''} · ${esc(fmtDate(g.created_at))}</small></p>
${g.summary ? `<p class="lead">${esc(g.summary)}</p>` : ''}
${g.cover_image ? `<img src="${esc(g.cover_image)}" alt="${esc(g.title)}">` : ''}
${paints.length ? `<h2>Pinturas usadas</h2><ul>${paints.map((p) => `<li>${esc(p.name ?? p.paintName ?? '')}${p.brand ? ` (${esc(p.brand)})` : ''}</li>`).join('')}</ul>` : ''}
${richText(g.content)}</article>`,
  };
}

async function competitivo(q: Query): Promise<Page> {
  const [tournaments, featured, lists] = await Promise.all([
    q('tournaments', 'select=id,name,location,start_date,status&published=eq.true&order=start_date.desc.nullslast&limit=40'),
    q('featured_lists', 'select=id,title,faction_name,total_points&published=eq.true&order=created_at.desc&limit=30'),
    q('community_lists', 'select=id,title,faction_name,total_points&order=created_at.desc&limit=30'),
  ]);
  const listItems: Row[] = [...featured.map((l) => ({ ...l, href: `/competitivo/listas/${l.id}` })), ...lists.map((l) => ({ ...l, href: `/comunidad/listas/${l.id}` }))];
  return {
    status: 200,
    ...SEO_COMPETITIVO,
    path: '/competitivo',
    breadcrumbs: [['Competitivo', '/competitivo']],
    body: `<h1>Competitivo</h1><p>Organiza tu torneo de Warhammer 40K, inscríbete con tu equipo, prepara las matrices y lleva cada partida ronda a ronda.</p>
<ul><li>${link('/competitivo/organizar', 'Organizar un torneo')}: inscripciones, pagos, listas, rondas suizas y resultados en directo.</li>
<li>${link('/competitivo/torneos', 'Calendario de torneos de Warhammer 40K en España')}</li>
<li>${link('/competitivo/matrices', 'Matrices de emparejamientos por equipos (WTC)')}</li></ul>
<h2>Próximos torneos</h2><ul>${tournaments
      .filter((t) => t.status !== 'finished')
      .slice(0, 12)
      .map((t) => `<li>${link(`/competitivo/torneos/${t.id}`, t.name)}${t.start_date ? ` — ${esc(fmtDate(t.start_date))}` : ''}${t.location ? ` · ${esc(t.location)}` : ''}</li>`)
      .join('')}</ul>
<h2>Listas</h2><ul>${listItems
      .map((l) => `<li>${link(l.href, l.title)} — ${esc(l.faction_name ?? '')}${l.total_points ? ` · ${esc(l.total_points)} pts` : ''}</li>`)
      .join('')}</ul>`,
  };
}

/** "85", "20 €", "12,50€" → number; "Gratis" → 0; anything else → null. */
export function parseEntryFee(fee: string | null | undefined): number | null {
  const t = String(fee ?? '').trim().toLowerCase();
  if (!t) return null;
  if (/^(gratis|gratuit[oa]|libre|free)\b/.test(t)) return 0;
  const m = t.match(/^(?:€\s*)?(\d+(?:[.,]\d{1,2})?)\s*(?:€|eur|euros?)?$/);
  return m ? Number(m[1].replace(',', '.')) : null;
}

const httpUrl = (v: unknown): string | null => {
  const t = String(v ?? '').trim();
  return /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(t) ? t : null;
};

/** schema.org Event for a tournament page (Google event rich results). */
export function tournamentJsonLd(t: Row, url: string): Row {
  const signUp = httpUrl(t.external_link);
  const price = parseEntryFee(t.entry_fee);
  const full = t.max_players != null && Number(t.attendee_count ?? 0) >= Number(t.max_players);
  // Only when known (admin field "Organiza"): Google penalises inaccurate data.
  const organizer = t.organizer
    ? { '@type': 'Organization', name: t.organizer, ...(signUp ? { url: signUp } : {}) }
    : undefined;
  return {
    '@type': 'Event',
    name: t.name,
    description: summarize(t.description, 300) || `Torneo de ${t.game_name || GAME}${t.location ? ` en ${t.location}` : ''}.`,
    startDate: t.start_date,
    endDate: t.end_date || t.start_date,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: t.location
      ? { '@type': 'Place', name: t.location, address: { '@type': 'PostalAddress', addressLocality: t.location, addressCountry: 'ES' } }
      : undefined,
    image: t.cover_image ? [t.cover_image] : [DEFAULT_IMAGE],
    url,
    organizer,
    // A tournament has no artists on stage: the performers are the players.
    performer: { '@type': 'PerformingGroup', name: `Jugadores del ${t.name}` },
    offers: {
      '@type': 'Offer',
      url: signUp ?? url,
      ...(price !== null ? { price, priceCurrency: 'EUR' } : {}),
      availability:
        t.registration_closed || full || t.status === 'finished'
          ? 'https://schema.org/SoldOut'
          : 'https://schema.org/InStock',
      ...(t.created_at ? { validFrom: t.created_at } : {}),
    },
  };
}

async function tournament(q: Query, id: string): Promise<Page> {
  const path = `/competitivo/torneos/${id}`;
  if (!uuid.test(id)) return notFound(path);
  const [t] = await q(
    'tournaments',
    `select=id,name,description,rules,cover_image,location,start_date,end_date,status,points_limit,max_players,entry_fee,attendee_count,external_link,game_name,organizer,registration_closed,created_at&id=${eq(id)}&published=eq.true`,
  );
  if (!t) return notFound(path);
  const facts = [
    t.start_date && `Fecha: ${fmtDate(t.start_date)}${t.end_date && t.end_date !== t.start_date ? ` – ${fmtDate(t.end_date)}` : ''}`,
    t.location && `Lugar: ${t.location}`,
    t.points_limit && `Puntos: ${t.points_limit}`,
    t.max_players && `Plazas: ${t.attendee_count ?? 0} de ${t.max_players}`,
    (t.entry_fee || t.registration_closed) &&
      `Inscripción: ${[t.entry_fee && (/^\d+([.,]\d+)?$/.test(String(t.entry_fee).trim()) ? `${t.entry_fee} €` : t.entry_fee), t.registration_closed && 'cerrada'].filter(Boolean).join(' · ')}`,
    t.organizer && `Organiza: ${t.organizer}`,
  ].filter(Boolean) as string[];
  return {
    status: 200,
    title: seoTournamentTitle(t.name, t.location),
    description: summarize(t.description || `${t.name}: torneo de ${t.game_name || GAME}${t.location ? ` en ${t.location}` : ''}${t.start_date ? ` el ${fmtDate(t.start_date)}` : ''}.`),
    path,
    image: t.cover_image,
    breadcrumbs: [
      ['Competitivo', '/competitivo'],
      [t.name, path],
    ],
    jsonLd: t.start_date ? [tournamentJsonLd(t, `${SITE}${path}`)] : [],
    body: `<article><h1>${esc(t.name)}</h1>
${facts.length ? `<ul>${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
${t.cover_image ? `<img src="${esc(t.cover_image)}" alt="${esc(t.name)}">` : ''}
${t.description ? `<p>${esc(t.description)}</p>` : ''}
${t.rules ? `<h2>Bases del torneo</h2>${richText(t.rules)}` : ''}
<p>${link('/competitivo', 'Más torneos')}</p></article>`,
  };
}

async function armyList(q: Query, id: string, kind: 'featured' | 'community'): Promise<Page> {
  const path = kind === 'featured' ? `/competitivo/listas/${id}` : `/comunidad/listas/${id}`;
  if (!uuid.test(id)) return notFound(path);
  const [l] =
    kind === 'featured'
      ? await q('featured_lists', `select=id,title,faction_name,total_points,author_name,description,cover_image,list_data,result,tournament_name,created_at,updated_at&id=${eq(id)}&published=eq.true`)
      : await q('community_lists', `select=id,title,faction_name,total_points,author_name,description,detachment_name,list_data,result,tournament_name,created_at,updated_at&id=${eq(id)}`);
  if (!l) return notFound(path);
  const detachment = l.detachment_name ?? l.list_data?.detachmentName;
  const parent: [string, string] = kind === 'featured' ? ['Competitivo', '/competitivo'] : ['Comunidad', '/comunidad'];
  return {
    status: 200,
    title: seoListTitle(l.title, l.faction_name, l.total_points),
    description: summarize(
      l.description || `Lista de ${l.faction_name}${detachment ? ` (${detachment})` : ''} a ${l.total_points} puntos, por ${l.author_name}.`,
    ),
    path,
    image: l.cover_image,
    type: 'article',
    breadcrumbs: [parent, [l.title, path]],
    jsonLd: [
      {
        '@type': 'Article',
        headline: `${l.title} — ${l.faction_name ?? ''} ${l.total_points ?? ''} pts`.trim(),
        description: summarize(l.description),
        datePublished: l.created_at,
        dateModified: l.updated_at,
        author: { '@type': 'Person', name: l.author_name || NAME },
        publisher: { '@id': `${SITE}/#organization` },
        image: l.cover_image ? [l.cover_image] : [DEFAULT_IMAGE],
        mainEntityOfPage: `${SITE}${path}`,
      },
    ],
    body: `<article><h1>${esc(l.title)}</h1>
<p><strong>${esc(l.faction_name ?? '')}</strong>${detachment ? ` · ${esc(detachment)}` : ''}${l.total_points ? ` · ${esc(l.total_points)} pts` : ''} · por ${esc(l.author_name)}</p>
${l.tournament_name ? `<p>Torneo: ${esc(l.tournament_name)}${l.result ? ` · Resultado: ${esc(l.result)}` : ''}</p>` : ''}
<h2>Lista</h2>${armyListHtml(l.list_data)}
${l.description ? `<h2>Cómo se juega</h2><p>${esc(l.description)}</p>` : ''}</article>`,
  };
}

async function comunidad(q: Query): Promise<Page> {
  const [photos, lists] = await Promise.all([
    q('shared_photos', 'select=id,title,caption,author_name,army_name,image&order=created_at.desc&limit=40'),
    q('community_lists', 'select=id,title,faction_name,total_points,author_name&order=created_at.desc&limit=40'),
  ]);
  return {
    status: 200,
    ...SEO_COMUNIDAD,
    path: '/comunidad',
    image: photos[0]?.image,
    breadcrumbs: [['Comunidad', '/comunidad']],
    body: `<h1>Comunidad</h1><p>Colecciones, proyectos y listas compartidos por otros coleccionistas.</p>
<h2>Fotos recientes</h2><ul class="grid">${photos
      .map(
        (p) =>
          `<li><a href="/comunidad?foto=${esc(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.title || p.caption || 'Miniaturas pintadas')}" loading="lazy" width="240"><br>${esc(p.title || p.army_name || 'Foto')}</a> <small>por ${esc(p.author_name)}</small></li>`,
      )
      .join('')}</ul>
<h2>Listas de la comunidad</h2><ul>${lists
      .map((l) => `<li>${link(`/comunidad/listas/${l.id}`, l.title)} — ${esc(l.faction_name)} · ${esc(l.total_points)} pts <small>por ${esc(l.author_name)}</small></li>`)
      .join('')}</ul>`,
  };
}

async function profile(q: Query, id: string): Promise<Page> {
  const path = `/perfil/${id}`;
  if (!uuid.test(id)) return notFound(path);
  const [[p], guides, lists] = await Promise.all([
    q('profiles', `select=id,display_name,bio,avatar_url,location,favorite_faction&id=${eq(id)}`),
    q('painting_guides', `select=id,title&user_id=${eq(id)}&published=eq.true&order=created_at.desc&limit=30`),
    q('community_lists', `select=id,title,faction_name,total_points&user_id=${eq(id)}&order=created_at.desc&limit=30`),
  ]);
  if (!p) return notFound(path);
  const name = p.display_name || 'Usuario';
  // Profiles with nothing public yet are thin pages: reachable, not indexed.
  const thin = !p.bio && guides.length === 0 && lists.length === 0;
  return {
    status: 200,
    title: name,
    description: summarize(p.bio || `Colección, fotos, guías y listas de ${name} en ${NAME}.`),
    path,
    image: p.avatar_url,
    type: 'profile',
    noindex: thin,
    breadcrumbs: [
      ['Comunidad', '/comunidad'],
      [name, path],
    ],
    jsonLd: [
      {
        '@type': 'ProfilePage',
        mainEntity: {
          '@type': 'Person',
          name,
          description: p.bio || undefined,
          image: p.avatar_url || undefined,
          homeLocation: p.location || undefined,
        },
      },
    ],
    body: `<h1>${esc(name)}</h1>
<p>${[p.location, p.favorite_faction].filter(Boolean).map(esc).join(' · ')}</p>
${p.bio ? `<p>${esc(p.bio)}</p>` : ''}
${guides.length ? `<h2>Guías</h2><ul>${guides.map((g) => `<li>${link(`/guias/${g.id}`, g.title)}</li>`).join('')}</ul>` : ''}
${lists.length ? `<h2>Listas</h2><ul>${lists.map((l) => `<li>${link(`/comunidad/listas/${l.id}`, l.title)} — ${esc(l.faction_name)} · ${esc(l.total_points)} pts</li>`).join('')}</ul>` : ''}`,
  };
}

async function descargas(q: Query): Promise<Page> {
  const rows = await q('downloads_catalog', `select=title,category,file_url,file_size,source_updated_at&game_name=${eq(GAME)}&order=category,title`);
  const byCategory = new Map<string, Row[]>();
  for (const r of rows) byCategory.set(r.category, [...(byCategory.get(r.category) ?? []), r]);
  return {
    status: 200,
    ...SEO_DESCARGAS,
    path: '/descargas',
    breadcrumbs: [['Descargas', '/descargas']],
    body: `<h1>Descargas oficiales de ${GAME}</h1><p>Documentos oficiales en PDF, actualizados automáticamente cuando se publica una nueva versión.</p>
${[...byCategory]
  .map(
    ([cat, items]) =>
      `<h2>${esc(cat)}</h2><ul>${items
        .map(
          (d) =>
            `<li><a href="${esc(d.file_url)}" rel="nofollow noopener">${esc(d.title)}</a>${d.file_size ? ` <small>(${esc(d.file_size)})</small>` : ''}${
              d.source_updated_at ? ` <small>· ${esc(fmtDate(d.source_updated_at))}</small>` : ''
            }</li>`,
        )
        .join('')}</ul>`,
  )
  .join('')}`,
  };
}


const CATEGORY_ES: Record<string, string> = { character: 'un personaje', squad: 'una escuadra', vehicle: 'un vehículo' };
const sameName = (a: unknown, b: unknown) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();

async function catalogUnit(q: Query, slug: string, unitSegment: string): Promise<Page> {
  const path = `/catalogo-puntos/${slug}/${unitSegment}`;
  const [factions, units] = await Promise.all([
    q('faction_catalog', `select=faction_name,image,mfm_version&faction_slug=${eq(slug)}&game_name=${eq(GAME)}`),
    q('unit_catalog', `select=name,category,group_title,pricing,wargear,leader_to,support_to,legends,faction_name,mfm_version,updated_at&faction_slug=${eq(slug)}&game_name=${eq(GAME)}&order=name`),
  ]);
  const unit = units.find((u) => unitSlug(u.name) === unitSegment);
  if (!unit) return notFound(path);
  const factionName = factions[0]?.faction_name ?? unit.faction_name;
  const display = factionDisplayName(slug, factionName);
  const currentVersion = factions[0]?.mfm_version ?? null;
  const retired = currentVersion && unit.mfm_version && unit.mfm_version !== currentVersion;
  const history = await q(
    'catalog_updates',
    `select=description,occurred_at,points_delta&type=eq.points&points_delta=not.is.null&title=${eq(`${unit.name} - ${factionName}`)}&order=occurred_at.desc&limit=20`,
  ).catch(() => [] as Row[]);
  const unitHref = (name: string) => {
    const target = units.find((u) => sameName(u.name, name));
    return target ? link(`/catalogo-puntos/${slug}/${unitSlug(target.name)}`, target.name) : esc(name);
  };
  const leadsTo: string[] = unit.leader_to ?? [];
  const ledBy = units.filter((u) => (u.leader_to ?? []).some((n: string) => sameName(n, unit.name)));
  const others = units.filter((u) => u.name !== unit.name && !u.legends).sort((a, b) => Number(b.category === unit.category) - Number(a.category === unit.category));
  const tiers: Row[] = unit.pricing ?? [];
  const cost = baseCost(unit.pricing);
  const seo = seoUnit(unit.name, slug, factionName, cost);
  return {
    status: 200,
    ...seo,
    path,
    image: factions[0]?.image,
    breadcrumbs: [
      ['Catálogo de puntos', '/catalogo-puntos'],
      [display, `/catalogo-puntos/${slug}`],
      [unit.name, path],
    ],
    body: `<h1>Puntos de ${esc(unit.name)}</h1>
<p class="lead">${esc(unit.name)} es ${CATEGORY_ES[unit.category] ?? 'una unidad'} de ${link(`/catalogo-puntos/${slug}`, display)} en ${GAME}${unit.legends ? ' (Legends)' : ''}. ${
      cost ? `Cuesta ${esc(cost.points)} puntos por ${esc(cost.models)} ${cost.models === 1 ? 'miniatura' : 'miniaturas'}` : 'Coste'
    } según el Munitorum Field Manual${unit.mfm_version ? ` ${esc(unit.mfm_version)}` : ''}, actualizado el ${esc(fmtDate(unit.updated_at))}.</p>
${retired ? `<p><strong>Esta unidad ya no aparece en el Munitorum Field Manual ${esc(currentVersion)}.</strong> Se muestran los últimos puntos publicados (${esc(unit.mfm_version)}).</p>` : ''}
<h2>Coste en puntos</h2>
<table><thead><tr><th>Copias</th><th>Tamaño</th><th>Puntos</th></tr></thead><tbody>${tiers
      .flatMap((t) =>
        (t.costs ?? []).map(
          (c: Row) =>
            `<tr><td>${esc(tierLabel(t.label) ?? 'Todas')}</td><td>${c.addon ? `+ ${esc(c.desc ?? `${c.models} miniaturas`)}` : `${esc(c.models)} ${c.models === 1 ? 'miniatura' : 'miniaturas'}${c.desc ? ` (${esc(c.desc)})` : ''}`}</td><td>${esc(c.points)} pts</td></tr>`,
        ),
      )
      .join('')}</tbody></table>
${unit.wargear?.length ? `<h2>Equipo con coste adicional</h2><ul>${unit.wargear.map((w: Row) => `<li>${esc(w.item)}: +${esc(w.points)} pts</li>`).join('')}</ul>` : ''}
${leadsTo.length ? `<h2>Puede liderar a</h2><ul>${leadsTo.map((n) => `<li>${unitHref(n)}</li>`).join('')}</ul>` : ''}
${ledBy.length ? `<h2>Personajes que pueden liderar esta unidad</h2><ul>${ledBy.map((u) => `<li>${unitHref(u.name)} — ${esc(pricingText(u.pricing))}</li>`).join('')}</ul>` : ''}
${unit.support_to?.length ? `<h2>Puede apoyar a</h2><ul>${unit.support_to.map((n: string) => `<li>${unitHref(n)}</li>`).join('')}</ul>` : ''}
<h2>Historial de cambios de puntos</h2>
${history.length ? `<ul>${history.map((h) => `<li>${esc(fmtDate(h.occurred_at))}: ${esc(h.description)}</li>`).join('')}</ul>` : `<p>Sin cambios de puntos registrados desde que seguimos el Munitorum Field Manual.</p>`}
<h2>Más unidades de ${esc(display)}</h2>
<ul class="grid">${others.slice(0, 40).map((u) => `<li>${link(`/catalogo-puntos/${slug}/${unitSlug(u.name)}`, u.name)}</li>`).join('')}</ul>
<p>${link(`/catalogo-puntos/${slug}`, `Todos los puntos de ${display}`)}</p>`,
  };
}

export const SEO_HOME_TITLE = 'Administratum · Warhammer 40K en español: puntos, listas, torneos y comunidad';
export const SEO_HOME_DESCRIPTION =
  'Puntos de Warhammer 40K actualizados cada día, listas de ejército, torneos en España, guías de pintura y tu colección de miniaturas en un solo lugar. Gratis y en español.';

const HOME_FAQ: [string, string][] = [
  ['¿Qué es Administratum?', 'Una comunidad gratuita y en español para jugadores de Warhammer 40.000: puntos oficiales actualizados, listas de ejército, torneos en España, guías de pintura y un gestor para tu colección de miniaturas.'],
  ['¿Cada cuánto se actualizan los puntos de Warhammer 40K?', 'Revisamos el Munitorum Field Manual oficial varias veces al día. Cuando Games Workshop publica un cambio de puntos, aparece en Administratum en pocas horas junto con lo que ha subido y bajado.'],
  ['¿Dónde encuentro torneos de Warhammer 40K en España?', 'En la sección Competitivo: torneos con fechas, lugar, plazas, precio de inscripción y bases completas. Puedes apuntarte y ver quién más va.'],
  ['¿Puedo compartir mis listas de ejército?', 'Sí. Pega la lista exportada de la app oficial y se publica con todas sus unidades y puntos para que la comunidad la comente.'],
  ['¿Cuánto cuesta?', 'Nada. Administratum es gratis. Es un proyecto independiente, sin afiliación con Games Workshop.'],
];

/** Unit name and faction slug out of a "Name - Faction" points update. */
function updateTarget(u: Row): { name: string; slug: string } | null {
  const slug = u.faction_slug ?? String(u.link ?? '').match(/^\/catalogo-puntos\/([a-z0-9-]+)/)?.[1];
  const i = String(u.title ?? '').lastIndexOf(' - ');
  const name = u.unit_name ?? (i > 0 ? u.title.slice(0, i) : null);
  return slug && name ? { name, slug } : null;
}

async function home(q: Query): Promise<Page> {
  const today = new Date().toISOString().slice(0, 10);
  const [factions, updates, tournaments, lists, guides, articles] = await Promise.all([
    q('faction_catalog', `select=faction_slug,faction_name&game_name=${eq(GAME)}&order=faction_name`),
    q('catalog_updates', `select=title,description,link,occurred_at&type=eq.points&points_delta=not.is.null&order=occurred_at.desc&limit=12`).catch(() => [] as Row[]),
    q('tournaments', `select=id,name,location,start_date&published=eq.true&start_date=gte.${today}&order=start_date.asc&limit=8`).catch(() => [] as Row[]),
    q('community_lists', 'select=id,title,faction_name,total_points&order=created_at.desc&limit=8').catch(() => [] as Row[]),
    q('painting_guides', `select=id,title&published=eq.true&${ONLY_40K}&order=created_at.desc&limit=6`).catch(() => [] as Row[]),
    q('articles', 'select=id,title&published=eq.true&order=created_at.desc&limit=5').catch(() => [] as Row[]),
  ]);
  const section = (title: string, items: string[], more?: [string, string]) =>
    items.length ? `<h2>${esc(title)}</h2><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>${more ? `<p>${link(more[1], more[0])}</p>` : ''}` : '';
  return {
    status: 200,
    title: SEO_HOME_TITLE,
    exactTitle: true,
    description: SEO_HOME_DESCRIPTION,
    path: '/',
    jsonLd: [
      {
        '@type': 'WebApplication',
        name: NAME,
        url: `${SITE}/`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Web, macOS, Windows',
        inLanguage: 'es',
        description: 'Comunidad y gestor de colecciones de Warhammer 40.000 en español: puntos oficiales, listas de ejército, torneos en España y guías de pintura.',
        image: DEFAULT_IMAGE,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
      {
        '@type': 'FAQPage',
        mainEntity: HOME_FAQ.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })),
      },
    ],
    body: `<h1>Warhammer 40K en español</h1>
<p class="lead">Administratum es la comunidad de Warhammer 40.000 en español: puntos oficiales actualizados cada día, listas de ejército, torneos en España, guías de pintura y un gestor para tu colección de miniaturas. Gratis.</p>
<h2>Puntos de Warhammer 40K por facción</h2>
<ul class="grid">${factions.map((f) => `<li>${link(`/catalogo-puntos/${f.faction_slug}`, `Puntos de ${factionDisplayName(f.faction_slug, f.faction_name)}`)}</li>`).join('')}</ul>
${section(
  'Últimos cambios de puntos',
  updates.map((u) => {
    const t = updateTarget(u);
    return `${t ? link(`/catalogo-puntos/${t.slug}/${unitSlug(t.name)}`, u.title) : esc(u.title)}: ${esc(u.description)} <small>(${esc(fmtDate(u.occurred_at))})</small>`;
  }),
  ['Ver todos los cambios de puntos', '/cambios-puntos'],
)}
${section(
  'Próximos torneos de Warhammer 40K en España',
  tournaments.map((t) => `${link(`/competitivo/torneos/${t.id}`, t.name)}${t.start_date ? ` — ${esc(fmtDate(t.start_date))}` : ''}${t.location ? ` · ${esc(t.location)}` : ''}`),
  ['Todos los torneos', '/competitivo'],
)}
${section(
  'Listas de ejército de la comunidad',
  lists.map((l) => `${link(`/comunidad/listas/${l.id}`, l.title)} — ${esc(l.faction_name ?? '')}${l.total_points ? ` · ${esc(l.total_points)} pts` : ''}`),
  ['Más listas', '/comunidad'],
)}
${section('Guías de pintura', guides.map((g) => link(`/guias/${g.id}`, g.title)), ['Todas las guías', '/guias'])}
${section('Noticias', articles.map((a) => link(`/articulos/${a.id}`, a.title)), ['Todas las noticias', '/noticias'])}
<h2>Preguntas frecuentes</h2>
${HOME_FAQ.map(([question, answer]) => `<h3>${esc(question)}</h3><p>${esc(answer)}</p>`).join('\n')}`,
  };
}

async function pointsChanges(q: Query): Promise<Page> {
  const rows = await q(
    'catalog_updates',
    'select=title,description,link,unit_name,faction_slug,points_before,points_after,points_delta,occurred_at&type=eq.points&points_delta=not.is.null&order=occurred_at.desc&limit=1500',
  ).catch(() => [] as Row[]);
  const latestDay = rows[0]?.occurred_at ? String(rows[0].occurred_at).slice(0, 10) : null;
  const latest = rows.filter((r) => String(r.occurred_at).slice(0, 10) === latestDay);
  const byFaction = new Map<string, Row[]>();
  for (const r of latest) {
    const t = updateTarget(r);
    const key = t?.slug ?? 'otras';
    byFaction.set(key, [...(byFaction.get(key) ?? []), r]);
  }
  const ups = latest.filter((r) => r.points_delta > 0).length;
  const sections = [...byFaction.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([slug, list]) => {
      const faction = String(list[0]!.title).split(' - ').pop() ?? '';
      const items = [...list]
        .sort((a, b) => Math.abs(b.points_delta) - Math.abs(a.points_delta))
        .map((r) => {
          const t = updateTarget(r);
          const unit = r.unit_name ?? t?.name ?? r.title;
          const sign = r.points_delta > 0 ? '▲ +' : '▼ ';
          return `<tr><td>${t ? link(`/catalogo-puntos/${t.slug}/${unitSlug(unit)}`, unit) : esc(unit)}</td><td>${esc(r.points_before)} → ${esc(r.points_after)} pts</td><td>${sign}${esc(r.points_delta)}</td></tr>`;
        })
        .join('');
      return `<h2>${slug === 'otras' ? esc(faction) : link(`/catalogo-puntos/${slug}`, factionDisplayName(slug, faction))}</h2>
<table><thead><tr><th>Unidad</th><th>Puntos</th><th>Cambio</th></tr></thead><tbody>${items}</tbody></table>`;
    })
    .join('\n');
  return {
    status: 200,
    ...SEO_POINTS_CHANGES,
    path: '/cambios-puntos',
    breadcrumbs: [
      ['Catálogo de puntos', '/catalogo-puntos'],
      ['Cambios de puntos', '/cambios-puntos'],
    ],
    body: `<h1>Cambios de puntos de Warhammer 40K</h1>
<p class="lead">${
      latestDay
        ? `Última actualización del Munitorum Field Manual detectada el ${esc(fmtDate(latestDay))}: ${latest.length} unidades cambian de puntos, ${ups} suben y ${latest.length - ups} bajan.`
        : 'Aquí aparecerán los cambios de puntos en cuanto se publique la próxima actualización del Munitorum Field Manual.'
    }</p>
${sections}
<p>${link('/catalogo-puntos', 'Ver el catálogo completo de puntos')}</p>`,
  };
}

const ABOUT_ALTERNATES = [
  { hreflang: 'es', path: '/sobre' },
  { hreflang: 'en', path: '/en' },
  { hreflang: 'x-default', path: '/sobre' },
];

const ORGANIZATION_LD = {
  '@type': 'Organization',
  '@id': `${SITE}/#organization`,
  name: NAME,
  url: `${SITE}/`,
  logo: `${SITE}/icon-512.png`,
  email: 'hola@administratum.site',
  description: ABOUT_ES.description,
  areaServed: { '@type': 'Country', name: 'España' },
  knowsAbout: ['Warhammer 40.000', 'Munitorum Field Manual', 'Wargames', 'Pintura de miniaturas', 'Torneos de Warhammer 40K'],
  foundingDate: '2026',
};

const faqLd = (faq: [string, string][], lang: string) => ({
  '@type': 'FAQPage',
  inLanguage: lang,
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

function about(): Page {
  const c = ABOUT_ES;
  return {
    status: 200,
    title: c.title,
    description: c.description,
    path: '/sobre',
    alternates: ABOUT_ALTERNATES,
    breadcrumbs: [['Qué es Administratum', '/sobre']],
    jsonLd: [{ '@type': 'AboutPage', name: c.title, url: `${SITE}/sobre`, inLanguage: 'es', about: { '@id': `${SITE}/#organization` } }, ORGANIZATION_LD, faqLd(c.faq, 'es')],
    body: `<h1>Qué es Administratum</h1>
<p class="lead">${esc(c.lead)}</p>
<h2>Qué puedes hacer</h2>
<ul>${c.features.map((f) => `<li><strong>${link(f.path, f.title)}</strong>: ${esc(f.text)}</li>`).join('')}</ul>
<h2>Para quién es</h2><p>${esc(c.audience)}</p>
<h2>Cómo se mantienen los puntos al día</h2><p>${esc(c.howPoints)}</p>
<h2>Preguntas frecuentes</h2>
${c.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
<p>Contacto: <a href="mailto:hola@administratum.site">hola@administratum.site</a> · ${link('/en', 'English summary')}</p>`,
  };
}

function aboutEn(): Page {
  const c = ABOUT_EN;
  return {
    status: 200,
    title: c.title,
    description: c.description,
    path: '/en',
    lang: 'en',
    alternates: ABOUT_ALTERNATES,
    jsonLd: [{ '@type': 'WebPage', name: c.title, url: `${SITE}/en`, inLanguage: 'en', about: { '@id': `${SITE}/#organization` } }, faqLd(c.faq, 'en')],
    body: `<h1>Administratum: Warhammer 40K points, lists and tournaments in Spanish</h1>
<p class="lead">${esc(c.lead)}</p>
<h2>What you can do</h2>
<ul>${c.features.map((f) => `<li><strong>${link(f.path, f.title)}</strong>: ${esc(f.text)}</li>`).join('')}</ul>
<p>${esc(c.note)}</p>
<h2>FAQ</h2>
${c.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
<p>Contact: <a href="mailto:hola@administratum.site">hola@administratum.site</a> · ${link('/sobre', 'Versión en español')}</p>`,
  };
}

const PLAY_FIELDS =
  'id,name,description,rules,cover_image,organizer_name,format,team_size,pairing_system,points_limit,rounds,max_entries,location_type,venue_name,address,city,online_platform,entry_fee,starts_on,ends_on,start_time,registration_deadline,status';
const PLAY_FORMAT: Record<string, string> = { singles: 'Individual', doubles: 'Parejas', teams: 'Equipos' };
const playFormat = (t: Row) =>
  `${t.pairing_system === 'league' ? 'Liga · ' : ''}${t.format === 'teams' ? `Equipos de ${t.team_size}` : PLAY_FORMAT[t.format] ?? 'Torneo'}`;
const playWhere = (t: Row) => (t.location_type === 'online' ? `Online${t.online_platform ? ` (${t.online_platform})` : ''}` : [t.venue_name, t.city].filter(Boolean).join(', '));

async function torneosCalendar(q: Query): Promise<Page> {
  const today = new Date().toISOString().slice(0, 10);
  const [listed, hosted] = await Promise.all([
    q('tournaments', 'select=id,name,location,start_date,status&published=eq.true&order=start_date.desc.nullslast&limit=60').catch(() => [] as Row[]),
    q('play_tournaments', `select=${PLAY_FIELDS}&status=neq.draft&order=starts_on.asc&limit=60`).catch(() => [] as Row[]),
  ]);
  const upcoming = hosted.filter((t) => (t.ends_on ?? t.starts_on) >= today && t.status !== 'cancelled');
  return {
    status: 200,
    ...SEO_TORNEOS,
    path: '/competitivo/torneos',
    breadcrumbs: [
      ['Competitivo', '/competitivo'],
      ['Torneos', '/competitivo/torneos'],
    ],
    body: `<h1>Torneos de Warhammer 40K</h1><p class="lead">${esc(SEO_TORNEOS.description)}</p>
<h2>Con inscripción en Administratum</h2>${
      upcoming.length
        ? `<ul>${upcoming.map((t) => `<li>${link(`/torneos/${t.id}`, t.name)} — ${esc(fmtDate(t.starts_on))} · ${esc(playFormat(t))} · ${esc(playWhere(t))}</li>`).join('')}</ul>`
        : `<p>${link('/competitivo/organizar', 'Organiza el primero')}.</p>`
    }
<h2>Calendario</h2><ul>${listed
      .map((t) => `<li>${link(`/competitivo/torneos/${t.id}`, t.name)}${t.start_date ? ` — ${esc(fmtDate(t.start_date))}` : ''}${t.location ? ` · ${esc(t.location)}` : ''}</li>`)
      .join('')}</ul>`,
  };
}

function organizar(): Page {
  return {
    status: 200,
    ...SEO_ORGANIZAR,
    path: '/competitivo/organizar',
    breadcrumbs: [
      ['Competitivo', '/competitivo'],
      ['Organizar un torneo', '/competitivo/organizar'],
    ],
    body: `<h1>Organiza tu torneo de Warhammer 40K</h1><p class="lead">${esc(SEO_ORGANIZAR.description)}</p>
<ul><li>Torneos individuales, por parejas o por equipos de 3 a 8 jugadores.</li>
<li>Inscripción con justificante de pago y validación por la organización; lista de espera automática.</li>
<li>Listas de la app oficial con fecha límite, públicas al cerrar el plazo.</li>
<li>Rondas con emparejamiento suizo, sin repetir rival.</li>
<li>Formato WTC: matriz secreta de cada equipo y cruces fijados por los capitanes.</li>
<li>Partidas puntuadas ronda a ronda con las misiones de la 11ª edición, confirmadas por los dos jugadores, y clasificación en directo.</li></ul>
<p>${link('/competitivo/torneos', 'Ver torneos')} · ${link('/competitivo/matrices', 'Matrices de equipo')}</p>`,
  };
}

/** schema.org Event for a tournament organised in Administratum. */
export function playTournamentJsonLd(t: Row, url: string, registered: number): Row {
  const online = t.location_type === 'online';
  const open = t.status === 'open' && (!t.registration_deadline || Date.now() < Date.parse(t.registration_deadline));
  const fee = Number(t.entry_fee ?? 0);
  return {
    '@type': 'Event',
    name: t.name,
    description: summarize(t.description, 300) || `Torneo de ${GAME} (${playFormat(t).toLowerCase()}, ${t.points_limit} puntos)${online ? ' online' : t.city ? ` en ${t.city}` : ''}.`,
    startDate: t.start_time ? `${t.starts_on}T${String(t.start_time).slice(0, 5)}` : t.starts_on,
    endDate: t.ends_on || t.starts_on,
    eventStatus: t.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    eventAttendanceMode: online ? 'https://schema.org/OnlineEventAttendanceMode' : 'https://schema.org/OfflineEventAttendanceMode',
    location: online
      ? { '@type': 'VirtualLocation', url }
      : {
          '@type': 'Place',
          name: t.venue_name || t.city || 'Por confirmar',
          address: { '@type': 'PostalAddress', streetAddress: t.address || undefined, addressLocality: t.city || undefined, addressCountry: 'ES' },
        },
    image: t.cover_image ? [t.cover_image] : [DEFAULT_IMAGE],
    url,
    organizer: t.organizer_name ? { '@type': 'Organization', name: t.organizer_name } : { '@type': 'Organization', name: NAME, url: SITE },
    performer: { '@type': 'PerformingGroup', name: `Jugadores del ${t.name}` },
    offers: {
      '@type': 'Offer',
      price: String(fee * Number(t.team_size ?? 1)),
      priceCurrency: 'EUR',
      url,
      availability: open && registered < Number(t.max_entries) ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
    },
  };
}

async function playTournament(q: Query, id: string): Promise<Page> {
  const path = `/torneos/${id}`;
  if (!uuid.test(id)) return notFound(path);
  const [t] = await q('play_tournaments', `select=${PLAY_FIELDS}&id=${eq(id)}&status=neq.draft`);
  if (!t) return notFound(path);
  const entries = await q('play_entries', `select=name,status&tournament_id=${eq(id)}&status=eq.registered&order=created_at`).catch(() => [] as Row[]);
  const fee = Number(t.entry_fee ?? 0);
  const facts = [
    `Formato: ${playFormat(t)} · ${t.points_limit} puntos · ${t.rounds} ${t.pairing_system === 'league' ? 'jornadas' : 'rondas'}`,
    `Fecha: ${fmtDate(t.starts_on)}${t.ends_on && t.ends_on !== t.starts_on ? ` – ${fmtDate(t.ends_on)}` : ''}${t.start_time ? `, ${String(t.start_time).slice(0, 5)}` : ''}`,
    `Lugar: ${[playWhere(t), t.address].filter(Boolean).join(' · ')}`,
    `Plazas: ${entries.length} de ${t.max_entries}`,
    `Inscripción: ${fee ? `${fee} € por jugador` : 'gratis'}`,
    t.organizer_name && `Organiza: ${t.organizer_name}`,
  ].filter(Boolean) as string[];
  return {
    status: 200,
    title: `${t.name} · torneo de Warhammer 40K`,
    description: summarize(`${playFormat(t)} a ${t.points_limit} puntos, ${fmtDate(t.starts_on)} en ${playWhere(t) || 'España'}. ${t.description ?? ''}`),
    path,
    image: t.cover_image,
    breadcrumbs: [
      ['Competitivo', '/competitivo'],
      ['Torneos', '/competitivo/torneos'],
      [t.name, path],
    ],
    jsonLd: [playTournamentJsonLd(t, `${SITE}${path}`, entries.length)],
    body: `<article><h1>${esc(t.name)}</h1>
<ul>${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
${t.description ? `<p>${esc(t.description)}</p>` : ''}
${t.rules ? `<h2>Bases</h2><p>${esc(summarize(t.rules, 3000))}</p>` : ''}
${entries.length ? `<h2>Inscritos</h2><ul>${entries.map((e) => `<li>${esc(e.name)}</li>`).join('')}</ul>` : ''}
<p>${link('/competitivo/torneos', 'Más torneos de Warhammer 40K')}</p></article>`,
  };
}

function matrices(): Page {
  const c = MATRIX_COPY;
  const path = '/competitivo/matrices';
  return {
    status: 200,
    title: c.title,
    description: c.description,
    path,
    breadcrumbs: [
      ['Competitivo', '/competitivo'],
      ['Matrices de emparejamientos', path],
    ],
    jsonLd: [
      {
        '@type': 'WebApplication',
        name: 'Matrices de emparejamientos de Warhammer 40K',
        url: `${SITE}${path}`,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Web, Android, iOS',
        inLanguage: 'es',
        description: c.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
      faqLd(c.faq, 'es'),
    ],
    body: `<h1>Matrices de emparejamientos de Warhammer 40K</h1>
<p class="lead">${esc(c.lead)}</p>
<h2>Cómo funcionan los emparejamientos por equipos (WTC, ETC)</h2>
<ol>${c.howItWorks.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
<h2>Cómo se puntúa cada cruce</h2>
<ul>${c.scale.map(([n, t]) => `<li><strong>${esc(n)}</strong>: ${esc(t)}</li>`).join('')}</ul>
<h2>Cómo hacer tu matriz</h2>
<ol>${c.steps.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
<h2>Preguntas frecuentes</h2>
${c.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join('\n')}
<p>${link('/competitivo', 'Torneos de Warhammer 40K en España')} · ${link('/catalogo-puntos', 'Puntos de Warhammer 40K')}</p>`,
  };
}

const MATCH_LABELS = {
  format: { equilibrado: 'Juego equilibrado', cruzada: 'Cruzada', narrativo: 'Narrativo', patrulla: 'Patrulla de combate', incursion: 'Incursión', otro: 'Partida' } as Record<string, string>,
  level: { iniciacion: 'Iniciación', casual: 'Casual', intermedio: 'Intermedio', competitivo: 'Competitivo' } as Record<string, string>,
  venue: { tienda: 'Tienda', club: 'Club', casa: 'En casa', online: 'Online', otro: 'Otro lugar' } as Record<string, string>,
};
const MATCH_FIELDS = 'id,title,description,format,points_limit,level,venue_type,venue_name,city,starts_on,time_mode,start_time,time_note,max_players,player_count,reserved_count,host_faction,status';

function matchSummary(m: Row): { title: string; when: string; where: string } {
  const title = m.title || `${MATCH_LABELS.format[m.format] ?? 'Partida'}${m.points_limit ? ` a ${m.points_limit} puntos` : ''}`;
  const when = `${fmtDate(m.starts_on)}${m.time_mode === 'fixed' && m.start_time ? `, ${String(m.start_time).slice(0, 5)}` : m.time_note ? `, ${m.time_note}` : ''}`;
  const where =
    m.venue_type === 'online'
      ? `Online${m.venue_name ? ` (${m.venue_name})` : ''}`
      : [m.venue_type === 'casa' ? 'En casa' : m.venue_name || MATCH_LABELS.venue[m.venue_type], m.city].filter(Boolean).join(', ');
  return { title, when, where };
}

async function matchesIndex(q: Query): Promise<Page> {
  const today = new Date().toISOString().slice(0, 10);
  const matches = await q('matches', `select=${MATCH_FIELDS}&status=eq.open&starts_on=gte.${today}&order=starts_on.asc&limit=200`).catch(() => [] as Row[]);
  const byCity = new Map<string, Row[]>();
  for (const m of matches) {
    const key = m.venue_type === 'online' ? 'Online' : m.city || 'Otras ubicaciones';
    byCity.set(key, [...(byCity.get(key) ?? []), m]);
  }
  return {
    status: 200,
    ...SEO_MATCHES,
    path: '/partidas',
    breadcrumbs: [['Partidas', '/partidas']],
    body: `<h1>Partidas de Warhammer 40K cerca de ti</h1>
<p class="lead">Busca rival para jugar a Warhammer 40.000: partidas abiertas en tiendas, clubes, en casa u online, con fecha, nivel y ejército. Apúntate a una o publica la tuya gratis.</p>
${
  matches.length
    ? [...byCity.entries()]
        .sort((a, b) => b[1].length - a[1].length)
        .map(
          ([city, list]) =>
            `<h2>${esc(city === 'Online' ? 'Partidas online' : `Partidas en ${city}`)}</h2><ul>${list
              .map((m) => {
                const s = matchSummary(m);
                return `<li>${link(`/partidas/${m.id}`, s.title)} — ${esc(s.when)} · ${esc(s.where)} · ${esc(MATCH_LABELS.level[m.level] ?? '')}${m.host_faction ? ` · ${esc(m.host_faction)}` : ''}</li>`;
              })
              .join('')}</ul>`,
        )
        .join('\n')
    : '<p>Ahora mismo no hay partidas abiertas. ¡Publica la primera de tu zona!</p>'
}
<p>${link('/competitivo', 'Torneos de Warhammer 40K en España')}</p>`,
  };
}

/** One game: prerendered for link previews, kept out of the index (it expires in days). */
async function matchPage(q: Query, id: string): Promise<Page> {
  const path = `/partidas/${id}`;
  if (!uuid.test(id)) return notFound(path);
  const [m] = await q('matches', `select=${MATCH_FIELDS}&id=${eq(id)}`);
  if (!m) return notFound(path);
  const s = matchSummary(m);
  const free = Math.max(0, m.max_players - m.player_count - (m.reserved_count ?? 0));
  return {
    status: 200,
    title: `${s.title} · ${s.when}`,
    description: summarize(`Partida de Warhammer 40K: ${s.title}, ${s.when}, ${s.where}. Nivel ${MATCH_LABELS.level[m.level] ?? ''}. ${free ? `${free} ${free === 1 ? 'plaza libre' : 'plazas libres'}.` : 'Completa.'} ${m.description ?? ''}`),
    path,
    noindex: true,
    breadcrumbs: [
      ['Partidas', '/partidas'],
      [s.title, path],
    ],
    body: `<article><h1>${esc(s.title)}</h1>
<ul><li>Cuándo: ${esc(s.when)}</li><li>Dónde: ${esc(s.where)}</li><li>Nivel: ${esc(MATCH_LABELS.level[m.level] ?? '')}</li><li>Plazas: ${esc(m.player_count)} de ${esc(m.max_players)}</li>${m.host_faction ? `<li>Ejército del organizador: ${esc(m.host_faction)}</li>` : ''}</ul>
${m.description ? `<p>${esc(m.description)}</p>` : ''}
<p>${link('/partidas', 'Más partidas')}</p></article>`,
  };
}

/** Maps a public URL path to its page, or null to serve the plain shell. */
export async function renderPath(path: string, q: Query): Promise<Page | null> {
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const [a, b, c] = parts;
  if (a === 'catalogo-puntos' && parts.length === 1) return catalogIndex(q);
  if (parts.length === 0) return home(q);
  if (a === 'catalogo-puntos' && parts.length === 2) return catalogFaction(q, b);
  if (a === 'catalogo-puntos' && parts.length === 3) return catalogUnit(q, b, c);
  if (a === 'noticias' && parts.length === 1) return newsIndex(q);
  if (a === 'articulos' && parts.length === 2) return article(q, b);
  if (a === 'guias' && parts.length === 1) return guidesIndex(q);
  if (a === 'guias' && parts.length === 2) return guide(q, b);
  if (a === 'competitivo' && parts.length === 1) return competitivo(q);
  if (a === 'competitivo' && b === 'matrices' && parts.length === 2) return matrices();
  if (a === 'competitivo' && b === 'torneos' && parts.length === 2) return torneosCalendar(q);
  if (a === 'competitivo' && b === 'organizar' && parts.length === 2) return organizar();
  if (a === 'torneos' && parts.length === 2) return playTournament(q, b);
  if (a === 'competitivo' && b === 'torneos' && parts.length === 3) return tournament(q, c);
  if (a === 'competitivo' && b === 'listas' && parts.length === 3) return armyList(q, c, 'featured');
  if (a === 'comunidad' && parts.length === 1) return comunidad(q);
  if (a === 'comunidad' && b === 'listas' && parts.length === 3) return armyList(q, c, 'community');
  if (a === 'perfil' && parts.length === 2) return profile(q, b);
  if (a === 'descargas' && parts.length === 1) return descargas(q);
  if (a === 'cambios-puntos' && parts.length === 1) return pointsChanges(q);
  if (a === 'sobre' && parts.length === 1) return about();
  if (a === 'en' && parts.length === 1) return aboutEn();
  if (a === 'partidas' && parts.length === 1) return matchesIndex(q);
  if (a === 'partidas' && parts.length === 2 && b !== 'nueva') return matchPage(q, b);
  return null;
}

// ---------------------------------------------------------------------------
// Injection into index.html
// ---------------------------------------------------------------------------

const NAV: [string, string][] = [
  ['Noticias', '/noticias'],
  ['Catálogo de puntos', '/catalogo-puntos'],
  ['Competitivo', '/competitivo'],
  ['Comunidad', '/comunidad'],
  ['Guías de pintura', '/guias'],
  ['Descargas', '/descargas'],
];

// Styles for the pre-rendered markup, visible only until React replaces it.
const PRERENDER_CSS = `html{background:#09090b}[data-prerender]{max-width:880px;margin:0 auto;padding:24px 16px 64px;font:16px/1.65 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#d4d4d8}
[data-prerender] a{color:#d8c08a}[data-prerender] h1,[data-prerender] h2,[data-prerender] h3{color:#fafafa;line-height:1.25}
[data-prerender] img{max-width:100%;height:auto;border-radius:12px}[data-prerender] table{width:100%;border-collapse:collapse;font-size:14px}
[data-prerender] td,[data-prerender] th{border-bottom:1px solid #26262b;padding:6px 8px;text-align:left;vertical-align:top}
[data-prerender] nav ul,[data-prerender] .grid{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:8px 18px}
[data-prerender] .lead{font-size:18px;color:#e4e4e7}[data-prerender] small{color:#8f8f98}`;

function breadcrumbHtml(crumbs: [string, string][]): string {
  const all: [string, string][] = [['Inicio', '/'], ...crumbs];
  return `<nav aria-label="Migas de pan"><ol style="list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:6px;font-size:13px">${all
    .map(([label, href], i) => `<li>${i < all.length - 1 ? `${link(href, label)} ›` : esc(label)}</li>`)
    .join('')}</ol></nav>`;
}

export function inject(template: string, page: Page): string {
  const fullTitle = page.exactTitle || page.title === NAME ? page.title : `${page.title} · ${NAME}`;
  const url = `${SITE}${page.path}`;
  const image = page.image && /^https?:\/\//.test(page.image) ? page.image : DEFAULT_IMAGE;
  const graph: Record<string, unknown>[] = [
    { '@type': 'WebSite', '@id': `${SITE}/#website`, name: NAME, url: `${SITE}/`, inLanguage: 'es' },
    { '@type': 'Organization', '@id': `${SITE}/#organization`, name: NAME, url: `${SITE}/`, logo: `${SITE}/icon-512.png` },
    ...(page.breadcrumbs?.length
      ? [
          {
            '@type': 'BreadcrumbList',
            itemListElement: [['Inicio', '/'], ...page.breadcrumbs].map(([name, path], i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name,
              item: `${SITE}${path}`,
            })),
          },
        ]
      : []),
    ...(page.jsonLd ?? []),
  ];
  const head = [
    `<title>${esc(fullTitle)}</title>`,
    page.description && `<meta name="description" content="${esc(page.description)}" />`,
    `<meta name="robots" content="${page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${page.type ?? 'website'}" />`,
    `<meta property="og:site_name" content="${NAME}" />`,
    `<meta property="og:locale" content="${page.lang === 'en' ? 'en_GB' : 'es_ES'}" />`,
    ...(page.alternates ?? []).map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${esc(`${SITE}${a.path}`)}" />`),
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(fullTitle)}" />`,
    page.description && `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(fullTitle)}" />`,
    page.description && `<meta name="twitter:description" content="${esc(page.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`,
    `<style>${PRERENDER_CSS}</style>`,
  ]
    .filter(Boolean)
    .join('\n    ');

  const stripped = template
    .replace(/<title>[\s\S]*?<\/title>/, '')
    .replace(/<meta\s+(?:name|property)="(?:description|robots|og:[^"]+|twitter:[^"]+)"[\s\S]*?\/>/g, '')
    .replace(/<link rel="canonical"[^>]*\/>/g, '')
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
    .replace(/\n\s*<!--[^>]*-->/g, '');

  const body = page.body
    ? `<div data-prerender>
<nav aria-label="Secciones"><a href="/"><img src="/images/logo.png" alt="${NAME}" width="180" height="40" style="height:40px;width:auto"></a><ul>${NAV.map(([label, href]) => `<li>${link(href, label)}</li>`).join('')}</ul></nav>
${page.breadcrumbs?.length ? breadcrumbHtml(page.breadcrumbs) : ''}
<main>${page.body}</main>
<footer><p><small>${NAME} · Colección, pintura, puntos y listas de ${GAME}. Proyecto independiente, sin afiliación con Games Workshop. ${link('/legal/privacidad', 'Privacidad')} · ${link('/legal/terminos', 'Términos')}</small></p></footer>
</div>`
    : '';

  const localized = page.lang === 'en' ? stripped.replace('<html lang="es"', '<html lang="en"') : stripped;
  return localized.replace('</head>', `    ${head}\n  </head>`).replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

// ---------------------------------------------------------------------------
// Handler
// ---------------------------------------------------------------------------

let templateCache: { html: string; at: number } | null = null;

/** True if `html` is the built SPA shell and not, say, a login or error page. */
export function isAppShell(html: string): boolean {
  return html.includes('<div id="root"></div>') && /<script[^>]+src="\/assets\/index-[^"]+\.js"/.test(html);
}

/**
 * The SPA shell, built as app.html on Vercel (scripts/vercel-postbuild.mjs)
 * so "/" can be prerendered. Read from the function bundle (vercel.json →
 * includeFiles); failing that, fetched from the public domain the visitor
 * used. Never from the deployment's own *.vercel.app URL: with Deployment
 * Protection on, that answers with the Vercel login page.
 */
async function loadTemplate(request: Request): Promise<string> {
  // The template only changes on deploy; a warm instance keeps it for a minute.
  if (templateCache && Date.now() - templateCache.at < 60_000) return templateCache.html;
  let html: string | null = null;
  for (const file of [join(process.cwd(), 'dist', 'app.html'), join(process.cwd(), 'dist', 'index.html')]) {
    const text = await readFile(file, 'utf8').catch(() => null);
    if (text && isAppShell(text)) {
      html = text;
      break;
    }
  }
  if (!html) {
    const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? new URL(request.url).host;
    const origin = host.endsWith('.vercel.app') ? SITE : `https://${host}`;
    const res = await fetch(`${origin}/app.html`, { headers: { 'x-prerender-template': '1' }, redirect: 'manual' });
    const text = res.ok ? await res.text() : '';
    if (!isAppShell(text)) throw new Error(`template: ${res.status} from ${origin}`);
    html = text;
  }
  templateCache = { html, at: Date.now() };
  return html;
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const path = `/${(url.searchParams.get('path') ?? '').replace(/^\/+/, '')}`;
  const template = await loadTemplate(request);

  let page: Page | null = null;
  try {
    page = await renderPath(path, supabaseQuery());
  } catch (err) {
    // Database hiccup: serve the plain app rather than an error page.
    console.error('prerender failed', path, err);
  }

  return new Response(page ? inject(template, page) : template, {
    status: page?.status ?? 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      // Browsers always revalidate the HTML (new deploys); the edge keeps it
      // 10 minutes and may serve a stale copy for a day while refreshing.
      'Cache-Control': 'no-cache',
      'Vercel-CDN-Cache-Control': 'max-age=600, stale-while-revalidate=86400',
    },
  });
}
