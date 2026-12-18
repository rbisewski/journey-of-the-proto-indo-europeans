import type { Dataset, Phase } from '../data/schema.ts';
import { loc, msg, type MessageKey } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { formatRange } from '../time.ts';
import { h } from './dom.ts';

/**
 * Text alternative to the globe (SPEC §5.7): a modal table of the active model's phases with
 * the areas, routes and sites the globe would draw for each. Native <dialog> provides the
 * focus trap and Escape handling.
 */
export function mountTextView(
  buttonHost: HTMLElement,
  dialog: HTMLDialogElement,
  store: Store,
  data: Dataset,
  viewOf: (model: AppState['model']) => ModelView,
  selectPhase: (phase: Phase) => void,
): void {
  const open = h('button', { type: 'button', class: 'text-view-open', 'aria-haspopup': 'dialog' }, msg('textView.open'));
  buttonHost.append(open);

  const build = () => {
    const { phases } = viewOf(store.get().model);
    const close = h('button', { type: 'button', class: 'detail-close', 'aria-label': msg('textView.close') }, '×');
    close.addEventListener('click', () => dialog.close());
    const rows = phases.map((phase) => {
      const go = h('button', { type: 'button', class: 'text-view-phase' }, loc(phase.title));
      go.addEventListener('click', () => {
        dialog.close();
        selectPhase(phase);
      });
      const overlays = [...data.cultures, ...data.migrations]
        .filter((item) => item.phaseIds.includes(phase.id))
        .map((item) => loc(item.name));
      const sites = data.sites.filter((s) => s.phaseIds.includes(phase.id)).map((s) => s.name);
      return h(
        'tr',
        { 'aria-current': phase.id === store.get().phaseId ? 'true' : undefined },
        h('th', { scope: 'row' }, go),
        h('td', {}, formatRange(phase.start, phase.end)),
        h('td', {}, msg(`lineage.${phase.lineage}` as MessageKey)),
        h('td', {}, loc(phase.summary)),
        h('td', {}, overlays.length ? h('ul', {}, overlays.map((n) => h('li', {}, n))) : '—'),
        h('td', {}, sites.length ? h('ul', {}, sites.map((n) => h('li', {}, n))) : '—'),
      );
    });
    dialog.replaceChildren(
      h('div', { class: 'detail-head' }, h('h2', { id: 'text-view-title' }, msg('textView.title')), close),
      h('p', { class: 'panel-intro' }, msg('textView.intro')),
      h(
        'div',
        { class: 'text-view-scroll' },
        h(
          'table',
          {},
          h('caption', { class: 'visually-hidden' }, msg('textView.title')),
          h(
            'thead',
            {},
            h(
              'tr',
              {},
              (['textView.phase', 'textView.dates', 'textView.branch', 'textView.summary', 'textView.overlays', 'textView.sites'] as const).map(
                (key) => h('th', { scope: 'col' }, msg(key)),
              ),
            ),
          ),
          h('tbody', {}, rows),
        ),
      ),
    );
  };

  // Global shortcuts (timeline arrows, Space, L, M, story Escape) must not act behind the modal;
  // stopping propagation keeps the dialog's native Escape-to-close intact.
  dialog.addEventListener('keydown', (event) => event.stopPropagation());
  dialog.setAttribute('aria-labelledby', 'text-view-title');
  open.addEventListener('click', () => {
    build();
    dialog.showModal();
  });
  dialog.addEventListener('close', () => open.focus());
}
