import type { Camera, ModelId, Year } from './data/schema.ts';

export type Speed = 1 | 2 | 4;

export const LAYER_IDS = ['cultures', 'migrations', 'sites', 'polities'] as const;
export type LayerId = (typeof LAYER_IDS)[number];

export interface Selection {
  readonly kind: 'culture' | 'migration' | 'site' | 'polity';
  readonly id: string;
}

export interface AppState {
  /** Current timeline position (continuous; see time.ts for the year convention). */
  readonly t: Year;
  readonly phaseId: string | null;
  readonly model: ModelId;
  /** Last camera position reported by the globe; null until the user or a flight sets it. */
  readonly camera: Camera | null;
  readonly playing: boolean;
  readonly speed: Speed;
  /** Visible overlay layers (SPEC §5.2). */
  readonly layers: readonly LayerId[];
  /** Overlay item whose detail card is open. */
  readonly selection: Selection | null;
  /** Index of the current story step, or null outside story mode. */
  readonly story: number | null;
}

export type Listener = (state: AppState, prev: AppState) => void;

export interface Store {
  get(): AppState;
  set(patch: Partial<AppState>): void;
  subscribe(listener: Listener): () => void;
}

export function createStore(initial: AppState): Store {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch) {
      const prev = state;
      let changed = false;
      for (const key in patch) {
        if (!Object.is(patch[key as keyof AppState], prev[key as keyof AppState])) {
          changed = true;
          break;
        }
      }
      if (!changed) return;
      state = { ...prev, ...patch };
      for (const listener of listeners) listener(state, prev);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
