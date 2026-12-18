import Globe, { type GlobeInstance } from 'globe.gl';
import type { BufferGeometry, MeshPhongMaterial, PerspectiveCamera, Points, PointsMaterial, ShaderMaterial } from 'three';
import { pathLengthDeg, type CultureFrame, type Geometry, type MigrationFrame, type SiteFrame } from '../data/overlays.ts';
import type { PolityFrame } from '../data/polities.ts';
import { polityLanguageLabel } from '../ui/citations.ts';
import type { Camera, Confidence } from '../data/schema.ts';
import { loc, msg, type MessageKey } from '../i18n/index.ts';
import type { Selection } from '../store.ts';
import { formatRange } from '../time.ts';
import type { GlobeAdapter, Highlight } from './GlobeAdapter.ts';
import { createRouteHead, createStarfield } from './scenery.ts';
import {
  CONFIDENCE_STYLE,
  CULTURE_FILL_ALPHA,
  createCapMaterial,
  lineageColor,
  polityStyle,
  withAlpha,
  type PolityStyle,
} from './styles.ts';

const AUTO_ROTATE_RESUME_MS = 20_000;
const textureUrl = (file: string) => `${import.meta.env.BASE_URL}textures/${file}`;

/** Altitudes (fraction of globe radius) keep layers from z-fighting: cultures < paths < sites. */
const POLITY_ALT = 0.0025;
const CULTURE_BASE_ALT = 0.004;
const CULTURE_ALT_STEP = 0.0012;
const PATH_ALT = 0.014;
const SITE_ALT = 0.016;
/** Dash travel speed along migration routes, in degrees of arc per millisecond. */
const DASH_SPEED_DEG_PER_MS = 0.004;
const STROKE_PX_BY_MAGNITUDE = [2.6, 3.6, 5] as const;
/** Thin lines over dark terrain need a lighter tint of the lineage colour than area fills. */
const ROUTE_LIGHTEN = 0.3;
const PULSE_COLOR = (k: number) => `rgba(255,209,102,${(1 - k).toFixed(3)})`;
/** Opacity of overlays outside a story step's highlight. */
const HIGHLIGHT_DIM = 0.25;
/** Route colour at its tail, relative to the head: routes read as trails moving forward. */
const ROUTE_TAIL_ALPHA = 0.2;
/** Multiplies the base texture: a slightly dimmed, cooler Earth lets the overlays carry the colour. */
const GLOBE_TINT = '#c3ccdc';
const STAR_COUNT = { full: 1800, compact: 700 } as const;
/** How often visible site labels are checked for overlaps (they move with the camera). */
const LABEL_LAYOUT_MS = 200;
/** States smaller than this (square degrees, about 200 × 200 km) get no name label. */
const POLITY_LABEL_MIN_SIZE = 4;

export interface GlobeGlOptions {
  initialCamera: Camera;
  /** prefers-reduced-motion: no auto-rotation, static routes, no pulses (SPEC §5.7). */
  reducedMotion: boolean;
  /**
   * Small screens (SPEC §6.2, §7.4): 2k base texture, no bump map, no MSAA and a lower
   * pixel-ratio cap, keeping the texture budget under 1.5 MB and the GPU load down.
   */
  compact: boolean;
  /** Called once the base texture has loaded and the globe is drawn. */
  onReady?: () => void;
}

interface CultureItem {
  readonly kind: 'culture';
  frame: CultureFrame;
  readonly material: ShaderMaterial;
  readonly altitude: number;
}

/** One Cliopatria row; rows of the same polity are separate items (their outlines differ). */
interface PolityItem {
  readonly kind: 'polity';
  readonly frame: PolityFrame;
  readonly material: ShaderMaterial;
  readonly style: PolityStyle;
  /** Decorative name label (the tooltip and detail card carry the same text accessibly). */
  readonly labelEl: HTMLElement | null;
}

type AreaItem = CultureItem | PolityItem;

interface MigrationItem {
  frame: MigrationFrame;
  lengthDeg: number;
  /** Created on first use: only routes still advancing show a head. */
  head?: Points<BufferGeometry, PointsMaterial>;
}

interface SiteItem {
  readonly kind: 'site';
  frame: SiteFrame;
  readonly el: HTMLButtonElement;
}

