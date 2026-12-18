import { sourcesForPhase } from '../data/select.ts';
import type { Dataset, Phase } from '../data/schema.ts';
import { loc, msg } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { citation, sourceHref } from './citations.ts';
import { h } from './dom.ts';

const CURRENT = '__current';
const ALL = '__all';

/**
 * Bibliography with a phase filter (SPEC §5.4). Defaults to the sources of the current phase;
 * the phase list follows the active model.
 */
export function mountSourcesDrawer(
  root: HTMLElement,
  store: Store,
  data: Dataset,
  viewOf: (model: AppState['model']) => ModelView,
): void {
  const byPhase = new Map(data.phases.map((p) => [p.id, sourcesForPhase(data, p.id)]));
  let citedIn = new Map<string, Phase[]>();

  const select = h('select', { id: 'sources-filter' });
  const list = h('ol', { class: 'source-list' });
  const empty = h('p', { class: 'panel-intro' }, msg('sources.none'));
  root.replaceChildren(
    h('label', { class: 'sources-filter', for: 'sources-filter' }, msg('sources.filter')),
    select,
    list,
    empty,
  );

  const rebuildForModel = (phases: readonly Phase[]) => {
    const previous = select.value;
    select.replaceChildren(
      h('option', { value: CURRENT }, msg('sources.current')),
      h('option', { value: ALL }, msg('sources.all')),
      ...phases.map((p) => h('option', { value: p.id }, loc(p.title))),
    );
    // Keep a specific-phase filter only if that phase exists in the new model.
    select.value = phases.some((p) => p.id === previous) || previous === ALL ? previous : CURRENT;
    citedIn = new Map();
    for (const phase of phases) {
      for (const id of byPhase.get(phase.id)!) citedIn.set(id, [...(citedIn.get(id) ?? []), phase]);
    }
  };

  const render = () => {
    const { phaseId } = store.get();
    const filter = select.value === CURRENT ? phaseId : select.value;
    const ids = filter === ALL ? null : filter ? byPhase.get(filter) : new Set<string>();
    const shown = data.sources.filter((s) => !ids || ids.has(s.id));
    list.replaceChildren(
      ...shown.map((source) => {
        const href = sourceHref(source);
        const phasesCiting = citedIn.get(source.id) ?? [];
        return h(
          'li',
          { id: `source-${source.id}` },
          h('span', { class: 'cite' }, `[${source.id}] `),
          href ? h('a', { href, target: '_blank', rel: 'noopener' }, citation(source)) : citation(source),
          phasesCiting.length > 0 &&
            h('p', { class: 'cited-in' }, msg('sources.citedIn', { phases: phasesCiting.map((p) => loc(p.title)).join(' · ') })),
        );
      }),
    );
    empty.hidden = shown.length > 0;
  };

  select.addEventListener('change', render);
  rebuildForModel(viewOf(store.get().model).phases);
  render();
  store.subscribe((state, prev) => {
    if (state.model !== prev.model) {
      rebuildForModel(viewOf(state.model).phases);
      render();
    } else if (state.phaseId !== prev.phaseId && select.value === CURRENT) {
      render();
    }
  });
}
