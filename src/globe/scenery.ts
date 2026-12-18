import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Points,
  PointsMaterial,
  type Texture,
} from 'three';

/**
 * Stars and route heads use identical material settings apart from uniforms, so three.js
 * links a single shader program for both: each extra program costs a synchronous link on
 * first use, which is slow on low-end GPUs and software renderers.
 */
function pointMaterial(map: Texture, size: number, color = new Color('#ffffff')): PointsMaterial {
  return new PointsMaterial({
    size,
    color,
    sizeAttenuation: false,
    vertexColors: true,
    map,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** Soft round dot, white at the centre fading to transparent; tinted by the material colour. */
function radialTexture(size: number, stops: readonly [number, number][]): Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, alpha] of stops) gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

/**
 * Static starfield on a shell far outside the globe (radius 100). Stars are fixed in world
 * space, so they wheel past as the camera orbits. Brightness follows a steep power law: a few
 * bright stars, many faint ones, as in the real sky.
 */
export function createStarfield(count: number): Points {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const tints = [new Color('#ffffff'), new Color('#cfe0ff'), new Color('#ffe9c7')];
  for (let i = 0; i < count; i++) {
    // Uniform direction on the sphere.
    const u = Math.random() * 2 - 1;
    const phi = Math.random() * Math.PI * 2;
    const r = 2600 + Math.random() * 1200;
    const s = Math.sqrt(1 - u * u);
    positions.set([r * s * Math.cos(phi), r * u, r * s * Math.sin(phi)], i * 3);
    const brightness = 0.25 + 0.75 * Math.random() ** 6;
    const tint = tints[i % tints.length]!;
    colors.set([tint.r * brightness, tint.g * brightness, tint.b * brightness], i * 3);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const stars = new Points(geometry, pointMaterial(radialTexture(32, [[0, 1], [0.35, 0.8], [1, 0]]), 2.2));
  stars.renderOrder = -1;
  return stars;
}

let glowTexture: Texture | undefined;
let headGeometry: BufferGeometry | undefined;

/** Glowing head for a migration route that is still advancing; additive, so overlaps brighten. */
export function createRouteHead(color: string, lighten: number): Points<BufferGeometry, PointsMaterial> {
  glowTexture ??= radialTexture(64, [[0, 1], [0.18, 0.85], [0.45, 0.25], [1, 0]]);
  if (!headGeometry) {
    // One point at the object's origin; the globe places the object at the route's tip.
    headGeometry = new BufferGeometry();
    headGeometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0], 3));
    headGeometry.setAttribute('color', new Float32BufferAttribute([1, 1, 1], 3));
  }
  const tint = new Color(color).lerp(new Color('#ffffff'), lighten);
  return new Points(headGeometry, pointMaterial(glowTexture, 22, tint));
}
