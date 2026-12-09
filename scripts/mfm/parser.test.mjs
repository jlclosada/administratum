import { describe, expect, it } from 'vitest';
import { parseIndex } from './parser.js';

const link = (slug, name, img) =>
  `<a href="/en/${slug}">${img ? `<img src="/_next/image?url=%2Ffactions%2F${slug}.jpg&w=256"/>` : ''}${name}</a>`;

describe('parseIndex', () => {
  it('keeps armies and skips the rules pages linked from the index', () => {
    const html = `<p>v1.7</p>${link('core-rules', 'Core Rules')}${link('update-log', 'Update Log')}${link('orks', 'Orks', true)}${link('necrons', 'Necrons', true)}`;
    const { version, factions } = parseIndex(html);
    expect(version).toBe('1.7');
    expect(factions.map((f) => f.slug)).toEqual(['orks', 'necrons']);
    expect(factions[0].image).toBe('/factions/orks.jpg');
  });

  it('falls back to every non-rules link when no army has an image', () => {
    const html = `${link('core-rules', 'Core Rules')}${link('orks', 'Orks')}`;
    expect(parseIndex(html).factions.map((f) => f.slug)).toEqual(['orks']);
  });
});
