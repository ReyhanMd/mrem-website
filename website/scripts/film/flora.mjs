/**
 * Palms, clipped shrubs and bedding plants for the path-traced film, built leaf by leaf.
 *
 * What MREM's drone film and Green Campus video show in front of the block: tall foxtail palms with
 * full, arching plumes; clumps of yellow-green areca palm; ficus clipped into balls on white-painted
 * stems; round shrubs; a Norfolk pine by the porch; red ti plants and flowering shrubs in the beds.
 *
 * Nothing here is a blob with a leafy texture. A palm frond is a rachis with leaflets in two or three
 * planes down each side, each leaflet a tapering strip that droops under its own weight; a shrub is
 * thousands of small folded leaves on a lumpy shell round a dark core. Seen from a drone the leaflets
 * are a pixel or two wide, which is what makes a palm crown look like a palm crown: light through the
 * gaps, shadow under the plume, sheen on the leaves turned to the sun.
 *
 * Every builder returns geometry with a linear vertex colour (the material is white with vertexColors),
 * so one material serves every plant and instance colours add the variety between plants.
 */
import * as THREE from "three";
import { mulberry32, lerp, noise3, fbm3 } from "./nature.mjs";

const V3 = THREE.Vector3;
const lin = (hex) => new THREE.Color(hex);
const mix = (a, b, t) => new THREE.Color(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);

/** Collects vertices with colours (and UVs, for the trunks) into one indexed geometry. */
class Mesher {
  constructor(uv = false) {
    this.p = [];
    this.c = [];
    this.uv = uv ? [] : null;
    this.i = [];
  }
  v(p, c, u = 0, w = 0) {
    this.p.push(p.x, p.y, p.z);
    this.c.push(c.r, c.g, c.b);
    if (this.uv) this.uv.push(u, w);
    return this.p.length / 3 - 1;
  }
  tri(a, b, c) {
    this.i.push(a, b, c);
  }
  quad(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    if (this.uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

// ------------------------------------------------------------------ fronds
/**
 * One pinnate frond into the mesher, starting at `base`, heading `heading` radians round the y axis.
 *   L        length of the rachis (m)
 *   a0       its angle above the horizontal where it leaves the crown (rad)
 *   bend     how far that angle falls by the tip (rad)
 *   leaf     the longest leaflet (m); leafW its width
 *   planes   [{ roll, fwd }]: the leaflets' angle above the frond's plane and toward its tip
 *   droop    how much a leaflet's tip hangs, as a fraction of its length
 *   stations leaflets per side per plane
 *   cols     { base, tip, rib } linear colours
 */
function frond(M, rr, o) {
  const steps = 20;
  const pts = [], tans = [];
  const p = new V3();
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const th = o.a0 - o.bend * s * s;
    pts.push(p.clone());
    tans.push(new V3(Math.cos(th), Math.sin(th), 0));
    p.addScaledVector(tans[i], o.L / steps);
  }
  const rot = new THREE.Matrix4().makeRotationY(o.heading);
  const place = rot.clone().setPosition(o.base);
  const W = (v) => v.clone().applyMatrix4(place);
  const D = (v) => v.clone().transformDirection(rot);
  const at = (s) => {
    const f = Math.min(steps - 1e-4, s * steps), i = Math.floor(f), t = f - i;
    return [pts[i].clone().lerp(pts[i + 1], t), tans[i].clone().lerp(tans[i + 1], t).normalize()];
  };
  // the rachis: a crossed pair of tapering ribbons, so it shows from above and from the side
  for (let pass = 0; pass < 2; pass++) {
    let prev = null;
    for (let i = 0; i <= steps; i++) {
      const s = i / steps;
      const [P, T] = at(Math.min(s, 0.999));
      const w = lerp(o.ribW ?? 0.05, 0.008, s);
      const side = pass === 0 ? new V3(0, 0, 1) : new V3(-T.y, T.x, 0);
      const a = M.v(W(P.clone().addScaledVector(side, w / 2)), o.cols.rib);
      const b = M.v(W(P.clone().addScaledVector(side, -w / 2)), o.cols.rib);
      if (prev) M.quad(prev[0], prev[1], b, a);
      prev = [a, b];
    }
  }
  const s0 = o.start ?? 0.1;
  const gravity = new V3(0, -1, 0);
  for (let k = 0; k < o.stations; k++) {
    const s = lerp(s0, 0.985, (k + rr() * 0.4) / o.stations);
    const [P, T] = at(s);
    const N = new V3(-T.y, T.x, 0);
    const u = (s - s0) / (0.985 - s0);
    const prof = (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.1))) * (1 - 0.72 * u ** 3);
    for (const side of [-1, 1])
      for (const pl of o.planes) {
        if (rr() < (o.gaps ?? 0.05)) continue;
        const roll = pl.roll + (rr() - 0.5) * 0.25;
        const fwd = pl.fwd + (rr() - 0.5) * 0.2;
        const lat = new V3(0, 0, side).multiplyScalar(Math.cos(roll)).addScaledVector(N, Math.sin(roll));
        const dir = lat.multiplyScalar(Math.cos(fwd)).addScaledVector(T, Math.sin(fwd)).normalize();
        const wv = T.clone().addScaledVector(dir, -T.dot(dir)).normalize();
        const len = o.leaf * prof * lerp(0.85, 1.1, rr()) * (pl.len ?? 1);
        const dr = o.droop * lerp(0.7, 1.3, rr());
        const shade = lerp(0.82, 1.12, rr());
        let prev = null;
        const segs = 3;
        for (let j = 0; j <= segs; j++) {
          const f = j / segs;
          const q = P.clone().addScaledVector(dir, len * f).addScaledVector(gravity, dr * len * f * f);
          const w = o.leafW * (f < 0.15 ? 0.45 + f * 3.6 : 1 - 0.85 * ((f - 0.15) / 0.85) ** 1.6);
          const c = mix(o.cols.base, o.cols.tip, Math.min(1, f * 0.7 + u * 0.35)).multiplyScalar(shade);
          const a = M.v(W(q.clone().addScaledVector(wv, w / 2)), c);
          const b = M.v(W(q.clone().addScaledVector(wv, -w / 2)), c);
          if (prev) M.quad(prev[0], prev[1], b, a);
          prev = [a, b];
        }
      }
  }
  return D;
}

