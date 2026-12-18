import { z } from 'zod';
import { classificationFor } from './polities.ts';
import { datasetSchema, polityRowSchema, reviewsSchema, type Dataset, type PolityRow, type Reviews } from './schema.ts';
import { phasesOf } from './select.ts';
import { reviewUnits } from './review.ts';

export type ValidationResult = { ok: true; data: Dataset } | { ok: false; errors: string[] };

/**
 * Full content validation (SPEC §6.4): schema shape plus cross-references that a
 * schema alone cannot express. Shared by the build-time script and dev-mode loading.
 */
export function validateDataset(raw: unknown): ValidationResult {
  const parsed = datasetSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }
  const data = parsed.data;
  const errors: string[] = [];

  const ids = (kind: string, items: readonly { id: string }[]) => {
    const seen = new Set<string>();
    for (const { id } of items) {
      if (seen.has(id)) errors.push(`${kind} "${id}": duplicate id`);
      seen.add(id);
    }
    return seen;
  };
  const sourceIds = ids('source', data.sources);
  const modelIds = ids('model', data.models);
  const phaseIds = ids('phase', data.phases);
  const cultureIds = ids('culture', data.cultures);
  ids('migration', data.migrations);
  const siteIds = ids('site', data.sites);
  const languageIds = ids('language', data.languages);

  const checkSources = (where: string, refs: readonly string[]) => {
    for (const ref of refs) {
      const id = ref.split(':', 1)[0]!;
      if (!sourceIds.has(id)) errors.push(`${where}: unknown source "${ref}"`);
    }
  };
  const checkRange = (where: string, start: number, end: number) => {
    if (start >= end) errors.push(`${where}: start (${start}) must be before end (${end})`);
  };
  const checkPhases = (where: string, refs: readonly string[]) => {
    for (const ref of refs) if (!phaseIds.has(ref)) errors.push(`${where}: unknown phase "${ref}"`);
  };
  const checkModels = (where: string, refs: readonly string[]) => {
    for (const ref of refs) if (!modelIds.has(ref)) errors.push(`${where}: unknown model "${ref}"`);
  };

  for (const m of data.models) checkSources(`model "${m.id}"`, m.sources);

  const orders = new Set<number>();
  for (const p of data.phases) {
    const where = `phase "${p.id}"`;
    checkRange(where, p.start, p.end);
    checkModels(where, p.models);
    if (orders.has(p.order)) errors.push(`${where}: duplicate order ${p.order}`);
    orders.add(p.order);
    [...p.evidence, ...p.debates].forEach((c, i) => checkSources(`${where} claim ${i + 1}`, c.sources));
  }

  for (const c of data.cultures) {
    const where = `culture "${c.id}"`;
    checkRange(where, c.start, c.end);
    checkPhases(where, c.phaseIds);
    checkSources(where, c.sources);
    let prevT = -Infinity;
    let prevVertices: number | null = null;
    for (const kf of c.keyframes) {
      if (kf.t <= prevT) errors.push(`${where}: keyframes must be strictly ascending by t`);
      if (kf.t < c.start || kf.t > c.end) {
        errors.push(`${where}: keyframe t=${kf.t} outside [${c.start}, ${c.end}]`);
      }
      prevT = kf.t;
      const polygons = kf.geometry.type === 'Polygon' ? [kf.geometry.coordinates] : kf.geometry.coordinates;
      for (const polygon of polygons) {
        polygon.forEach((ring, i) => {
          checkAntimeridian(where, ring, errors);
          // RFC 7946 right-hand rule: exterior rings counter-clockwise, holes clockwise.
          if (isClockwise(ring) !== (i > 0)) {
            errors.push(`${where}: keyframe t=${kf.t} ${i === 0 ? 'exterior ring must be counter-clockwise' : 'hole must be clockwise'} (RFC 7946)`);
          }
        });
      }
      // Keyframe morphing interpolates vertex by vertex, so all keyframes need identical shape.
      const vertices = polygons.flat().reduce((n, ring) => n + ring.length, 0);
      if (prevVertices !== null && vertices !== prevVertices) {
        errors.push(`${where}: keyframe t=${kf.t} has ${vertices} vertices, previous has ${prevVertices}`);
      }
      prevVertices = vertices;
    }
  }

  for (const m of data.migrations) {
    const where = `migration "${m.id}"`;
    checkRange(where, m.start, m.end);
    checkPhases(where, m.phaseIds);
    checkSources(where, m.sources);
    checkAntimeridian(where, m.path, errors);
  }

  for (const s of data.sites) {
    const where = `site "${s.id}"`;
    if (s.dates.start > s.dates.end) errors.push(`${where}: dates.start must not be after dates.end`);
    checkPhases(where, s.phaseIds);
    checkSources(where, s.sources);
    if (s.culture && !cultureIds.has(s.culture)) errors.push(`${where}: unknown culture "${s.culture}"`);
    if (s.ancestry) {
      const total = Object.values(s.ancestry).reduce((a, b) => a + b, 0);
      if (Math.abs(total - 1) > 0.02) errors.push(`${where}: ancestry proportions sum to ${total}, expected 1`);
    }
  }

  const roots = data.languages.filter((l) => !l.parent);
  if (data.languages.length && roots.length !== 1) {
    errors.push(`language tree: expected exactly one root, found ${roots.length}`);
  }
  const parentOf = new Map(data.languages.map((l) => [l.id, l.parent]));
  for (const l of data.languages) {
    const where = `language "${l.id}"`;
    if (l.parent && !languageIds.has(l.parent)) errors.push(`${where}: unknown parent "${l.parent}"`);
    checkPhases(where, l.phaseIds);
    if (l.firstAttested) {
      checkSources(where, l.firstAttested.sources);
      const site = l.firstAttested.siteId;
      if (site && !siteIds.has(site)) errors.push(`${where}: unknown site "${site}"`);
    }
    // Walk up the ancestry; revisiting a node means the parent links form a cycle.
    const seen = new Set<string>();
    for (let id: string | undefined = l.id; id; id = parentOf.get(id)) {
      if (seen.has(id)) {
        errors.push(`${where}: parent links form a cycle`);
        break;
      }
      seen.add(id);
    }
  }

  // Story steps must stay inside their phase's time on screen (until the next phase starts),
  // otherwise playback would switch the phase card away from the narration.
  if (!modelIds.has(data.story.model)) errors.push(`story: unknown model "${data.story.model}"`);
  const storyPhases = phasesOf(data.phases, data.story.model);
  const highlightIds = {
    cultures: cultureIds,
    migrations: new Set(data.migrations.map((m) => m.id)),
    sites: siteIds,
  };
  data.story.steps.forEach((step, i) => {
    const where = `story step ${i + 1}`;
    const index = storyPhases.findIndex((p) => p.id === step.phaseId);
    const phase = storyPhases[index];
    if (!phase) {
      errors.push(`${where}: phase "${step.phaseId}" is not in model "${data.story.model}"`);
      return;
    }
    const nextStart = storyPhases[index + 1]?.start;
    const last = step.until ?? step.t;
    if (step.t < phase.start || last > phase.end || (nextStart !== undefined && last >= nextStart)) {
      errors.push(`${where}: t..until must stay within phase "${phase.id}" and before the next phase starts`);
    }
    if (step.until !== undefined && step.until <= step.t) errors.push(`${where}: until must be after t`);
    for (const kind of ['cultures', 'migrations', 'sites'] as const) {
      for (const id of step.highlight?.[kind] ?? []) {
        if (!highlightIds[kind].has(id)) errors.push(`${where}: unknown ${kind.slice(0, -1)} "${id}"`);
      }
    }
  });

  data.polityLanguages.forEach((c) => {
    const where = `polity classification "${c.name}"${c.from !== undefined ? ` from ${c.from}` : ''}`;
    checkSources(where, c.sources);
    if (c.from !== undefined && c.until !== undefined && c.from > c.until) errors.push(`${where}: from must not be after until`);
  });

  return errors.length ? { ok: false, errors } : { ok: true, data };
}

