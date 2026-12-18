// Expert review packet (SPEC §10, M7): every statement, area, route, site, narration line and
// language record the app shows, grouped by review unit, with stable item ids reviewers can cite.
//
//   npm run review:export [-- --base-url https://example.org/pie/]
//
// Writes review/out/packet.md (to read) and review/out/items.csv (to fill in: verdict, comment).
import { mkdirSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { UNIT_LANGUAGES, UNIT_MODELS, UNIT_POLITIES, contentHash, reviewUnits } from '../src/data/review.ts';
import type { Claim, Culture, Migration, Phase, Site } from '../src/data/schema.ts';
import { loadContent } from './content.ts';

const { values } = parseArgs({ options: { 'base-url': { type: 'string', default: 'http://localhost:4173/' } } });
const baseUrl = values['base-url'];

const { data } = loadContent();
const units = reviewUnits(data);
const outDir = new URL('../review/out/', import.meta.url);

const year = (y: number) => (y < 0 ? `${-y} BCE` : `${y} CE`);
const range = (a: number, b: number) => (a < 0 && b < 0 ? `${-a}–${-b} BCE` : `${year(a)} – ${year(b)}`);
const point = ([lng, lat]: readonly [number, number]) => `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
const surname = new Map(data.sources.map((s) => [s.id, `${s.authors.split(',', 1)[0]} ${s.year}`]));
const cite = (refs: readonly string[]) =>
  refs.map((ref) => `${ref} (${surname.get(ref.split(':', 1)[0]!)})`).join('; ');
const link = (phase: Phase, t: number) => {
  const model = phase.models.includes('steppe-2025') ? 'steppe-2025' : phase.models[0]!;
  const clamped = Math.min(Math.max(t, phase.start), phase.end);
  return `${baseUrl}?t=${clamped}&phase=${phase.id}&model=${model}`;
};

interface Item {
  id: string;
  unit: string;
  kind: string;
  text: string;
  dates: string;
  confidence: string;
  sources: string;
  link: string;
}
const items: Item[] = [];
const md: string[] = [];

const add = (item: Item) => {
  items.push(item);
  const meta = [item.dates, item.confidence, item.sources && `Sources: ${item.sources}`].filter(Boolean).join(' · ');
  md.push(`- **\`${item.id}\`** ${item.text}${meta ? `  \n  _${meta}_` : ''}`);
};
const section = (title: string, entries: readonly unknown[], body: () => void) => {
  if (!entries.length) return;
  md.push('', `#### ${title}`, '');
  body();
};
const dual = (c: Culture | Migration) => `migration ${c.confidence.migration}, language ${c.confidence.language}`;

md.push(
  '# Expert review packet',
  '',
  `Generated ${new Date().toISOString().slice(0, 10)} from the content in \`data/\`. ` +
    'Each item has a stable id; use it in `items.csv` (columns `verdict` and `comment`) or in your notes. ' +
    'A sign-off covers one unit exactly as listed here, identified by its content hash; any later edit to the unit voids it.',
  '',
  'Years: negative = BCE. Coordinates: latitude, longitude. Confidence levels: SPEC §4.1 (high, medium, low, contested), ' +
    'stated separately for the migration (genetic or archaeological evidence) and for the language association.',
);

for (const phase of [...data.phases].sort((a, b) => a.order - b.order)) {
  const unit = phase.id;
  const content = units.get(unit) as {
    cultures: Culture[];
    migrations: Migration[];
    sites: Site[];
    story: typeof data.story.steps;
  };
  md.push(
    '',
    `## ${phase.title.en} (\`${unit}\`)`,
    '',
    `${range(phase.start, phase.end)} · lineage ${phase.lineage} · models ${phase.models.join(', ')} · ` +
      `content updated ${phase.lastUpdated} · hash \`${contentHash(content)}\` · [open in app](${link(phase, phase.start)})`,
  );
  const base = { unit, link: link(phase, phase.start) };
  section('Summary', [phase.summary], () =>
    add({ ...base, id: `${unit}.summary`, kind: 'summary', text: phase.summary.en, dates: '', confidence: '', sources: '' }),
  );
  const claims = (kind: 'evidence' | 'debate', list: readonly Claim[]) =>
    list.forEach((c, i) =>
      add({ ...base, id: `${unit}.${kind}.${i + 1}`, kind, text: c.text.en, dates: '', confidence: c.confidence, sources: cite(c.sources) }),
    );
  section('What the evidence says', phase.evidence, () => claims('evidence', phase.evidence));
  section('What is debated', phase.debates, () => claims('debate', phase.debates));
  section('Culture areas', content.cultures, () =>
    content.cultures.forEach((c) =>
      add({
        ...base,
        id: `culture:${c.id}`,
        kind: 'culture',
        text: `${c.name.en} (outline ${c.geometryStatus}; ${c.keyframes.length} keyframe(s))`,
        dates: range(c.start, c.end),
        confidence: dual(c),
        sources: cite(c.sources),
        link: link(phase, c.keyframes[0]!.t),
      }),
    ),
  );
  section('Migration routes', content.migrations, () =>
    content.migrations.forEach((m) =>
      add({
        ...base,
        id: `migration:${m.id}`,
        kind: 'migration',
        text: `${m.name.en}: from ${point(m.path[0]!)} to ${point(m.path.at(-1)!)} (magnitude ${m.magnitude} of 3)`,
        dates: range(m.start, m.end),
        confidence: dual(m),
        sources: cite(m.sources),
        link: link(phase, m.start),
      }),
    ),
  );
  section('Sites', content.sites, () =>
    content.sites.forEach((s) => {
      const ancestry = s.ancestry
        ? ` Ancestry: ${Object.entries(s.ancestry).map(([k, v]) => `${k} ${Math.round(v * 100)} %`).join(', ')}.`
        : '';
      add({
        ...base,
        id: `site:${s.id}`,
        kind: 'site',
        text: `${s.name} at ${s.lat}, ${s.lng} (${s.coordPrecision}). ${s.note.en}${ancestry}`,
        dates: `${range(s.dates.start, s.dates.end)} (${s.dates.method})`,
        confidence: '',
        sources: cite(s.sources),
        link: link(phase, s.dates.start),
      });
    }),
  );
  section('Guided story narration', content.story, () =>
    content.story.forEach((step) =>
      add({
        ...base,
        id: `story.${data.story.steps.indexOf(step) + 1}`,
        kind: 'story',
        text: step.narration.en,
        dates: year(step.t),
        confidence: '',
        sources: '(restates the phase claims)',
        link: link(phase, step.t),
      }),
    ),
  );
}

