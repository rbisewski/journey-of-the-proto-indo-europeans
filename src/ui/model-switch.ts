import type { Model, ModelId } from '../data/schema.ts';
import { loc, msg } from '../i18n/index.ts';
import type { AppState, Store } from '../store.ts';
import { sourceLink, type SourceIndex } from './citations.ts';
import { h } from './dom.ts';

/** Model selector (SPEC §4.3) with the active model's description; `M` cycles models. */
export function mountModelSwitch(
  root: HTMLElement,
  store: Store,
  models: readonly Model[],
  sources: SourceIndex,
  onChange: (model: ModelId) => void,
): void {
  const select = h(
    'select',
    { id: 'model-select' },
    models.map((m) => h('option', { value: m.id }, loc(m.name))),
  );
  select.addEventListener('change', () => onChange(select.value as ModelId));
  const description = h('p', { class: 'model-desc' });

  root.append(
    h(
      'div',
      { class: 'model-switch' },
      h('label', { for: 'model-select' }, msg('model.label')),
      select,
      description,
    ),
  );

  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'm' || event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.target as HTMLElement).closest('select, input[type="text"], textarea')) return;
    const index = models.findIndex((m) => m.id === store.get().model);
    onChange(models[(index + 1) % models.length]!.id);
  });

  const render = (state: AppState, prev?: AppState) => {
    if (prev && state.model === prev.model) return;
    const model = models.find((m) => m.id === state.model)!;
    select.value = model.id;
    description.replaceChildren(loc(model.description), ' ', ...model.sources.map((ref) => sourceLink(ref, sources)));
  };
  render(store.get());
  store.subscribe(render);
}
