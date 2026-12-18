// Builds data/polities.geojson.json from a Cliopatria release (SPEC §5.2, historical states).
//
//   curl -LO https://github.com/Seshat-Global-History-Databank/cliopatria/raw/v0.2.1/cliopatria.geojson.zip
//   unzip cliopatria.geojson.zip
//   npm run build:polities -- cliopatria.geojson
//
// Keeps polities (not relations or the parenthesised aggregate entries) of the historical
// window and the Indo-European world, simplifies their outlines and writes them in RFC 7946
// winding. Each row of the output is one Cliopatria row: a polity's extent over a span of years.
import { readFileSync, writeFileSync } from 'node:fs';

type Position = [number, number];
type Ring = Position[];
interface Feature {
  properties: { Name: string; FromYear: number; ToYear: number; Type: string; Wikipedia: string };
  geometry: { type: 'Polygon'; coordinates: Ring[] } | { type: 'MultiPolygon'; coordinates: Ring[][] } | null;
}

/** Matches the "Into history" chapter. */
const WINDOW = { from: -600, to: 800 };
/**
 * Centre of the polity's bounding box must fall here: Atlantic to Assam, Sri Lanka to the
 * Arctic, but north of 22° N west of 60° E (excluding sub-Saharan Africa and southern Arabia,
 * far from any Indo-European-speaking state).
 */
const REGION = { west: -25, east: 93, south: 5, north: 72 };
const inRegion = (lng: number, lat: number) =>
  lng >= REGION.west && lng <= REGION.east && lat >= REGION.south && lat <= REGION.north && (lng >= 60 || lat >= 22);
/** Douglas–Peucker tolerance in degrees (about 16 km): borders are approximate anyway. */
const TOLERANCE = 0.15;
/** Parts smaller than this (square degrees) are dropped: islets add vertices, not meaning. */
const MIN_PART_AREA = 0.05;
const DIGITS = 1;

const input = process.argv[2];
if (!input) {
  console.error('usage: npm run build:polities -- path/to/cliopatria.geojson');
  process.exit(1);
}

const round = (n: number) => Number(n.toFixed(DIGITS));

function simplify(points: Ring, tolerance: number): Ring {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = points[a]!;
    const [bx, by] = points[b]!;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let max = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i]!;
      const d = Math.abs(dy * px - dx * py + bx * ay - by * ax) / len;
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (max > tolerance && index > 0) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Shoelace area, positive for counter-clockwise rings. */
const signedArea = (ring: Ring) =>
  ring.reduce((sum, [x, y], i) => {
    const [nx, ny] = ring[(i + 1) % ring.length]!;
    return sum + x * ny - nx * y;
  }, 0) / 2;

/**
 * Douglas–Peucker needs two distinct anchors; a closed ring starts and ends on the same point.
 * Split it at the vertex farthest from the start and simplify both halves.
 */
function simplifyRing(ring: Ring): Ring {
  const [x0, y0] = ring[0]!;
  let far = 0;
  let max = -1;
  ring.forEach(([x, y], i) => {
    const d = (x - x0) ** 2 + (y - y0) ** 2;
    if (d > max) {
      max = d;
      far = i;
    }
  });
  return [...simplify(ring.slice(0, far + 1), TOLERANCE), ...simplify(ring.slice(far), TOLERANCE).slice(1)];
}

function cleanRing(ring: Ring, exterior: boolean): Ring | null {
  const simplified = simplifyRing(ring).map(([x, y]) => [round(x), round(y)] as Position);
  const deduped = simplified.filter((p, i) => i === 0 || p[0] !== simplified[i - 1]![0] || p[1] !== simplified[i - 1]![1]);
  const first = deduped[0]!;
  const last = deduped.at(-1)!;
  if (first[0] !== last[0] || first[1] !== last[1]) deduped.push([first[0], first[1]]);
  if (deduped.length < 4) return null;
  const area = signedArea(deduped);
  if (exterior && Math.abs(area) < MIN_PART_AREA) return null;
  // RFC 7946: exterior rings counter-clockwise, holes clockwise.
  return (area > 0) === exterior ? deduped : deduped.toReversed();
}

function cleanPolygon(rings: Ring[]): Ring[] | null {
  const exterior = cleanRing(rings[0]!, true);
  if (!exterior) return null;
  const holes = rings.slice(1).map((r) => cleanRing(r, false)).filter((r): r is Ring => r !== null);
  return [exterior, ...holes];
}

const slug = (s: string) =>
  s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const source = JSON.parse(readFileSync(input, 'utf8')) as { features: Feature[] };
const out: object[] = [];
for (const { properties: p, geometry } of source.features) {
  if (p.Type !== 'POLITY' || !geometry || p.Name.startsWith('(')) continue;
  if (p.ToYear < WINDOW.from || p.FromYear > WINDOW.to) continue;
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const xs = polygons.flatMap((poly) => poly[0]!.map((pt) => pt[0]));
  const ys = polygons.flatMap((poly) => poly[0]!.map((pt) => pt[1]));
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  if (!inRegion(cx, cy)) continue;
  const cleaned = polygons.map(cleanPolygon).filter((poly): poly is Ring[] => poly !== null);
  if (!cleaned.length) continue;
  // Name label at the centroid of the largest part; `size` (square degrees) lets the app
  // label only states big enough to carry a name.
  const largest = cleaned.map((poly) => poly[0]!).reduce((a, b) => (signedArea(b) > signedArea(a) ? b : a));
  const area = signedArea(largest);
  const [lx, ly] = largest.slice(0, -1).reduce(
    ([sx, sy], [x, y], i, ring) => {
      const [nx, ny] = ring[(i + 1) % ring.length]!;
      const cross = x * ny - nx * y;
      return [sx + (x + nx) * cross, sy + (y + ny) * cross];
    },
    [0, 0],
  );
  // Cliopatria occasionally uses year 0 as a span boundary; the app has no year 0 (SPEC §6).
  const start = p.FromYear === 0 ? 1 : p.FromYear;
  const end = p.ToYear === 0 ? -1 : p.ToYear;
  out.push({
    id: `${slug(p.Name)}-${p.FromYear}`,
    name: p.Name,
    start: Math.max(start, WINDOW.from),
    end: Math.min(end, WINDOW.to),
    wikipedia: p.Wikipedia || undefined,
    label: [round(lx / (6 * area)), round(ly / (6 * area))],
    size: Math.round(cleaned.reduce((sum, poly) => sum + signedArea(poly[0]!), 0)),
    geometry: cleaned.length === 1 ? { type: 'Polygon', coordinates: cleaned[0] } : { type: 'MultiPolygon', coordinates: cleaned },
  });
}
out.sort((a, b) => (a as { start: number }).start - (b as { start: number }).start);

const file = new URL('../data/polities.geojson.json', import.meta.url);
writeFileSync(file, JSON.stringify(out) + '\n');
const names = new Set(out.map((f) => (f as { name: string }).name));
console.log(`Wrote ${out.length} rows for ${names.size} polities to data/polities.geojson.json.`);
