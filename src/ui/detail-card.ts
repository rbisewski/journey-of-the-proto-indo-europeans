import type { PolityFrame } from '../data/polities.ts';
import type { Confidence, Culture, Dataset, Migration, Site } from '../data/schema.ts';
import { loc, msg, type MessageKey } from '../i18n/index.ts';
import type { AppState, Selection, Store } from '../store.ts';
import { formatRange } from '../time.ts';
import { citation, confidenceBadge, polityLanguageLabel, sourceFor, sourceHref, type SourceIndex } from './citations.ts';
import { h } from './dom.ts';

/** Full reference list: overlay cards have room for complete citations, unlike claim lines. */
function sourceList(refs: readonly string[], sources: SourceIndex): HTMLElement {
  return h(
    'ul',
    { class: 'detail-sources' },
    refs.map((ref) => {
      const source = sourceFor(ref, sources);
      const href = sourceHref(source);
      const detail = ref.includes(':') ? ` (${ref.slice(ref.indexOf(':') + 1)})` : '';
      return h(
        'li',
        {},
        h('span', { class: 'cite' }, `[${ref.split(':', 1)[0]}] `),
        href ? h('a', { href, target: '_blank', rel: 'noopener' }, citation(source)) : citation(source),
        detail,
      );
    }),
  );
}

function confidenceRow(labelKey: MessageKey, confidence: Confidence): HTMLElement {
  return h('p', { class: 'detail-confidence' }, `${msg(labelKey)}: `, confidenceBadge(confidence));
}

function cultureBody(culture: Culture, sources: SourceIndex): Node[] {
  return [
    h('p', { class: 'detail-dates' }, formatRange(culture.start, culture.end)),
    confidenceRow('detail.evidence', culture.confidence.migration),
    confidenceRow('detail.language', culture.confidence.language),
    culture.geometryStatus === 'draft' && h('p', { class: 'detail-note' }, msg('detail.draft')),
    h('h4', {}, msg('detail.sources')),
    sourceList(culture.sources, sources),
  ].filter((n): n is HTMLElement => n instanceof Node);
}

function migrationBody(migration: Migration, sources: SourceIndex): Node[] {
  return [
    h('p', { class: 'detail-dates' }, formatRange(migration.start, migration.end)),
    confidenceRow('detail.evidence', migration.confidence.migration),
    confidenceRow('detail.language', migration.confidence.language),
    h('p', { class: 'detail-note' }, msg('detail.routeSchematic')),
    h('h4', {}, msg('detail.sources')),
    sourceList(migration.sources, sources),
  ];
}

function siteBody(site: Site, cultures: ReadonlyMap<string, Culture>, sources: SourceIndex): Node[] {
  const culture = site.culture ? cultures.get(site.culture) : undefined;
  return [
    h(
      'p',
      { class: 'detail-dates' },
      formatRange(site.dates.start, site.dates.end),
      ' · ',
      msg(`detail.method.${site.dates.method}` as MessageKey),
    ),
    culture && h('p', {}, msg('detail.culture', { name: loc(culture.name) })),
    h('p', {}, loc(site.note)),
    site.coordPrecision === 'approx' && h('p', { class: 'detail-note' }, msg('detail.approx')),
    h('h4', {}, msg('detail.sources')),
    sourceList(site.sources, sources),
  ].filter((n): n is HTMLElement => n instanceof Node);
}

/** The outline comes from Cliopatria (R27); the language classification carries its own sources. */
const POLITY_BORDER_SOURCE = 'R27';

function polityBody({ row, classification }: PolityFrame, sources: SourceIndex): Node[] {
  return [
    h('p', { class: 'detail-dates' }, msg('detail.polityExtent', { range: formatRange(row.start, row.end) })),
    h(
      'p',
      { class: 'detail-confidence' },
      `${msg('detail.polityLanguage')}: ${polityLanguageLabel(classification.language)} `,
      confidenceBadge(classification.confidence),
    ),
    classification.note && h('p', {}, loc(classification.note)),
    h('p', { class: 'detail-note' }, msg('detail.polityBorders')),
    row.wikipedia &&
      h(
        'p',
        { class: 'detail-note' },
        h('a', { href: `https://en.wikipedia.org/wiki/${encodeURIComponent(row.wikipedia.replaceAll(' ', '_'))}`, target: '_blank', rel: 'noopener' }, msg('detail.wikipedia')),
      ),
    h('h4', {}, msg('detail.sources')),
    sourceList([POLITY_BORDER_SOURCE, ...classification.sources], sources),
  ].filter((n): n is HTMLElement => n instanceof Node);
}

/** Card for the selected culture, migration, site or historical state (SPEC §5.2). Escape or × closes it. */
export function mountDetailCard(
  root: HTMLElement,
  store: Store,
  data: Dataset,
  sources: SourceIndex,
  /** Historical states load lazily; a polity can only be selected once they have. */
  polity: (id: string) => PolityFrame | undefined,
): void {
  const cultures = new Map(data.cultures.map((c) => [c.id, c]));
  const migrations = new Map(data.migrations.map((m) => [m.id, m]));
  const sites = new Map(data.sites.map((s) => [s.id, s]));
  const close = () => store.set({ selection: null });

  const content = (selection: Selection): { title: string; lineage?: string; body: Node[] } => {
    switch (selection.kind) {
      case 'culture': {
        const c = cultures.get(selection.id)!;
        return { title: loc(c.name), lineage: c.lineage, body: cultureBody(c, sources) };
      }
      case 'migration': {
        const m = migrations.get(selection.id)!;
        return { title: loc(m.name), lineage: m.lineage, body: migrationBody(m, sources) };
      }
      case 'site': {
        const s = sites.get(selection.id)!;
        return { title: s.name, body: siteBody(s, cultures, sources) };
      }
      case 'polity': {
        const p = polity(selection.id)!;
        return { title: p.row.name, lineage: p.classification.language, body: polityBody(p, sources) };
      }
    }
  };

  const render = (state: AppState, prev?: AppState) => {
    if (prev && state.selection === prev.selection) return;
    const { selection } = state;
    root.hidden = !selection;
    if (!selection) {
      root.replaceChildren();
      return;
    }
    const { title, lineage, body } = content(selection);
    root.dataset.lineage = lineage ?? '';
    const closeButton = h('button', { type: 'button', class: 'detail-close', 'aria-label': msg('detail.close') }, '×');
    closeButton.addEventListener('click', close);
    root.replaceChildren(
      h(
        'div',
        { class: 'detail-head' },
        h('p', { class: 'detail-kind' }, msg(`detail.kind.${selection.kind}` as MessageKey)),
        closeButton,
      ),
      h('h3', {}, title),
      ...body,
    );
  };

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && store.get().selection) {
      // Tell later Escape handlers (story mode) that this press was consumed.
      event.preventDefault();
      close();
    }
  });
  render(store.get());
  store.subscribe(render);
}