const PALMS = {
  // foxtail and royal palms in front of the block: long, full, arching plumes
  fox: {
    n: [13, 16], L: 3.3, a0: [1.2, -0.05], bend: [0.7, 1.5], drop: 0.55, leaf: 0.62, leafW: 0.042, droop: 0.45, stations: 44,
    planes: [{ roll: 0.55, fwd: 0.85 }, { roll: -0.3, fwd: 0.95 }, { roll: 1.15, fwd: 0.7, len: 0.8 }],
    base: "#3f6a26", tip: "#6f8f37", old: "#9a9a48", rib: "#8b9452",
  },
  // areca: shorter, stiffer, yellow-green fronds in a V
  areca: {
    n: [6, 8], L: 1.9, a0: [1.3, 0.25], bend: [0.9, 1.8], drop: 0.3, leaf: 0.46, leafW: 0.03, droop: 0.22, stations: 30,
    planes: [{ roll: 0.42, fwd: 0.95 }, { roll: 0.05, fwd: 1.05, len: 0.9 }],
    base: "#7b962c", tip: "#b4be4a", old: "#c0a448", rib: "#b7b257",
  },
};

/** A palm's crown (the fronds, no trunk), centred where the fronds leave the top of the crownshaft. */
export function palmCrown(kind, seed) {
  const P = PALMS[kind];
  const rr = mulberry32(seed * 977 + 13);
  const M = new Mesher();
  const n = P.n[0] + Math.floor(rr() * (P.n[1] - P.n[0] + 1));
  const base = lin(P.base), tip = lin(P.tip), old = lin(P.old), rib = lin(P.rib);
  for (let i = 0; i < n; i++) {
    const age = (i + rr() * 0.6) / n; // 0: the young fronds standing up in the middle; 1: the oldest, hanging
    const heading = i * 2.39996 + rr() * 0.35;
    const yellow = Math.max(0, age - 0.75) * 2.2 * rr();
    frond(M, rr, {
      L: P.L * lerp(0.8, 1.04, Math.min(1, age * 2)) * lerp(0.9, 1.08, rr()),
      a0: lerp(P.a0[0], P.a0[1], age ** 0.85) + (rr() - 0.5) * 0.14,
      bend: lerp(P.bend[0], P.bend[1], age) * lerp(0.85, 1.15, rr()),
      heading,
      base: new V3(Math.cos(-heading) * 0.12, -P.drop * age, Math.sin(-heading) * 0.12),
      leaf: P.leaf * lerp(0.75, 1, Math.min(1, age * 2.5)),
      leafW: P.leafW,
      planes: P.planes,
      droop: P.droop * lerp(0.8, 1.25, age),
      stations: P.stations,
      cols: { base: mix(base, old, yellow), tip: mix(tip, old, yellow), rib },
    });
  }
  // the spear: the next frond, still furled, standing straight up out of the middle
  {
    const c = lin(P.tip);
    const h = P.L * 0.45;
    const a = M.v(new V3(-0.04, 0, 0), c), b = M.v(new V3(0.04, 0, 0), c), t = M.v(new V3(0, h, 0.01), c);
    const d = M.v(new V3(0, 0, -0.04), c), e = M.v(new V3(0, 0, 0.04), c), t2 = M.v(new V3(0.01, h, 0), c);
    M.tri(a, b, t);
    M.tri(d, e, t2);
  }
  return M.geo();
}

