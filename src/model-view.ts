import type { Dataset, ModelId, Phase } from './data/schema.ts';
import { phasesOf } from './data/select.ts';
import { createTimeScale, type TimeScale } from './time.ts';

/** Everything derived from the active model: its phases in timeline order and its time scale. */
export interface ModelView {
  readonly model: ModelId;
  readonly phases: readonly Phase[];
  readonly phaseById: ReadonlyMap<string, Phase>;
  readonly scale: TimeScale;
}

export function createModelViews(data: Dataset): (model: ModelId) => ModelView {
  const cache = new Map<ModelId, ModelView>();
  return (model) => {
    let view = cache.get(model);
    if (!view) {
      const phases = phasesOf(data.phases, model);
      view = {
        model,
        phases,
        phaseById: new Map(phases.map((p) => [p.id, p])),
        scale: createTimeScale(phases[0]?.start),
      };
      cache.set(model, view);
    }
    return view;
  };
}
