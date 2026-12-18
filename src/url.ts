import type { Camera, ModelId, Year } from './data/schema.ts';
import { LAYER_IDS, type LayerId } from './store.ts';
import { TIME_FLOOR, TIME_MAX } from './time.ts';

/** App state mirrored in the query string (SPEC §5.6). Every field is optional and validated. */
export interface UrlState {
  t?: Year;
  phase?: string;
  model?: ModelId;
  camera?: Camera;
  /** Present only if the link carries `layers=` (an empty value means all layers off). */
  layers?: LayerId[];
}

function num(params: URLSearchParams, key: string, min: number, max: number): number | undefined {
  const raw = params.get(key);
  if (raw === null || raw.trim() === '') return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value >= min && value <= max ? value : undefined;
}

/**
 * Parse a query string. Unknown phases/models and out-of-range numbers are dropped,
 * so a stale or hand-edited link degrades to defaults instead of breaking the app.
 */
export function parseUrl(
  search: string,
  known: { phases: ReadonlySet<string>; models: ReadonlySet<string> },
): UrlState {
  const params = new URLSearchParams(search);
  const state: UrlState = {};

  const t = num(params, 't', TIME_FLOOR, TIME_MAX);
  if (t !== undefined) state.t = Math.round(t);

  const phase = params.get('phase');
  if (phase && known.phases.has(phase)) state.phase = phase;

  const model = params.get('model');
  if (model && known.models.has(model)) state.model = model as ModelId;

  const lat = num(params, 'lat', -90, 90);
  const lng = num(params, 'lng', -180, 180);
  const altitude = num(params, 'alt', 0.05, 20);
  if (lat !== undefined && lng !== undefined && altitude !== undefined) {
    state.camera = { lat, lng, altitude };
  }

  const layers = params.get('layers');
  if (layers !== null) {
    const requested = new Set(layers.split(','));
    state.layers = LAYER_IDS.filter((id) => requested.has(id));
  }
  return state;
}

const round = (n: number, digits: number) => Number(n.toFixed(digits));

export function serializeUrl(state: {
  t: Year;
  phaseId: string | null;
  model: ModelId;
  camera: Camera | null;
  layers: readonly LayerId[];
}): string {
  const params = new URLSearchParams();
  params.set('t', String(Math.round(state.t)));
  if (state.phaseId) params.set('phase', state.phaseId);
  params.set('model', state.model);
  if (state.camera) {
    params.set('lat', String(round(state.camera.lat, 2)));
    params.set('lng', String(round(state.camera.lng, 2)));
    params.set('alt', String(round(state.camera.altitude, 2)));
  }
  params.set('layers', state.layers.join(','));
  // Commas are legal in a query string; keep `layers=cultures,sites` readable.
  return `?${params}`.replaceAll('%2C', ',');
}
