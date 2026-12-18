import { describe, expect, it } from 'vitest';
import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import {
  cultureFade,
  cultureGeometryAt,
  interpolateGreatCircle,
  overlaysAt,
  pathLengthDeg,
  truncatePath,
  type OverlayFrame,
} from './overlays.ts';
import type { Culture, Dataset } from './schema.ts';

const data = { sources, models, phases, cultures, migrations, sites, languages, story } as unknown as Dataset;
const yamnaya = data.cultures.find((c) => c.id === 'yamnaya')!;

describe('cultureFade', () => {
  it('is fully visible across the dated span and ramps just outside it', () => {
    expect(cultureFade(-3300, -2600, -3300)).toBe(1);
    expect(cultureFade(-3300, -2600, -2600)).toBe(1);
    // Window is min(100, 10 % of 700) = 70 years.
    expect(cultureFade(-3300, -2600, -3335)).toBeCloseTo(0.5);
    expect(cultureFade(-3300, -2600, -2565)).toBeCloseTo(0.5);
    expect(cultureFade(-3300, -2600, -3370)).toBe(0);
    expect(cultureFade(-3300, -2600, -2400)).toBe(0);
  });
});

describe('cultureGeometryAt', () => {
  const [kf0, kf1] = yamnaya.keyframes as [Culture['keyframes'][number], Culture['keyframes'][number]];

  it('reuses keyframe geometry objects outside the morph window', () => {
    expect(cultureGeometryAt(yamnaya.keyframes, -3300)).toBe(kf0.geometry);
    expect(cultureGeometryAt(yamnaya.keyframes, -3000)).toBe(kf1.geometry);
    expect(cultureGeometryAt(yamnaya.keyframes, -2700)).toBe(kf1.geometry);
  });

  it('interpolates vertex by vertex between keyframes', () => {
    const mid = cultureGeometryAt(yamnaya.keyframes, -3150);
    const a = kf0.geometry.coordinates[0]![0] as number[];
    const b = kf1.geometry.coordinates[0]![0] as number[];
    const m = mid.coordinates[0]![0] as number[];
    expect(m[0]).toBeCloseTo((a[0]! + b[0]!) / 2);
    expect(m[1]).toBeCloseTo((a[1]! + b[1]!) / 2);
  });
});

describe('great-circle paths', () => {
  it('interpolates along the equator and over the pole', () => {
    const [lng, lat] = interpolateGreatCircle([0, 0], [90, 0], 0.5);
    expect(lng).toBeCloseTo(45);
    expect(lat).toBeCloseTo(0);
    expect(interpolateGreatCircle([0, 80], [180, 80], 0.5)[1]).toBeCloseTo(90);
  });

  it('truncates by share of total length across segments', () => {
    const path: [number, number][] = [[0, 0], [10, 0], [40, 0]];
    expect(pathLengthDeg(path)).toBeCloseTo(40);
    const half = truncatePath(path, 0.5);
    expect(half).toHaveLength(3);
    expect(half[2]![0]).toBeCloseTo(20);
    const quarter = truncatePath(path, 0.25);
    expect(quarter).toHaveLength(2);
    expect(quarter[1]![0]).toBeCloseTo(10);
    expect(truncatePath(path, 1)).toBe(path);
    expect(truncatePath(path, 0)).toEqual([[0, 0]]);
  });
});

describe('overlaysAt', () => {
  const ids = <T>(items: T[], key: (item: T) => string) => items.map(key).sort();

  it('grows migrations from their start and keeps them while their phase is current', () => {
    const before = overlaysAt(data, 'steppe-2025', -3150, 'yamnaya');
    expect(before.migrations.find((m) => m.migration.id === 'yamnaya-west-danube')).toBeUndefined();

    const mid = overlaysAt(data, 'steppe-2025', -2950, 'yamnaya');
    const danube = mid.migrations.find((m) => m.migration.id === 'yamnaya-west-danube')!;
    expect(danube.progress).toBeCloseTo(0.5);

    const after = overlaysAt(data, 'steppe-2025', -2700, 'yamnaya');
    expect(after.migrations.find((m) => m.migration.id === 'yamnaya-west-danube')?.progress).toBe(1);

    // Same date, different phase context: finished routes of other phases are dropped.
    const otherPhase = overlaysAt(data, 'steppe-2025', -2700, 'anatolian-split');
    expect(otherPhase.migrations.find((m) => m.migration.id === 'yamnaya-west-danube')).toBeUndefined();
  });

  it('shows sites within their dates as active and phase sites as muted context', () => {
    const frame = overlaysAt(data, 'steppe-2025', -4500, 'clv-cline');
    const khvalynsk = frame.sites.find((s) => s.site.id === 'khvalynsk')!;
    expect(khvalynsk).toMatchObject({ active: true, pulse: true });
    const remontnoye = frame.sites.find((s) => s.site.id === 'remontnoye')!;
    expect(remontnoye).toMatchObject({ active: false, pulse: false });
    expect(ids(frame.sites, (s) => s.site.id)).not.toContain('kultepe-kanes');
  });

  it('includes cultures and migrations through their phases, per model', () => {
    const ids = (frame: OverlayFrame) => frame.cultures.map((c) => c.culture.id).sort();
    // Shared Yamnaya phase: present in the steppe and hybrid models, absent from the Anatolian model.
    expect(ids(overlaysAt(data, 'hybrid-2023', -3000, 'yamnaya'))).toContain('yamnaya');
    expect(ids(overlaysAt(data, 'anatolian-farming', -3000, null))).toEqual([]);
    // Model-specific phases stay out of other models even when their dates match.
    expect(ids(overlaysAt(data, 'steppe-2025', -6000, 'substrates'))).not.toContain('hybrid-homeland-area');
    expect(ids(overlaysAt(data, 'hybrid-2023', -6000, 'hybrid-homeland'))).toEqual(['hybrid-homeland-area']);
    const farming = overlaysAt(data, 'anatolian-farming', -5800, 'farming-spread');
    expect(farming.migrations.map((m) => m.migration.id)).toEqual(['farming-into-europe']);
  });
});
