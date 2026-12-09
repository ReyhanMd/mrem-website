/**
 * The life on the roads round the campus over the film: cars, autorickshaws, buses and lorries
 * driving on the left, headlights on in the dark and off as it gets light, and the LED street lights
 * along the main road switching off in stretches before sunrise.
 *
 * Generic vehicles in plain colours, no liveries or names: from a drone's height they are what makes
 * the place look lived in, and their movement is most of what moves on the ground. Each vehicle is a
 * few meshes in a group, moved every frame (the path tracer re-reads the transforms); the lights are
 * emissive, so the tracer samples them as lights.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { mulberry32, lerp } from "./nature.mjs";
import { ROADS, LAND } from "./land.mjs";

const lin = (h) => new THREE.Color(h);
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Film seconds: how far the traffic gets over the film (the light changes faster: the film compresses the dawn). */
export const FILM_SECONDS = 40;

/** A polyline with arc length: position and heading at distance s. */
function track(pts) {
  const segs = [];
  let L = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    segs.push({ ax, az, dx: (bx - ax) / len, dz: (bz - az) / len, s0: L, len });
    L += len;
  }
  return {
    L,
    at(s) {
      s = Math.min(L - 0.01, Math.max(0, s));
      let g = segs[0];
      for (const q of segs) if (s >= q.s0) g = q;
      const u = s - g.s0;
      return { x: g.ax + g.dx * u, z: g.az + g.dz * u, fx: g.dx, fz: g.dz };
    },
  };
}

/** Where along a road it is within `reach` of the campus: [start, end] stretches of arc length. */
function stretches(tr, reach) {
  const out = [];
  let a = null;
  for (let s = 0; s <= tr.L; s += 10) {
    const p = tr.at(s);
    const inside = Math.hypot(p.x - LAND.cx, p.z - LAND.cz) < reach;
    if (inside && a === null) a = s;
    if (!inside && a !== null) {
      out.push([a, s]);
      a = null;
    }
  }
  if (a !== null) out.push([a, tr.L]);
  return out;
}

// ------------------------------------------------------------------ vehicles
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const wheel = (r, wd, x, z) => new THREE.CylinderGeometry(r, r, wd, 12).rotateX(Math.PI / 2).translate(x, r, z);
const wheels4 = (r, wd, xf, xb, zz) => mergeGeometries([wheel(r, wd, xf, zz), wheel(r, wd, xf, -zz), wheel(r, wd, xb, zz), wheel(r, wd, xb, -zz)]);

