import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import reviews from '../../data/reviews.json';
import polityLanguages from '../../data/polity-languages.json';
import { indexPolities, type PolityIndex } from './polities.ts';
import type { Dataset, PolityRow, Reviews } from './schema.ts';

const raw = { sources, models, phases, cultures, migrations, sites, languages, story, polityLanguages };

/**
 * Production builds trust the data because `npm run build` validates it first (SPEC §6.4).
 * Dev mode re-validates at runtime so edits to data/*.json surface immediately.
 */
export async function loadContent(): Promise<{ data: Dataset; reviews: Reviews }> {
  if (import.meta.env.DEV) {
    // Dynamic on purpose: keeps zod and the validator out of the production bundle.
    const { validateDataset, validateReviews } = await import('./validate.ts');
    const result = validateDataset(raw);
    const reviewResult = result.ok ? validateReviews(reviews, result.data) : result;
    if (!result.ok || !reviewResult.ok) {
      const errors = [...(result.ok ? [] : result.errors), ...(reviewResult.ok ? [] : reviewResult.errors)];
      console.error('Data validation failed:\n' + errors.join('\n'));
      throw new Error('Invalid content data');
    }
    return { data: result.data, reviews: reviewResult.reviews };
  }
  return { data: raw as unknown as Dataset, reviews: reviews as Reviews };
}

/**
 * Historical-state outlines (about 165 KB gzipped) load on demand, the first time the timeline
 * reaches their window: a separate chunk, so the initial load does not pay for them.
 */
export async function loadPolities(data: Dataset): Promise<PolityIndex> {
  // Dynamic on purpose: code-splits the outlines into their own lazily fetched chunk.
  const { default: rows } = await import('../../data/polities.geojson.json');
  if (import.meta.env.DEV) {
    const { validatePolities } = await import('./validate.ts');
    const result = validatePolities(rows, data);
    if (!result.ok) {
      console.error('Polity validation failed:\n' + result.errors.join('\n'));
      throw new Error('Invalid polity data');
    }
  }
  return indexPolities(rows as unknown as PolityRow[], data.polityLanguages);
}
