// No UI imports: the Node validation scripts load this module.
import type { PolityClassification, PolityRow, Year } from './schema.ts';

/** A polity row to draw, with the language classification that applies to it. */
export interface PolityFrame {
  readonly row: PolityRow;
  readonly classification: PolityClassification;
}

/**
 * The classification for a polity row: the entry with the row's name whose optional
 * `from`/`until` window contains the row's start year. Validation guarantees exactly one.
 */
export function classificationFor(
  row: Pick<PolityRow, 'name' | 'start'>,
  classifications: readonly PolityClassification[],
): PolityClassification | undefined {
  return classifications.find(
    (c) => c.name === row.name && (c.from ?? -Infinity) <= row.start && row.start <= (c.until ?? Infinity),
  );
}

export interface PolityIndex {
  /** Rows whose span contains `t` (Cliopatria spans are inclusive). */
  at(t: Year): PolityFrame[];
  byId(id: string): PolityFrame | undefined;
}

/** Classify every row once, so per-frame lookups only filter by year. */
export function indexPolities(rows: readonly PolityRow[], classifications: readonly PolityClassification[]): PolityIndex {
  const frames = rows.map((row) => ({ row, classification: classificationFor(row, classifications)! }));
  const ids = new Map(frames.map((f) => [f.row.id, f]));
  return {
    at(t) {
      const year = Math.round(t);
      return frames.filter(({ row }) => row.start <= year && year <= row.end);
    },
    byId: (id) => ids.get(id),
  };
}
