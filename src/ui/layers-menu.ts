import { msg, type MessageKey } from '../i18n/index.ts';
import { LAYER_IDS, type AppState, type Store } from '../store.ts';
import { h } from './dom.ts';

/** Layer toggles plus a legend for the confidence encoding. `L` opens/closes it (SPEC §5.7). */
export function mountLayersMenu(root: HTMLElement, store: Store): void {
  const checkboxes = LAYER_IDS.map((id) => {
    const input = h('input', { type: 'checkbox', name: 'layer', value: id });
    input.addEventListener('change', () => {
      store.set({ layers: LAYER_IDS.filter((l) => (l === id ? input.checked : store.get().layers.includes(l))) });
    });
    return input;
  });

  const details = h(
    'details',
    { class: 'layers' },
    h('summary', {}, msg('layers.title')),
    h(
      'fieldset',
      {},
      h('legend', { class: 'visually-hidden' }, msg('layers.title')),
      LAYER_IDS.map((id, i) => h('label', {}, checkboxes[i]!, ` ${msg(`layers.${id}` as MessageKey)}`)),
    ),
    h(
      'ul',
      { class: 'legend' },
      h('li', { 'data-confidence': 'high' }, msg('legend.high')),
      h('li', { 'data-confidence': 'medium' }, msg('legend.medium')),
      h('li', { 'data-confidence': 'low' }, msg('legend.low')),
      h('li', {}, msg('legend.contested')),
      h('li', { class: 'legend-polities' }, msg('legend.polities')),
    ),
  );
  root.append(details);

  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'l' || event.altKey || event.ctrlKey || event.metaKey) return;
    details.open = !details.open;
    if (details.open) checkboxes[0]!.focus();
  });

  const render = (state: AppState, prev?: AppState) => {
    if (prev && state.layers === prev.layers) return;
    LAYER_IDS.forEach((id, i) => {
      checkboxes[i]!.checked = state.layers.includes(id);
    });
  };
  render(store.get());
  store.subscribe(render);
}