/** Site markers and state names share globe.gl's HTML layer. */
type HtmlItem = SiteItem | (PolityItem & { readonly labelEl: HTMLElement });

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** three-globe's polygon typing: coordinates declared as number[] although nested GeoJSON is accepted. */
type ThreeGlobeGeometry = { type: string; coordinates: number[] };
const flippedGeometries = new WeakMap<Geometry, ThreeGlobeGeometry>();

/**
 * Data follows RFC 7946 (counter-clockwise exteriors); three-globe follows d3-geo, where a
 * counter-clockwise ring encloses the rest of the sphere. Reverse every ring, cached per
 * geometry object so unchanged outlines keep their identity and are not re-triangulated.
 */
function toThreeGlobeWinding(geometry: Geometry): ThreeGlobeGeometry {
  let flipped = flippedGeometries.get(geometry);
  if (!flipped) {
    const coordinates =
      geometry.type === 'Polygon'
        ? geometry.coordinates.map((ring) => ring.toReversed())
        : geometry.coordinates.map((polygon) => polygon.map((ring) => ring.toReversed()));
    flipped = { type: geometry.type, coordinates: coordinates as unknown as number[] };
    flippedGeometries.set(geometry, flipped);
  }
  return flipped;
}

const confidenceLabel = (c: Confidence) => msg(`confidence.${c}` as MessageKey);

function createPolityLabel({ row, classification }: PolityFrame): HTMLElement {
  const el = document.createElement('div');
  el.className = 'polity-label';
  el.dataset.lineage = classification.language;
  el.classList.toggle('is-large', row.size >= 60);
  el.setAttribute('aria-hidden', 'true');
  el.textContent = row.name;
  return el;
}

function polityTooltip({ row, classification }: PolityFrame): string {
  return (
    `<div class="globe-tip"><strong>${escapeHtml(row.name)}</strong>` +
    `<span>${escapeHtml(formatRange(row.start, row.end))}</span>` +
    `<span>${escapeHtml(polityLanguageLabel(classification.language))} · ${escapeHtml(confidenceLabel(classification.confidence))}</span></div>`
  );
}

/** Hover tooltip; globe.gl inserts it as HTML, so every content string is escaped. */
function tooltip(name: string, start: number, end: number, migration: Confidence, language: Confidence): string {
  const contested = migration === 'contested' || language === 'contested' ? ' ⚖' : '';
  return (
    `<div class="globe-tip"><strong>${escapeHtml(name)}${contested}</strong>` +
    `<span>${escapeHtml(formatRange(start, end))}</span>` +
    `<span>${escapeHtml(msg('detail.evidence'))}: ${escapeHtml(confidenceLabel(migration))} · ` +
    `${escapeHtml(msg('detail.language'))}: ${escapeHtml(confidenceLabel(language))}</span></div>`
  );
}

export class GlobeGlAdapter implements GlobeAdapter {
  private readonly globe: GlobeInstance;
  private readonly resizeObserver: ResizeObserver;
  private readonly reducedMotion: boolean;
  private resumeTimer: number | undefined;
  private readonly labelTimer: number;

  private readonly cultureItems = new Map<string, CultureItem>();
  private readonly polityItems = new Map<string, PolityItem>();
  private polities: PolityItem[] = [];
  private polityKey = '';
  private readonly migrationItems = new Map<string, MigrationItem>();
  private readonly siteItems = new Map<string, SiteItem>();
  private cultures: CultureItem[] = [];
  private migrations: MigrationItem[] = [];
  private sites: SiteItem[] = [];
  private htmlKey = '';
  private pulseKey = '';
  private selection: Selection | null = null;
  private selectListener: (selection: Selection | null) => void = () => {};
  /** Global multiplier for model crossfades (SPEC §4.3). */
  private overlayOpacity = 1;
  private highlight: Highlight | null = null;

