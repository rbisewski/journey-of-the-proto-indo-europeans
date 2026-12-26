import '@fontsource-variable/fraunces';
import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/app.css';
import { loadContent, loadPolities } from './data/load.ts';
import type { PolityIndex } from './data/polities.ts';
import { reviewStatus } from './data/review.ts';
import { overlaysAt } from './data/overlays.ts';
import type { Camera, ModelId, Phase, StoryStep, Year } from './data/schema.ts';
import { nextPhase, phaseAt, prevPhase } from './data/select.ts';
import type { Highlight } from './globe/GlobeAdapter.ts';
import { GlobeGlAdapter } from './globe/GlobeGlAdapter.ts';
import { msg } from './i18n/index.ts';
import { createModelViews, type ModelView } from './model-view.ts';
import { LAYER_IDS, createStore, type AppState, type Speed } from './store.ts';
import { mountDetailCard } from './ui/detail-card.ts';
import { mountLanguageTree } from './ui/language-tree.ts';
import { mountLayersMenu } from './ui/layers-menu.ts';
import { mountModelSwitch } from './ui/model-switch.ts';
import { mountPhaseCard } from './ui/phase-card.ts';
import { mountSideTabs } from './ui/side-tabs.ts';
import { mountSourcesDrawer } from './ui/sources-drawer.ts';
import { mountStory } from './ui/story.ts';
import { mountTextView } from './ui/text-view.ts';
import { mountAbout } from './ui/about.ts';
import { mountBrand, mountChapterCaption, mountIntro } from './ui/intro.ts';
import { mountTimeline } from './ui/timeline.ts';
import { parseUrl, serializeUrl, type UrlState } from './url.ts';

const DEFAULT_MODEL: ModelId = 'steppe-2025';
const DEFAULT_CAMERA: Camera = { lat: 47, lng: 40, altitude: 2.5 };
const FLIGHT_MS = 2000;
/** Total model crossfade (half out, half in), SPEC §4.3. */
const CROSSFADE_MS = 600;
const YEARS_PER_SECOND = 100;
/** From the "Into history" window on, states change every few decades: play slower so labels stay readable. */
const HISTORY_FROM: Year = -600;
const HISTORY_YEARS_PER_SECOND = 20;
const URL_DEBOUNCE_MS = 250;
const STORY_STEP_KEY = 'pie.story.step';
/** Historical states start with the "Into history" window; fetch a little before it is reached. */
const POLITIES_FROM: Year = HISTORY_FROM;
const POLITIES_PREFETCH_YEARS = 300;
/** Reveal the globe even if the texture never reports ready (e.g. a failed request). */
const GLOBE_REVEAL_FALLBACK_MS = 4000;

function toHighlight(step: StoryStep): Highlight | null {
  const h = step.highlight;
  if (!h) return null;
  return { cultures: new Set(h.cultures), migrations: new Set(h.migrations), sites: new Set(h.sites) };
}