// ------------------------------------------------------------------ trunks
/** The grey, ringed trunk texture (u round the trunk, v up it, 8 rings to a repeat). */
export function trunkTex() {
  const w = 64, h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const ring = (y % 64) / 64;
      // a narrow dark scar where each old frond was, a lighter band of smooth bark between
      const scar = Math.exp(-(((ring - 0.08) / 0.035) ** 2)) * 0.45 + Math.exp(-(((ring - 0.92) / 0.05) ** 2)) * 0.12;
      const streak = (noise3(x * 0.35, y * 0.02, 0, 5) - 0.5) * 0.18 + (noise3(x * 1.3, y * 0.35, 1, 6) - 0.5) * 0.12;
      const v = Math.max(0, Math.min(1, 1 - scar + streak));
      const k = (y * w + x) * 4;
      img.data[k] = 255 * v;
      img.data[k + 1] = 255 * v;
      img.data[k + 2] = 255 * v;
      img.data[k + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * A palm trunk into a mesher (world space): ground at `at`, height h, leaning by `lean` (m at the top)
 * along heading `rot`. Grey and ringed, flaring at the foot; foxtail and royal palms end in a smooth
 * green crownshaft. Returns the top of the trunk, where the crown sits.
 */
export function palmTrunk(M, at, h, { lean = 0, rot = 0, r = 0.2, shaft = 1.2, kind = "fox", seed = 1 } = {}) {
  const rr = mulberry32(seed);
  const segR = 10;
  const rows = Math.max(8, Math.round(h / 0.45));
  const grey = lin(kind === "areca" ? "#a2a05c" : "#a39d90");
  const foot = lin(kind === "areca" ? "#7c7a45" : "#7b7264");
  const green = lin(kind === "areca" ? "#93a04a" : "#7b9353");
  const ringM = 0.17; // metres per ring
  const ax = Math.cos(rot), az = Math.sin(rot);
  const centre = (y) => {
    const f = y / h;
    return new V3(at.x + ax * lean * f * f, at.y + y, at.z + az * lean * f * f);
  };
  const radius = (y) => {
    const f = y / h;
    let k = 1 - 0.18 * f; // tapering
    if (kind === "fox") k *= 1 + 0.08 * Math.sin(Math.PI * Math.min(1, f * 1.4)); // a gentle swelling
    k *= 1 + 0.45 * Math.exp(-y / 0.35); // the foot
    if (y > h - shaft) k *= 1.12; // the crownshaft
    return r * k;
  };
  const wobble = rr() * 10;
  const ring = (y, colour, v, below = false) => {
    const cy = centre(y);
    const ids = [];
    for (let j = 0; j <= segR; j++) {
      const a = (j / segR) * Math.PI * 2;
      const rad = radius(below ? y - 0.001 : y) * (1 + 0.03 * Math.sin(a * 3 + wobble + y));
      ids.push(M.v(new V3(cy.x + Math.cos(a) * rad, cy.y, cy.z + Math.sin(a) * rad), colour, j / segR, v));
    }
    return ids;
  };
  const tube = (a, b) => {
    for (let j = 0; j < segR; j++) M.quad(a[j], b[j], b[j + 1], a[j + 1]);
  };
  const ringsTop = kind === "areca" ? h : h - shaft;
  let prev = null;
  for (let i = 0; i <= rows; i++) {
    const y = (i / rows) * ringsTop;
    const c = mix(foot, grey, Math.min(1, y / 1.4)).multiplyScalar(lerp(0.95, 1.05, rr()));
    const row = ring(y, c, y / (ringM * 8));
    if (prev) tube(prev, row);
    prev = row;
  }
  if (kind !== "areca") {
    // the crownshaft: its own rows (a clean patch of the texture), smooth and green
    let last = ring(ringsTop, green, 0.6);
    // a short collar where the shaft starts
    for (let j = 0; j < segR; j++) M.quad(prev[j], last[j], last[j + 1], prev[j + 1]);
    for (const f of [0.5, 1]) {
      const row = ring(ringsTop + shaft * f, green.clone().multiplyScalar(f === 1 ? 0.9 : 1), 0.6);
      tube(last, row);
      last = row;
    }
  }
  return centre(h);
}

// ------------------------------------------------------------------ leafy shrubs
/**
 * A shrub of radius 1: n small folded leaves on a lumpy shell, over a dark core so it is never hollow.
 *   leaf     [length, width] for radius 1
 *   squash   its height over its width
 *   cols     the leaf greens; young: the paler new growth on top; flowers: [colour, share]
 *   core     the shadowed inside
 */
export function shrubGeo(seed, { n = 16000, leaf = [0.085, 0.048], squash = 1, lumps = 0.12, cols = ["#2f5a22", "#3a6a28", "#2a4f1e"], young = "#8fae3a", youngShare = 0.12, flowers = null, core = "#1b2a13", flat = 0.75 } = {}) {
  const rr = mulberry32(seed * 7907 + 3);
  const M = new Mesher();
  const greens = cols.map(lin), yc = lin(young), coreC = lin(core);
  const fc = flowers ? lin(flowers[0]) : null;
  const shell = (x, y, z) => 1 + lumps * (fbm3(x * 1.7 + seed, y * 1.7, z * 1.7, seed, 3) - 0.5) * 2 + 0.035 * (noise3(x * 5, y * 5, z * 5, seed + 1) - 0.5) * 2;
  const n0 = new V3(), t0 = new V3(), s0 = new V3(), q = new V3();
  for (let i = 0; i < n; i++) {
    const z = rr() * 2 - 1, a = rr() * Math.PI * 2, rxy = Math.sqrt(1 - z * z);
    const dir = new V3(rxy * Math.cos(a), z, rxy * Math.sin(a));
    if (dir.y < -flat) continue; // the underside sits on the ground
    if (dir.y < -0.2 && rr() < 0.5) continue;
    const depth = rr() ** 2.2 * 0.2;
    const R = shell(dir.x, dir.y, dir.z) * (1 - depth);
    const pos = dir.clone().multiplyScalar(R);
    pos.y *= squash;
    // the leaf faces out and up, tipped at random
    n0.set(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(1.3).add(dir);
    n0.y += 0.45;
    n0.normalize();
    t0.set(rr() - 0.5, rr() - 0.5, rr() - 0.5).addScaledVector(dir, 0.6);
    t0.addScaledVector(n0, -t0.dot(n0)).normalize();
    s0.crossVectors(n0, t0);
    const L = leaf[0] * lerp(0.75, 1.2, rr()), Wd = leaf[1] * lerp(0.75, 1.2, rr());
    let c;
    if (fc && rr() < flowers[1] && depth < 0.05 && dir.y > -0.3) c = fc.clone().multiplyScalar(lerp(0.85, 1.1, rr()));
    else if (rr() < youngShare * Math.max(0, dir.y + 0.4) && depth < 0.06) c = mix(greens[0], yc, lerp(0.5, 1, rr()));
    else c = greens[Math.floor(rr() * greens.length)].clone().multiplyScalar(lerp(0.8, 1.15, rr()) * (1 - depth * 1.8));
    const b = M.v(q.copy(pos).addScaledVector(t0, -L * 0.2), c);
    const l = M.v(q.copy(pos).addScaledVector(t0, L * 0.25).addScaledVector(s0, Wd / 2).addScaledVector(n0, -Wd * 0.22), c);
    const t = M.v(q.copy(pos).addScaledVector(t0, L * 0.8), c);
    const r = M.v(q.copy(pos).addScaledVector(t0, L * 0.25).addScaledVector(s0, -Wd / 2).addScaledVector(n0, -Wd * 0.22), c);
    M.tri(b, l, t);
    M.tri(b, t, r);
  }
  // the core
  const ico = new THREE.IcosahedronGeometry(1, 3);
  const ip = ico.attributes.position;
  const base = M.p.length / 3;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i), y = ip.getY(i), z = ip.getZ(i);
    const R = shell(x, y, z) * 0.8;
    M.v(new V3(x * R, Math.max(y * R * squash, -flat * squash * 0.95), z * R), coreC);
  }
  for (let i = 0; i < ip.count; i += 3) M.tri(base + i, base + i + 1, base + i + 2);
  return M.geo();
}

/** A clipped ficus on a white-painted stem, into a mesher: just the stem (the ball is a shrub). */
export function topiaryStem(M, at, h, r = 0.07, seed = 1) {
  const rr = mulberry32(seed);
  const white = lin("#e8e5dc"), bark = lin("#62584b");
  const seg = 8;
  let prev = null;
  const lean = new V3((rr() - 0.5) * 0.08, 0, (rr() - 0.5) * 0.08);
  for (const y of [0, 0.85, 0.9, h]) {
    const c = y <= 0.86 ? white : bark;
    const row = [];
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const rad = r * (y === 0 ? 1.25 : 1 - 0.25 * (y / h));
      row.push(M.v(new V3(at.x + lean.x * y + Math.cos(a) * rad, at.y + y, at.z + lean.z * y + Math.sin(a) * rad), c));
    }
    if (prev) for (let j = 0; j < seg; j++) M.quad(prev[j], row[j], row[j + 1], prev[j + 1]);
    prev = row;
  }
}

