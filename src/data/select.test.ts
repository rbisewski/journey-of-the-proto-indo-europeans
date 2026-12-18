import { describe, expect, it } from 'vitest';
import sources from '../../data/sources.json';
import models from '../../data/models.json';
import phases from '../../data/phases.json';
import cultures from '../../data/cultures.geojson.json';
import migrations from '../../data/migrations.json';
import sites from '../../data/sites.json';
import languages from '../../data/languages.json';
import story from '../../data/story.json';
import type { Dataset, Phase } from './schema.ts';
import { nextPhase, phaseAt, phasesOf, prevPhase, sourcesForPhase } from './select.ts';

const dataset = () => ({ sources, models, phases, cultures, migrations, sites, languages, story });

const sorted = phasesOf(phases as Phase[], 'steppe-2025');
const idAt = (t: number) => phaseAt(sorted, t)?.id ?? null;

describe('phaseAt', () => {
  it('picks the most recently started of overlapping phases', () => {
    // anatolian-split (-4400…-1900) overlaps dnipro-cline (-4300…-3500) and yamnaya (-3300…-2600).
    expect(idAt(-4350)).toBe('anatolian-split');
    expect(idAt(-4300)).toBe('dnipro-cline');
    expect(idAt(-3400)).toBe('anatolian-split');
    expect(idAt(-3200)).toBe('yamnaya');
    expect(idAt(-3000)).toBe('afanasievo');
    // Germanic (from -2050) yields to later-starting chapters while it is still running.
    expect(idAt(-2000)).toBe('germanic');
    expect(idAt(-1700)).toBe('indo-iranian-south');
  });

  it('hands over at a shared boundary to the phase that starts there', () => {
    expect(idAt(-4500)).toBe('clv-cline');
  });

  it('returns null before the first phase and after the last one ends', () => {
    expect(idAt(-6500)).toBeNull();
    expect(idAt(900)).toBeNull();
  });
});

describe('phase stepping', () => {
  it('moves to the next and previous phase start', () => {
    expect(nextPhase(sorted, -4400)?.id).toBe('dnipro-cline');
    expect(prevPhase(sorted, -4400)?.id).toBe('clv-cline');
    expect(prevPhase(sorted, -4350)?.id).toBe('anatolian-split');
    expect(nextPhase(sorted, -3300)?.id).toBe('afanasievo');
    expect(nextPhase(sorted, -600)).toBeNull();
    expect(prevPhase(sorted, -6000)).toBeNull();
  });
});

describe('sourcesForPhase', () => {
  it('collects claim, overlay and attestation sources without figure suffixes', () => {
    const data = dataset() as unknown as Dataset;
    const ids = sourcesForPhase(data, 'attestation');
    // R25 comes from the Kaneš claim, R18 from the Tocharian claim and the Kucha site.
    expect(ids).toContain('R25');
    expect(ids).toContain('R18');
    expect([...ids].every((id) => /^R\d+$/.test(id))).toBe(true);
    expect(sourcesForPhase(data, 'no-such-phase').size).toBe(0);
  });
});