/** Each type: its parts (forward is +x, the ground at y 0), paints, and how fast it goes (m/s). */
const TYPES = {
  car: {
    body: () => mergeGeometries([box(4.1, 0.72, 1.74, 0, 0.62, 0), box(2.2, 0.08, 1.5, -0.25, 1.5, 0)]),
    glass: () => box(2.25, 0.5, 1.56, -0.2, 1.22, 0),
    wheels: () => wheels4(0.31, 0.22, 1.3, -1.3, 0.78),
    head: [2.06, 0.78, 0.6],
    tail: [-2.06, 0.82, 0.62],
    paints: ["#e9e9e6", "#e9e9e6", "#e9e9e6", "#b9bcbe", "#b9bcbe", "#6b6e70", "#1c1d1f", "#8a1d1d", "#1f3f7a", "#5a1f2a", "#c9c2b0"],
    speed: [9, 14],
  },
  suv: {
    body: () => mergeGeometries([box(4.5, 0.9, 1.84, 0, 0.75, 0), box(3.0, 0.08, 1.7, -0.45, 1.86, 0)]),
    glass: () => box(3.05, 0.6, 1.72, -0.4, 1.5, 0),
    wheels: () => wheels4(0.36, 0.25, 1.45, -1.4, 0.82),
    head: [2.26, 0.95, 0.65],
    tail: [-2.26, 1.0, 0.7],
    paints: ["#e9e9e6", "#1c1d1f", "#b9bcbe", "#6b6e70", "#7a1717"],
    speed: [9, 13],
  },
  auto: {
    // an autorickshaw: yellow body, black canvas top
    body: () => mergeGeometries([box(2.5, 0.7, 1.3, 0, 0.62, 0), box(0.7, 0.55, 1.0, 1.0, 1.2, 0)]),
    glass: () => box(1.9, 0.12, 1.36, -0.2, 1.72, 0),
    wheels: () => mergeGeometries([wheel(0.22, 0.14, 1.0, 0), wheel(0.22, 0.14, -0.8, 0.55), wheel(0.22, 0.14, -0.8, -0.55)]),
    head: [1.36, 1.05, 0],
    tail: [-1.26, 0.7, 0.5],
    paints: ["#e2b51d", "#e2b51d", "#d9ad19", "#3d7d2e"],
    top: "#1a1a1a",
    speed: [6, 9],
  },
  bus: {
    body: () => mergeGeometries([box(11, 1.5, 2.5, 0, 1.15, 0), box(11, 0.35, 2.5, 0, 2.95, 0)]),
    glass: () => box(10.6, 1.0, 2.52, 0.1, 2.35, 0),
    wheels: () => wheels4(0.5, 0.3, 3.6, -3.4, 1.1),
    head: [5.51, 0.9, 0.95],
    tail: [-5.51, 1.0, 1.0],
    paints: ["#e9e6dc", "#b8312c", "#2f6f4a", "#e9e6dc"],
    speed: [7, 10],
  },
  lorry: {
    // a cab and a high goods body under a tarpaulin, painted as lorries are
    body: () => mergeGeometries([box(1.9, 1.7, 2.3, 2.8, 1.45, 0), box(5.2, 2.2, 2.4, -0.8, 1.9, 0)]),
    glass: () => box(0.1, 0.7, 2.0, 3.76, 1.95, 0),
    wheels: () => mergeGeometries([wheels4(0.52, 0.3, 2.9, -1.6, 1.05), wheels4(0.52, 0.3, -2.6, -2.6, 1.05)]),
    head: [3.76, 0.95, 0.9],
    tail: [-3.41, 1.0, 1.0],
    paints: ["#c75b1c", "#2c5d9c", "#d29a1c", "#9b2b2b"],
    speed: [6, 9],
  },
};
const MIX = [["car", 46], ["suv", 12], ["auto", 22], ["bus", 7], ["lorry", 13]];

/**
 * Builds the traffic and the street lights into the scene, on ground level y. update(t, e) moves
 * everything to film time t with the sun at elevation e (degrees) and reports whether any light changed.
 */