/** A clump of areca palm, height about 3.4 m: stems from one base, each with its own small crown. */
export function arecaGeo(seed) {
  const rr = mulberry32(seed * 131 + 7);
  const M = new Mesher();
  const stems = 9 + Math.floor(rr() * 5);
  const P = PALMS.areca;
  const base = lin(P.base), tip = lin(P.tip), old = lin(P.old), rib = lin(P.rib);
  for (let s = 0; s < stems; s++) {
    const a = rr() * Math.PI * 2, off = rr() * 0.28;
    const h = s < 3 ? lerp(0.15, 0.5, rr()) : lerp(0.7, 2.5, rr() ** 0.8);
    const lean = lerp(0.1, 0.55, rr()) * (h / 3);
    const at = new V3(Math.cos(a) * off, 0, Math.sin(a) * off);
    const top = palmTrunk(M, at, h, { lean: lean + off * 0.5, rot: a, r: 0.035, kind: "areca", seed: seed * 17 + s });
    const n = P.n[0] + Math.floor(rr() * (P.n[1] - P.n[0] + 1));
    const sz = lerp(0.8, 1.05, h / 2.5);
    for (let i = 0; i < n; i++) {
      const age = (i + rr() * 0.6) / n;
      const heading = i * 2.39996 + rr() * 0.5 + a;
      const yellow = Math.max(0, age - 0.7) * 2 * rr();
      frond(M, rr, {
        L: P.L * sz * lerp(0.8, 1.05, rr()),
        a0: lerp(P.a0[0], P.a0[1], age) + (rr() - 0.5) * 0.2,
        bend: lerp(P.bend[0], P.bend[1], age),
        heading,
        base: top.clone().add(new V3(0, -P.drop * age, 0)),
        leaf: P.leaf * sz,
        leafW: P.leafW,
        planes: P.planes,
        droop: P.droop,
        stations: P.stations,
        ribW: 0.03,
        cols: { base: mix(base, old, yellow), tip: mix(tip, old, yellow), rib },
      });
    }
  }
  return M.geo();
}

