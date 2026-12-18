import type { Dataset, Discipline, Reviewer, Reviews } from './schema.ts';

/** SPEC §10 (M7): every unit needs a current sign-off from each of these before release. */
export const REQUIRED_DISCIPLINES: readonly Discipline[] = ['archaeogenetics', 'historical-linguistics'];

export const UNIT_LANGUAGES = 'language-tree';
export const UNIT_MODELS = 'models';
/** Language classification of the historical states (the outlines are Cliopatria's). */
export const UNIT_POLITIES = 'historical-states';

/**
 * Review units: what one sign-off covers. A phase unit holds the phase and everything drawn or
 * narrated for it, so a reviewer approves exactly what the app shows for that phase.
 */
export function reviewUnits(data: Dataset): Map<string, unknown> {
  const units = new Map<string, unknown>();
  for (const phase of data.phases) {
    const inPhase = (item: { phaseIds: readonly string[] }) => item.phaseIds.includes(phase.id);
    units.set(phase.id, {
      phase,
      cultures: data.cultures.filter(inPhase),
      migrations: data.migrations.filter(inPhase),
      sites: data.sites.filter(inPhase),
      story: data.story.steps.filter((step) => step.phaseId === phase.id),
    });
  }
  units.set(UNIT_LANGUAGES, data.languages);
  units.set(UNIT_MODELS, data.models);
  units.set(UNIT_POLITIES, data.polityLanguages);
  return units;
}

/**
 * cyrb53 over the unit's JSON: 14 hex digits. Detects edits, not tampering; runs in the browser
 * too, so the app can tell current sign-offs from stale ones without a build step.
 */
export function contentHash(value: unknown): string {
  const text = JSON.stringify(value);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export interface ReviewEntry {
  reviewer: Reviewer;
  date: string;
}

export interface UnitReview {
  /** Sign-offs whose hash matches the current content. */
  current: ReviewEntry[];
  /** Sign-offs made before the content last changed. */
  stale: ReviewEntry[];
  /** Required disciplines without a current sign-off. */
  missing: Discipline[];
}

/** Review state of every unit. Assumes `reviews` passed `validateReviews`. */
export function reviewStatus(data: Dataset, reviews: Reviews): Map<string, UnitReview> {
  const reviewers = new Map(reviews.reviewers.map((r) => [r.id, r]));
  const status = new Map<string, UnitReview>();
  for (const [unit, content] of reviewUnits(data)) {
    const signoffs = reviews.signoffs.filter((s) => s.unit === unit);
    const hash = signoffs.length > 0 ? contentHash(content) : '';
    const entry: UnitReview = { current: [], stale: [], missing: [] };
    for (const s of signoffs) {
      (s.hash === hash ? entry.current : entry.stale).push({ reviewer: reviewers.get(s.reviewer)!, date: s.date });
    }
    entry.missing = REQUIRED_DISCIPLINES.filter((d) => !entry.current.some((e) => e.reviewer.discipline === d));
    status.set(unit, entry);
  }
  return status;
}
