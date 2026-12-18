import { describe, expect, it } from 'vitest';
import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import polityLanguages from '../../data/polity-languages.json';
import { validateDataset } from './validate.ts';

/** Deep copy of the shipped dataset that a test can corrupt. */
const dataset = () =>
  structuredClone({ sources, models, phases, cultures, migrations, sites, languages, story, polityLanguages });

function errorsOf(raw: unknown): string[] {
  const result = validateDataset(raw);
  return result.ok ? [] : result.errors;
}

describe('validateDataset', () => {
  it('accepts the shipped content', () => {
    expect(errorsOf(dataset())).toEqual([]);
  });

  it('rejects a claim without sources', () => {
    const raw = dataset();
    raw.phases[0]!.evidence[0]!.sources = [];
    expect(errorsOf(raw).join('\n')).toMatch(/every claim needs at least one source/);
  });

  it('rejects references to sources missing from the bibliography', () => {
    const raw = dataset();
    raw.sites[0]!.sources = ['R999:Fig.2'];
    expect(errorsOf(raw)).toContain(`site "${raw.sites[0]!.id}": unknown source "R999:Fig.2"`);
  });

  it('rejects dangling phase references', () => {
    const raw = dataset();
    raw.migrations[0]!.phaseIds = ['no-such-phase'];
    expect(errorsOf(raw)).toContain(`migration "${raw.migrations[0]!.id}": unknown phase "no-such-phase"`);
  });

  it('rejects inverted date ranges and year 0', () => {
    const raw = dataset();
    const phase = raw.phases[1]!;
    [phase.start, phase.end] = [phase.end, phase.start];
    expect(errorsOf(raw)).toContain(`phase "${phase.id}": start (${phase.start}) must be before end (${phase.end})`);

    const zero = dataset();
    zero.sites[0]!.dates.start = 0;
    expect(errorsOf(zero).join('\n')).toMatch(/year 0 does not exist/);
  });

  it('rejects keyframes outside the culture lifetime or with mismatched vertex counts', () => {
    const raw = dataset();
    const yamnaya = raw.cultures.find((c) => c.id === 'yamnaya')!;
    yamnaya.keyframes[1]!.t = -2000;
    yamnaya.keyframes[1]!.geometry.coordinates[0]!.splice(1, 1);
    const errors = errorsOf(raw);
    expect(errors).toContain('culture "yamnaya": keyframe t=-2000 outside [-3300, -2600]');
    expect(errors).toContain('culture "yamnaya": keyframe t=-2000 has 12 vertices, previous has 13');
  });

  it('rejects paths that cross the antimeridian without being split', () => {
    const raw = dataset();
    raw.migrations[0]!.path = [[179, 60], [-179, 61]];
    expect(errorsOf(raw)).toContain(`migration "${raw.migrations[0]!.id}": crosses the antimeridian without being split`);
  });

  it('rejects clockwise exterior rings (RFC 7946 winding)', () => {
    const raw = dataset();
    const ring = raw.cultures.find((c) => c.id === 'serednii-stih')!.keyframes[0]!.geometry.coordinates[0]!;
    ring.reverse();
    expect(errorsOf(raw)).toContain(
      'culture "serednii-stih": keyframe t=-4700 exterior ring must be counter-clockwise (RFC 7946)',
    );
  });

  it('rejects broken language trees', () => {
    const raw = dataset();
    const anatolian = raw.languages.find((l) => l.id === 'anatolian')!;
    const root = raw.languages.find((l) => l.id === 'proto-indo-anatolian')! as { parent?: string };
    root.parent = 'hittite'; // hittite → anatolian → proto-indo-anatolian → hittite
    anatolian.phaseIds = ['nope'];
    const errors = errorsOf(raw);
    expect(errors).toContain('language tree: expected exactly one root, found 0');
    expect(errors).toContain('language "hittite": parent links form a cycle');
    expect(errors).toContain('language "anatolian": unknown phase "nope"');
  });

  it('rejects story steps that would play into the next phase or reference unknown overlays', () => {
    const raw = dataset();
    const yamnayaStep = raw.story.steps.find((s) => s.phaseId === 'yamnaya')!;
    // afanasievo starts at -3100 and would take over the phase card mid-step.
    Object.assign(yamnayaStep, { until: -3100, highlight: { cultures: ['atlantis'] } });
    raw.story.steps[0]!.phaseId = 'hybrid-homeland'; // not in the story's model
    const errors = errorsOf(raw);
    const n = raw.story.steps.indexOf(yamnayaStep) + 1;
    expect(errors).toContain(`story step ${n}: t..until must stay within phase "yamnaya" and before the next phase starts`);
    expect(errors).toContain(`story step ${n}: unknown culture "atlantis"`);
    expect(errors).toContain('story step 1: phase "hybrid-homeland" is not in model "steppe-2025"');
  });
});
