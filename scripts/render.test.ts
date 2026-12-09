import { describe, expect, it } from 'vitest';
import * as server from '../api/render';
import { inject, pricingText, renderPath, richText, summarize, type Query, isAppShell } from '../api/render';
import { FACTION_ES } from '../src/lib/factionNames';
import * as app from '../src/lib/seoCopy';
import * as sitemap from '../api/sitemap';
import * as about from '../src/lib/aboutCopy';
import { MATRIX_COPY } from '../src/lib/matrixCopy';

// ?raw: import.meta.url isn't a file URL under happy-dom.
import template from '../index.html?raw';

const db: Record<string, Record<string, unknown>[]> = {
  faction_catalog: [
    { faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', detachments: [{ name: 'Grand Coven', dp: null, enhancements: [{ name: 'Athenaean Scrolls', points: 25 }] }], updated_at: '2026-09-28T10:00:00Z' },
  ],
  unit_catalog: [
    { name: 'Rubric Marines', faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', legends: false, pricing: [{ label: '', costs: [{ models: 5, points: 100 }, { models: 10, points: 200 }] }] },
  ],
  articles: [
    { id: '22222222-2222-4222-8222-222222222222', title: 'Nuevo dataslate', excerpt: 'Cambios de reglas & puntos', created_at: '2026-12-01T10:00:00Z', updated_at: '2026-12-01T10:00:00Z', tags: ['puntos'], content: null },
  ],
  tournaments: [{ id: '11111111-1111-4111-8111-111111111111', name: 'GT Prueba', start_date: '2026-10-30', location: 'Talavera', description: 'Gran torneo', status: 'upcoming' }],
};
const q: Query = async (table, query) => {
  const rows = db[table] ?? [];
  const m = query.match(/(?:faction_slug|id)=eq\.([^&]+)/);
  if (!m) return rows;
  const v = decodeURIComponent(m[1]);
  return rows.filter((r) => r.faction_slug === v || r.id === v);
};

describe('prerender', () => {
  it('renders a faction page with units, detachments and breadcrumbs', async () => {
    const page = await renderPath('/catalogo-puntos/thousand-sons', q);
    expect(page?.status).toBe(200);
    expect(page?.title).toBe('Puntos de Mil Hijos (Thousand Sons) · Warhammer 40K');
    expect(page?.body).toContain('Rubric Marines');
    expect(page?.body).toContain('5 miniaturas: 100 pts, 10 miniaturas: 200 pts');
    expect(page?.body).toContain('Athenaean Scrolls — 25 pts');
  });

  it('lists every story on /noticias and links articles back to it', async () => {
    const page = await renderPath('/noticias', q);
    expect(page?.status).toBe(200);
    expect(page?.title).toBe(app.SEO_NOTICIAS.title);
    expect(page?.body).toContain('<a href="/articulos/22222222-2222-4222-8222-222222222222">Nuevo dataslate</a>');
    expect(page?.body).toContain('Cambios de reglas &amp; puntos');
    expect(JSON.stringify(page?.jsonLd)).toContain('ItemList');
    const story = await renderPath('/articulos/22222222-2222-4222-8222-222222222222', q);
    expect(story?.breadcrumbs?.[0]).toEqual(['Noticias', '/noticias']);
  });

  it('404s missing content and leaves editors to the app', async () => {
    expect((await renderPath('/catalogo-puntos/nope', q))?.status).toBe(404);
    expect((await renderPath('/guias/not-a-uuid', q))?.status).toBe(404);
    const editor = await renderPath('/guias/nueva', q);
    expect(editor?.noindex).toBe(true);
    expect(editor?.body).toBe('');
    expect(await renderPath('/dashboard', q)).toBeNull();
  });

  it('adds Event data for tournaments', async () => {
    const page = await renderPath('/competitivo/torneos/11111111-1111-4111-8111-111111111111', q);
    expect(page?.jsonLd?.[0]).toMatchObject({ '@type': 'Event', name: 'GT Prueba', startDate: '2026-10-30' });
  });

  it('injects one set of meta tags, JSON-LD and the content into index.html', async () => {
    const page = (await renderPath('/catalogo-puntos/thousand-sons', q))!;
    const html = inject(template, page);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('<title>Puntos de Mil Hijos (Thousand Sons) · Warhammer 40K · Administratum</title>');
    expect(html.match(/name="description"/g)).toHaveLength(1);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).toContain('href="https://administratum.site/catalogo-puntos/thousand-sons"');
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html).toContain('<div id="root"><div data-prerender>');
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    expect(ld['@graph'].map((n: { '@type': string }) => n['@type'])).toEqual(['WebSite', 'Organization', 'BreadcrumbList', 'ItemList']);
  });

  it('labels pricing tiers by copy number', () => {
    expect(
      pricingText([
        { label: 'Your 1st To 2nd Units Cost', costs: [{ models: 1, points: 220 }] },
        { label: 'Your 3rd + Unit Costs', costs: [{ models: 1, points: 240 }] },
      ]),
    ).toBe('Las 2 primeras copias: 1 miniatura: 220 pts · Desde la 3.ª copia: 1 miniatura: 240 pts');
  });

  it('escapes user content and renders rich text', () => {
    expect(richText({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: '<script>x</script>', marks: [{ type: 'bold' }] }] }] })).toBe(
      '<p><strong>&lt;script&gt;x&lt;/script&gt;</strong></p>',
    );
    expect(summarize('a '.repeat(200)).length).toBeLessThanOrEqual(156);
  });

  it('uses exactly the same SEO copy as the app', () => {
    expect(server.FACTION_ES).toEqual(FACTION_ES);
    for (const key of ['SEO_CATALOG', 'SEO_COMPETITIVO', 'SEO_COMUNIDAD', 'SEO_GUIAS', 'SEO_NOTICIAS', 'SEO_DESCARGAS', 'SEO_POINTS_CHANGES', 'SEO_MATCHES', 'SEO_TORNEOS', 'SEO_ORGANIZAR'] as const) {
      expect(server[key]).toEqual(app[key]);
    }
    expect(server.seoFaction('thousand-sons', 'Thousand Sons', 34, 9)).toEqual(app.seoFaction('thousand-sons', 'Thousand Sons', 34, 9));
    expect(server.seoFaction('necrons', 'Necrons', 1, 1)).toEqual(app.seoFaction('necrons', 'Necrons', 1, 1));
    expect(server.seoListTitle('Magnus', 'Mil Hijos', 2000)).toBe(app.seoListTitle('Magnus', 'Mil Hijos', 2000));
    expect(server.seoTournamentTitle('GT', 'Talavera')).toBe(app.seoTournamentTitle('GT', 'Talavera'));
  });
});