/**
 * Generated polity rows (data/polities.geojson.json): shape, RFC 7946 winding, and exactly
 * one language classification per row.
 */
export function validatePolities(raw: unknown, data: Dataset): { ok: true; rows: PolityRow[] } | { ok: false; errors: string[] } {
  const parsed = z.array(polityRowSchema).safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.slice(0, 20).map((i) => `polities ${i.path.join('.')}: ${i.message}`) };
  }
  const rows = parsed.data;
  const errors: string[] = [];
  const ids = new Set<string>();
  const used = new Set<string>();
  for (const row of rows) {
    const where = `polity row "${row.id}"`;
    if (ids.has(row.id)) errors.push(`${where}: duplicate id`);
    ids.add(row.id);
    if (row.start > row.end) errors.push(`${where}: start must not be after end`);
    const matches = data.polityLanguages.filter((c) => classificationFor(row, [c]));
    if (matches.length !== 1) {
      errors.push(`${where}: needs exactly one classification for "${row.name}" in ${row.start}, found ${matches.length}`);
    }
    matches.forEach((c) => used.add(`${c.name} ${c.from}`));
    const polygons = row.geometry.type === 'Polygon' ? [row.geometry.coordinates] : row.geometry.coordinates;
    for (const polygon of polygons) {
      polygon.forEach((ring, i) => {
        checkAntimeridian(where, ring, errors);
        if (isClockwise(ring) !== (i > 0)) errors.push(`${where}: ring ${i} has the wrong winding (RFC 7946)`);
      });
    }
  }
  for (const c of data.polityLanguages) {
    if (!used.has(`${c.name} ${c.from}`)) errors.push(`polity classification "${c.name}": matches no polity row`);
  }
  return errors.length ? { ok: false, errors } : { ok: true, rows };
}

