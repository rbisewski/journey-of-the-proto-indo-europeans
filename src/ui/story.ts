import type { Phase, Story } from '../data/schema.ts';
import { loc, msg } from '../i18n/index.ts';
import type { AppState, Store } from '../store.ts';
import { h } from './dom.ts';

export interface StoryActions {
  /** Start, resuming from the last visited step if there is one. */
  start(): void;
  go(index: number): void;
  /** Leave after the last step (forgets the resume point). */
  finish(): void;
  exit(): void;
}

/** Guided tour (SPEC §5.5): a start button plus a narration card with previous/next/exit. */
export function mountStory(
  buttonHost: HTMLElement,
  panel: HTMLElement,
  store: Store,
  story: Story,
  phases: ReadonlyMap<string, Phase>,
  actions: StoryActions,
): void {
  const { steps } = story;
  const startButton = h('button', { type: 'button', class: 'story-start' }, msg('story.start'));
  startButton.addEventListener('click', actions.start);
  buttonHost.append(startButton);

  const counter = h('p', { class: 'story-counter' });
  const progress = h(
    'ol',
    { class: 'story-progress', 'aria-hidden': 'true' },
    steps.map(() => h('li', {})),
  );
  const segments = [...progress.children] as HTMLElement[];
  const title = h('h3', { id: 'story-title' });
  const narration = h('p', { class: 'story-narration' });
  const prevButton = h('button', { type: 'button' }, msg('story.prev'));
  const nextButton = h('button', { type: 'button', class: 'story-next' });
  const exitButton = h('button', { type: 'button', class: 'story-exit' }, msg('story.exit'));
  prevButton.addEventListener('click', () => {
    const index = store.get().story;
    if (index !== null && index > 0) actions.go(index - 1);
  });
  nextButton.addEventListener('click', () => {
    const index = store.get().story;
    if (index === null) return;
    if (index + 1 < steps.length) actions.go(index + 1);
    else actions.finish();
  });
  exitButton.addEventListener('click', actions.exit);

  panel.setAttribute('aria-labelledby', title.id);
  panel.replaceChildren(
    progress,
    counter,
    title,
    narration,
    h('div', { class: 'story-buttons' }, prevButton, nextButton, exitButton),
  );

  document.addEventListener('keydown', (event) => {
    // The detail card handles Escape first and marks the event when it closes itself.
    if (event.key === 'Escape' && !event.defaultPrevented && store.get().story !== null) actions.exit();
  });

  const render = (state: AppState, prev?: AppState) => {
    if (prev && state.story === prev.story) return;
    const index = state.story;
    panel.hidden = index === null;
    startButton.hidden = index !== null;
    // Letterboxed, cinematic framing while the tour runs (app.css).
    panel.parentElement!.classList.toggle('is-story', index !== null);
    if (index === null) return;
    segments.forEach((segment, i) => {
      segment.dataset.state = i < index ? 'done' : i === index ? 'current' : 'todo';
    });
    const step = steps[index]!;
    counter.textContent = msg('story.counter', { n: String(index + 1), total: String(steps.length) });
    title.textContent = loc(phases.get(step.phaseId)!.title);
    narration.textContent = loc(step.narration);
    prevButton.disabled = index === 0;
    nextButton.textContent = msg(index + 1 < steps.length ? 'story.next' : 'story.finish');
    // Moving focus with the step keeps keyboard users inside the tour.
    if (prev && prev.story === null) nextButton.focus();
  };
  render(store.get());
  store.subscribe(render);
}
