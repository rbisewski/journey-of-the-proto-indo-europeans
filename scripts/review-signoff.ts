// Records an expert sign-off (SPEC §10, M7): stores the current content hash of each unit, so any
// later edit to that unit voids the sign-off until the reviewer approves the new version.
//
//   npm run review:signoff -- --reviewer <id> --units <unit,unit,…|all> [--date YYYY-MM-DD]
//
// Add the reviewer to data/reviews.json first; units are phase ids, `language-tree` and `models`.
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { contentHash, reviewUnits } from '../src/data/review.ts';
import { loadContent, reviewsFile } from './content.ts';

const { values } = parseArgs({
  options: {
    reviewer: { type: 'string' },
    units: { type: 'string' },
    date: { type: 'string', default: new Date().toISOString().slice(0, 10) },
  },
});

const { data, reviews } = loadContent();
const units = reviewUnits(data);

function fail(message: string): never {
  console.error(`${message}\nusage: npm run review:signoff -- --reviewer <id> --units <unit,…|all> [--date YYYY-MM-DD]`);
  process.exit(1);
}

if (!values.reviewer || !values.units) fail('missing --reviewer or --units');
if (!reviews.reviewers.some((r) => r.id === values.reviewer)) {
  fail(`unknown reviewer "${values.reviewer}"; add it to data/reviews.json first`);
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) fail(`invalid --date "${values.date}"`);
const selected = values.units === 'all' ? [...units.keys()] : values.units.split(',').map((u) => u.trim());
const unknown = selected.filter((u) => !units.has(u));
if (unknown.length) fail(`unknown unit(s): ${unknown.join(', ')}; valid: ${[...units.keys()].join(', ')}`);

const replaced = new Set(selected);
reviews.signoffs = [
  ...reviews.signoffs.filter((s) => !(s.reviewer === values.reviewer && replaced.has(s.unit))),
  ...selected.map((unit) => ({ reviewer: values.reviewer!, unit, date: values.date, hash: contentHash(units.get(unit)) })),
];
writeFileSync(reviewsFile, JSON.stringify(reviews, null, 2) + '\n');
console.log(`Recorded ${selected.length} sign-off(s) by ${values.reviewer} on ${values.date}.`);
