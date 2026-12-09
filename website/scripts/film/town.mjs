/**
 * The town behind the campus, as MREM's drone film shows it: flat-roofed houses of one to four
 * floors, painted pale (white, cream, pink, sky blue, mint, some left as grey concrete), each with a
 * parapet round its terrace, most with a stair room and a black water tank on top, rain-stained
 * under the windows and dirty at the foot. Every house is real geometry merged into a few meshes,
 * one per material, with its walls mapped in metres so the windows keep their size on every house.
 */
import * as THREE from "three";
import { mulberry32, lerp } from "./nature.mjs";

const FLOOR = 3.1;

/**
 * Wall colours (linear multipliers on a white plaster texture) and how often each turns up: mostly
 * white and cream, then the pinks, sky blues, mints and yellows the drone film shows, and bare grey
 * concrete on the houses still going up.
 */
const WALLS = [
  [[1, 1, 1], 26],
  [[1, 0.88, 0.64], 13],
  [[1, 0.56, 0.6], 9],
  [[0.5, 0.72, 1], 9],
  [[0.56, 0.9, 0.62], 7],
  [[0.52, 0.52, 0.5], 10],
  [[0.4, 0.39, 0.37], 5],
  [[1, 0.78, 0.32], 7],
  [[1, 0.62, 0.42], 5],
  [[0.72, 0.62, 0.92], 4],
  [[0.98, 0.96, 0.9], 5],
];
const WALL_SUM = WALLS.reduce((a, w) => a + w[1], 0);
const pickWall = (u) => {
  let t = u * WALL_SUM;
  for (const [c, w] of WALLS) if ((t -= w) <= 0) return c;
  return WALLS[0][0];
};

function tex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** Four 3 m bays of one floor: plaster, a window each (one a door, one a balcony), stains under the sills. */
const facadeTex = () =>
  tex(1024, 256, (g, w, h) => {
    const r = mulberry32(5);
    g.fillStyle = "#ecebe6";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.035)" : "rgba(255,255,255,0.05)";
      g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4);
    }
    const m = 256 / 3; // pixels a metre
    // the slab edge at each floor
    g.fillStyle = "rgba(60,56,50,0.22)";
    g.fillRect(0, h - 0.18 * m, w, 0.18 * m);
    for (let b = 0; b < 4; b++) {
      const x0 = b * 256;
      const kind = [0, 1, 0, 2][b];
      const ww = (kind === 2 ? 1.9 : 1.25) * m, wh = (kind === 1 ? 2.1 : 1.25) * m;
      const wx = x0 + 128 - ww / 2 + (r() - 0.5) * 30, wy = kind === 1 ? h - 0.18 * m - wh : h - 2.25 * m;
      // rain stain under the sill
      const st = g.createLinearGradient(0, wy + wh, 0, wy + wh + 1.3 * m);
      st.addColorStop(0, "rgba(70,64,56,0.32)");
      st.addColorStop(1, "rgba(70,64,56,0)");
      g.fillStyle = st;
      g.fillRect(wx + 4, wy + wh, ww - 8, 1.3 * m);
      // frame, glass, grille
      g.fillStyle = "#d8d4cc";
      g.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
      g.fillStyle = kind === 1 ? "#5b3a28" : "#24292d";
      g.fillRect(wx, wy, ww, wh);
      if (kind !== 1) {
        g.fillStyle = "rgba(150,170,185,0.25)";
        g.fillRect(wx, wy, ww, wh * 0.45);
        g.strokeStyle = "rgba(200,200,195,0.6)";
        g.lineWidth = 2;
        for (let k = 1; k < 5; k++) {
          g.beginPath();
          g.moveTo(wx + (ww * k) / 5, wy);
          g.lineTo(wx + (ww * k) / 5, wy + wh);
          g.stroke();
        }
      }
      // a sunshade slab over the window, with its shadow
      g.fillStyle = "rgba(40,36,30,0.35)";
      g.fillRect(wx - 14, wy - 22, ww + 28, 14);
      g.fillStyle = "#e4e2dc";
      g.fillRect(wx - 14, wy - 30, ww + 28, 9);
      if (kind === 2) {
        g.fillStyle = "#cfcbc2";
        g.fillRect(wx - 10, wy + wh - 26, ww + 20, 26);
        g.strokeStyle = "#3d3a36";
        g.lineWidth = 2;
        for (let k = 0; k <= 12; k++) {
          g.beginPath();
          g.moveTo(wx - 10 + ((ww + 20) * k) / 12, wy + wh - 26);
          g.lineTo(wx - 10 + ((ww + 20) * k) / 12, wy + wh);
          g.stroke();
        }
      }
    }
    // streaks down from the top
    for (let i = 0; i < 40; i++) {
      const x = r() * w;
      const gr = g.createLinearGradient(0, 0, 0, h * lerp(0.3, 1, r()));
      gr.addColorStop(0, "rgba(60,58,52,0.12)");
      gr.addColorStop(1, "rgba(60,58,52,0)");
      g.fillStyle = gr;
      g.fillRect(x, 0, 2 + r() * 5, h);
    }
  });

