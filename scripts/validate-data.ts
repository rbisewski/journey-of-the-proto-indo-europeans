// Build-time content validation (SPEC §6.4). Exits non-zero on any error.
import { loadContent, loadPolities } from './content.ts';

const { data, reviews } = loadContent();
const polities = loadPolities(data);
console.log(
  `Data OK: ${data.phases.length} phases, ${data.cultures.length} cultures, ` +
    `${data.migrations.length} migrations, ${data.sites.length} sites, ${data.languages.length} languages, ` +
    `${data.sources.length} sources, ${polities.length} historical-state outlines, ` +
    `${reviews.signoffs.length} expert sign-offs.`,
);