  constructor(container: HTMLElement, options: GlobeGlOptions) {
    this.reducedMotion = options.reducedMotion;
    this.globe = new Globe(container, {
      animateIn: !options.reducedMotion,
      rendererConfig: { antialias: !options.compact, powerPreference: 'high-performance' },
    })
      .backgroundColor('rgba(0,0,0,0)')
      .globeImageUrl(textureUrl(options.compact ? 'earth-blue-marble-2k.webp' : 'earth-blue-marble-4k.webp'))
      .showAtmosphere(true)
      .atmosphereColor('#6f9dff')
      .atmosphereAltitude(0.22)
      .width(container.clientWidth)
      .height(container.clientHeight)
      .pointOfView(options.initialCamera, 0)
      .onGlobeReady(() => {
        // Added after the base texture: keeps its buffers and shader out of the startup task.
        this.globe.scene().add(createStarfield(options.compact ? STAR_COUNT.compact : STAR_COUNT.full));
        options.onReady?.();
      });
    if (!options.compact) this.globe.bumpImageUrl(textureUrl('earth-topology.webp'));
    this.globe.renderer().setPixelRatio(Math.min(window.devicePixelRatio, options.compact ? 1.5 : 2));

    const material = this.globe.globeMaterial() as MeshPhongMaterial;
    material.color.set(GLOBE_TINT);
    material.bumpScale = 6;
    // The starfield shell lies beyond the default far plane.
    const camera = this.globe.camera() as PerspectiveCamera;
    camera.far = Math.max(camera.far, 10_000);
    camera.updateProjectionMatrix();

    this.configureCultureLayer();
    this.configureMigrationLayer();
    this.configureRouteHeads();
    this.configureSiteLayer();
    this.globe.onGlobeClick(() => this.selectListener(null));

    const controls = this.globe.controls();
    controls.autoRotateSpeed = 0.25;
    controls.autoRotate = !this.reducedMotion;
    // Auto-rotate pauses on interaction and resumes after a period of idleness (SPEC §5.1).
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
      clearTimeout(this.resumeTimer);
    });
    controls.addEventListener('end', () => {
      if (this.reducedMotion) return;
      this.resumeTimer = window.setTimeout(() => {
        controls.autoRotate = true;
      }, AUTO_ROTATE_RESUME_MS);
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.globe.width(container.clientWidth).height(container.clientHeight);
    });
    this.resizeObserver.observe(container);
    this.labelTimer = window.setInterval(() => this.layoutLabels(), LABEL_LAYOUT_MS);
  }

  /**
   * Greedy screen-space decluttering: labels are shown in priority order (selected, then
   * active sites), and a label overlapping one already shown is hidden until hovered.
   */
  private layoutLabels(): void {
    const shown: DOMRect[] = [];
    const sites = this.sites
      .filter((s) => s.frame.active || this.isSelected('site', s.frame.site.id))
      .sort((a, b) => Number(this.isSelected('site', b.frame.site.id)) - Number(this.isSelected('site', a.frame.site.id)));
    for (const item of this.sites) if (!sites.includes(item)) item.el.classList.remove('is-crowded');
    // Site labels first, then state names from the largest state down.
    const states = this.polities.filter((p) => p.labelEl).sort((a, b) => b.frame.row.size - a.frame.row.size);
    const ranked = [
      ...sites.map((s) => ({ host: s.el, label: s.el.lastElementChild! })),
      ...states.map((p) => ({ host: p.labelEl!, label: p.labelEl! })),
    ];
    for (const { host, label } of ranked) {
      const rect = label.getBoundingClientRect();
      // Markers on the far side of the globe are hidden and have no box.
      if (rect.width === 0) continue;
      const crowded = shown.some(
        (r) => rect.left < r.right + 4 && rect.right > r.left - 4 && rect.top < r.bottom + 2 && rect.bottom > r.top - 2,
      );
      host.classList.toggle('is-crowded', crowded);
      if (!crowded) shown.push(rect);
    }
  }

  private isSelected(kind: Selection['kind'], id: string): boolean {
    return this.selection?.kind === kind && this.selection.id === id;
  }

  /** Opacity factor from crossfade and story highlighting (non-highlighted items are dimmed). */
  private visibility(kind: Exclude<Selection['kind'], 'polity'>, id: string): number {
    const set = this.highlight?.[`${kind}s`];
    return this.overlayOpacity * (set && !set.has(id) ? HIGHLIGHT_DIM : 1);
  }

  /** Culture areas and historical states share globe.gl's single polygon layer. */
  private configureCultureLayer(): void {
    this.globe
      .polygonGeoJsonGeometry((d) => {
        const item = d as AreaItem;
        return toThreeGlobeWinding(item.kind === 'culture' ? item.frame.geometry : item.frame.row.geometry);
      })
      .polygonCapMaterial((d) => (d as AreaItem).material)
      // No side walls (an empty colour disables them): overlapping translucent walls read as noise.
      .polygonSideColor(() => '')
      .polygonStrokeColor((d) => {
        const item = d as AreaItem;
        if (item.kind === 'polity') {
          const { row, classification } = item.frame;
          const selected = this.isSelected('polity', row.id);
          return withAlpha(lineageColor(classification.language), (selected ? 1 : item.style.stroke) * this.overlayOpacity);
        }
        const { culture, fade } = item.frame;
        const selected = this.isSelected('culture', culture.id);
        if (!selected && !CONFIDENCE_STYLE[culture.confidence.migration].outline) return null;
        return withAlpha(lineageColor(culture.lineage), (selected ? 1 : 0.85) * fade * this.visibility('culture', culture.id));
      })
      .polygonAltitude((d) => {
        const item = d as AreaItem;
        return item.kind === 'culture' ? item.altitude : POLITY_ALT;
      })
      .polygonsTransitionDuration(0)
      .polygonLabel((d) => {
        const item = d as AreaItem;
        if (item.kind === 'polity') return polityTooltip(item.frame);
        const { culture } = item.frame;
        return tooltip(loc(culture.name), culture.start, culture.end, culture.confidence.migration, culture.confidence.language);
      })
      .onPolygonClick((d) => {
        const item = d as AreaItem;
        this.selectListener(
          item.kind === 'culture' ? { kind: 'culture', id: item.frame.culture.id } : { kind: 'polity', id: item.frame.row.id },
        );
      });
  }

  private updateAreas(): void {
    this.globe.polygonsData([...this.polities, ...this.cultures]);
  }

  setPolities(frames: readonly PolityFrame[]): void {
    // Rows change only at their span boundaries; skip the per-frame re-digest while scrubbing.
    const key = frames.map((f) => f.row.id).join('|');
    if (key === this.polityKey) return;
    this.polityKey = key;
    this.polities = frames.map((frame) => {
      let item = this.polityItems.get(frame.row.id);
      if (!item) {
        const { language, confidence } = frame.classification;
        const style = polityStyle(language, confidence);
        item = {
          kind: 'polity',
          frame,
          style,
          material: createCapMaterial(lineageColor(language), style.hatch),
          labelEl: frame.row.size >= POLITY_LABEL_MIN_SIZE ? createPolityLabel(frame) : null,
        };
        this.polityItems.set(frame.row.id, item);
      }
      return item;
    });
    this.applyPolityOpacity();
    this.updateAreas();
    this.updateHtml();
  }

  /** Re-digest the HTML layer only when its membership changes. */
  private updateHtml(): void {
    const items: HtmlItem[] = [...this.sites, ...this.polities.filter((p): p is HtmlItem & PolityItem => p.labelEl !== null)];
    const key = items.map((i) => (i.kind === 'site' ? i.frame.site.id : i.frame.row.id)).join('|');
    if (key === this.htmlKey) return;
    this.htmlKey = key;
    this.globe.htmlElementsData(items);
  }

  private applyPolityOpacity(): void {
    for (const item of this.polities) {
      const boost = this.isSelected('polity', item.frame.row.id) ? 1.8 : 1;
      item.material.uniforms.opacity!.value = Math.min(1, item.style.fill * boost) * this.overlayOpacity;
    }
  }

  private configureMigrationLayer(): void {
    const style = (item: MigrationItem) => CONFIDENCE_STYLE[item.frame.migration.confidence.migration];
    // Dash sizes are relative to the drawn line length; dividing by the current length keeps
    // dashes a constant angular size while a route grows.
    this.globe
      .pathPoints((d) => (d as MigrationItem).frame.points as [number, number][])
      .pathPointLat((p: [number, number]) => p[1])
      .pathPointLng((p: [number, number]) => p[0])
      .pathPointAlt(PATH_ALT)
      .pathResolution(1)
      .pathColor((d: object) => {
        const item = d as MigrationItem;
        const alpha = 0.95 * style(item).routeOpacity * this.visibility('migration', item.frame.migration.id);
        const color = lineageColor(item.frame.migration.lineage);
        // Gradient from a faint tail to a bright head.
        return [withAlpha(color, alpha * ROUTE_TAIL_ALPHA, ROUTE_LIGHTEN), withAlpha(color, alpha, ROUTE_LIGHTEN)];
      })
      .pathStroke((d) => {
        const { migration } = (d as MigrationItem).frame;
        const px = STROKE_PX_BY_MAGNITUDE[migration.magnitude - 1]!;
        return this.isSelected('migration', migration.id) ? px * 1.6 : px;
      })
      .pathDashLength((d) => style(d as MigrationItem).dashDeg / (d as MigrationItem).lengthDeg)
      .pathDashGap((d) => style(d as MigrationItem).gapDeg / (d as MigrationItem).lengthDeg)
      // Every data update resets the dash offset, so seed it from the wall clock to keep
      // the flow continuous while the route is redrawn on each timeline step.
      .pathDashInitialGap((d) => {
        if (this.reducedMotion) return 0;
        const item = d as MigrationItem;
        const { dashDeg, gapDeg } = style(item);
        return ((performance.now() * DASH_SPEED_DEG_PER_MS) % (dashDeg + gapDeg)) / item.lengthDeg;
      })
      .pathDashAnimateTime((d) => (this.reducedMotion ? 0 : (d as MigrationItem).lengthDeg / DASH_SPEED_DEG_PER_MS))
      .pathTransitionDuration(0)
      .pathLabel((d) => {
        const { migration } = (d as MigrationItem).frame;
        return tooltip(loc(migration.name), migration.start, migration.end, migration.confidence.migration, migration.confidence.language);
      })
      .onPathClick((d) => this.selectListener({ kind: 'migration', id: (d as MigrationItem).frame.migration.id }));
  }

  private configureRouteHeads(): void {
    this.globe
      .objectLat((d) => (d as MigrationItem).frame.points.at(-1)![1])
      .objectLng((d) => (d as MigrationItem).frame.points.at(-1)![0])
      .objectAltitude(PATH_ALT)
      .objectThreeObject((d) => (d as MigrationItem).head!);
  }

  /** Heads for routes still advancing, kept in step with the route's own opacity. */
  private updateRouteHeads(): void {
    const advancing = this.migrations.filter((item) => item.frame.progress < 1);
    for (const item of advancing) {
      item.head ??= createRouteHead(lineageColor(item.frame.migration.lineage), ROUTE_LIGHTEN);
      const { routeOpacity } = CONFIDENCE_STYLE[item.frame.migration.confidence.migration];
      item.head.material.opacity = routeOpacity * this.visibility('migration', item.frame.migration.id);
    }
    this.globe.objectsData(advancing);
  }

  private configureSiteLayer(): void {
    this.globe
      .htmlLat((d) => {
        const item = d as HtmlItem;
        return item.kind === 'site' ? item.frame.site.lat : item.frame.row.label[1];
      })
      .htmlLng((d) => {
        const item = d as HtmlItem;
        return item.kind === 'site' ? item.frame.site.lng : item.frame.row.label[0];
      })
      .htmlAltitude(SITE_ALT)
      .htmlElement((d) => {
        const item = d as HtmlItem;
        return item.kind === 'site' ? item.el : item.labelEl;
      })
      .htmlTransitionDuration(0)
      .ringLat((d) => (d as SiteItem).frame.site.lat)
      .ringLng((d) => (d as SiteItem).frame.site.lng)
      .ringAltitude(SITE_ALT)
      .ringColor(() => PULSE_COLOR)
      .ringMaxRadius(2.2)
      .ringPropagationSpeed(1.6)
      .ringRepeatPeriod(1400);
  }

  private createSiteElement(frame: SiteFrame): HTMLButtonElement {
    const { site } = frame;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'site-marker';
    el.classList.toggle('is-approx', site.coordPrecision === 'approx');
    el.setAttribute(
      'aria-label',
      site.coordPrecision === 'approx' ? msg('site.approxLabel', { name: site.name }) : site.name,
    );
    const dot = document.createElement('span');
    dot.className = 'site-dot';
    const label = document.createElement('span');
    label.className = 'site-label';
    label.textContent = site.name;
    el.append(dot, label);
    el.addEventListener('click', (event) => {
      event.stopPropagation();
      this.selectListener({ kind: 'site', id: site.id });
    });
    return el;
  }

  setCultures(frames: readonly CultureFrame[]): void {
    this.cultures = frames.map((frame) => {
      let item = this.cultureItems.get(frame.culture.id);
      if (!item) {
        const { culture } = frame;
        item = {
          kind: 'culture',
          frame,
          material: createCapMaterial(lineageColor(culture.lineage), CONFIDENCE_STYLE[culture.confidence.migration].hatch),
          altitude: CULTURE_BASE_ALT + CULTURE_ALT_STEP * (this.cultureItems.size % 6),
        };
        this.cultureItems.set(culture.id, item);
      }
      item.frame = frame;
      return item;
    });
    this.applyCultureOpacity();
    this.updateAreas();
  }

  private applyCultureOpacity(): void {
    for (const item of this.cultures) {
      const { culture, fade } = item.frame;
      const boost = this.isSelected('culture', culture.id) ? 1.5 : 1;
      item.material.uniforms.opacity!.value = Math.min(
        1,
        CULTURE_FILL_ALPHA * CONFIDENCE_STYLE[culture.confidence.migration].opacity * fade * boost,
      ) * this.visibility('culture', culture.id);
    }
  }

  setMigrations(frames: readonly MigrationFrame[]): void {
    this.migrations = frames.map((frame) => {
      let item = this.migrationItems.get(frame.migration.id);
      if (!item) {
        item = { frame, lengthDeg: 0 };
        this.migrationItems.set(frame.migration.id, item);
      }
      item.frame = frame;
      item.lengthDeg = pathLengthDeg(frame.points);
      return item;
    });
    this.globe.pathsData(this.migrations);
    this.updateRouteHeads();
  }

  setSites(frames: readonly SiteFrame[]): void {
    this.sites = frames.map((frame) => {
      let item = this.siteItems.get(frame.site.id);
      if (!item) {
        item = { kind: 'site', frame, el: this.createSiteElement(frame) };
        this.siteItems.set(frame.site.id, item);
      }
      item.frame = frame;
      item.el.classList.toggle('is-active', frame.active);
      return item;
    });
    this.applySiteSelection();

    this.updateHtml();
    // Rings only need a re-digest when membership changes.
    const pulsing = this.reducedMotion ? [] : this.sites.filter((s) => s.frame.pulse);
    const pulseKey = pulsing.map((s) => s.frame.site.id).join('|');
    if (pulseKey !== this.pulseKey) {
      this.pulseKey = pulseKey;
      this.globe.ringsData(pulsing);
    }
  }

  private applySiteSelection(): void {
    for (const item of this.sites) {
      const { id } = item.frame.site;
      const selected = this.isSelected('site', id);
      item.el.classList.toggle('is-selected', selected);
      item.el.setAttribute('aria-pressed', String(selected));
      item.el.style.opacity = String(this.visibility('site', id));
    }
  }

  /** Re-apply every per-item style after a selection, highlight or opacity change. */
  private restyle(): void {
    this.applyCultureOpacity();
    this.applyPolityOpacity();
    this.updateAreas();
    this.globe.pathsData(this.migrations);
    this.updateRouteHeads();
    this.applySiteSelection();
  }

  setSelection(selection: Selection | null): void {
    this.selection = selection;
    this.restyle();
  }

  setHighlight(highlight: Highlight | null): void {
    this.highlight = highlight;
    this.restyle();
  }

  setOverlayOpacity(opacity: number): void {
    this.overlayOpacity = opacity;
    this.restyle();
  }

  onSelect(listener: (selection: Selection | null) => void): void {
    this.selectListener = listener;
  }

  flyTo(camera: Camera, durationMs: number): void {
    this.globe.pointOfView(camera, durationMs);
  }

  getCamera(): Camera {
    const { lat, lng, altitude } = this.globe.pointOfView();
    return { lat, lng, altitude };
  }

  onCameraChange(listener: (camera: Camera) => void): void {
    this.globe.controls().addEventListener('end', () => listener(this.getCamera()));
  }

  destroy(): void {
    clearTimeout(this.resumeTimer);
    clearInterval(this.labelTimer);
    this.resizeObserver.disconnect();
    for (const item of this.cultureItems.values()) item.material.dispose();
    for (const item of this.polityItems.values()) item.material.dispose();
    for (const item of this.migrationItems.values()) item.head?.material.dispose();
    this.globe._destructor();
  }
}