/** A red ti plant (cordyline): a short stem and a fountain of strap leaves, about 1.1 m tall. */
export function tiGeo(seed) {
  const rr = mulberry32(seed * 53 + 1);
  const M = new Mesher();
  const stems = 1 + Math.floor(rr() * 3);
  for (let s = 0; s < stems; s++) {
    const sx = (rr() - 0.5) * 0.25, sz = (rr() - 0.5) * 0.25, sh = lerp(0.25, 0.65, rr());
    const leaves = 18 + Math.floor(rr() * 10);
    for (let i = 0; i < leaves; i++) {
      const age = i / leaves;
      const hd = i * 2.39996 + rr();
      const up = lerp(1.35, 0.25, age);
      const L = lerp(0.35, 0.55, rr());
      const dir = new V3(Math.cos(hd) * Math.cos(up), Math.sin(up), Math.sin(hd) * Math.cos(up));
      const side = new V3(-Math.sin(hd), 0, Math.cos(hd));
      const c0 = lin(rr() < 0.3 ? "#5d1626" : "#6f1b2c"), c1 = lin(rr() < 0.5 ? "#a3324a" : "#8c2440");
      let prev = null;
      for (let j = 0; j <= 4; j++) {
        const f = j / 4;
        const q = new V3(sx, sh, sz).addScaledVector(dir, L * f).add(new V3(0, -0.35 * L * f * f * (1 - up / 1.6), 0));
        const w = 0.075 * (f < 0.2 ? 0.4 + f * 3 : 1 - 0.9 * ((f - 0.2) / 0.8) ** 2);
        const c = mix(c0, c1, f);
        const a = M.v(q.clone().addScaledVector(side, w / 2), c), b = M.v(q.clone().addScaledVector(side, -w / 2), c);
        if (prev) M.quad(prev[0], prev[1], b, a);
        prev = [a, b];
      }
    }
    // the stem
    const bark = lin("#5b4d3e");
    const a = M.v(new V3(sx - 0.02, 0, sz), bark), b = M.v(new V3(sx + 0.02, 0, sz), bark), t = M.v(new V3(sx, sh, sz), bark);
    M.tri(a, b, t);
  }
  return M.geo();
}

