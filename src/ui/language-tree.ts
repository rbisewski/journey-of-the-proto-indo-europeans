import { buildLanguageTree, firstPhaseOf, languageStatuses, type LanguageTreeNode } from '../data/languages.ts';
import type { Language, Phase } from '../data/schema.ts';
import { loc, msg, type MessageKey } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { formatYear } from '../time.ts';
import { h } from './dom.ts';

export interface LanguageTreeActions {
  selectPhase(phase: Phase): void;
  /** Jump to a language's first written record and open its site card. */
  showAttestation(language: Language): void;
}

/**
 * Indo-European family tree as nested lists, synchronised with the timeline (SPEC §5.4):
 * each node reflects whether its branch is in the current phase, attested, emerged or not yet.
 * Which phase a node jumps to depends on the active model.
 */
export function mountLanguageTree(
  root: HTMLElement,
  store: Store,
  languages: readonly Language[],
  viewOf: (model: AppState['model']) => ModelView,
  actions: LanguageTreeActions,
): void {
  const tree = buildLanguageTree(languages);
  const buttons = new Map<string, HTMLButtonElement>();
  const currentPhases = () => viewOf(store.get().model).phaseById;

  const renderNode = (node: LanguageTreeNode): HTMLElement => {
    const { language } = node;
    const attested = language.firstAttested;
    const button = h(
      'button',
      { type: 'button', class: 'lang-node', 'data-lineage': language.lineage },
      h('span', { class: 'lang-dot', 'aria-hidden': 'true' }),
      h('span', { class: 'lang-name' }, loc(language.name)),
      attested && h('span', { class: 'lang-meta' }, msg('languages.attested', { year: formatYear(attested.year) })),
    );
    if (attested) button.title = loc(attested.text);
    button.addEventListener('click', () => {
      const phase = firstPhaseOf(language, currentPhases());
      if (phase) actions.selectPhase(phase);
      else if (attested?.siteId) actions.showAttestation(language);
    });
    buttons.set(language.id, button);
    return h('li', {}, button, node.children.length > 0 && h('ul', {}, node.children.map(renderNode)));
  };

  root.replaceChildren(
    h('p', { class: 'panel-intro' }, msg('languages.intro')),
    h(
      'ul',
      { class: 'lang-legend', 'aria-label': msg('languages.legendLabel') },
      (['current', 'attested', 'emerged', 'future'] as const).map((s) =>
        h('li', { 'data-status': s }, h('span', { class: 'lang-dot', 'aria-hidden': 'true' }), msg(`languages.status.${s}` as MessageKey)),
      ),
    ),
    h('ul', { class: 'lang-tree' }, renderNode(tree)),
  );

  const byId = new Map(languages.map((l) => [l.id, l]));
  const render = (state: AppState, prev?: AppState) => {
    const modelChanged = !prev || state.model !== prev.model;
    if (!modelChanged && state.t === prev.t && state.phaseId === prev.phaseId) return;
    const phases = viewOf(state.model).phaseById;
    if (modelChanged) {
      // A node is actionable if the model covers it with a phase or it has a dated record.
      for (const [id, button] of buttons) {
        const language = byId.get(id)!;
        button.disabled = !firstPhaseOf(language, phases) && !language.firstAttested?.siteId;
      }
    }
    for (const [id, status] of languageStatuses(tree, phases, state.t, state.phaseId)) {
      const button = buttons.get(id)!;
      if (button.dataset.status === status) continue;
      button.dataset.status = status;
      button.setAttribute('aria-description', msg(`languages.status.${status}` as MessageKey));
    }
  };
  render(store.get());
  store.subscribe(render);
}
