import { Color, DoubleSide, ShaderMaterial } from 'three';
import type { Confidence, LineageId, PolityLanguage } from '../data/schema.ts';

/** Visual encoding of confidence (SPEC §4.1). Dash sizes are in degrees of arc. */
export interface ConfidenceStyle {
  /** Area fill opacity. */
  readonly opacity: number;
  /**
   * Route line opacity. Thin lines stay readable at lower confidence; the short-dash pattern
   * carries the difference instead.
   */
  readonly routeOpacity: number;
  /** Hatched polygon fill. */
  readonly hatch: boolean;
  /** Solid outline around polygons. */
  readonly outline: boolean;
  readonly dashDeg: number;
  readonly gapDeg: number;
}

export const CONFIDENCE_STYLE: Record<Confidence, ConfidenceStyle> = {
  high: { opacity: 1, routeOpacity: 1, hatch: false, outline: true, dashDeg: 3, gapDeg: 0.6 },
  medium: { opacity: 0.7, routeOpacity: 0.85, hatch: false, outline: false, dashDeg: 3, gapDeg: 0.6 },
  low: { opacity: 0.45, routeOpacity: 0.7, hatch: true, outline: false, dashDeg: 1.2, gapDeg: 1 },
  contested: { opacity: 0.45, routeOpacity: 0.7, hatch: true, outline: false, dashDeg: 1.2, gapDeg: 1 },
};

/** Base alpha of a culture fill at full confidence and full fade-in. */
export const CULTURE_FILL_ALPHA = 0.42;

const lineageColors = new Map<LineageId | PolityLanguage, string>();

/** Lineage colour from the CSS design tokens (single source of truth, SPEC §8). */
export function lineageColor(lineage: LineageId | PolityLanguage): string {
  let color = lineageColors.get(lineage);
  if (!color) {
    color = getComputedStyle(document.documentElement).getPropertyValue(`--lineage-${lineage}`).trim();
    lineageColors.set(lineage, color);
  }
  return color;
}

/** `#rrggbb` → `rgba(r,g,b,a)`, optionally mixed towards white by `lighten` (0–1). */
export function withAlpha(hex: string, alpha: number, lighten = 0): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * lighten);
  return `rgba(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)},${alpha.toFixed(3)})`;
}

/** Historical states: fill and outline strength by language class and confidence. */
export interface PolityStyle {
  readonly fill: number;
  readonly stroke: number;
  readonly hatch: boolean;
}

export function polityStyle(language: PolityLanguage, confidence: Confidence): PolityStyle {
  // Context only: faint, so non-Indo-European states frame the coloured ones without competing.
  if (language === 'non-ie') return { fill: 0.08, stroke: 0.35, hatch: false };
  if (language === 'unknown') return { fill: 0.12, stroke: 0.35, hatch: true };
  if (language === 'mixed') return { fill: 0.4, stroke: 0.7, hatch: true };
  const uncertain = confidence === 'low' || confidence === 'contested';
  const base = language === 'mixed-ie' ? 0.32 : 0.45;
  return {
    fill: base * (confidence === 'high' ? 1 : 0.8),
    stroke: confidence === 'high' ? 0.85 : uncertain ? 0.55 : 0.7,
    hatch: uncertain,
  };
}

/**
 * Culture cap material. Stripes are computed from object-space position, so no UVs are
 * needed on the polygon geometry; `hatch` = 0 renders a flat fill.
 */
export function createCapMaterial(color: string, hatch: boolean): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      color: { value: new Color(color) },
      opacity: { value: 0 },
      hatch: { value: hatch ? 1 : 0 },
    },
    vertexShader: /* glsl */ `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      varying vec3 vPos;
      void main() {
        vPos = position;
        #include <begin_vertex>
        #include <project_vertex>
        #include <logdepthbuf_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform float opacity;
      uniform float hatch;
      varying vec3 vPos;
      #include <logdepthbuf_pars_fragment>
      void main() {
        #include <logdepthbuf_fragment>
        float stripe = step(0.5, fract((vPos.x - vPos.y + vPos.z) * 1.6));
        gl_FragColor = vec4(color, opacity * mix(1.0, mix(0.15, 1.0, stripe), hatch));
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}