/**
 * A Norfolk Island pine, about 12 m: a straight trunk and whorls of level branches, shorter toward the
 * top, each branch a frond of short dark needles-clusters.
 */
export function araucariaGeo(seed, h = 12) {
  const rr = mulberry32(seed * 41 + 9);
  const M = new Mesher();
  const bark = lin("#5e5246");
  // trunk
  {
    let prev = null;
    for (const y of [0, h * 0.5, h]) {
      const row = [];
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8) * Math.PI * 2, r = lerp(0.22, 0.04, y / h);
        row.push(M.v(new V3(Math.cos(a) * r, y, Math.sin(a) * r), bark));
      }
      if (prev) for (let j = 0; j < 8; j++) M.quad(prev[j], row[j], row[j + 1], prev[j + 1]);
      prev = row;
    }
  }
  const dark = lin("#24401d"), light = lin("#46682c"), rib = lin("#4b4a2e");
  for (let y = 2.2; y < h - 0.3; y += lerp(0.55, 0.7, rr())) {
    const f = y / h;
    const reach = 2.5 * (1 - f) ** 0.85 + 0.25;
    const n = 5 + (rr() < 0.4 ? 1 : 0);
    const turn = rr() * Math.PI;
    for (let i = 0; i < n; i++) {
      frond(M, rr, {
        L: reach * lerp(0.85, 1.1, rr()),
        a0: lerp(0.05, 0.35, f) + (rr() - 0.5) * 0.1,
        bend: -0.15 + f * 0.1,
        heading: turn + (i / n) * Math.PI * 2 + (rr() - 0.5) * 0.3,
        base: new V3(0, y, 0),
        leaf: 0.3 * (0.6 + 0.4 * (1 - f)),
        leafW: 0.06,
        planes: [{ roll: 0.6, fwd: 0.9 }, { roll: -0.5, fwd: 0.9 }, { roll: 1.4, fwd: 0.9, len: 0.7 }],
        droop: 0.35,
        stations: 16,
        start: 0.12,
        gaps: 0.02,
        ribW: 0.04,
        cols: { base: dark, tip: light, rib },
      });
    }
  }
  return M.geo();
}

