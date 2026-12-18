import type { UnitReview } from '../data/review.ts';
import type { Claim, Phase } from '../data/schema.ts';
import { loc, msg, type MessageKey } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { formatRange } from '../time.ts';
import { confidenceBadge, sourceLink, type SourceIndex } from './citations.ts';
import { h } from './dom.ts';

function claimList(claims: readonly Claim[], sources: SourceIndex): HTMLElement {
  return h(
    'ul',
    { class: 'claims' },
    claims.map((c) =>
      h(
        'li',
        { 'data-confidence': c.confidence },
        confidenceBadge(c.confidence),
        ' ',
        loc(c.text),
        ' ',
        c.sources.map((ref) => sourceLink(ref, sources)),
      ),
    ),
  );
}

/** Credits current expert sign-offs; until every required discipline has signed off, the phase is a draft. */
function reviewLine(phase: Phase, status: UnitReview): string {
  if (status.missing.length > 0) return msg('phase.draft', { date: phase.lastUpdated });
  const names = status.current.map((e) => e.reviewer.name).join(', ');
  const date = status.current.map((e) => e.date).sort().at(-1)!;
  return msg('phase.reviewed', { names, date });
}

export function mountPhaseCard(
  root: HTMLElement,
  store: Store,
  phases: ReadonlyMap<string, Phase>,
  sources: SourceIndex,
  review: ReadonlyMap<string, UnitReview>,
  viewOf: (model: AppState['model']) => ModelView,
): void {
  const render = (state: AppState, prev?: AppState) => {
    if (prev && state.phaseId === prev.phaseId && state.model === prev.model) return;
    const phase = state.phaseId ? phases.get(state.phaseId) : undefined;
    const view = viewOf(state.model);
    root.dataset.lineage = phase?.lineage ?? '';
    if (!phase) {
      root.replaceChildren(h('p', { class: 'phase-empty' }, msg('phase.none')));
      return;
    }
    root.replaceChildren(
      h(
        'article',
        // Entrance animation on phase changes only (reduced motion disables it in CSS).
        { class: prev ? 'phase is-entering' : 'phase' },
        h(
          'p',
          { class: 'phase-chapter' },
          msg('phase.chapter', { n: String(view.phases.indexOf(phase) + 1), total: String(view.phases.length) }),
        ),
        h('h2', {}, loc(phase.title)),
        h('p', { class: 'phase-meta' }, formatRange(phase.start, phase.end), ' · ', msg(`lineage.${phase.lineage}` as MessageKey)),
        h('p', { class: 'phase-summary' }, loc(phase.summary)),
        h('h3', {}, msg('phase.evidence')),
        claimList(phase.evidence, sources),
        phase.debates.length > 0 && h('h3', {}, msg('phase.debates')),
        phase.debates.length > 0 && claimList(phase.debates, sources),
        h('p', { class: 'phase-reviewed' }, reviewLine(phase, review.get(phase.id)!)),
      ),
    );
    root.scrollTop = 0;
  };
  render(store.get());
  store.subscribe(render);
}