async function main(): Promise<void> {
  const { data, reviews } = await loadContent();
  const review = reviewStatus(data, reviews);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flightMs = reducedMotion ? 0 : FLIGHT_MS;
  const known = {
    phases: new Set(data.phases.map((p) => p.id)),
    models: new Set<string>(data.models.map((m) => m.id)),
  };
  const viewOf = createModelViews(data);

  /** Resolve a (possibly partial) URL state into a consistent time/phase/camera triple for a model. */
  const resolve = (url: UrlState, v: ModelView) => {
    const requested = url.phase ? v.phaseById.get(url.phase) : undefined;
    const t = v.scale.clamp(url.t ?? requested?.start ?? v.phases[0]?.start ?? v.scale.min);
    // An explicit phase wins only if it is actually active at t; otherwise derive it.
    const phase = requested && requested.start <= t && t <= requested.end ? requested : phaseAt(v.phases, t);
    const camera = url.camera ?? phase?.camera[0] ?? DEFAULT_CAMERA;
    return { t, phase, camera, cameraFromUrl: url.camera !== undefined };
  };

  const initialUrl = parseUrl(location.search, known);
  let view = viewOf(initialUrl.model ?? DEFAULT_MODEL);
  const initial = resolve(initialUrl, view);
  const store = createStore({
    t: initial.t,
    phaseId: initial.phase?.id ?? null,
    model: view.model,
    camera: initial.cameraFromUrl ? initial.camera : null,
    playing: false,
    speed: 1,
    layers: initialUrl.layers ?? LAYER_IDS,
    selection: null,
    story: null,
  });

  const globeEl = document.getElementById('globe')!;
  globeEl.setAttribute('aria-label', msg('globe.label'));
  const compact = matchMedia('(max-width: 800px), (max-height: 500px)').matches;
  const reveal = () => globeEl.classList.add('is-ready');
  window.setTimeout(reveal, GLOBE_REVEAL_FALLBACK_MS);
  const globe = new GlobeGlAdapter(globeEl, { initialCamera: initial.camera, reducedMotion, compact, onReady: reveal });
  globe.onCameraChange((camera) => store.set({ camera }));
  globe.onSelect((selection) => store.set({ selection }));

  let polities: PolityIndex | null = null;
  let politiesLoading = false;
  const renderOverlays = ({ model, t, phaseId, layers }: AppState) => {
    const frame = overlaysAt(data, model, t, phaseId);
    globe.setCultures(layers.includes('cultures') ? frame.cultures : []);
    globe.setMigrations(layers.includes('migrations') ? frame.migrations : []);
    globe.setSites(layers.includes('sites') ? frame.sites : []);
    const showPolities = layers.includes('polities');
    globe.setPolities(showPolities && polities ? polities.at(t) : []);
    if (showPolities && !polities && !politiesLoading && t >= POLITIES_FROM - POLITIES_PREFETCH_YEARS) {
      politiesLoading = true;
      void loadPolities(data).then((index) => {
        polities = index;
        renderOverlays(store.get());
      });
    }
  };
  renderOverlays(store.get());
  store.subscribe((state, prev) => {
    if (
      state.t !== prev.t ||
      state.model !== prev.model ||
      state.phaseId !== prev.phaseId ||
      state.layers !== prev.layers
    ) {
      renderOverlays(state);
    }
    if (state.selection !== prev.selection) globe.setSelection(state.selection);
  });

  /** Single entry point for time changes; flies the camera when the phase changes. */
  const goTo = (t: Year, phase: Phase | null, patch: Partial<AppState> = {}) => {
    const prevPhaseId = store.get().phaseId;
    const phaseId = phase?.id ?? null;
    if (phase && phaseId !== prevPhaseId) {
      const camera = phase.camera[0]!;
      globe.flyTo(camera, flightMs);
      store.set({ t, phaseId, camera, ...patch });
    } else {
      store.set({ t, phaseId, ...patch });
    }
  };
  const setTime = (t: Year) => {
    const clamped = view.scale.clamp(t);
    goTo(clamped, phaseAt(view.phases, clamped));
  };
  const selectPhase = (phase: Phase) => goTo(phase.start, phase, { playing: false });

  // Playback. `playUntil` lets story steps play a bounded stretch of time.
  let lastFrame = 0;
  let playUntil: Year | null = null;
  const frame = (now: number) => {
    const state = store.get();
    if (!state.playing) return;
    const dt = lastFrame ? (now - lastFrame) / 1000 : 0;
    lastFrame = now;
    const limit = playUntil ?? view.scale.max;
    const rate = state.t >= HISTORY_FROM ? HISTORY_YEARS_PER_SECOND : YEARS_PER_SECOND;
    const next = state.t + dt * rate * state.speed;
    if (next >= limit) {
      setTime(limit);
      stopPlayback();
      return;
    }
    setTime(next);
    requestAnimationFrame(frame);
  };
  const startPlayback = (until: Year | null = null) => {
    playUntil = until;
    lastFrame = 0;
    store.set({ playing: true });
    requestAnimationFrame(frame);
  };
  const stopPlayback = () => {
    playUntil = null;
    store.set({ playing: false });
  };

  // Model switching (SPEC §4.3). Leaving a model remembers its state; coming straight back
  // (without moving the timeline in between) restores it exactly.
  const remembered = new Map<ModelId, { t: Year; phaseId: string | null; camera: Camera; handoffT: Year }>();
  const applyModel = (model: ModelId) => {
    const prev = store.get();
    view = viewOf(model);
    const memory = remembered.get(model);
    const t = view.scale.clamp(prev.t);
    remembered.set(prev.model, {
      t: prev.t,
      phaseId: prev.phaseId,
      camera: prev.camera ?? globe.getCamera(),
      handoffT: t,
    });
    if (memory && memory.handoffT === prev.t) {
      store.set({ model, t: memory.t, phaseId: memory.phaseId, camera: memory.camera, selection: null });
      globe.flyTo(memory.camera, flightMs);
      return;
    }
    const phase = phaseAt(view.phases, t);
    const camera = phase?.camera[0];
    store.set({ model, t, phaseId: phase?.id ?? null, selection: null, ...(camera && { camera }) });
    if (camera) globe.flyTo(camera, flightMs);
  };
  const fadeOverlays = (from: number, to: number, ms: number) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      globe.setOverlayOpacity(from + (to - from) * k);
      if (k < 1) requestAnimationFrame(step);
      else resolve();
    };
    requestAnimationFrame(step);
    return promise;
  };
  let switching = Promise.resolve();
  const switchModel = (model: ModelId): Promise<void> => {
    switching = switching.then(async () => {
      if (model === store.get().model) return;
      stopPlayback();
      if (reducedMotion) {
        applyModel(model);
        return;
      }
      await fadeOverlays(1, 0, CROSSFADE_MS / 2);
      applyModel(model);
      await fadeOverlays(0, 1, CROSSFADE_MS / 2);
    });
    return switching;
  };

  // Story mode (SPEC §5.5).
  const { steps } = data.story;
  const enterStep = async (index: number) => {
    const step = steps[index]!;
    if (store.get().model !== data.story.model) await switchModel(data.story.model);
    stopPlayback();
    const phase = view.phaseById.get(step.phaseId)!;
    const camera = step.camera ?? phase.camera[0]!;
    store.set({ t: step.t, phaseId: phase.id, camera, selection: null, story: index });
    globe.flyTo(camera, flightMs);
    globe.setHighlight(toHighlight(step));
    localStorage.setItem(STORY_STEP_KEY, String(index));
    if (step.until !== undefined) startPlayback(step.until);
  };
  const exitStory = () => {
    stopPlayback();
    globe.setHighlight(null);
    store.set({ story: null });
  };

  mountTimeline(document.getElementById('timeline')!, store, viewOf, {
    setTime,
    selectPhase,
    stepPhase(direction) {
      const { t } = store.get();
      const target = direction > 0 ? nextPhase(view.phases, t) : prevPhase(view.phases, t);
      if (target) selectPhase(target);
    },
    togglePlay() {
      const { playing, t } = store.get();
      if (playing) {
        stopPlayback();
        return;
      }
      if (t >= view.scale.max) setTime(view.scale.min);
      startPlayback();
    },
    cycleSpeed() {
      const speeds: Speed[] = [1, 2, 4];
      const { speed } = store.get();
      store.set({ speed: speeds[(speeds.indexOf(speed) + 1) % speeds.length]! });
    },
  });

  const sources = new Map(data.sources.map((s) => [s.id, s]));
  const allPhases = new Map(data.phases.map((p) => [p.id, p]));
  mountBrand(document.getElementById('brand')!);
  mountPhaseCard(document.getElementById('phase-card')!, store, allPhases, sources, review, viewOf);
  mountChapterCaption(document.getElementById('chapter')!, store, viewOf, reducedMotion);
  mountDetailCard(document.getElementById('detail')!, store, data, sources, (id) => polities?.byId(id));

  const controls = document.getElementById('controls')!;
  mountLayersMenu(controls, store);
  mountModelSwitch(controls, store, data.models, sources, (model) => {
    if (store.get().story !== null) exitStory();
    void switchModel(model);
  });
  mountStory(controls, document.getElementById('story')!, store, data.story, allPhases, {
    start() {
      const saved = Number(localStorage.getItem(STORY_STEP_KEY));
      void enterStep(Number.isInteger(saved) && saved >= 0 && saved < steps.length ? saved : 0);
    },
    go: (index) => void enterStep(index),
    finish() {
      localStorage.removeItem(STORY_STEP_KEY);
      exitStory();
    },
    exit: exitStory,
  });

  const languagesPanel = document.getElementById('languages')!;
  const sourcesPanel = document.getElementById('sources')!;
  mountSideTabs(document.querySelector<HTMLElement>('#side .side-tabs')!, [
    { label: msg('tabs.phase'), panel: document.getElementById('phase-card')! },
    { label: msg('tabs.languages'), panel: languagesPanel },
    { label: msg('tabs.sources'), panel: sourcesPanel },
    { label: msg('tabs.about'), panel: document.getElementById('about')! },
  ]);
  mountLanguageTree(languagesPanel, store, data.languages, viewOf, {
    selectPhase,
    showAttestation({ firstAttested }) {
      if (!firstAttested?.siteId) return;
      const t = view.scale.clamp(firstAttested.year);
      goTo(t, phaseAt(view.phases, t), { playing: false, selection: { kind: 'site', id: firstAttested.siteId } });
    },
  });
  mountSourcesDrawer(sourcesPanel, store, data, viewOf);
  mountAbout(document.getElementById('about')!, review);
  mountIntro(
    document.querySelector<HTMLDialogElement>('#intro')!,
    { chapters: view.phases.length, sources: data.sources.length, models: data.models.length },
    { begin: () => void enterStep(0) },
  );
  mountTextView(
    controls,
    document.querySelector<HTMLDialogElement>('#text-view')!,
    store,
    data,
    viewOf,
    selectPhase,
  );

  // URL sync (SPEC §5.6): pushState on phase or model change, debounced replaceState otherwise.
  let restoring = false;
  let urlTimer: number | undefined;
  store.subscribe((state, prev) => {
    if (restoring) return;
    if ((state.phaseId !== prev.phaseId || state.model !== prev.model) && !state.playing) {
      window.clearTimeout(urlTimer);
      history.pushState(null, '', serializeUrl(state));
    } else if (
      state.t !== prev.t ||
      state.camera !== prev.camera ||
      state.phaseId !== prev.phaseId ||
      state.layers !== prev.layers
    ) {
      window.clearTimeout(urlTimer);
      urlTimer = window.setTimeout(() => history.replaceState(null, '', serializeUrl(store.get())), URL_DEBOUNCE_MS);
    }
  });
  window.addEventListener('popstate', () => {
    const url = parseUrl(location.search, known);
    view = viewOf(url.model ?? DEFAULT_MODEL);
    const target = resolve(url, view);
    if (store.get().story !== null) exitStory();
    restoring = true;
    store.set({
      model: view.model,
      t: target.t,
      phaseId: target.phase?.id ?? null,
      camera: target.camera,
      playing: false,
      ...(url.layers && { layers: url.layers }),
    });
    restoring = false;
    globe.flyTo(target.camera, flightMs);
  });
}

main().catch((error: unknown) => {
  console.error(error);
  document.getElementById('app')!.replaceChildren(
    Object.assign(document.createElement('p'), { className: 'fatal', textContent: msg('error.fatal') }),
  );
});