/** Plain plaster for parapets and stair rooms. */
const plasterTex = () =>
  tex(256, 256, (g, w, h) => {
    const r = mulberry32(6);
    g.fillStyle = "#e8e6e0";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)";
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 5);
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * w;
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(50,48,44,0.25)");
      gr.addColorStop(1, "rgba(50,48,44,0)");
      g.fillStyle = gr;
      g.fillRect(x, 0, 3 + r() * 6, h);
    }
  });

/** A flat terrace: grey screed, black algae where water stands, a few repairs. */
const roofTex = () =>
  tex(512, 512, (g, w, h) => {
    const r = mulberry32(8);
    g.fillStyle = "#b9b4aa";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const x = r() * w, y = r() * h, rad = 10 + r() * 70;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() < 0.6;
      gr.addColorStop(0, dark ? "rgba(40,40,36,0.35)" : "rgba(235,230,220,0.3)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      g.fillRect(r() * w, r() * h, 1.5, 1.5);
    }
  });

/** Collects quads for one material. */
class Builder {
  constructor() {
    this.p = [];
    this.n = [];
    this.uv = [];
    this.c = [];
    this.i = [];
  }
  /** a, b, c, d counter-clockwise seen from the front; uvs per corner; one colour. */
  quad(a, b, c, d, uvs, col) {
    const base = this.p.length / 3;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    for (const [k, v] of [a, b, c, d].entries()) {
      this.p.push(...v);
      this.n.push(nx, ny, nz);
      this.uv.push(...uvs[k]);
      this.c.push(...(Array.isArray(col[0]) ? col[k] : col));
    }
    this.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/**
 * A box's four walls and top into the builders, in a frame turned by rot about y at (x, z).
 * uScale/vScale: metres per texture repeat; u0: offset along the walls; bottomDark: dirt at the foot.
 */
function boxInto(walls, top, { x, z, y0, w, d, h, rot, col, topCol, uScale, vScale, u0 = 0, bottomDark = 1 }) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const P = (u, y, v) => [x + u * c - v * s, y, z + u * s + v * c];
  const hw = w / 2, hd = d / 2;
  const corners = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]];
  let along = u0;
  const low = col.map((v) => v * bottomDark);
  for (let k = 0; k < 4; k++) {
    const [u1, v1] = corners[k], [u2, v2] = corners[(k + 1) % 4];
    const len = Math.hypot(u2 - u1, v2 - v1);
    const ua = along / uScale, ub = (along + len) / uScale;
    walls.quad(P(u1, y0, v1), P(u2, y0, v2), P(u2, y0 + h, v2), P(u1, y0 + h, v1), [[ua, 0], [ub, 0], [ub, h / vScale], [ua, h / vScale]], [low, low, col, col]);
    along += len;
  }
  if (top) top.quad(P(-hw, y0 + h, hd), P(hw, y0 + h, hd), P(hw, y0 + h, -hd), P(-hw, y0 + h, -hd), [[(x - hw) / 6, (z + hd) / 6], [(x + hw) / 6, (z + hd) / 6], [(x + hw) / 6, (z - hd) / 6], [(x - hw) / 6, (z - hd) / 6]], topCol ?? col);
}

/** The town's meshes for the given house plots, standing on ground level y. */
/** Rooms lit before dawn, going dark group by group as the town wakes (film time each switches off). */
const TOWN_LIT = [
  { off: 0.17, color: "#e6eeff" },
  { off: 0.215, color: "#ffd49c" },
  { off: 0.26, color: "#eef3ff" },
  { off: 0.31, color: "#ffe2b8" },
  { off: 0.37, color: "#e9f0ff" },
];

