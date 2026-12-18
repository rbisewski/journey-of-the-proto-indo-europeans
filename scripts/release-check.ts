// Release gate (SPEC §10, M7): exits non-zero until every review unit has a current sign-off
// from each required discipline and every culture outline is digitised (SPEC §6.3).
import { REQUIRED_DISCIPLINES, reviewStatus } from '../src/data/review.ts';
import { loadContent } from './content.ts';

const { data, reviews } = loadContent();
const blockers: string[] = [];

console.log(`Review status (required: ${REQUIRED_DISCIPLINES.join(', ')})`);
for (const [unit, status] of reviewStatus(data, reviews)) {
  const signed = status.current.map((e) => `${e.reviewer.id} ${e.date}`).join(', ') || '—';
  const stale = status.stale.length ? `  stale: ${status.stale.map((e) => e.reviewer.id).join(', ')}` : '';
  console.log(`  ${status.missing.length ? '✗' : '✓'} ${unit.padEnd(22)} ${signed}${stale}`);
  if (status.missing.length) {
    const why = status.stale.length ? ' (content changed after the earlier sign-off)' : '';
    blockers.push(`${unit}: no current sign-off from ${status.missing.join(' or ')}${why}`);
  }
}

const drafts = data.cultures.filter((c) => c.geometryStatus === 'draft').map((c) => c.id);
if (drafts.length) blockers.push(`${drafts.length} culture outline(s) still drafts, not digitised (SPEC §6.3): ${drafts.join(', ')}`);

if (blockers.length) {
  console.error(`\nNot ready for release, ${blockers.length} blocker(s):`);
  for (const b of blockers) console.error(`  - ${b}`);
  process.exit(1);
}
console.log('\nReady for release.');