describe('tournament Event data', () => {
  const base = {
    id: '22222222-2222-4222-8222-222222222222',
    name: 'GT La Letanía del Oso',
    location: 'Alcorcón, Madrid',
    start_date: '2026-10-10',
    end_date: '2026-10-11',
    status: 'upcoming',
    created_at: '2026-09-20T10:00:00Z',
  };
  const url = 'https://administratum.site/competitivo/torneos/x';

  it('parses entry fees', () => {
    expect(server.parseEntryFee('85')).toBe(85);
    expect(server.parseEntryFee('20 €')).toBe(20);
    expect(server.parseEntryFee('12,50€')).toBe(12.5);
    expect(server.parseEntryFee('Gratis')).toBe(0);
    expect(server.parseEntryFee('Consultar')).toBeNull();
    expect(server.parseEntryFee(null)).toBeNull();
  });

  it('includes offers, organizer and performer', () => {
    const ld = server.tournamentJsonLd(
      { ...base, entry_fee: '85', organizer: 'Club La Letanía', external_link: 'https://letania.es/gt', max_players: 50, attendee_count: 12 },
      url,
    );
    expect(ld.organizer).toEqual({ '@type': 'Organization', name: 'Club La Letanía', url: 'https://letania.es/gt' });
    expect(ld.performer).toMatchObject({ '@type': 'PerformingGroup' });
    expect(ld.offers).toEqual({
      '@type': 'Offer',
      url: 'https://letania.es/gt',
      price: 85,
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      validFrom: '2026-09-20T10:00:00Z',
    });
    expect(ld.location).toMatchObject({ address: { addressLocality: 'Alcorcón, Madrid', addressCountry: 'ES' } });
  });

  it('marks closed or full tournaments as sold out and never uses free text as a URL', () => {
    const closed = server.tournamentJsonLd({ ...base, registration_closed: true, external_link: 'Inscripción cerrada' }, url);
    expect(closed.offers).toMatchObject({ url, availability: 'https://schema.org/SoldOut' });
    expect(closed.offers).not.toHaveProperty('price');
    expect(closed.organizer).toBeUndefined();
    const full = server.tournamentJsonLd({ ...base, max_players: 2, attendee_count: 2 }, url);
    expect(full.offers).toMatchObject({ availability: 'https://schema.org/SoldOut' });
  });
});

