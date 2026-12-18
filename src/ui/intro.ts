import { loc, msg } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { formatRange } from '../time.ts';
import { h } from './dom.ts';

const INTRO_SEEN_KEY = 'pie.intro.seen';
/** Matches the `chapter-caption` animation in app.css. */
const CAPTION_MS = 3600;

export function mountBrand(root: HTMLElement): void {
  root.replaceChildren(
    h(
      'h1',
      { class: 'brand-title' },
      h('span', { class: 'brand-lead' }, msg('brand.lead')),
      ' ',
      h('span', { class: 'brand-main' }, msg('brand.main')),
    ),
    h('p', { class: 'brand-sub' }, msg('brand.sub')),
  );
}

export interface IntroFacts {
  chapters: number;
  sources: number;
  models: number;
}

/**
 * Title screen for first visits without a deep link. A modal dialog, so focus starts on the
 * main action and Escape (the dialog's cancel) means "explore". It is not shown again.
 */
export function mountIntro(
  dialog: HTMLDialogElement,
  facts: IntroFacts,
  actions: { begin(): void },
): void {
  if (location.search || localStorage.getItem(INTRO_SEEN_KEY)) return;
  const begin = h('button', { type: 'button', class: 'intro-begin', autofocus: true }, msg('intro.begin'));
  const explore = h('button', { type: 'button', class: 'intro-explore' }, msg('intro.explore'));
  dialog.replaceChildren(
    h(
      'div',
      { class: 'intro-body' },
      h('p', { class: 'intro-kicker' }, msg('intro.kicker')),
      h(
        'h2',
        { id: 'intro-title', class: 'intro-title' },
        h('span', { class: 'brand-lead' }, msg('brand.lead')),
        ' ',
        h('span', { class: 'brand-main' }, msg('brand.main')),
      ),
      h('p', { class: 'intro-lede' }, msg('intro.lede')),
      h(
        'ul',
        { class: 'intro-facts' },
        h('li', {}, h('strong', {}, String(facts.chapters)), ' ', msg('intro.chapters')),
        h('li', {}, h('strong', {}, String(facts.sources)), ' ', msg('intro.sources')),
        h('li', {}, h('strong', {}, String(facts.models)), ' ', msg('intro.models')),
      ),
      h('div', { class: 'intro-actions' }, begin, explore),
      h('p', { class: 'intro-note' }, msg('intro.note')),
    ),
  );
  let beginJourney = false;
  begin.addEventListener('click', () => {
    beginJourney = true;
    dialog.close();
  });
  explore.addEventListener('click', () => dialog.close());
  // Every way out (buttons, Escape) ends here; the story starts only after the dialog has
  // released focus, so the story card can take it.
  dialog.addEventListener('close', () => {
    localStorage.setItem(INTRO_SEEN_KEY, '1');
    document.getElementById('app')!.classList.remove('is-intro');
    if (beginJourney) actions.begin();
  });
  document.getElementById('app')!.classList.add('is-intro');
  dialog.showModal();
}

/**
 * Cinematic caption over the globe when the phase changes outside the story (the story card
 * already names its phase). Decorative: the phase card announces the change to assistive tech.
 */
export function mountChapterCaption(
  root: HTMLElement,
  store: Store,
  viewOf: (model: AppState['model']) => ModelView,
  reducedMotion: boolean,
): void {
  if (reducedMotion) return;
  let timer: number | undefined;
  store.subscribe((state, prev) => {
    if (state.phaseId === prev.phaseId || !state.phaseId || state.story !== null) return;
    const view = viewOf(state.model);
    const phase = view.phaseById.get(state.phaseId);
    if (!phase) return;
    root.replaceChildren(
      h(
        'div',
        { class: 'chapter-caption', 'data-lineage': phase.lineage },
        h(
          'p',
          { class: 'chapter-kicker' },
          msg('chapter.label', { n: String(view.phases.indexOf(phase) + 1) }),
          ' · ',
          formatRange(phase.start, phase.end),
        ),
        h('p', { class: 'chapter-title' }, loc(phase.title)),
      ),
    );
    window.clearTimeout(timer);
    timer = window.setTimeout(() => root.replaceChildren(), CAPTION_MS);
  });
}
