import type { Dataset, ModelId, Phase, Year } from './schema.ts';

/** Phases of a model, ordered by start year (ties broken by `order`). */
export function phasesOf(phases: readonly Phase[], model: ModelId): Phase[] {
  return phases
    .filter((p) => p.models.includes(model))
    .sort((a, b) => a.start - b.start || a.order - b.order);
}

/**
 * The phase shown at year `t`: among phases active at `t`, the one that started most recently.
 * This makes overlapping phases hand over in chronological order during playback.
 */
export function phaseAt(sorted: readonly Phase[], t: Year): Phase | null {
  let best: Phase | null = null;
  for (const p of sorted) {
    if (p.start > t) break;
    if (t <= p.end) best = p;
  }
  return best;
}

/** First phase starting strictly after `t`. */
export function nextPhase(sorted: readonly Phase[], t: Year): Phase | null {
  return sorted.find((p) => p.start > t) ?? null;
}

/** Last phase starting strictly before `t`. */
export function prevPhase(sorted: readonly Phase[], t: Year): Phase | null {
  return sorted.findLast((p) => p.start < t) ?? null;
}

/**
 * Source ids cited by a phase: its claims plus the cultures, routes, sites and language
 * attestations linked to it. Figure suffixes ("R1:Fig.2") collapse to the source id.
 */
export function sourcesForPhase(data: Dataset, phaseId: string): Set<string> {
  const ids = new Set<string>();
  const add = (refs: readonly string[]) => {
    for (const ref of refs) ids.add(ref.split(':', 1)[0]!);
  };
  const phase = data.phases.find((p) => p.id === phaseId);
  if (phase) for (const claim of [...phase.evidence, ...phase.debates]) add(claim.sources);
  for (const item of [...data.cultures, ...data.migrations, ...data.sites]) {
    if (item.phaseIds.includes(phaseId)) add(item.sources);
  }
  for (const language of data.languages) {
    if (language.firstAttested && language.phaseIds.includes(phaseId)) add(language.firstAttested.sources);
  }
  return ids;
}