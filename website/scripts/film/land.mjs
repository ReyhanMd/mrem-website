/**
 * The land round the campus: planned in metres, then painted into two textures (a sharp one 1.6 km
 * across under the campus, and a coarse one 9.6 km across out to the haze) and planted with the
 * trees and houses the model builds in 3D.
 *
 * After MREM's own August drone film and the country round Dhulapally: scrub and rough grass round
 * the campus with clumps of neem and rain trees, red earth where it is worn, paddy in irregular
 * strips divided by earth bunds (some flooded, some just planted, a few ploughed), tree rows along
 * some field edges, a lake, narrow tarred roads with dusty shoulders, and a town of flat-roofed
 * houses behind the campus that thins out into the fields.
 */
import * as THREE from "three";
import { mulberry32, lerp, noise3, fbm3 } from "./nature.mjs";

export const LAND = { cx: 0, cz: 55, inner: 1600, innerPx: 4096, outer: 9600, outerPx: 2048 };
/** The rough ground the campus stands in. */
export const CAMPUS = { x0: -112, x1: 128, z0: -90, z1: 184 };
const within = (x, z, b, m = 0) => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m;
const fbm2 = (x, z, s, o = 4) => fbm3(x, z, 0.37, s, o);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ---- the plan ----
const TOWNS = [
  { x: -170, z: -440, r: 400, rot: 0.21 },
  { x: 260, z: -330, r: 230, rot: -0.33 },
  { x: -560, z: -160, r: 210, rot: 0.06 },
  { x: -470, z: 300, r: 150, rot: 0.12 },
  { x: 720, z: 420, r: 170, rot: 0.48 },
  { x: -1300, z: -700, r: 520, rot: 0.3 },
  { x: 1500, z: -900, r: 600, rot: -0.2 },
  { x: 300, z: -1900, r: 700, rot: 0.1 },
];
const LAKES = [
  { x: -560, z: 470, rx: 150, rz: 85, rot: 0.35 },
  { x: 690, z: -40, rx: 70, rz: 46, rot: -0.3 },
  { x: -1500, z: 900, rx: 380, rz: 210, rot: 0.6 },
];
export const ROADS = [
  // the main road along the front of the campus, and the roads into the town
  { w: 8, pts: [[-4800, 250], [-1400, 224], [-600, 204], [-130, 196], [160, 192], [620, 204], [1400, 236], [4800, 300]] },
  { w: 6, pts: [[-130, 196], [-128, 40], [-150, -150], [-185, -420], [-240, -800], [-320, -1600], [-380, -4800]] },
  { w: 5.5, pts: [[160, 192], [168, 10], [228, -180], [420, -270], [720, -430], [1500, -900], [4800, -1900]] },
  { w: 5, pts: [[-4800, -520], [-1400, -560], [-640, -420], [-185, -420], [260, -350], [900, -520], [4800, -700]] },
  { w: 5, pts: [[-600, 204], [-560, 420], [-700, 900], [-900, 4800]] },
  { w: 4.5, pts: [[620, 204], [700, 500], [760, 1200], [900, 4800]] },
];

const townAt = (x, z) => {
  let t = 0;
  for (const T of TOWNS) t = Math.max(t, 1 - Math.hypot(x - T.x, z - T.z) / T.r);
  return t + (fbm2(x / 110, z / 110, 61) - 0.5) * 0.5;
};
const isTown = (x, z) => townAt(x, z) > 0.18;
const lakeAt = (x, z) => {
  for (const L of LAKES) {
    const c = Math.cos(L.rot), s = Math.sin(L.rot);
    const dx = x - L.x, dz = z - L.z;
    const u = (dx * c + dz * s) / L.rx, v = (-dx * s + dz * c) / L.rz;
    const edge = 1 + (fbm2(x / 60, z / 60, 71) - 0.5) * 0.6;
    if (u * u + v * v < edge * edge) return true;
  }
  return false;
};
const nearCampus = (x, z) => Math.hypot(x - 8, (z - 50) * 0.8) < 250;
const isFarm = (x, z) => !nearCampus(x, z) && !isTown(x, z) && !lakeAt(x, z) && fbm2(x / 420, z / 420, 5) > 0.36;
const distToRoads = (x, z) => {
  let best = Infinity;
  for (const R of ROADS)
    for (let i = 0; i < R.pts.length - 1; i++) {
      const [ax, az] = R.pts[i], [bx, bz] = R.pts[i + 1];
      const dx = bx - ax, dz = bz - az;
      const t = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
      best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz) - R.w / 2);
    }
  return best;
};

