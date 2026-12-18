import { describe, expect, it } from 'vitest';
import polityLanguages from '../../data/polity-languages.json';
import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import { classificationFor, indexPolities } from './polities.ts';
import type { Dataset, PolityClassification, PolityRow } from './schema.ts';
import { validatePolities } from './validate.ts';

const classifications = polityLanguages as PolityClassification[];
const square: PolityRow['geometry'] = { type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]] };
const row = (name: string, start: number, end: number): PolityRow => ({
  id: `${name.toLowerCase().replace(/\W+/g, '-')}-${start}`,
  name,
  start,
  end,
  label: [0.5, 0.5],
  size: 1,
  geometry: square,
});
const data = { sources, models, phases, cultures, migrations, sites, languages, story, polityLanguages } as unknown as Dataset;

describe('historical states', () => {
  it('picks the classification whose window contains the row start', () => {
    expect(classificationFor(row('Macedonian Empire', -400, -336), classifications)?.language).toBe('greek-armenian');
    expect(classificationFor(row('Macedonian Empire', -333, -332), classifications)?.language).toBe('mixed');
    expect(classificationFor(row('Macedonian Empire', -331, -327), classifications)?.language).toBe('mixed-ie');
  });

  it('shows a row on both of its boundary years and not outside them', () => {
    const index = indexPolities([row('Roman Republic', -500, -32), row('Roman Empire', -31, 394)], classifications);
    expect(index.at(-32).map((f) => f.row.name)).toEqual(['Roman Republic']);
    expect(index.at(-31).map((f) => f.row.name)).toEqual(['Roman Empire']);
    expect(index.at(395)).toEqual([]);
    expect(index.byId('roman-empire--31')?.classification.language).toBe('mixed');
  });

  it('rejects outlines of polities that have no language classification', () => {
    const result = validatePolities([row('Roman Republic', -500, -32), row('Atlantis', -500, -400)], data);
    expect(result.ok ? [] : result.errors.filter((e) => e.includes('Atlantis'))).toEqual([
      'polity row "atlantis--500": needs exactly one classification for "Atlantis" in -500, found 0',
    ]);
  });
});