/** Shape of data/reviews.json plus references to reviewers and review units. */
export function validateReviews(raw: unknown, data: Dataset): { ok: true; reviews: Reviews } | { ok: false; errors: string[] } {
  const parsed = reviewsSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, errors: parsed.error.issues.map((i) => `reviews ${i.path.join('.')}: ${i.message}`) };
  }
  const reviews = parsed.data;
  const errors: string[] = [];
  const reviewerIds = new Set<string>();
  for (const { id } of reviews.reviewers) {
    if (reviewerIds.has(id)) errors.push(`reviewer "${id}": duplicate id`);
    reviewerIds.add(id);
  }
  const units = reviewUnits(data);
  const pairs = new Set<string>();
  for (const s of reviews.signoffs) {
    const where = `sign-off by "${s.reviewer}" for "${s.unit}"`;
    if (!reviewerIds.has(s.reviewer)) errors.push(`${where}: unknown reviewer`);
    if (!units.has(s.unit)) errors.push(`${where}: unknown review unit`);
    if (pairs.has(`${s.reviewer} ${s.unit}`)) errors.push(`${where}: duplicate sign-off`);
    pairs.add(`${s.reviewer} ${s.unit}`);
  }
  return errors.length ? { ok: false, errors } : { ok: true, reviews };
}

/** Planar shoelace sign in lng/lat; adequate for regional polygons that do not span a pole. */
function isClockwise(ring: readonly (readonly [number, number])[]): boolean {
  let sum = 0;
  for (let i = 1; i < ring.length; i++) {
    sum += (ring[i]![0] - ring[i - 1]![0]) * (ring[i]![1] + ring[i - 1]![1]);
  }
  return sum > 0;
}

/** Lines must be split at ±180°; a jump of more than 180° between vertices means they were not. */
function checkAntimeridian(where: string, points: readonly (readonly [number, number])[], errors: string[]) {
  for (let i = 1; i < points.length; i++) {
    if (Math.abs(points[i]![0] - points[i - 1]![0]) > 180) {
      errors.push(`${where}: crosses the antimeridian without being split`);
      return;
    }
  }
}