// field crops, August: mostly paddy at different stages
const CROPS = [
  [0.4, "#4f7a2c"], // established paddy
  [0.12, "#5f8a33"], // bright paddy
  [0.12, "#7b9c47"], // just transplanted
  [0.08, "#4a6a4a"], // flooded, seedlings showing
  [0.05, "#5b6a61"], // flooded, open water
  [0.09, "#5c7236"], // maize, cotton
  [0.07, "#77634a"], // ploughed
  [0.07, "#7f8053"], // fallow
];
const pickCrop = (u) => {
  let a = 0;
  for (const [p, c] of CROPS) if ((a += p) >= u) return c;
  return CROPS[0][1];
};

/** The whole plan: fields, house plots, trees. Deterministic. */
function plan() {
  const r = mulberry32(1947);
  const fields = []; // { pts: [[x,z]...], c, rot, rows }
  const trees = []; // [x, z, r, kind, species]
  const houses = []; // { x, z, w, d, fl, c, rot, tank, cabin }
  const H = LAND.outer / 2;

  // fields: blocks of strips, each block turned to its own angle
  const cell = 240;
  for (let bz = LAND.cz - H; bz < LAND.cz + H; bz += cell)
    for (let bx = -H; bx < H; bx += cell) {
      const ccx = bx + cell / 2, ccz = bz + cell / 2;
      const rot = 0.18 * Math.sin(ccx / 900) + (r() - 0.5) * 0.35;
      const c = Math.cos(rot), s = Math.sin(rot);
      const orchard = r() < 0.05;
      const fine = Math.hypot(ccx - LAND.cx, ccz - LAND.cz) < 1300;
      for (let v = -cell * 0.6; v < cell * 0.6; ) {
        const sw = lerp(16, 46, r());
        for (let u = -cell * 0.6 - r() * 30; u < cell * 0.6; ) {
          const fl = lerp(30, 110, r());
          const mx = ccx + (u + fl / 2) * c - (v + sw / 2) * s, mz = ccz + (u + fl / 2) * s + (v + sw / 2) * c;
          if (isFarm(mx, mz) && distToRoads(mx, mz) > 6 && Math.abs(mx - ccx) < cell / 2 && Math.abs(mz - ccz) < cell / 2) {
            const j = () => (r() - 0.5) * 3;
            const P = (uu, vv) => [ccx + uu * c - vv * s + j(), ccz + uu * s + vv * c + j()];
            fields.push({ pts: [P(u, v), P(u + fl, v), P(u + fl, v + sw), P(u, v + sw)], c: orchard ? "#3f5a2c" : pickCrop(r()), rot, rows: r() < 0.7 });
            // trees: a row along some field edges, orchards in a grid
            if (orchard && fine) {
              for (let a = 4; a < fl - 3; a += 9) for (let b = 4; b < sw - 3; b += 9) trees.push([...P(u + a, v + b), lerp(2.8, 3.8, r()), "round", "mango"]);
            } else if (r() < 0.13 && fine) {
              const euc = r() < 0.45;
              for (let a = 2; a < fl; a += lerp(5, 9, r())) trees.push([...P(u + a, v), euc ? lerp(1.2, 1.7, r()) : lerp(1.8, 3.2, r()), euc ? "column" : "round", euc ? "eucalyptus" : "neem"]);
            } else if (r() < 0.05 && fine) trees.push([...P(u + fl * r(), v + sw * r()), lerp(2.6, 4.2, r()), "umbrella", "rain"]);
          }
          u += fl;
        }
        v += sw;
      }
    }

  // houses: plots along lanes in each town, denser toward its middle
  for (const T of TOWNS) {
    const c = Math.cos(T.rot), s = Math.sin(T.rot);
    const lane = 34;
    for (let v = -T.r * 1.2; v < T.r * 1.2; v += lane)
      for (const side of [-1, 1])
        for (let u = -T.r * 1.2; u < T.r * 1.2; ) {
          const w = lerp(8, 15, r());
          const d = lerp(10, 15, r());
          const uu = u + w / 2, vv = v + side * (3 + d / 2);
          const x = T.x + uu * c - vv * s, z = T.z + uu * s + vv * c;
          const t = townAt(x, z);
          u += w + lerp(0.4, 2.5, r());
          if (t < 0.18 || lakeAt(x, z) || distToRoads(x, z) < 4 || within(x, z, CAMPUS, 60)) continue;
          if (r() > smooth(0.18, 0.5, t) * 0.92) continue; // gaps: empty plots, gardens
          if (r() < 0.14) {
            trees.push([x, z, lerp(2.2, 4, r()), r() < 0.6 ? "round" : "umbrella", r() < 0.5 ? "neem" : "mango"]);
            continue;
          }
          const fl = t > 0.55 ? 1 + Math.floor(r() * 4) : 1 + Math.floor(r() * 3);
          houses.push({ x, z, w: w - 0.6, d, fl, c: Math.floor(r() * 9), rot: T.rot + (r() - 0.5) * 0.06, tank: r() < 0.75, cabin: fl > 1 && r() < 0.7, seed: Math.floor(r() * 1e6) });
        }
  }

  // scrub and woods off the farms: clumps of trees, scattered bushes (only where the camera can see them as shapes)
  for (let k = 0; k < 2600; k++) {
    const x = lerp(-1200, 1200, r()), z = lerp(LAND.cz - 1200, LAND.cz + 1200, r());
    if (isFarm(x, z) || isTown(x, z) || lakeAt(x, z) || within(x, z, CAMPUS, 2) || distToRoads(x, z) < 3) continue;
    const dense = fbm2(x / 160, z / 160, 81);
    if (r() > dense * 1.6) continue;
    const n = r() < 0.4 ? 1 : 2 + Math.floor(r() * 6);
    const sp = ["neem", "mango", "rain", "gulmohar"][Math.floor(r() * 4)];
    for (let j = 0; j < n; j++) {
      const tx = x + (r() - 0.5) * (n > 1 ? 24 : 0), tz = z + (r() - 0.5) * (n > 1 ? 24 : 0);
      if (!within(tx, tz, CAMPUS, 2) && !lakeAt(tx, tz)) trees.push([tx, tz, lerp(2, 4.4, r()), r() < 0.72 ? "round" : "umbrella", sp]);
    }
  }
  for (let k = 0; k < 5200; k++) {
    const x = lerp(-700, 700, r()), z = lerp(LAND.cz - 700, LAND.cz + 700, r());
    if (isFarm(x, z) || isTown(x, z) || lakeAt(x, z) || within(x, z, CAMPUS, 2) || distToRoads(x, z) < 3) continue;
    if (r() < 0.45) trees.push([x, z, lerp(0.7, 1.7, r()), "bush", "scrub"]);
  }
  // avenue trees along stretches of the main road
  for (const R of ROADS.slice(0, 1))
    for (let i = 0; i < R.pts.length - 1; i++) {
      const [ax, az] = R.pts[i], [bx, bz] = R.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < len; d += lerp(9, 16, r())) {
        const x = ax + ((bx - ax) * d) / len, z = az + ((bz - az) * d) / len;
        if (Math.hypot(x, z - 55) > 1100 || within(x, z, CAMPUS, 6) || r() < 0.4) continue;
        const side = r() < 0.5 ? -1 : 1;
        trees.push([x, z + side * (R.w / 2 + 4), lerp(3, 4.6, r()), "umbrella", "rain"]);
      }
    }
  return { fields, trees, houses };
}