/** Linear colours for the plants' materials (white: the vertex colours carry them). */
export const plantMaterial = (THREEref = THREE, o = {}) =>
  new THREEref.MeshStandardMaterial({ color: new THREEref.Color("#ffffff"), vertexColors: true, side: THREEref.DoubleSide, roughness: 0.62, ...o });

/** Every palm trunk in one geometry (with UVs for the ring texture); sets each entry's `top`. */
export function trunksGeo(list) {
  const M = new Mesher(true);
  for (const t of list) t.top = palmTrunk(M, t.at, t.h, t);
  return M.geo();
}

/** Every topiary stem in one geometry. */
export function stemsGeo(list) {
  const M = new Mesher();
  for (const t of list) topiaryStem(M, t.at, t.h, t.r, t.seed);
  return M.geo();
}

// ------------------------------------------------------------------ tree crowns
const TREES = {
  // env: the crown's half-extents for radius 1; lobes: how many leafy masses; r: their radii
  round: { env: [1, 0.82, 1], lobes: [17, 23], r: [0.24, 0.42], yb: [-0.35, 1] },
  umbrella: { env: [1, 0.48, 1], lobes: [18, 24], r: [0.2, 0.36], yb: [-0.05, 1] },
  column: { env: [1, 2.6, 1], lobes: [13, 17], r: [0.34, 0.5], yb: [-1, 1] },
};
const LEAF_GREENS = ["#3a6829", "#43722e", "#335c24", "#4a7a33"].map(lin);
const LEAF_YOUNG = lin("#7d9e38");
const LEAF_CORE = lin("#16240f");
const BARK = lin("#4d4237");
/** The green the leafy crowns are drawn in: an instance colour of species / this tints them. */
export const CROWN_BASE = lin("#3d6a2b");

/**
 * A tree's crown of radius 1, centred on the origin, as nature.mjs's crownGeo lays it out, but each
 * leafy mass is real leaves on a lumpy shell round a dark core, with the limbs that carry it reaching
 * in from the trunk below, so light gets between the masses and the limbs show through the gaps.
 */