md.push('', `## Language tree (\`${UNIT_LANGUAGES}\`)`, '', `hash \`${contentHash(units.get(UNIT_LANGUAGES))}\``, '');
const languageNames = new Map(data.languages.map((l) => [l.id, l.name.en]));
for (const l of data.languages) {
  const attested = l.firstAttested;
  add({
    id: `language:${l.id}`,
    unit: UNIT_LANGUAGES,
    kind: 'language',
    text: `${l.name.en}${l.parent ? ` (branch of ${languageNames.get(l.parent)})` : ' (root)'}` +
      (attested ? `. First written record: ${attested.text.en}` : ''),
    dates: attested ? year(attested.year) : '',
    confidence: '',
    sources: attested ? cite(attested.sources) : '',
    link: '',
  });
}

md.push('', `## Models (\`${UNIT_MODELS}\`)`, '', `hash \`${contentHash(units.get(UNIT_MODELS))}\``, '');
for (const m of data.models) {
  add({
    id: `model:${m.id}`,
    unit: UNIT_MODELS,
    kind: 'model',
    text: `${m.name.en}: ${m.description.en}`,
    dates: '',
    confidence: '',
    sources: cite(m.sources),
    link: `${baseUrl}?model=${m.id}`,
  });
}

md.push(
  '',
  `## Historical states (\`${UNIT_POLITIES}\`)`,
  '',
  'Language of each state\'s core population (the elite\'s language is in the note where it differs). ' +
    'Outlines come from Cliopatria v0.2.1 (R27) and are not part of this unit. ' +
    '`mixed-ie`: several Indo-European branches, none predominant; `mixed`: Indo-European and other languages both widespread.',
  '',
  `hash \`${contentHash(units.get(UNIT_POLITIES))}\``,
  '',
);
for (const c of data.polityLanguages) {
  const window = c.from !== undefined || c.until !== undefined ? range(c.from ?? -600, c.until ?? 800) : '';
  add({
    id: `polity:${c.name}${c.from !== undefined ? `@${c.from}` : ''}`,
    unit: UNIT_POLITIES,
    kind: 'polity',
    text: `${c.name}: ${c.language}${c.note ? `. ${c.note.en}` : ''}`,
    dates: window,
    confidence: c.confidence,
    sources: cite(c.sources),
    link: '',
  });
}

md.push('', '## Bibliography', '');
for (const s of data.sources) {
  md.push(`- **${s.id}** ${s.authors} (${s.year}). ${s.title}. _${s.venue}_.${s.doi ? ` https://doi.org/${s.doi}` : s.url ? ` ${s.url}` : ''}`);
}

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);
const columns = ['id', 'unit', 'kind', 'text', 'dates', 'confidence', 'sources', 'link', 'verdict', 'comment'] as const;
const csv = [
  columns.join(','),
  ...items.map((item) => columns.map((c) => csvCell(c === 'verdict' || c === 'comment' ? '' : item[c])).join(',')),
];

mkdirSync(outDir, { recursive: true });
writeFileSync(new URL('packet.md', outDir), md.join('\n') + '\n');
writeFileSync(new URL('items.csv', outDir), csv.join('\n') + '\n');
console.log(`Wrote review/out/packet.md and review/out/items.csv (${items.length} items in ${units.size} units).`);
