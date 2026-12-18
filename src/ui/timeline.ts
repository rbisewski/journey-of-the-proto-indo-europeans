import type { Phase, Year } from '../data/schema.ts';
import { msg, loc } from '../i18n/index.ts';
import type { ModelView } from '../model-view.ts';
import type { AppState, Store } from '../store.ts';
import { formatRange, formatYear } from '../time.ts';
import { h } from './dom.ts';

const SLIDER_STEPS = 1000;

export interface TimelineActions {
  setTime(t: Year): void;
  selectPhase(phase: Phase): void;
  stepPhase(direction: 1 | -1): void;
  togglePlay(): void;
  cycleSpeed(): void;
}

/** Greedy lane packing so overlapping phase bands stack instead of covering each other. */
function assignLanes(phases: readonly Phase[]): Map<string, number> {
  const laneEnds: number[] = [];
  const lanes = new Map<string, number>();
  for (const p of phases) {
    let lane = laneEnds.findIndex((end) => end <= p.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = p.end;
    lanes.set(p.id, lane);
  }
  return lanes;
}

const percent = (fraction: number) => `${(fraction * 100).toFixed(3)}%`;
/** Minimum horizontal gap between two tick labels, in pixels. */
const TICK_GAP_PX = 10;

/**
 * The piecewise scale packs ticks densely where it compresses time, so labels can collide.
 * Ends first, then major ticks, then minor ones: each is shown only if it clears those shown.
 */
function declutterTicks(ticks: HTMLElement): void {
  const all = [...ticks.children] as HTMLElement[];
  for (const tick of all) tick.removeAttribute('data-crowded');
  const ranked = [all[0]!, all.at(-1)!, ...all.slice(1, -1).sort((a, b) => Number('minor' in a.dataset) - Number('minor' in b.dataset))];
  const shown: DOMRect[] = [];
  for (const tick of ranked) {
    const rect = tick.getBoundingClientRect();
    // Hidden by CSS on narrow screens.
    if (rect.width === 0) continue;
    if (shown.some((r) => rect.left < r.right + TICK_GAP_PX && rect.right > r.left - TICK_GAP_PX)) {
      tick.setAttribute('data-crowded', '');
    } else {
      shown.push(rect);
    }
  }
}

/**
 * Scrubber, phase bands and playback controls. Bands, ticks and the scale are rebuilt when
 * the model changes, because models differ in phases and in how far back the timeline reaches.
 */
export function mountTimeline(
  root: HTMLElement,
  store: Store,
  viewOf: (model: AppState['model']) => ModelView,
  actions: TimelineActions,
): void {
  // The icon is drawn in CSS from `data-state`; the accessible name carries the meaning.
  const playButton = h('button', { type: 'button', class: 'tl-play' }, h('span', { class: 'tl-icon', 'aria-hidden': 'true' }));
  playButton.addEventListener('click', actions.togglePlay);

  const speedButton = h('button', { type: 'button', class: 'tl-speed' });
  speedButton.addEventListener('click', actions.cycleSpeed);

  const yearLabel = h('output', { class: 'tl-year', 'aria-live': 'off' });
  // Narrow screens replace the band rows with this selector (SPEC §5.3): stripes a few pixels
  // high are not usable touch targets.
  const phaseSelect = h('select', { class: 'tl-phase-select', 'aria-label': msg('timeline.phaseSelect') });
  phaseSelect.addEventListener('change', () => {
    const phase = view.phaseById.get(phaseSelect.value);
    if (phase) actions.selectPhase(phase);
  });

  const bands = h('div', { class: 'tl-bands', role: 'group', 'aria-label': msg('timeline.phases') });
  const ticks = h('div', { class: 'tl-ticks', 'aria-hidden': 'true' });
  const slider = h('input', {
    type: 'range',
    class: 'tl-slider',
    min: 0,
    max: SLIDER_STEPS,
    step: 1,
    'aria-label': msg('timeline.label'),
  });
  const track = h('div', { class: 'tl-track' }, bands, slider, ticks);
  let bandButtons = new Map<string, HTMLButtonElement>();
  let view = viewOf(store.get().model);

  slider.addEventListener('input', () => {
    // Snap to decades so the readout stays tidy while scrubbing.
    actions.setTime(Math.round(view.scale.toYear(slider.valueAsNumber / SLIDER_STEPS) / 10) * 10);
  });

  const buildScale = () => {
    const { phases, scale } = view;
    const lanes = assignLanes(phases);
    track.style.setProperty('--lanes', String(Math.max(1, ...[...lanes.values()].map((l) => l + 1))));
    bandButtons = new Map();
    phaseSelect.replaceChildren(
      h('option', { value: '', disabled: true }, msg('timeline.noPhase')),
      ...phases.map((p) => h('option', { value: p.id }, `${loc(p.title)} (${formatRange(p.start, p.end)})`)),
    );
    bands.replaceChildren(
      ...phases.map((p) => {
        const left = scale.toFraction(p.start);
        const button = h(
          'button',
          {
            type: 'button',
            class: 'tl-band',
            'data-lineage': p.lineage,
            title: `${loc(p.title)} (${formatRange(p.start, p.end)})`,
            style: `left:${percent(left)};width:${percent(scale.toFraction(p.end) - left)};--lane:${lanes.get(p.id)}`,
          },
          loc(p.title),
        );
        button.addEventListener('click', () => actions.selectPhase(p));
        bandButtons.set(p.id, button);
        return button;
      }),
    );
    ticks.replaceChildren(
      ...scale.ticks.map((y) =>
        h(
          'span',
          { class: 'tl-tick', 'data-minor': !scale.majorTicks.has(y), style: `left:${percent(scale.toFraction(y))}` },
          formatYear(y),
        ),
      ),
    );
  };

  new ResizeObserver(() => declutterTicks(ticks)).observe(ticks);

  root.append(
    h(
      'div',
      { class: 'tl' },
      h('div', { class: 'tl-controls' }, playButton, speedButton, yearLabel, phaseSelect),
      track,
      h('p', { class: 'tl-help' }, msg('timeline.help')),
    ),
  );

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target as HTMLElement;
    // Keys keep their native meaning on form controls that use them.
    if (target.closest('select')) return;
    // Space keeps its native meaning on controls that use it (buttons, checkboxes, disclosure).
    if (event.key === ' ' && !target.closest('button, input[type="checkbox"], summary, a')) {
      event.preventDefault();
      actions.togglePlay();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      if (event.shiftKey) actions.stepPhase(direction);
      else actions.setTime(store.get().t + direction * 100);
    }
  });

  const render = (state: AppState, prev?: AppState) => {
    const modelChanged = !prev || state.model !== prev.model;
    if (modelChanged) {
      view = viewOf(state.model);
      buildScale();
      declutterTicks(ticks);
    }
    if (modelChanged || state.t !== prev.t) {
      const fraction = view.scale.toFraction(state.t);
      slider.value = String(Math.round(fraction * SLIDER_STEPS));
      // Drives the filled part of the custom track.
      slider.style.setProperty('--progress', percent(fraction));
      const label = formatYear(state.t);
      slider.setAttribute('aria-valuetext', label);
      yearLabel.textContent = label;
    }
    if (modelChanged || state.phaseId !== prev.phaseId) {
      for (const [id, button] of bandButtons) {
        button.classList.toggle('is-active', id === state.phaseId);
        if (id === state.phaseId) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      }
      phaseSelect.value = state.phaseId ?? '';
    }
    if (!prev || state.playing !== prev.playing) {
      playButton.dataset.state = state.playing ? 'pause' : 'play';
      playButton.setAttribute('aria-label', msg(state.playing ? 'timeline.pause' : 'timeline.play'));
      playButton.setAttribute('aria-pressed', String(state.playing));
    }
    if (!prev || state.speed !== prev.speed) {
      speedButton.textContent = `${state.speed}×`;
      speedButton.setAttribute('aria-label', msg('timeline.speed', { speed: String(state.speed) }));
    }
  };
  render(store.get());
  store.subscribe(render);
}