export function buildTown(houses, y = 0) {
  const fac = new Builder(), plain = new Builder(), roof = new Builder(), tank = new Builder();
  const lit = TOWN_LIT.map(() => new Builder());
  for (const h of houses) {
    const r = mulberry32(h.seed);
    const tint = pickWall(r());
    const bare = tint[0] < 0.56; // grey concrete: often a floor still going up
    const dirt = lerp(0.72, 1, r());
    const col = tint.map((v) => v * dirt);
    const H = h.fl * FLOOR;
    const topCol = [lerp(0.62, 1, r()), lerp(0.6, 0.98, r()), lerp(0.56, 0.95, r())].map((v, i, a) => (i ? Math.min(v, a[0] * 1.02) : v));
    const u0 = r() * 12;
    boxInto(fac, roof, { x: h.x, z: h.z, y0: y, w: h.w, d: h.d, h: H, rot: h.rot, col, topCol, uScale: 12, vScale: FLOOR, u0, bottomDark: 0.7 });
    // a lit room or two: a pane over one of the facade's windows (bays 0 and 2 of every four; 3 is wider)
    if (r() < 0.32) {
      const c0 = Math.cos(h.rot), s0 = Math.sin(h.rot);
      const P = (u, v) => [h.x + u * c0 - v * s0, h.z + u * s0 + v * c0];
      const hw = h.w / 2, hd = h.d / 2;
      const corners = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]];
      const n = 1 + (r() < 0.35 ? 1 : 0);
      for (let k = 0; k < n; k++) {
        const wall = Math.floor(r() * 4);
        let along = u0;
        for (let q = 0; q < wall; q++) along += Math.hypot(corners[(q + 1) % 4][0] - corners[q][0], corners[(q + 1) % 4][1] - corners[q][1]);
        const [u1, v1] = corners[wall], [u2, v2] = corners[(wall + 1) % 4];
        const len = Math.hypot(u2 - u1, v2 - v1);
        const bay = [0, 2, 3][Math.floor(r() * 3)];
        const ww = bay === 3 ? 1.9 : 1.25;
        // the first window of that bay on this wall
        let A = Math.ceil((along - (bay * 3 + 1.5)) / 12) * 12 + bay * 3 + 1.5;
        while (A - along < ww / 2 + 0.2) A += 12;
        if (A - along > len - ww / 2 - 0.2) continue;
        const d = (A - along) / len;
        const du = (u2 - u1) / len, dv = (v2 - v1) / len;
        const cu = u1 + (u2 - u1) * d - dv * 0.04, cv = v1 + (v2 - v1) * d + du * 0.04; // a hair out from the wall
        const f = Math.floor(r() * h.fl);
        const yb = y + f * FLOOR + 1.03 * (FLOOR / 3), yt = yb + 1.25 * (FLOOR / 3);
        const a = P(cu - (du * ww) / 2, cv - (dv * ww) / 2), b = P(cu + (du * ww) / 2, cv + (dv * ww) / 2);
        const g = Math.floor(r() * TOWN_LIT.length);
        lit[g].quad([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], yt, b[1]], [a[0], yt, a[1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1]);
      }
    }
    // the parapet round the terrace: four thin walls, inside and out, with a coping on top
    const c = Math.cos(h.rot), s = Math.sin(h.rot);
    const ph = 0.95, pt = 0.18;
    const sides = [
      [0, h.d / 2 - pt / 2, h.w, pt],
      [0, -h.d / 2 + pt / 2, h.w, pt],
      [h.w / 2 - pt / 2, 0, pt, h.d - pt * 2],
      [-h.w / 2 + pt / 2, 0, pt, h.d - pt * 2],
    ];
    for (const [u, v, w, d] of sides)
      boxInto(plain, plain, { x: h.x + u * c - v * s, z: h.z + u * s + v * c, y0: y + H, w, d, h: ph, rot: h.rot, col: col.map((v) => v * 0.95), uScale: 3, vScale: 3 });
    // stair room and water tank on the terrace
    if (h.cabin) {
      const cu = (r() - 0.5) * (h.w - 3.6), cv = (r() - 0.5) * (h.d - 3.6);
      boxInto(plain, roof, { x: h.x + cu * c - cv * s, z: h.z + cu * s + cv * c, y0: y + H, w: 2.6, d: 3.2, h: 2.6, rot: h.rot, col, topCol, uScale: 3, vScale: 3 });
    }
    // the columns of the next floor, rebar sticking out of them
    if (bare && r() < 0.6) {
      const nu = 2 + Math.floor(h.w / 4), nv = 2 + Math.floor(h.d / 4);
      for (let i = 0; i < nu; i++)
        for (let j = 0; j < nv; j++) {
          if (i > 0 && i < nu - 1 && j > 0 && j < nv - 1) continue;
          const cu = lerp(-h.w / 2 + 0.3, h.w / 2 - 0.3, i / (nu - 1)), cv = lerp(-h.d / 2 + 0.3, h.d / 2 - 0.3, j / (nv - 1));
          const ch = lerp(0.6, 2.2, r());
          boxInto(plain, plain, { x: h.x + cu * c - cv * s, z: h.z + cu * s + cv * c, y0: y + H, w: 0.3, d: 0.3, h: ch, rot: h.rot, col: [0.42, 0.41, 0.39], uScale: 3, vScale: 3 });
          boxInto(tank, null, { x: h.x + cu * c - cv * s, z: h.z + cu * s + cv * c, y0: y + H + ch, w: 0.08, d: 0.08, h: 0.7, rot: h.rot + 0.4, col: [0.18, 0.08, 0.04], uScale: 1, vScale: 1 });
        }
    }
    // a blue tarpaulin over something on the terrace
    if (r() < 0.14) {
      const tw = lerp(1.8, 4, r()), td = lerp(1.6, 3, r());
      const tu = (r() - 0.5) * Math.max(0, h.w - tw - 0.6), tv = (r() - 0.5) * Math.max(0, h.d - td - 0.6);
      boxInto(tank, tank, { x: h.x + tu * c - tv * s, z: h.z + tu * s + tv * c, y0: y + H, w: tw, d: td, h: lerp(0.15, 0.9, r()), rot: h.rot + (r() - 0.5) * 0.3, col: r() < 0.75 ? [0.03, 0.18, 0.62] : [0.55, 0.06, 0.04], uScale: 1, vScale: 1 });
    }
    if (h.tank) {
      const tu = (r() - 0.5) * (h.w - 2.4), tv = (r() - 0.5) * (h.d - 2.4);
      const tx = h.x + tu * c - tv * s, tz = h.z + tu * s + tv * c;
      const rad = lerp(0.55, 0.8, r()), th = lerp(1.1, 1.6, r());
      const base = h.cabin && r() < 0.5 ? 2.6 : 0;
      const tc = r() < 0.8 ? [0.03, 0.03, 0.03] : [0.06, 0.16, 0.42];
      const seg = 10;
      for (let k = 0; k < seg; k++) {
        const a1 = (k / seg) * Math.PI * 2, a2 = ((k + 1) / seg) * Math.PI * 2;
        const p = (a, yy) => [tx + Math.cos(a) * rad, y + H + base + yy, tz + Math.sin(a) * rad];
        tank.quad(p(a2, 0), p(a1, 0), p(a1, th), p(a2, th), [[0, 0], [1, 0], [1, 1], [0, 1]], tc);
        tank.quad(p(a2, th), p(a1, th), [tx, y + H + base + th + 0.12, tz], [tx, y + H + base + th + 0.12, tz], [[0, 0], [1, 0], [1, 1], [0, 1]], tc);
      }
    }
  }
  const mats = {
    fac: new THREE.MeshStandardMaterial({ map: facadeTex(), vertexColors: true, roughness: 0.9 }),
    plain: new THREE.MeshStandardMaterial({ map: plasterTex(), vertexColors: true, roughness: 0.92 }),
    roof: new THREE.MeshStandardMaterial({ map: roofTex(), vertexColors: true, roughness: 0.95 }),
    tank: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
  };
  const group = new THREE.Group();
  for (const [b, m] of [[fac, mats.fac], [plain, mats.plain], [roof, mats.roof], [tank, mats.tank]]) {
    if (!b.p.length) continue;
    const mesh = new THREE.Mesh(b.geometry(), m);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  // the lit panes: dark glass by day; the film turns their light down as each group's time comes
  lit.forEach((b, k) => {
    if (!b.p.length) return;
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color("#1d2124"), emissive: new THREE.Color(TOWN_LIT[k].color), emissiveIntensity: 0, roughness: 0.4 });
    m.userData.litOff = TOWN_LIT[k].off;
    group.add(new THREE.Mesh(b.geometry(), m));
  });
  return group;
}
