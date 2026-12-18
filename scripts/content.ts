// Shared loader for the content scripts: reads data/*.json and validates it (SPEC §6.4),
// exiting non-zero with the error list when anything is invalid.
import { readFileSync } from 'node:fs';
import type { Dataset, PolityRow, Reviews } from '../src/data/schema.ts';
import { validateDataset, validatePolities, validateReviews } from '../src/data/validate.ts';

export const dataDir = new URL('../data/', import.meta.url);
export const reviewsFile = new URL('reviews.json', dataDir);

const read = (file: string): unknown => JSON.parse(readFileSync(new URL(file, dataDir), 'utf8'));

function fail(title: string, errors: readonly string[]): never {
  console.error(`${title} with ${errors.length} error(s):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

export function loadContent(): { data: Dataset; reviews: Reviews } {
  const dataset = validateDataset({
    sources: read('sources.json'),
    models: read('models.json'),
    phases: read('phases.json'),
    cultures: read('cultures.geojson.json'),
    migrations: read('migrations.json'),
    sites: read('sites.json'),
    languages: read('languages.json'),
    story: read('story.json'),
    polityLanguages: read('polity-languages.json'),
  });
  if (!dataset.ok) fail('Data validation failed', dataset.errors);
  const reviews = validateReviews(read('reviews.json'), dataset.data);
  if (!reviews.ok) fail('Review record validation failed', reviews.errors);
  return { data: dataset.data, reviews: reviews.reviews };
}

/** The generated historical-state outlines; large, so only the validator reads them. */
export function loadPolities(data: Dataset): PolityRow[] {
  const result = validatePolities(read('polities.geojson.json'), data);
  if (!result.ok) fail('Polity validation failed', result.errors);
  return result.rows;
}
