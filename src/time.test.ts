import { describe, expect, it } from 'vitest';
import { TIME_MAX, createTimeScale, formatRange, formatYear } from './time.ts';

describe('timeline scale', () => {
  const scale = createTimeScale();

  it('gives 4500–1500 BCE 60 % of the track', () => {
    expect(scale.toFraction(-1500) - scale.toFraction(-4500)).toBeCloseTo(0.6);
  });

  it('maps the ends and clamps outside the range', () => {
    expect(scale.min).toBe(-6000);
    expect(scale.ticks.slice(0, 3)).toEqual([-6000, -5000, -4500]);
    expect(scale.toFraction(-6000)).toBe(0);
    expect(scale.toFraction(TIME_MAX)).toBe(1);
    expect(scale.toFraction(-9000)).toBe(0);
    expect(scale.toYear(1.5)).toBe(TIME_MAX);
    expect(scale.clamp(-7000)).toBe(-6000);
  });

  it('round-trips years through fractions', () => {
    for (const y of [-6000, -5123, -4500, -3300, -1500, -200, 450, 800]) {
      expect(scale.toYear(scale.toFraction(y))).toBeCloseTo(y, 6);
    }
  });

  it('extends further back for models that start earlier, keeping the core layout', () => {
    const hybrid = createTimeScale(-6200);
    expect(hybrid.min).toBe(-6500);
    expect(hybrid.ticks.slice(0, 2)).toEqual([-6500, -4500]); // -6000/-5000 would crowd the labels
    const farming = createTimeScale(-7500);
    expect(farming.min).toBe(-7500);
    expect(farming.ticks.slice(0, 3)).toEqual([-7500, -6000, -4500]);
    expect(farming.toFraction(-4500)).toBeCloseTo(0.15);
    // Models starting after 6000 BCE keep the default start.
    expect(createTimeScale(-3000).min).toBe(-6000);
  });
});

describe('year formatting', () => {
  it('formats BCE/CE without a year zero', () => {
    expect(formatYear(-3300)).toBe('3300 BCE');
    expect(formatYear(-3300.4)).toBe('3300 BCE');
    expect(formatYear(500)).toBe('500 CE');
    expect(formatYear(0)).toBe('1 CE');
  });

  it('formats ranges within and across eras', () => {
    expect(formatRange(-4400, -4000)).toBe('4400–4000 BCE');
    expect(formatRange(100, 400)).toBe('100–400 CE');
    expect(formatRange(-200, 100)).toBe('200 BCE – 100 CE');
  });
});