/** A lake's shore, found by bisection along rays from its middle: [[x, z], ...]. */
function lakeRing(L) {
  const ring = [];
  const c = Math.cos(L.rot), s = Math.sin(L.rot);
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * Math.PI * 2;
    let lo = 0, hi = 2;
    for (let it = 0; it < 14; it++) {
      const m = (lo + hi) / 2;
      const u = Math.cos(a) * L.rx * m, v = Math.sin(a) * L.rz * m;
      if (lakeAt(L.x + u * c - v * s, L.z + u * s + v * c)) lo = m;
      else hi = m;
    }
    const u = Math.cos(a) * L.rx * lo, v = Math.sin(a) * L.rz * lo;
    ring.push([L.x + u * c - v * s, L.z + u * s + v * c]);
  }
  return ring;
}

// ---- painting ----
function canvasOf(px) {
  const c = document.createElement("canvas");
  c.width = c.height = px;
  return c;
}

/** Paint the plan into a canvas covering `ext` metres around the land's centre. */
function paint(P, ext, px, fine) {
  const canvas = canvasOf(px);
  const g = canvas.getContext("2d");
  const S = px / ext;
  const x0 = LAND.cx - ext / 2, z0 = LAND.cz - ext / 2;
  const toPx = (x, z) => [(x - x0) * S, (z - z0) * S];
  const r = mulberry32(fine ? 11 : 13);

  // 1. the ground: scrub, grass, red earth and worn patches, from noise at a coarse grid, smoothed up
  {
    const n = fine ? 1024 : 768;
    const small = canvasOf(n);
    const sg = small.getContext("2d");
    const img = sg.createImageData(n, n);
    const scrub = [86, 108, 58], grass = [112, 130, 70], dry = [140, 134, 92], earth = [146, 98, 66], town = [146, 138, 120], wet = [70, 96, 52];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = x0 + ((i + 0.5) / n) * ext, z = z0 + ((j + 0.5) / n) * ext;
        const a = fbm2(x / 140, z / 140, 3);
        const b = fbm2(x / 38, z / 38, 7, 3);
        const e = fbm2(x / 70, z / 70, 9, 3);
        let col = scrub.map((v, k) => lerp(v, grass[k], smooth(0.35, 0.7, a)));
        col = col.map((v, k) => lerp(v, dry[k], smooth(0.55, 0.85, b) * 0.6));
        col = col.map((v, k) => lerp(v, wet[k], smooth(0.55, 0.3, a) * 0.5));
        col = col.map((v, k) => lerp(v, earth[k], smooth(0.66, 0.8, e) * 0.85));
        const t = townAt(x, z);
        col = col.map((v, k) => lerp(v, town[k], smooth(0.1, 0.35, t) * 0.9));
        const shade = 0.86 + 0.28 * fbm2(x / 12, z / 12, 21, 2);
        const o = (j * n + i) * 4;
        img.data[o] = col[0] * shade;
        img.data[o + 1] = col[1] * shade;
        img.data[o + 2] = col[2] * shade;
        img.data[o + 3] = 255;
      }
    sg.putImageData(img, 0, 0);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(small, 0, 0, px, px);
  }

  // 2. fields: crop colour with a soft gradient, rows in the sharp texture, earth bunds round each
  for (const f of P.fields) {
    const pts = f.pts.map(([x, z]) => toPx(x, z));
    if (pts.every(([a, b]) => a < -50 || b < -50 || a > px + 50 || b > px + 50)) continue;
    const base = new THREE.Color(f.c);
    g.beginPath();
    pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
    g.closePath();
    const gr = g.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
    gr.addColorStop(0, `#${base.clone().offsetHSL((r() - 0.5) * 0.02, 0, 0.025).getHexString()}`);
    gr.addColorStop(1, `#${base.clone().offsetHSL((r() - 0.5) * 0.02, -0.03, -0.03).getHexString()}`);
    g.fillStyle = gr;
    g.fill();
    if (fine && f.rows) {
      g.save();
      g.clip();
      g.strokeStyle = "rgba(20,30,10,0.07)";
      g.lineWidth = 1;
      const [ax, ay] = pts[0], [bx, by] = pts[1], [dx, dy] = pts[3];
      const len = Math.hypot(dx - ax, dy - ay);
      for (let k = 0; k < len; k += 2.2) {
        const t = k / len;
        g.beginPath();
        g.moveTo(ax + (dx - ax) * t, ay + (dy - ay) * t);
        g.lineTo(bx + (dx - ax) * t, by + (dy - ay) * t);
        g.stroke();
      }
      g.restore();
    }
    g.strokeStyle = fine ? "rgba(150,138,100,0.75)" : "rgba(150,138,100,0.5)";
    g.lineWidth = Math.max(1, 0.9 * S);
    g.beginPath();
    pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
    g.closePath();
    g.stroke();
  }

  // 3. the lakes: dark water, a muddy margin
  for (const L of LAKES) {
    const ring = lakeRing(L).map(([x, z]) => toPx(x, z));
    g.beginPath();
    ring.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)));
    g.closePath();
    g.strokeStyle = "rgba(120,104,80,0.9)";
    g.lineWidth = Math.max(2, 6 * S);
    g.stroke();
    g.fillStyle = "#34483f";
    g.fill();
  }

  // 4. roads: a dusty shoulder, then the tar, worn paler down the middle
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const [wMul, style] of [[2.1, "rgba(160,146,118,0.9)"], [1, "#565552"], [0.35, "rgba(120,118,112,0.35)"]])
    for (const R of ROADS) {
      g.strokeStyle = style;
      g.lineWidth = Math.max(1, R.w * wMul * S);
      g.beginPath();
      R.pts.forEach(([x, z], i) => {
        const [a, b] = toPx(x, z);
        if (i) g.lineTo(a, b);
        else g.moveTo(a, b);
      });
      g.stroke();
    }
  // tracks: earth paths that wander through the scrub and between the fields
  const tr = mulberry32(31);
  g.strokeStyle = "rgba(156,128,96,0.85)";
  for (let k = 0; k < 90; k++) {
    let x = lerp(-1600, 1600, tr()), z = lerp(-1500, 1700, tr());
    let a = tr() * Math.PI * 2;
    g.lineWidth = Math.max(1, lerp(2.5, 4, tr()) * S);
    g.beginPath();
    g.moveTo(...toPx(x, z));
    for (let s = 0; s < 40; s++) {
      a += (tr() - 0.5) * 0.5;
      x += Math.cos(a) * 18;
      z += Math.sin(a) * 18;
      if (within(x, z, CAMPUS, 4)) break;
      g.lineTo(...toPx(x, z));
    }
    g.stroke();
  }

  // 5. town ground between the houses: dust, lanes
  // (the houses themselves are 3D inside the sharp texture's reach; beyond it they are painted)
  const reach3D = 700;
  for (const h of P.houses) {
    const far3D = Math.hypot(h.x - LAND.cx, h.z - LAND.cz) > reach3D;
    if (!far3D && fine) continue;
    const [a, b] = toPx(h.x, h.z);
    if (a < -20 || b < -20 || a > px + 20 || b > px + 20) continue;
    g.save();
    g.translate(a, b);
    g.rotate(h.rot);
    const w = h.w * S, d = h.d * S;
    g.fillStyle = "rgba(40,36,30,0.55)";
    g.fillRect(-w / 2 + 1.2 * S, -d / 2 + 1.2 * S, w, d);
    const roof = [204, 198, 186].map((v) => v * lerp(0.7, 1.05, ((h.seed % 97) / 97)));
    g.fillStyle = `rgb(${roof[0]},${roof[1]},${roof[2]})`;
    g.fillRect(-w / 2, -d / 2, w, d);
    g.restore();
  }
  // painted trees where the 3D trees stop
  if (!fine)
    for (const [x, z, rr] of P.trees) {
      const [a, b] = toPx(x, z);
      g.fillStyle = "rgba(30,52,22,0.85)";
      g.beginPath();
      g.arc(a, b, Math.max(0.8, rr * S), 0, Math.PI * 2);
      g.fill();
    }
  if (!fine)
    for (let k = 0; k < 26000; k++) {
      const x = lerp(-4800, 4800, tr()), z = lerp(LAND.cz - 4800, LAND.cz + 4800, tr());
      if (Math.hypot(x, z - LAND.cz) < 1250 || isFarm(x, z) || lakeAt(x, z)) continue;
      const [a, b] = toPx(x, z);
      g.fillStyle = isTown(x, z) ? "rgba(200,194,182,0.9)" : "rgba(34,56,24,0.8)";
      g.fillRect(a, b, 2, 2);
    }

  // 6. grain
  const grains = fine ? 900000 : 120000;
  for (let i = 0; i < grains; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,250,230,0.05)";
    g.fillRect(r() * px, r() * px, 1, 1);
  }

  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The plan and its two textures. Trees: [x, z, r, kind, species]; houses within reach of 3D. */
export function makeLand() {
  const P = plan();
  const inner = paint(P, LAND.inner, LAND.innerPx, true);
  const outer = paint(P, LAND.outer, LAND.outerPx, false);
  const near = (x, z, m) => Math.abs(x - LAND.cx) < m && Math.abs(z - LAND.cz) < m;
  return {
    inner,
    outer,
    lakeRings: LAKES.map(lakeRing),
    trees: P.trees.filter(([x, z]) => near(x, z, LAND.inner / 2 - 10)),
    houses: P.houses.filter((h) => Math.hypot(h.x - LAND.cx, h.z - LAND.cz) <= 700),
  };
}
