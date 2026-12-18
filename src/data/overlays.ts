import type { Culture, Dataset, Migration, ModelId, Site, Year } from './schema.ts';

type LngLat = [lng: number, lat: number];
type Ring = LngLat[];
export type Geometry = Culture['keyframes'][number]['geometry'];

/** Fade window for culture extents; dates are approximate, so the fade straddles start/end. */
export const MAX_FADE_YEARS = 100;
/** How long after a site's first date its pulse ring keeps running. */
export const PULSE_YEARS = 150;

export interface CultureFrame {
  readonly culture: Culture;
  /** Same object as a keyframe geometry outside morph windows, so renderers can skip rebuilds. */
  readonly geometry: Geometry;
  /** 0–1 fade factor, before confidence styling. */
  readonly fade: number;
}

export interface MigrationFrame {
  readonly migration: Migration;
  /** 0–1 share of the route travelled at this time. */
  readonly progress: number;
  /** Route truncated at `progress`; the original `path` array once complete. */
  readonly points: readonly LngLat[];
}

export interface SiteFrame {
  readonly site: Site;
  /** The site's own dates include the current time (otherwise shown muted for phase context). */
  readonly active: boolean;
  readonly pulse: boolean;
}

export interface OverlayFrame {
  readonly cultures: CultureFrame[];
  readonly migrations: MigrationFrame[];
  readonly sites: SiteFrame[];
}

/** 1 within [start, end]; linear ramps over at most MAX_FADE_YEARS just outside it; 0 elsewhere. */
export function cultureFade(start: Year, end: Year, t: Year): number {
  const w = Math.min(MAX_FADE_YEARS, (end - start) * 0.1);
  if (t < start) return Math.max(0, 1 - (start - t) / w);
  if (t > end) return Math.max(0, 1 - (t - end) / w);
  return 1;
}

const lerpRing = (a: Ring, b: Ring, f: number): Ring =>
  a.map(([lng, lat], i) => [lng + (b[i]![0] - lng) * f, lat + (b[i]![1] - lat) * f]);

/**
 * Culture outline at `t`: the first/last keyframe outside the keyframe span, otherwise a
 * vertex-wise interpolation (the validator guarantees matching vertex counts).
 */
export function cultureGeometryAt(keyframes: Culture['keyframes'], t: Year): Geometry {
  const first = keyframes[0]!;
  if (t <= first.t) return first.geometry;
  for (let i = 1; i < keyframes.length; i++) {
    const b = keyframes[i]!;
    if (t >= b.t) continue;
    const a = keyframes[i - 1]!;
    const f = (t - a.t) / (b.t - a.t);
    if (a.geometry.type === 'Polygon' && b.geometry.type === 'Polygon') {
      const bRings = b.geometry.coordinates;
      return { type: 'Polygon', coordinates: a.geometry.coordinates.map((r, j) => lerpRing(r, bRings[j]!, f)) };
    }
    if (a.geometry.type === 'MultiPolygon' && b.geometry.type === 'MultiPolygon') {
      const bPolys = b.geometry.coordinates;
      return {
        type: 'MultiPolygon',
        coordinates: a.geometry.coordinates.map((poly, p) => poly.map((r, j) => lerpRing(r, bPolys[p]![j]!, f))),
      };
    }
    return f < 0.5 ? a.geometry : b.geometry;
  }
  return keyframes.at(-1)!.geometry;
}

const RAD = Math.PI / 180;

function toVec([lng, lat]: LngLat): [number, number, number] {
  const cosLat = Math.cos(lat * RAD);
  return [cosLat * Math.cos(lng * RAD), cosLat * Math.sin(lng * RAD), Math.sin(lat * RAD)];
}

function angleBetween(a: [number, number, number], b: [number, number, number]): number {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.acos(Math.min(1, Math.max(-1, dot)));
}

/** Point a fraction `f` of the way along the great circle from `a` to `b`. */
export function interpolateGreatCircle(a: LngLat, b: LngLat, f: number): LngLat {
  const va = toVec(a);
  const vb = toVec(b);
  const omega = angleBetween(va, vb);
  if (omega < 1e-9) return [a[0], a[1]];
  const sa = Math.sin((1 - f) * omega) / Math.sin(omega);
  const sb = Math.sin(f * omega) / Math.sin(omega);
  const x = sa * va[0] + sb * vb[0];
  const y = sa * va[1] + sb * vb[1];
  const z = sa * va[2] + sb * vb[2];
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

/** Total great-circle length of a path in degrees. */
export function pathLengthDeg(path: readonly LngLat[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) total += angleBetween(toVec(path[i - 1]!), toVec(path[i]!));
  return total / RAD;
}

/** Leading part of `path` covering `progress` (0–1) of its great-circle length. */
export function truncatePath(path: readonly LngLat[], progress: number): readonly LngLat[] {
  if (progress >= 1) return path;
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const len = angleBetween(toVec(path[i - 1]!), toVec(path[i]!));
    lengths.push(len);
    total += len;
  }
  let remaining = Math.max(0, progress) * total;
  const out: LngLat[] = [path[0]!];
  for (let i = 0; i < lengths.length; i++) {
    const len = lengths[i]!;
    if (remaining >= len) {
      out.push(path[i + 1]!);
      remaining -= len;
      continue;
    }
    if (remaining > 0) out.push(interpolateGreatCircle(path[i]!, path[i + 1]!, remaining / len));
    break;
  }
  return out;
}

/**
 * Everything to draw at time `t` (SPEC §5.2):
 * - cultures inside their (faded) lifetime;
 * - migrations from their start, growing to their end, kept while one of their phases is current;
 * - sites within their dates, or muted while one of their phases is current.
 * Cultures and migrations belong to a model through their phases; sites are shared by all models.
 */
export function overlaysAt(data: Dataset, model: ModelId, t: Year, phaseId: string | null): OverlayFrame {
  const inModel = new Set<string>();
  for (const phase of data.phases) if (phase.models.includes(model)) inModel.add(phase.id);
  const belongs = (phaseIds: readonly string[]) => phaseIds.some((id) => inModel.has(id));

  const cultures: CultureFrame[] = [];
  for (const culture of data.cultures) {
    if (!belongs(culture.phaseIds)) continue;
    const fade = cultureFade(culture.start, culture.end, t);
    if (fade > 0) cultures.push({ culture, geometry: cultureGeometryAt(culture.keyframes, t), fade });
  }

  const migrations: MigrationFrame[] = [];
  for (const migration of data.migrations) {
    if (!belongs(migration.phaseIds) || t < migration.start) continue;
    if (t > migration.end && !(phaseId && migration.phaseIds.includes(phaseId))) continue;
    const progress = Math.min(1, (t - migration.start) / (migration.end - migration.start));
    const points = truncatePath(migration.path, progress);
    if (points.length >= 2) migrations.push({ migration, progress, points });
  }

  const sites: SiteFrame[] = [];
  for (const site of data.sites) {
    const active = site.dates.start <= t && t <= site.dates.end;
    if (!active && !(phaseId && site.phaseIds.includes(phaseId))) continue;
    sites.push({ site, active, pulse: active && t - site.dates.start < PULSE_YEARS });
  }

  return { cultures, migrations, sites };
}