describe('unit pages and home', () => {
  const units = [
    {
      name: 'Sorcerer In Terminator Armour', category: 'character', faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', legends: false, mfm_version: '1.5', updated_at: '2026-09-30T10:00:00Z',
      pricing: [
        { label: 'Your 1st To 2nd Units Cost', costs: [{ models: 1, points: 110 }] },
        { label: 'Your 3rd + Unit Costs', costs: [{ models: 1, points: 120 }] },
      ],
      wargear: [{ item: 'Familiar', points: 5 }], leader_to: ['Scarab Occult Terminators'], support_to: [],
    },
    { name: 'Scarab Occult Terminators', category: 'squad', faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', legends: false, mfm_version: '1.5', pricing: [{ label: 'Your Unit Costs', costs: [{ models: 5, points: 200 }] }], leader_to: [] },
    { name: 'Tactical Squad', category: 'squad', faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', legends: false, mfm_version: '1.4', pricing: [{ label: '', costs: [{ models: 10, points: 140 }] }], leader_to: [] },
  ];
  const data: Record<string, Record<string, unknown>[]> = {
    faction_catalog: [{ faction_slug: 'thousand-sons', faction_name: 'Thousand Sons', mfm_version: '1.5', image: null }],
    unit_catalog: units,
    catalog_updates: [{ title: 'Sorcerer In Terminator Armour - Thousand Sons', description: '+10 pts (100 → 110, 1 miniatura)', link: '/catalogo-puntos/thousand-sons', occurred_at: '2026-09-30T10:00:00Z', points_delta: 10 }],
    tournaments: [{ id: '33333333-3333-4333-8333-333333333333', name: 'GT Talavera', location: 'Talavera', start_date: '2026-10-30' }],
  };
  const dq: Query = async (table, query) => {
    const rows = data[table] ?? [];
    const m = query.match(/faction_slug=eq\.([^&]+)/);
    return m ? rows.filter((r) => r.faction_slug === decodeURIComponent(m[1])) : rows;
  };

  it('keeps unit slugs and SEO copy identical in the app, the server and the sitemap', () => {
    for (const n of ["Sorcerer In Terminator Armour", "Lord Of Change", "T'au Commander", "Ætherstorm Café"]) {
      expect(server.unitSlug(n)).toBe(app.unitSlug(n));
      expect(sitemap.unitSlug(n)).toBe(app.unitSlug(n));
    }
    expect(app.unitSlug("Sorcerer In Terminator Armour")).toBe('sorcerer-in-terminator-armour');
    expect(app.unitSlug("T'au Commander")).toBe('tau-commander');
    const cost = app.baseCost(units[0].pricing);
    expect(cost).toEqual({ models: 1, points: 110 });
    expect(server.seoUnit('Sorcerer In Terminator Armour', 'thousand-sons', 'Thousand Sons', cost)).toEqual(
      app.seoUnit('Sorcerer In Terminator Armour', 'thousand-sons', 'Thousand Sons', cost),
    );
  });

  it('renders a unit page with costs, leaders, history and links', async () => {
    const page = (await renderPath('/catalogo-puntos/thousand-sons/sorcerer-in-terminator-armour', dq))!;
    expect(page.status).toBe(200);
    expect(page.title).toBe('Puntos de Sorcerer In Terminator Armour (Mil Hijos) · Warhammer 40K');
    expect(page.body).toContain('<h1>Puntos de Sorcerer In Terminator Armour</h1>');
    expect(page.body).toContain('Cuesta 110 puntos por 1 miniatura');
    expect(page.body).toContain('<td>Desde la 3.ª copia</td><td>1 miniatura</td><td>120 pts</td>');
    expect(page.body).toContain('Familiar: +5 pts');
    expect(page.body).toContain('<a href="/catalogo-puntos/thousand-sons/scarab-occult-terminators">Scarab Occult Terminators</a>');
    expect(page.body).toContain('+10 pts (100 → 110, 1 miniatura)');
    expect(page.breadcrumbs?.map(([, p]) => p)).toEqual(['/catalogo-puntos', '/catalogo-puntos/thousand-sons', '/catalogo-puntos/thousand-sons/sorcerer-in-terminator-armour']);

    const led = (await renderPath('/catalogo-puntos/thousand-sons/scarab-occult-terminators', dq))!;
    expect(led.body).toContain('Personajes que pueden liderar esta unidad');
    const retired = (await renderPath('/catalogo-puntos/thousand-sons/tactical-squad', dq))!;
    expect(retired.body).toContain('ya no aparece en el Munitorum Field Manual 1.5');
    expect((await renderPath('/catalogo-puntos/thousand-sons/nope', dq))?.status).toBe(404);
  });

  it('links every unit from the faction page', async () => {
    const page = (await renderPath('/catalogo-puntos/thousand-sons', dq))!;
    expect(page.body).toContain('<a href="/catalogo-puntos/thousand-sons/sorcerer-in-terminator-armour">Sorcerer In Terminator Armour</a>');
  });

  it('renders a home page Google can read', async () => {
    const page = (await renderPath('/', dq))!;
    expect(page.status).toBe(200);
    expect(page.body).toContain('<h1>Warhammer 40K en español</h1>');
    expect(page.body).toContain('<a href="/catalogo-puntos/thousand-sons">Puntos de Mil Hijos (Thousand Sons)</a>');
    expect(page.body).toContain('<a href="/catalogo-puntos/thousand-sons/sorcerer-in-terminator-armour">Sorcerer In Terminator Armour - Thousand Sons</a>');
    expect(page.body).toContain('GT Talavera');
    expect(page.jsonLd?.map((n) => n['@type'])).toEqual(['WebApplication', 'FAQPage']);
    const html = inject(template, page);
    expect(html).toContain(`<title>${server.SEO_HOME_TITLE}</title>`);
    expect(html).toContain('<link rel="canonical" href="https://administratum.site/" />');
  });
});

describe('points changes page', () => {
  it('lists the latest update by faction, linking each unit', async () => {
    const rows = [
      { title: 'Rubric Marines - Thousand Sons', description: '+15 pts', link: '/catalogo-puntos/thousand-sons', unit_name: 'Rubric Marines', faction_slug: 'thousand-sons', points_before: 100, points_after: 115, points_delta: 15, occurred_at: '2026-10-06T10:00:00Z' },
      { title: 'Boyz - Orks', description: '-5 pts', link: '/catalogo-puntos/orks', points_before: 85, points_after: 80, points_delta: -5, occurred_at: '2026-10-06T09:00:00Z' },
      { title: 'Old - Orks', description: '+5 pts', link: '/catalogo-puntos/orks', points_before: 1, points_after: 6, points_delta: 5, occurred_at: '2026-09-01T09:00:00Z' },
    ];
    const page = (await renderPath('/cambios-puntos', async (table) => (table === 'catalog_updates' ? rows : [])))!;
    expect(page.status).toBe(200);
    expect(page.title).toBe(app.SEO_POINTS_CHANGES.title);
    expect(page.body).toContain('2 unidades cambian de puntos, 1 suben y 1 bajan');
    expect(page.body).toContain('<a href="/catalogo-puntos/thousand-sons/rubric-marines">Rubric Marines</a>');
    expect(page.body).toContain('<a href="/catalogo-puntos/orks/boyz">Boyz</a>');
    expect(page.body).toContain('▲ +15');
    expect(page.body).not.toContain('Old');
  });
});

describe('about pages and open games', () => {
  const none: Query = async () => [];

  it('keeps the about copy identical in the app and the server', () => {
    expect(server.ABOUT_ES).toEqual(about.ABOUT_ES);
    expect(server.ABOUT_EN).toEqual(about.ABOUT_EN);
  });

  it('renders /sobre with features, FAQ data and links to the English version', async () => {
    const page = (await renderPath('/sobre', none))!;
    expect(page.body).toContain('<h1>Qué es Administratum</h1>');
    expect(page.body).toContain('<a href="/cambios-puntos">Cambios de puntos al momento</a>');
    expect(page.jsonLd?.map((n) => n['@type'])).toEqual(['AboutPage', 'Organization', 'FAQPage']);
    const html = inject(template, page);
    expect(html).toContain('<link rel="alternate" hreflang="en" href="https://administratum.site/en" />');
    expect(html).toContain('<link rel="alternate" hreflang="x-default" href="https://administratum.site/sobre" />');
    expect(html).toContain('<html lang="es"');
  });

  it('serves /en in English', async () => {
    const html = inject(template, (await renderPath('/en', none))!);
    expect(html).toContain('<html lang="en"');
    expect(html).toContain('<meta property="og:locale" content="en_GB" />');
    expect(html).toContain('Warhammer 40K points, lists and tournaments in Spanish');
  });

  it('lists open games by city and keeps single games out of the index', async () => {
    const games = [
      { id: '44444444-4444-4444-8444-444444444444', title: '', format: 'equilibrado', points_limit: 2000, level: 'casual', venue_type: 'tienda', venue_name: 'Dungeon Marvels', city: 'Madrid', starts_on: '2030-10-10', time_mode: 'fixed', start_time: '18:00:00', max_players: 2, player_count: 1, reserved_count: 0, status: 'open' },
      { id: '55555555-5555-4555-8555-555555555555', title: 'Cruzada en casa', format: 'cruzada', level: 'iniciacion', venue_type: 'casa', venue_name: 'Calle Falsa 1', city: 'Getafe', starts_on: '2030-10-11', time_mode: 'flexible', time_note: 'por la tarde', max_players: 2, player_count: 1, status: 'open' },
    ];
    const q: Query = async (table, query) => {
      if (table !== 'matches') return [];
      const id = query.match(/id=eq\.([^&]+)/)?.[1];
      return id ? games.filter((g) => g.id === id) : games;
    };
    const index = (await renderPath('/partidas', q))!;
    expect(index.title).toBe(app.SEO_MATCHES.title);
    expect(index.body).toContain('<h2>Partidas en Madrid</h2>');
    expect(index.body).toContain('<a href="/partidas/44444444-4444-4444-8444-444444444444">Juego equilibrado a 2000 puntos</a>');
    expect(index.body).toContain('En casa, Getafe');
    expect(index.body).not.toContain('Calle Falsa');
    const one = (await renderPath('/partidas/55555555-5555-4555-8555-555555555555', q))!;
    expect(one.noindex).toBe(true);
    expect(one.body).toContain('<h1>Cruzada en casa</h1>');
    expect(await renderPath('/partidas/nueva', q)).toBeNull();
  });
});

describe('SPA shell for the prerender', () => {
  it('accepts the built index.html and rejects other pages (e.g. the Vercel login)', async () => {
    const { readFile } = await import('node:fs/promises');
    expect(isAppShell(await readFile('index.html', 'utf8'))).toBe(false); // source, not built
    const built = '<html><head><script type="module" crossorigin src="/assets/index-AbC123.js"></script></head><body><div id="root"></div></body></html>';
    expect(isAppShell(built)).toBe(true);
    const login = '<!DOCTYPE html><html><head><title>Log in to Vercel</title><script src="/_next/static/chunks/a.js"></script></head><body></body></html>';
    expect(isAppShell(login)).toBe(false);
  });

  it('bundles app.html with the render function', async () => {
    const config = (await import('../vercel.json')).default as { functions: Record<string, { includeFiles?: string }> };
    expect(config.functions['api/render.ts']?.includeFiles).toBe('dist/app.html');
  });
});

describe('pairing matrices (/competitivo/matrices)', () => {
  const none: Query = async () => [];

  it('keeps the copy identical in the app and the server', () => {
    expect(server.MATRIX_COPY).toEqual(MATRIX_COPY);
  });

  it('prerenders the tool page with its guide, FAQ and app data', async () => {
    const page = (await renderPath('/competitivo/matrices', none))!;
    expect(page.status).toBe(200);
    expect(page.title).toBe(MATRIX_COPY.title);
    expect(page.body).toContain('<h1>Matrices de emparejamientos de Warhammer 40K</h1>');
    expect(page.body).toContain('Cómo funcionan los emparejamientos por equipos (WTC, ETC)');
    expect(page.body).toContain('<h3>¿Cómo se elige el defensor?</h3>');
    expect(page.jsonLd?.map((n) => n['@type'])).toEqual(['WebApplication', 'FAQPage']);
    expect(page.breadcrumbs?.at(-1)).toEqual(['Matrices de emparejamientos', '/competitivo/matrices']);
    // Each saved matrix lives in the browser: no prerendered page for it.
    expect(await renderPath('/competitivo/matrices/abc', none)).toBeNull();
  });
});


describe('tournaments organised in Administratum', () => {
  const t = {
    id: '66666666-6666-4666-8666-666666666666',
    name: 'Copa Letanía',
    description: 'Equipos de 5 a 2000 puntos.',
    rules: '09:30 recepción',
    cover_image: null,
    organizer_name: 'Club La Letanía',
    format: 'teams',
    team_size: 5,
    points_limit: 2000,
    rounds: 3,
    max_entries: 8,
    location_type: 'presencial',
    venue_name: 'Dados y Dragones',
    address: 'Calle Mayor 1',
    city: 'Madrid',
    online_platform: '',
    entry_fee: '15.00',
    starts_on: '2099-03-14',
    ends_on: null,
    start_time: '10:00:00',
    registration_deadline: null,
    status: 'open',
  };
  const q: Query = async (table) => (table === 'play_tournaments' ? [t] : table === 'play_entries' ? [{ name: 'Los Osos', status: 'registered' }] : []);

  it('prerenders a hosted tournament with Event data, offer and entries', async () => {
    const page = (await renderPath(`/torneos/${t.id}`, q))!;
    expect(page.status).toBe(200);
    expect(page.body).toContain('<h1>Copa Letanía</h1>');
    expect(page.body).toContain('Plazas: 1 de 8');
    expect(page.body).toContain('<li>Los Osos</li>');
    const ld = page.jsonLd![0]!;
    expect(ld['@type']).toBe('Event');
    expect(ld.startDate).toBe('2099-03-14T10:00');
    expect(ld.offers).toMatchObject({ price: '75', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' });
    expect(ld.organizer).toEqual({ '@type': 'Organization', name: 'Club La Letanía' });
    expect(await renderPath('/torneos/not-a-uuid', q)).toMatchObject({ status: 404 });
    const league = (await renderPath(`/torneos/${t.id}`, async (table) => (table === 'play_tournaments' ? [{ ...t, pairing_system: 'league', rounds: 7 }] : [])))!;
    expect(league.body).toContain('Formato: Liga · Equipos de 5 · 2000 puntos · 7 jornadas');
  });

  it('prerenders the calendar and the organiser page', async () => {
    const cal = (await renderPath('/competitivo/torneos', q))!;
    expect(cal.title).toBe(server.SEO_TORNEOS.title);
    expect(cal.body).toContain(`<a href="/torneos/${t.id}">Copa Letanía</a>`);
    const org = (await renderPath('/competitivo/organizar', q))!;
    expect(org.title).toBe(server.SEO_ORGANIZAR.title);
    expect(org.body).toContain('Formato WTC');
  });
});
