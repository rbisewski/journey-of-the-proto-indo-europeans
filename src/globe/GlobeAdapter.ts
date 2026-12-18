import type { CultureFrame, MigrationFrame, SiteFrame } from '../data/overlays.ts';
import type { PolityFrame } from '../data/polities.ts';
import type { Camera } from '../data/schema.ts';
import type { Selection } from '../store.ts';

/** Overlay ids to emphasise; everything else is dimmed. */
export interface Highlight {
  readonly cultures: ReadonlySet<string>;
  readonly migrations: ReadonlySet<string>;
  readonly sites: ReadonlySet<string>;
}

/**
 * Rendering boundary (SPEC §7.2). The app talks only to this interface, so the
 * globe.gl implementation can be swapped (e.g. for CesiumJS) without touching UI code.
 */
export interface GlobeAdapter {
  /** Animate the camera to `camera` over `durationMs` (0 = cut). */
  flyTo(camera: Camera, durationMs: number): void;
  getCamera(): Camera;
  /** Called when the user finishes moving the camera (not during programmatic flights). */
  onCameraChange(listener: (camera: Camera) => void): void;
  setCultures(frames: readonly CultureFrame[]): void;
  setMigrations(frames: readonly MigrationFrame[]): void;
  setSites(frames: readonly SiteFrame[]): void;
  /** Historical states active at the current year. */
  setPolities(frames: readonly PolityFrame[]): void;
  /** Highlight the selected overlay item (or none). */
  setSelection(selection: Selection | null): void;
  /** Emphasise the given overlays (story mode) or clear with `null`. */
  setHighlight(highlight: Highlight | null): void;
  /** Global overlay opacity, used for crossfading between models. */
  setOverlayOpacity(opacity: number): void;
  /** Called when the user picks an overlay item, or `null` when clicking empty globe. */
  onSelect(listener: (selection: Selection | null) => void): void;
  destroy(): void;
}
