import { describe, expect, it } from 'vitest';
import { parseUrl, serializeUrl } from './url.ts';

const known = { phases: new Set(['yamnaya', 'clv-cline']), models: new Set(['steppe-2025']) };

describe('URL state', () => {
  it('round-trips app state', () => {
    const state = {
      t: -3000,
      phaseId: 'yamnaya',
      model: 'steppe-2025' as const,
      camera: { lat: 48.123, lng: 45.987, altitude: 2.3 },
      layers: ['cultures', 'sites'] as const,
    };
    expect(parseUrl(serializeUrl(state), known)).toEqual({
      t: -3000,
      phase: 'yamnaya',
      model: 'steppe-2025',
      camera: { lat: 48.12, lng: 45.99, altitude: 2.3 },
      layers: ['cultures', 'sites'],
    });
  });

  it('drops unknown ids, out-of-range numbers and partial cameras', () => {
    expect(parseUrl('?t=-99999&phase=atlantis&model=nope&lat=48&lng=40', known)).toEqual({});
    expect(parseUrl('?t=abc&lat=91&lng=40&alt=2', known)).toEqual({});
    expect(parseUrl('?t=', known)).toEqual({});
  });

  it('keeps only known layers and treats an empty list as all layers off', () => {
    expect(parseUrl('?layers=sites,bogus,cultures', known)).toEqual({ layers: ['cultures', 'sites'] });
    expect(parseUrl('?layers=', known)).toEqual({ layers: [] });
  });

  it('accepts a phase-only deep link', () => {
    expect(parseUrl('?phase=clv-cline', known)).toEqual({ phase: 'clv-cline' });
  });
});