export function leafyCrownGeo(kind, seed) {
  const K = TREES[kind];
  const rr = mulberry32(seed * 7919 + 77);
  const M = new Mesher();
  const [ex, ey, ez] = K.env;
  const n = K.lobes[0] + Math.floor(rr() * (K.lobes[1] - K.lobes[0] + 1));
  const foot = new V3(0, kind === "column" ? -ey : -ey * 0.95, 0);
  const tmpN = new V3(), tmpT = new V3(), tmpS = new V3(), q = new V3();
  for (let k = 0; k < n; k++) {
    let x, y, z;
    for (let tries = 0; tries < 20; tries++) {
      x = rr() * 2 - 1;
      y = lerp(K.yb[0], K.yb[1], rr());
      z = rr() * 2 - 1;
      const qq = x * x + y * y + z * z;
      if (qq <= 1 && qq > 0.1) break;
    }
    const len = Math.hypot(x, y, z) || 1;
    const out = lerp(0.5, 0.82, rr());
    x = (x / len) * out;
    y = (y / len) * out;
    z = (z / len) * out;
    const taper = kind === "column" ? Math.max(0.25, 1 - Math.max(0, y) * 0.62) : 1;
    const r = lerp(K.r[0], K.r[1], rr()) * (kind === "column" ? taper * 0.9 + 0.1 : 1);
    const c = new V3(x * ex * taper, y * ey, z * ez * taper);
    const outward = c.clone().normalize();
    const low = c.y < 0 ? 0.82 : 1;
    // leaves on the lobe's shell
    const leaves = Math.round(40000 * r * r);
    const sd = seed * 31 + k;
    for (let i = 0; i < leaves; i++) {
      const zz = rr() * 2 - 1, a = rr() * Math.PI * 2, rxy = Math.sqrt(1 - zz * zz);
      const dir = new V3(rxy * Math.cos(a), zz, rxy * Math.sin(a));
      const facing = dir.dot(outward);
      if (facing < -0.3 && rr() < 0.75) continue; // the inner side of a mass is mostly bare
      if (dir.y < -0.5 && rr() < 0.6) continue;
      const depth = rr() ** 2.2 * 0.25;
      const R = r * (1 + 0.34 * (fbm3(dir.x * 1.5 + sd, dir.y * 1.5, dir.z * 1.5, sd, 3) - 0.5) * 2 + 0.08 * (noise3(dir.x * 6, dir.y * 6, dir.z * 6, sd + 2) - 0.5)) * (1 - depth);
      const pos = c.clone().addScaledVector(dir, R);
      pos.y -= dir.y * R * 0.18;
      tmpN.set(rr() - 0.5, rr() - 0.5, rr() - 0.5).multiplyScalar(1.2).add(dir).addScaledVector(outward, 0.4);
      tmpN.y += kind === "column" ? -0.1 : 0.5;
      tmpN.normalize();
      tmpT.set(rr() - 0.5, rr() - 0.5, rr() - 0.5);
      if (kind === "column") tmpT.y -= 0.6; // the ashoka's leaves hang
      tmpT.addScaledVector(tmpN, -tmpT.dot(tmpN)).normalize();
      tmpS.crossVectors(tmpN, tmpT);
      const L = 0.05 * lerp(0.75, 1.25, rr()), W = 0.028 * lerp(0.75, 1.25, rr());
      const sunny = Math.max(0, dir.y + 0.3) * Math.max(0, facing + 0.3);
      let col;
      if (rr() < 0.12 * sunny && depth < 0.06) col = mix(LEAF_GREENS[0], LEAF_YOUNG, lerp(0.4, 1, rr()));
      else col = LEAF_GREENS[Math.floor(rr() * LEAF_GREENS.length)].clone().multiplyScalar(lerp(0.8, 1.15, rr()) * (1 - depth * 1.6) * low);
      const b = M.v(q.copy(pos).addScaledVector(tmpT, -L * 0.2), col);
      const l = M.v(q.copy(pos).addScaledVector(tmpT, L * 0.25).addScaledVector(tmpS, W / 2).addScaledVector(tmpN, -W * 0.2), col);
      const t = M.v(q.copy(pos).addScaledVector(tmpT, L * 0.8), col);
      const rt = M.v(q.copy(pos).addScaledVector(tmpT, L * 0.25).addScaledVector(tmpS, -W / 2).addScaledVector(tmpN, -W * 0.2), col);
      M.tri(b, l, t);
      M.tri(b, t, rt);
    }
    // the dark inside of the mass
    const ico = new THREE.IcosahedronGeometry(r * 0.72, 1);
    const ip = ico.attributes.position;
    const base = M.p.length / 3;
    for (let i = 0; i < ip.count; i++) M.v(new V3(ip.getX(i) + c.x, ip.getY(i) + c.y, ip.getZ(i) + c.z), LEAF_CORE);
    for (let i = 0; i < ip.count; i += 3) M.tri(base + i, base + i + 1, base + i + 2);
    // the limb out to it, from where the trunk enters the crown
    {
      const to = c.clone().multiplyScalar(0.85);
      const from = kind === "column" ? new V3(0, c.y - 0.3, 0) : foot.clone().lerp(to, 0.15);
      const axis = to.clone().sub(from);
      const len2 = axis.length();
      axis.normalize();
      const u = Math.abs(axis.y) < 0.9 ? new V3(0, 1, 0).cross(axis).normalize() : new V3(1, 0, 0).cross(axis).normalize();
      const v = axis.clone().cross(u);
      const seg = 5;
      const ring = (p, rad) => {
        const ids = [];
        for (let j = 0; j <= seg; j++) {
          const a = (j / seg) * Math.PI * 2;
          ids.push(M.v(p.clone().addScaledVector(u, Math.cos(a) * rad).addScaledVector(v, Math.sin(a) * rad), BARK));
        }
        return ids;
      };
      const r0 = ring(from, 0.045), r1 = ring(from.clone().addScaledVector(axis, len2 * 0.55), 0.03), r2 = ring(to, 0.016);
      for (const [A, B] of [[r0, r1], [r1, r2]]) for (let j = 0; j < seg; j++) M.quad(A[j], B[j], B[j + 1], A[j + 1]);
    }
  }
  return M.geo();
}
