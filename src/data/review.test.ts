import { describe, expect, it } from 'vitest';
import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import polityLanguages from '../../data/polity-languages.json';
import { contentHash, reviewStatus, reviewUnits } from './review.ts';
import type { Dataset, Reviews } from './schema.ts';
import { validateReviews } from './validate.ts';

const dataset = () =>
  structuredClone({ sources, models, phases, cultures, migrations, sites, languages, story, polityLanguages }) as unknown as Dataset;

const reviewers: Reviews['reviewers'] = [
  { id: 'gen', name: 'A. Geneticist', discipline: 'archaeogenetics', affiliation: 'Lab' },
  { id: 'ling', name: 'B. Linguist', discipline: 'historical-linguistics', affiliation: 'Dept' },
];

function signAll(data: Dataset, unit: string): Reviews {
  const hash = contentHash(reviewUnits(data).get(unit));
  return {
    reviewers,
    signoffs: reviewers.map((r) => ({ reviewer: r.id, unit, date: '2027-01-10', hash })),
  };
}

describe('reviewStatus', () => {
  it('treats a unit as reviewed only with current sign-offs from both required disciplines', () => {
    const data = dataset();
    const reviews = signAll(data, 'yamnaya');
    expect(reviewStatus(data, reviews).get('yamnaya')!.missing).toEqual([]);

    reviews.signoffs.pop();
    expect(reviewStatus(data, reviews).get('yamnaya')!.missing).toEqual(['historical-linguistics']);
    expect(reviewStatus(data, reviews).get('corded-ware')!.missing).toHaveLength(2);
  });

  it('voids sign-offs when anything shown for the phase changes, including its sites', () => {
    const data = dataset();
    const reviews = signAll(data, 'anatolian-split');
    data.sites.find((s) => s.id === 'balikli')!.lat += 0.5;

    const status = reviewStatus(data, reviews).get('anatolian-split')!;
    expect(status.current).toEqual([]);
    expect(status.stale.map((e) => e.reviewer.id)).toEqual(['gen', 'ling']);
    expect(status.missing).toHaveLength(2);
  });

  it('keeps sign-offs of other phases when an unrelated phase changes', () => {
    const data = dataset();
    const reviews = signAll(data, 'yamnaya');
    data.phases.find((p) => p.id === 'germanic')!.summary.en += ' Edited.';
    expect(reviewStatus(data, reviews).get('yamnaya')!.missing).toEqual([]);
  });
});

describe('validateReviews', () => {
  it('rejects sign-offs for unknown reviewers or units', () => {
    const data = dataset();
    const result = validateReviews(
      {
        reviewers,
        signoffs: [
          { reviewer: 'nobody', unit: 'yamnaya', date: '2027-01-10', hash: '00000000000000' },
          { reviewer: 'gen', unit: 'no-such-phase', date: '2027-01-10', hash: '00000000000000' },
        ],
      },
      data,
    );
    expect(result.ok ? [] : result.errors).toEqual([
      'sign-off by "nobody" for "yamnaya": unknown reviewer',
      'sign-off by "gen" for "no-such-phase": unknown review unit',
    ]);
  });
});
