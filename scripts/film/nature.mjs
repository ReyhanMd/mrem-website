/**
 * Trees, bushes and hedges for the film, built to read as real foliage from a drone's height.
 *
 * A crown is not one ball but dozens of leafy clumps, each an icosphere roughened by noise, packed
 * inside the crown's outline the way foliage gathers on a tree's limbs. Light falls into the gaps
 * between clumps and dies there, which is what makes a tree look like a tree from above. Each vertex
 * carries a shade (darker deep inside and underneath, lighter on the sunny outer skin, with some
 * leaf-to-leaf noise), and each tree an instance colour for its species and season, so a belt of
 * trees is never one green.
 *
 * Kinds, after what grows on and round the campus in MREM's drone film:
 *   round     neem, mango: a dense dome
 *   umbrella  rain tree, gulmohar: a wide, flat-topped spread on a tall trunk
 *   column    the false ashoka planted along compound walls: tall and narrow
 *   bush      clipped shrubs and the hedge of round bushes by the parade ground
 */
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ noise
const hash3 = (x, y, z, s) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
/** Value noise in [0, 1]. */
export function noise3(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = fade(xf), v = fade(yf), w = fade(zf);
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz, s);
  const x00 = lerp(c(0, 0, 0), c(1, 0, 0), u), x10 = lerp(c(0, 1, 0), c(1, 1, 0), u);
  const x01 = lerp(c(0, 0, 1), c(1, 0, 1), u), x11 = lerp(c(0, 1, 1), c(1, 1, 1), u);
  return lerp(lerp(x00, x10, v), lerp(x01, x11, v), w);
}
export function fbm3(x, y, z, s = 0, oct = 4) {
  let a = 0.5, t = 0, n = 0;
  for (let i = 0; i < oct; i++) {
    t += a * noise3(x, y, z, s + i * 17);
    n += a;
    x *= 2.03;
    y *= 2.03;
    z *= 2.03;
    a *= 0.5;
  }
  return t / n;
}

// ------------------------------------------------------------------ crowns
/** One leafy clump: a roughened icosphere of radius r. */
function clumpGeo(r, seed, detail) {
  let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  g = mergeVertices(g);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    // broad lobes, then a finer leafy roughness
    const lobes = fbm3(x * 1.6 + seed * 3.1, y * 1.6, z * 1.6, seed, 3) - 0.5;
    const leaf = noise3(x * 6.5, y * 6.5 + seed, z * 6.5, seed + 9) - 0.5;
    const d = r * (1 + lobes * 0.75 + leaf * 0.22);
    p.setXYZ(i, x * d, y * d * 0.9, z * d);
  }
  return g;
}

const KINDS = {
  // env: the crown's half-extents (x, y, z) for a crown of radius 1; n: clumps near, far
  round: { env: [1, 0.82, 1], n: [30, 12], r: [0.3, 0.46], yb: [-0.45, 1] },
  umbrella: { env: [1, 0.46, 1], n: [36, 14], r: [0.24, 0.38], yb: [-0.2, 1] },
  column: { env: [1, 2.6, 1], n: [34, 14], r: [0.34, 0.52], yb: [-1, 1] },
  bush: { env: [1, 0.72, 1], n: [16, 8], r: [0.38, 0.55], yb: [-0.6, 1] },
};

/**
 * A crown of the given kind, radius 1, centred on the origin, with a per-vertex shade in its colour
 * attribute. lod 0 is the detailed crown for the campus; lod 1 is lighter, for trees far off.
 */
export function crownGeo(kind, seed, lod = 0) {
  const K = KINDS[kind];
  const rr = mulberry32(seed * 7919 + lod);
  const parts = [];
  const n = K.n[lod];
  const [ex, ey, ez] = K.env;
  for (let k = 0; k < n; k++) {
    // a point inside the outline, pushed out toward its skin, where foliage gathers
    let x, y, z;
    for (let tries = 0; tries < 20; tries++) {
      x = rr() * 2 - 1;
      y = lerp(K.yb[0], K.yb[1], rr());
      z = rr() * 2 - 1;
      const q = x * x + y * y + z * z;
      if (q <= 1 && q > 0.12) break;
    }
    const len = Math.hypot(x, y, z) || 1;
    const out = lerp(0.6, 0.92, rr());
    x = (x / len) * out;
    y = (y / len) * out;
    z = (z / len) * out;
    // a column narrows to a point at the top
    let taper = 1;
    if (kind === "column") taper = Math.max(0.25, 1 - Math.max(0, y) * 0.62);
    const r = lerp(K.r[0], K.r[1], rr()) * (kind === "column" ? taper * 0.9 + 0.1 : 1);
    const g = clumpGeo(r, seed * 31 + k, lod ? 1 : 2);
    g.translate(x * ex * taper, y * ey, z * ez * taper);
    parts.push(g);
  }
  const g = mergeGeometries(parts);
  // shade each vertex: deep and low is dark, the sunny outer skin is light, with leaf noise
  const p = g.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const radial = Math.hypot(x / ex, y / ey, z / ez);
    const up = (y / ey + 1) / 2;
    let s = 0.42 + 0.5 * Math.min(1, Math.max(0, (radial - 0.35) / 0.75)) * (0.55 + 0.45 * up);
    s *= 0.8 + 0.4 * noise3(x * 4.3, y * 4.3, z * 4.3, seed + 3);
    // a little yellow on the young growth at the top, a little blue deep inside
    const warm = Math.max(0, up - 0.6) * 0.25;
    c[i * 3] = s * (1 + warm * 0.9);
    c[i * 3 + 1] = s * (1 + warm * 0.35);
    c[i * 3 + 2] = s * (1 - warm * 0.6) * (radial < 0.6 ? 1.08 : 1);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Trunk and the start of the limbs, from the ground to the crown, for a tree of height 1 to its crown's middle. */
export function trunkGeo(kind, seed) {
  const rr = mulberry32(seed + 404);
  const parts = [];
  const main = new THREE.CylinderGeometry(0.035, 0.06, 1, 7, 4);
  main.translate(0, 0.5, 0);
  const p = main.attributes.position;
  const bend = (rr() - 0.5) * 0.06;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + bend * p.getY(i) ** 2);
  parts.push(main);
  if (kind !== "column" && kind !== "bush") {
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + rr();
      const limb = new THREE.CylinderGeometry(0.014, 0.03, 0.42, 5);
      limb.translate(0, 0.21, 0);
      limb.rotateZ(lerp(0.5, 0.9, rr()));
      limb.rotateY(a);
      limb.translate(0, lerp(0.55, 0.75, rr()), 0);
      parts.push(limb);
    }
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)));
}

/**
 * Species colours (linear, through THREE.Color from sRGB): what a crown's shading multiplies.
 * Monsoon greens, from MREM's August drone film: deep and wet, never the yellow-green of a game.
 */
export const SPECIES = {
  neem: ["#3d6a2b", "#45722f", "#365f27"],
  mango: ["#2c5224", "#2f5a27", "#27491f"],
  rain: ["#4a7a30", "#517f35", "#456f2c"],
  gulmohar: ["#5b8a36", "#62903a", "#557f33"],
  plumeria: ["#5f8c3b", "#6a9442", "#578235"],
  ashoka: ["#22431b", "#264a1e", "#1f3c19"],
  eucalyptus: ["#6d8558", "#74895c", "#667d52"],
  bush: ["#3b6a2a", "#447330", "#356126"],
  scrub: ["#58703a", "#62773f", "#506834"],
};