export function buildTraffic(scene, y = 0) {
  const rr = mulberry32(2402);
  const pick = () => {
    let u = rr() * MIX.reduce((a, m) => a + m[1], 0);
    for (const [k, w] of MIX) if ((u -= w) <= 0) return k;
    return "car";
  };
  const geos = {};
  for (const [k, T] of Object.entries(TYPES)) geos[k] = { body: T.body(), glass: T.glass(), wheels: T.wheels() };
  const lamp = new THREE.BoxGeometry(0.06, 0.14, 0.28);
  const paints = new Map();
  const paint = (hex) => {
    if (!paints.has(hex)) paints.set(hex, new THREE.MeshPhysicalMaterial({ color: lin(hex), roughness: 0.35, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 }));
    return paints.get(hex);
  };
  const glass = new THREE.MeshPhysicalMaterial({ color: lin("#151a1e"), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02 });
  const tyre = new THREE.MeshStandardMaterial({ color: lin("#141414"), roughness: 0.9 });
  const head = new THREE.MeshStandardMaterial({ color: lin("#d8d8d0"), emissive: lin("#fff1d6"), emissiveIntensity: 0, roughness: 0.3 });
  const tail = new THREE.MeshStandardMaterial({ color: lin("#5a0f0c"), emissive: lin("#ff2414"), emissiveIntensity: 0, roughness: 0.3 });
  const canvasTop = new THREE.MeshStandardMaterial({ color: lin("#1a1a1a"), roughness: 0.85 });

  const vehicles = [];
  const reach = 1100;
  ROADS.forEach((R, ri) => {
    const tr = track(R.pts);
    for (const [a, b] of stretches(tr, reach)) {
      const n = Math.round(((b - a) / 1000) * (ri === 0 ? 34 : 12));
      for (let i = 0; i < n; i++) {
        const kind = pick();
        const T = TYPES[kind];
        const g = new THREE.Group();
        const body = new THREE.Mesh(geos[kind].body, paint(T.paints[Math.floor(rr() * T.paints.length)]));
        const gl = new THREE.Mesh(geos[kind].glass, kind === "auto" ? canvasTop : glass);
        const wh = new THREE.Mesh(geos[kind].wheels, tyre);
        g.add(body, gl, wh);
        for (const side of T.head[2] ? [-1, 1] : [0]) {
          const h = new THREE.Mesh(lamp, head);
          h.position.set(T.head[0], T.head[1], side * T.head[2]);
          const t2 = new THREE.Mesh(lamp, tail);
          t2.position.set(T.tail[0], T.tail[1], (side || 1) * T.tail[2]);
          g.add(h, t2);
        }
        for (const m of g.children) m.castShadow = m.receiveShadow = true;
        scene.add(g);
        const dir = rr() < 0.5 ? 1 : -1;
        vehicles.push({
          g,
          tr,
          a,
          b,
          s0: lerp(a, b, rr()),
          dir,
          v: lerp(T.speed[0], T.speed[1], rr()),
          lane: (R.w / 4) * lerp(0.8, 1.15, rr()),
        });
      }
    }
  });

  // street lights along the main road where it passes the campus, on the campus side
  const poles = [];
  {
    const tr = track(ROADS[0].pts);
    const pole = mergeGeometries([new THREE.CylinderGeometry(0.07, 0.11, 9, 8).translate(0, 4.5, 0), new THREE.BoxGeometry(1.8, 0.08, 0.08).translate(0.9, 8.9, 0)]);
    const headG = new THREE.BoxGeometry(0.6, 0.12, 0.28).translate(1.7, 8.84, 0);
    const steel = new THREE.MeshStandardMaterial({ color: lin("#9da3a6"), roughness: 0.45, metalness: 0.5 });
    const groups = [0.205, 0.225, 0.245].map((off) => ({ off, mat: new THREE.MeshStandardMaterial({ color: lin("#e8ecef"), emissive: lin("#f2f5ff"), emissiveIntensity: 0, roughness: 0.3 }) }));
    for (let s = 0; s < tr.L; s += 38) {
      const p = tr.at(s);
      const d = Math.hypot(p.x - LAND.cx, p.z - LAND.cz);
      if (d > 900) continue;
      // the campus is to the north (smaller z) of the main road: that side is the road's left going +x
      const lx = p.fz, lz = -p.fx;
      const off = ROADS[0].w / 2 + 1.4;
      const x = p.x + lx * off, z = p.z + lz * off;
      const rot = Math.atan2(lz, -lx); // the arm reaches out over the road
      const m = new THREE.Mesh(pole, steel);
      m.position.set(x, y, z);
      m.rotation.y = rot;
      const grp = groups[Math.min(2, Math.floor(((p.x + 900) / 1800) * 3))];
      const hm = new THREE.Mesh(headG, grp.mat);
      hm.position.copy(m.position);
      hm.rotation.y = rot;
      m.castShadow = true;
      scene.add(m, hm);
      poles.push(m);
    }
    poles.groups = groups;
  }

  return {
    count: vehicles.length,
    update(t, e) {
      const T = t * FILM_SECONDS;
      for (const V of vehicles) {
        const span = V.b - V.a;
        let s = V.s0 + V.dir * V.v * T;
        s = V.a + ((((s - V.a) % span) + span) % span);
        const p = V.tr.at(s);
        const fx = p.fx * V.dir, fz = p.fz * V.dir;
        // drive on the left: the left of the way it is heading is (fz, -fx)
        V.g.position.set(p.x + fz * V.lane, y, p.z - fx * V.lane);
        V.g.rotation.y = Math.atan2(-fz, fx);
        V.g.updateMatrixWorld(true);
      }
      let changed = false;
      const on = 1 - smooth(-3, 5, e);
      const hv = 4 * on, tv = 1.2 * on;
      if (head.emissiveIntensity !== hv || tail.emissiveIntensity !== tv) {
        head.emissiveIntensity = hv;
        tail.emissiveIntensity = tv;
        changed = true;
      }
      for (const g of poles.groups) {
        const v = 2.2 * (1 - smooth(g.off - 0.004, g.off + 0.004, t));
        if (g.mat.emissiveIntensity !== v) {
          g.mat.emissiveIntensity = v;
          changed = true;
        }
      }
      return changed;
    },
  };
}
