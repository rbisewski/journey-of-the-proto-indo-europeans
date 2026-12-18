import type { Year } from './data/schema.ts';
import { msg } from './i18n/index.ts';

/** Absolute bounds for any model's timeline; URL values outside are rejected. */
export const TIME_FLOOR: Year = -8000;
export const TIME_MAX: Year = 800;
/** The steppe model's start; other models may extend the timeline further back. */
const DEFAULT_MIN: Year = -6000;

/** Ticks after the compressed early segment; the same for every model. */
const CORE_TICKS: readonly Year[] = [-4500, -4000, -3500, -3000, -2500, -2000, -1500, -1000, 1, 800];
/** Minimum distance between early tick labels, as a fraction of the track. */
const MIN_TICK_GAP = 0.05;

export interface TimeScale {
  readonly min: Year;
  readonly max: Year;
  toFraction(y: number): number;
  toYear(f: number): Year;
  clamp(y: number): Year;
  readonly ticks: readonly Year[];
  /** Subset of ticks spaced far enough apart for narrow screens. */
  readonly majorTicks: ReadonlySet<Year>;
}

/**
 * Piecewise-linear timeline scale (SPEC §5.3): the 4500–1500 BCE core gets 60 % of the width,
 * everything before 4500 BCE shares 15 %. `earliest` extends the start for models whose
 * phases begin before 6000 BCE (rounded down to 500 years).
 */
export function createTimeScale(earliest: Year = DEFAULT_MIN): TimeScale {
  const min = Math.max(TIME_FLOOR, Math.min(DEFAULT_MIN, Math.floor(earliest / 500) * 500));
  const stops: readonly (readonly [Year, number])[] = [
    [min, 0],
    [-4500, 0.15],
    [-1500, 0.75],
    [TIME_MAX, 1],
  ];
  const clamp = (y: number) => Math.min(TIME_MAX, Math.max(min, y));
  const toFraction = (y: number) => {
    const year = clamp(y);
    for (let i = 1; i < stops.length; i++) {
      const [y1, f1] = stops[i]!;
      if (year <= y1) {
        const [y0, f0] = stops[i - 1]!;
        return f0 + ((year - y0) / (y1 - y0)) * (f1 - f0);
      }
    }
    return 1;
  };
  const toYear = (f: number) => {
    const frac = Math.min(1, Math.max(0, f));
    for (let i = 1; i < stops.length; i++) {
      const [y1, f1] = stops[i]!;
      if (frac <= f1) {
        const [y0, f0] = stops[i - 1]!;
        return y0 + ((frac - f0) / (f1 - f0)) * (y1 - y0);
      }
    }
    return TIME_MAX;
  };
  // Early ticks: whole millennia, but only where labels stay apart on the compressed segment.
  const early: Year[] = [min];
  const coreStart = toFraction(-4500);
  for (let y = Math.ceil((min + 1) / 1000) * 1000; y < -4500; y += 1000) {
    const f = toFraction(y);
    if (f - toFraction(early.at(-1)!) >= MIN_TICK_GAP && coreStart - f >= MIN_TICK_GAP) early.push(y);
  }
  return {
    min,
    max: TIME_MAX,
    toFraction,
    toYear,
    clamp,
    ticks: [...early, ...CORE_TICKS],
    majorTicks: new Set([min, -4000, -3000, -2000, TIME_MAX]),
  };
}

/** -3300 → "3300 BCE", 500 → "500 CE". The continuous timeline value 0 has no year; it shows as "1 CE". */
export function formatYear(y: Year): string {
  const year = Math.round(y);
  if (year < 0) return msg('era.bce', { year: String(-year) });
  return msg('era.ce', { year: String(year === 0 ? 1 : year) });
}

/** "4400–4000 BCE" when both ends share an era, otherwise "200 BCE – 100 CE". */
export function formatRange(start: Year, end: Year): string {
  if (start < 0 && end < 0) return msg('era.bce', { year: `${-start}–${-end}` });
  if (start > 0 && end > 0) return msg('era.ce', { year: `${start}–${end}` });
  return `${formatYear(start)} – ${formatYear(end)}`;
}
