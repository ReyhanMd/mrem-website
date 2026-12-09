import type { CSSProperties, ReactNode } from "react";
import type { MotifKey } from "@/lib/content/programme-notes";

/**
 * Each programme's line drawing (DESIGN.md §3, the explorer's detail pane): a precise engineering
 * figure for the discipline, drawn in rim light when its pane becomes active. Every shape carries
 * pathLength 1 so CSS can draw it with one dash, and a delay (--d, in ms) so it draws in order.
 * The geometry is computed, not traced, so lines meet exactly. viewBox 480 x 300.
 */

type Line = { d: string; t: number; faint?: boolean };
type Dot = { x: number; y: number; r: number; t: number };

const f = (n: number) => Math.round(n * 10) / 10;
const seg = (x1: number, y1: number, x2: number, y2: number) => `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`;
const poly = (pts: [number, number][], close = false) => pts.map(([x, y], i) => `${i ? "L" : "M"}${f(x)} ${f(y)}`).join("") + (close ? "Z" : "");
const wave = (x0: number, x1: number, fn: (x: number) => number, step = 1.5) => {
  const pts: [number, number][] = [];
  for (let x = x0; x <= x1 + 0.01; x += step) pts.push([x, fn(x)]);
  return poly(pts);
};
/** Deterministic noise in -1..1, so the server and every build draw the same scatter. */
const noise = (i: number) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

function cse() {
  // a butterfly switching network: eight lines through three stages of exchanges
  const xs = [64, 182, 300, 418];
  const ys = Array.from({ length: 8 }, (_, i) => 45 + i * 30);
  const lines: Line[] = [];
  const dots: Dot[] = [];
  ys.forEach((y, i) => {
    lines.push({ d: seg(24, y, xs[0], y), t: i * 18, faint: true });
    lines.push({ d: seg(xs[3], y, 456, y), t: 900 + i * 18, faint: true });
  });
  for (let s = 0; s < 3; s++) {
    const span = 4 >> s;
    ys.forEach((y, i) => {
      lines.push({ d: seg(xs[s], y, xs[s + 1], y), t: 120 + s * 260 + i * 16 });
      lines.push({ d: seg(xs[s], y, xs[s + 1], ys[i ^ span]), t: 160 + s * 260 + i * 16, faint: true });
    });
  }
  xs.forEach((x, c) => ys.forEach((y, i) => dots.push({ x, y, r: 3.5, t: 80 + c * 260 + i * 14 })));
  return { lines, dots };
}

function aiml() {
  // a feed-forward network: four inputs, two hidden layers of six, three outputs
  const layers = [4, 6, 6, 3];
  const xs = [70, 190, 310, 430];
  const at = (l: number, k: number) => 150 + (k - (layers[l] - 1) / 2) * 42;
  const lines: Line[] = [];
  const dots: Dot[] = [];
  for (let l = 0; l < layers.length - 1; l++)
    for (let a = 0; a < layers[l]; a++)
      for (let b = 0; b < layers[l + 1]; b++) lines.push({ d: seg(xs[l], at(l, a), xs[l + 1], at(l + 1, b)), t: 140 + l * 260 + (a * layers[l + 1] + b) * 6, faint: true });
  layers.forEach((n, l) => {
    for (let k = 0; k < n; k++) dots.push({ x: xs[l], y: at(l, k), r: 7, t: l * 260 + k * 30 });
  });
  return { lines, dots };
}

function ds() {
  // a scatter with its fitted line, on ticked axes
  const lines: Line[] = [{ d: poly([[52, 28], [52, 262], [456, 262]]), t: 0 }];
  for (let x = 102; x <= 452; x += 50) lines.push({ d: seg(x, 262, x, 268), t: 100 + x, faint: true });
  for (let y = 212; y >= 40; y -= 50) lines.push({ d: seg(46, y, 52, y), t: 100 + (262 - y), faint: true });
  const fit = (x: number) => 238 - (x - 52) * 0.42;
  const dots: Dot[] = [];
  for (let k = 0; k < 30; k++) {
    const x = 72 + k * 12.6 + noise(k) * 5;
    dots.push({ x, y: fit(x) + noise(k + 40) * 30, r: 3.2, t: 260 + k * 22 });
  }
  lines.push({ d: seg(60, fit(60), 446, fit(446)), t: 980 });
  // the residuals of a few points, faint
  [3, 11, 19, 26].forEach((k, i) => lines.push({ d: seg(dots[k].x, dots[k].y, dots[k].x, fit(dots[k].x)), t: 1200 + i * 60, faint: true }));
  return { lines, dots };
}

function it() {
  // a network: a core switch, a ring of seven nodes, and the machines hanging off three of them
  const cx = 240, cy = 150;
  const ring = Array.from({ length: 7 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 7;
    return { a, x: cx + 170 * Math.cos(a), y: cy + 100 * Math.sin(a) };
  });
  const lines: Line[] = [{ d: poly([[cx - 13, cy - 13], [cx + 13, cy - 13], [cx + 13, cy + 13], [cx - 13, cy + 13]], true), t: 0 }];
  const dots: Dot[] = [];
  ring.forEach((n, i) => {
    lines.push({ d: seg(cx, cy, n.x, n.y), t: 140 + i * 50, faint: true });
    const m = ring[(i + 1) % 7];
    lines.push({ d: seg(n.x, n.y, m.x, m.y), t: 500 + i * 60 });
    dots.push({ x: n.x, y: n.y, r: 7, t: 300 + i * 50 });
  });
  [1, 3, 5].forEach((i, j) => {
    const n = ring[i];
    [-0.2, 0.2].forEach((da, k) => {
      const a = n.a + da;
      const x = cx + 222 * Math.cos(a), y = cy + 132 * Math.sin(a);
      lines.push({ d: seg(n.x, n.y, x, y), t: 950 + j * 90 + k * 40, faint: true });
      dots.push({ x, y, r: 3.5, t: 1050 + j * 90 + k * 40 });
    });
  });
  return { lines, dots };
}

function cyber() {
  // a padlock, and the signal leaving it: the plain bits XOR a key stream into ciphertext
  const lines: Line[] = [
    { d: poly([[62, 140], [158, 140], [158, 232], [62, 232]], true), t: 0 },
    { d: "M82 140V106A28 28 0 0 1 138 106V140", t: 160 },
    { d: seg(110, 186, 110, 206), t: 420 },
    // the plain signal into the exclusive-or, and the key stream down into it
    { d: seg(158, 196, 218, 196), t: 520 },
    { d: poly([[48, 66], [230, 66], [230, 184]]), t: 300, faint: true },
    { d: seg(62, 66, 62, 75) + seg(70, 66, 70, 72), t: 360 },
    { d: "M218 196A12 12 0 1 1 242 196A12 12 0 1 1 218 196", t: 600 },
    { d: seg(218, 196, 242, 196), t: 640 },
    { d: seg(230, 184, 230, 208), t: 660 },
  ];
  // the ciphertext, twelve bits as a square wave, with its clock ticks under it
  const bits = [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1];
  const w = 17.5, x0 = 250, hi = 176, lo = 216;
  const pts: [number, number][] = [[242, 196], [x0, 196]];
  bits.forEach((b, i) => {
    const y = b ? hi : lo;
    pts.push([x0 + i * w, y], [x0 + (i + 1) * w, y]);
  });
  pts.push([x0 + bits.length * w, 196], [458, 196]);
  lines.push({ d: poly(pts), t: 760 });
  for (let i = 0; i <= bits.length; i++) lines.push({ d: seg(x0 + i * w, 232, x0 + i * w, 240), t: 980 + i * 22, faint: true });
  const dots: Dot[] = [
    { x: 110, y: 178, r: 8, t: 380 },
    { x: 40, y: 66, r: 8, t: 260 },
    { x: 462, y: 196, r: 4, t: 1240 },
  ];
  return { lines, dots };
}

function iot() {
  // connected things: eight sensors meshed to their neighbours, two gateways, one hub above
  const lines: Line[] = [];
  const dots: Dot[] = [];
  const hub = { x: 240, y: 58 };
  const gates = [{ x: 132, y: 150 }, { x: 348, y: 150 }];
  const sensors = [44, 92, 140, 188, 292, 340, 388, 436].map((x, i) => ({ x, y: 250 + (i % 2 ? -14 : 0), g: i < 4 ? 0 : 1 }));
  sensors.forEach((s, i) => {
    dots.push({ x: s.x, y: s.y, r: 4.5, t: i * 40 });
    const n = sensors[i + 1];
    if (n) lines.push({ d: seg(s.x, s.y, n.x, n.y), t: 120 + i * 40, faint: true });
    lines.push({ d: seg(s.x, s.y, gates[s.g].x, gates[s.g].y), t: 360 + i * 36 });
  });
  gates.forEach((g, i) => {
    dots.push({ x: g.x, y: g.y, r: 9, t: 620 + i * 60 });
    lines.push({ d: seg(g.x, g.y, hub.x, hub.y), t: 780 + i * 60 });
    // two arcs of signal over each gateway
    [16, 25].forEach((r, k) =>
      lines.push({ d: `M${f(g.x - r * 0.8)} ${f(g.y - r * 0.6)}A${r} ${r} 0 0 1 ${f(g.x + r * 0.8)} ${f(g.y - r * 0.6)}`, t: 700 + i * 60 + k * 70, faint: true }),
    );
  });
  dots.push({ x: hub.x, y: hub.y, r: 13, t: 940 });
  lines.push({ d: `M${hub.x - 26} ${hub.y}A26 26 0 1 1 ${hub.x + 26} ${hub.y}A26 26 0 1 1 ${hub.x - 26} ${hub.y}`, t: 1040, faint: true });
  return { lines, dots };
}

function ece() {
  // an amplitude-modulated carrier inside its envelope
  const env = (x: number) => 58 + 40 * Math.sin((2 * Math.PI * (x - 24)) / 290 + 0.5);
  return {
    lines: [
      { d: seg(16, 150, 464, 150), t: 0, faint: true },
      { d: wave(24, 456, (x) => 150 - env(x), 3), t: 120, faint: true },
      { d: wave(24, 456, (x) => 150 + env(x), 3), t: 160, faint: true },
      { d: wave(24, 456, (x) => 150 - env(x) * Math.sin((2 * Math.PI * (x - 24)) / 17), 1.2), t: 320 },
    ] as Line[],
    dots: [] as Dot[],
  };
}

function eee() {
  // two lattice transmission towers carrying three conductors and an earth wire
  const lines: Line[] = [];
  const levels = [282, 236, 194, 156, 122];
  const half = (y: number) => 10 + ((y - 122) / (282 - 122)) * 28;
  const tower = (cx: number, t0: number) => {
    lines.push({ d: poly([[cx - half(282), 282], [cx - half(122), 122], [cx - 7, 52], [cx, 34], [cx + 7, 52], [cx + half(122), 122], [cx + half(282), 282]]), t: t0 });
    for (let i = 0; i < levels.length - 1; i++) {
      const [y1, y2] = [levels[i], levels[i + 1]];
      lines.push({ d: seg(cx - half(y1), y1, cx + half(y2), y2), t: t0 + 100 + i * 50, faint: true });
      lines.push({ d: seg(cx + half(y1), y1, cx - half(y2), y2), t: t0 + 120 + i * 50, faint: true });
      lines.push({ d: seg(cx - half(y2), y2, cx + half(y2), y2), t: t0 + 140 + i * 50, faint: true });
    }
    // crossarms: a lower pair at 122 and an upper pair at 84
    for (const [y, reach] of [[122, 64], [84, 46]] as const) {
      const w = y === 122 ? half(122) : 8.5;
      lines.push({ d: poly([[cx - w, y - 12], [cx - reach, y], [cx + reach, y], [cx + w, y - 12]]), t: t0 + 380 });
      lines.push({ d: seg(cx - reach, y, cx - reach, y + 13), t: t0 + 460 });
      lines.push({ d: seg(cx + reach, y, cx + reach, y + 13), t: t0 + 460 });
    }
  };
  tower(128, 0);
  tower(352, 160);
  const sag = (x1: number, x2: number, y: number, s: number) => `M${f(x1)} ${f(y)}Q${f((x1 + x2) / 2)} ${f(y + 2 * s)} ${f(x2)} ${f(y)}`;
  for (const [y, reach] of [[135, 64], [97, 46]] as const) {
    lines.push({ d: sag(-6, 128 - reach, y, 10), t: 700 });
    lines.push({ d: sag(128 + reach, 352 - reach, y, 22), t: 760 });
    lines.push({ d: sag(352 + reach, 486, y, 10), t: 820 });
  }
  lines.push({ d: sag(128, 352, 34, 14), t: 880, faint: true });
  lines.push({ d: seg(0, 282, 480, 282), t: 0, faint: true });
  return { lines, dots: [] as Dot[] };
}

function gear(cx: number, cy: number, rp: number, n: number, phase: number) {
  const p = (2 * Math.PI) / n;
  const pts: [number, number][] = [];
  const at = (a: number, r: number): [number, number] => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  for (let k = 0; k < n; k++) {
    const a = phase + k * p;
    pts.push(at(a - 0.3 * p, rp - 8), at(a - 0.17 * p, rp + 8), at(a + 0.17 * p, rp + 8), at(a + 0.3 * p, rp - 8), at(a + 0.5 * p, rp - 8));
  }
  return poly(pts, true);
}

function mech() {
  // a gear pair in mesh, with pitch circles and centre marks as on a drawing
  const A = { x: 180, y: 150, r: 92, n: 20 };
  const B = { x: 180 + 92 + 55.2, y: 150, r: 55.2, n: 12 };
  const pB = (2 * Math.PI) / B.n;
  const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  const lines: Line[] = [
    { d: gear(A.x, A.y, A.r, A.n, 0), t: 0 },
    { d: gear(B.x, B.y, B.r, B.n, Math.PI - 0.5 * pB), t: 260 },
    { d: circle(A.x, A.y, A.r), t: 620, faint: true },
    { d: circle(B.x, B.y, B.r), t: 680, faint: true },
    { d: circle(A.x, A.y, 26), t: 500 },
    { d: circle(A.x, A.y, 10), t: 560 },
    { d: circle(B.x, B.y, 17), t: 540 },
    { d: circle(B.x, B.y, 7), t: 600 },
    { d: seg(A.x - 120, A.y, B.x + 84, B.y), t: 760, faint: true },
    { d: seg(A.x, A.y - 118, A.x, A.y + 118), t: 800, faint: true },
    { d: seg(B.x, B.y - 80, B.x, B.y + 80), t: 840, faint: true },
  ];
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5;
    lines.push({ d: circle(A.x + 55 * Math.cos(a), A.y + 55 * Math.sin(a), 12), t: 640 + k * 40 });
  }
  return { lines, dots: [] as Dot[] };
}

function civil() {
  // a Warren truss bridge on two abutments over water
  const lines: Line[] = [
    { d: seg(30, 196, 450, 196), t: 0 },
    { d: seg(30, 205, 450, 205), t: 60 },
    { d: seg(65, 126, 415, 126), t: 240 },
    { d: poly([[0, 262], [30, 196], [48, 196], [58, 262]]), t: 120 },
    { d: poly([[480, 262], [450, 196], [432, 196], [422, 262]]), t: 120 },
    { d: seg(0, 262, 480, 262), t: 0, faint: true },
  ];
  for (let k = 0; k < 8; k++) {
    const x = 40 + k * 50;
    lines.push({ d: seg(x, 196, x + 25, 126), t: 360 + k * 70 });
    lines.push({ d: seg(x + 25, 126, x + 50, 196), t: 395 + k * 70 });
  }
  [222, 236, 250].forEach((y, i) => lines.push({ d: wave(70 + i * 12, 410 - i * 12, (x) => y + 2.2 * Math.sin(x / 9 + i), 3), t: 900 + i * 80, faint: true }));
  return { lines, dots: [] as Dot[] };
}

function mba() {
  // a decision tree: decisions as squares, chances as circles, outcomes as triangles
  const sq = (x: number, y: number, s: number) => poly([[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s]], true);
  const tri = (x: number, y: number) => poly([[x, y], [x + 15, y - 9], [x + 15, y + 9]], true);
  const circle = (x: number, y: number, r: number) => `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const lines: Line[] = [
    { d: sq(44, 150, 13), t: 0 },
    { d: seg(57, 150, 168, 78), t: 140 },
    { d: seg(57, 150, 168, 222), t: 180 },
    { d: circle(180, 78, 12), t: 300 },
    { d: circle(180, 222, 12), t: 340 },
  ];
  [40, 78, 116].forEach((y, i) => {
    lines.push({ d: seg(192, 78, 318, y), t: 460 + i * 60 });
    lines.push({ d: tri(318, y), t: 620 + i * 60 });
  });
  lines.push({ d: seg(192, 222, 298, 190), t: 500 }, { d: sq(310, 190, 12), t: 640 }, { d: seg(192, 222, 318, 256), t: 540 }, { d: tri(318, 256), t: 700 });
  [166, 214].forEach((y, i) => {
    lines.push({ d: seg(322, 190, 426, y), t: 780 + i * 60 });
    lines.push({ d: tri(426, y), t: 900 + i * 60 });
  });
  return { lines, dots: [] as Dot[] };
}

function mtech() {
  // a two-bay, three-storey frame under a distributed load, with its bending moment drawn under the top beams
  const cols = [110, 240, 370];
  const beams = [70, 134, 198];
  const lines: Line[] = [{ d: seg(80, 262, 400, 262), t: 0 }];
  for (let x = 86; x <= 394; x += 12) lines.push({ d: seg(x, 262, x - 8, 272), t: 60 + (x - 86), faint: true });
  cols.forEach((x, i) => lines.push({ d: seg(x, 262, x, 70), t: 200 + i * 80 }));
  beams.forEach((y, i) => lines.push({ d: seg(110, y, 370, y), t: 420 + i * 80 }));
  lines.push({ d: seg(110, 28, 370, 28), t: 700, faint: true });
  for (let x = 118; x <= 362; x += 20) lines.push({ d: `M${x} 30L${x} 62M${x - 4} 56L${x} 62L${x + 4} 56`, t: 740 + (x - 118) * 1.5 });
  lines.push({ d: `M110 70C140 112 210 112 240 70`, t: 1100, faint: true }, { d: `M240 70C270 112 340 112 370 70`, t: 1160, faint: true });
  return { lines, dots: cols.flatMap((x, i) => beams.map((y, j) => ({ x, y, r: 3, t: 520 + i * 40 + j * 40 }))) };
}

function hs() {
  // the first-year sciences: an atom's orbits beside a benzene ring
  const lines: Line[] = [];
  [0, 60, 120].forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const pts: [number, number][] = [];
    for (let k = 0; k <= 72; k++) {
      const t = (k / 72) * 2 * Math.PI;
      const x = 98 * Math.cos(t), y = 34 * Math.sin(t);
      pts.push([150 + x * Math.cos(a) - y * Math.sin(a), 150 + x * Math.sin(a) + y * Math.cos(a)]);
    }
    lines.push({ d: poly(pts), t: i * 160 });
  });
  const hex = Array.from({ length: 6 }, (_, k) => [360 + 64 * Math.cos(-Math.PI / 2 + (k * Math.PI) / 3), 150 + 64 * Math.sin(-Math.PI / 2 + (k * Math.PI) / 3)] as [number, number]);
  lines.push({ d: poly(hex, true), t: 520 });
  [0, 2, 4].forEach((k, i) => {
    const [a, b] = [hex[k], hex[(k + 1) % 6]];
    const ix = (p: [number, number]) => [p[0] + (360 - p[0]) * 0.2, p[1] + (150 - p[1]) * 0.2] as [number, number];
    const [p, q] = [ix(a), ix(b)];
    const trim = (u: [number, number], v: [number, number]) => [u[0] + (v[0] - u[0]) * 0.14, u[1] + (v[1] - u[1]) * 0.14] as [number, number];
    lines.push({ d: poly([trim(p, q), trim(q, p)]), t: 760 + i * 80 });
  });
  lines.push({ d: seg(360, 86, 360, 50), t: 1000 }, { d: seg(360, 50, 384, 36), t: 1060, faint: true });
  // the nucleus, and one electron on each orbit
  const on = (deg: number, t: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: 150 + 98 * Math.cos(t) * Math.cos(a) - 34 * Math.sin(t) * Math.sin(a), y: 150 + 98 * Math.cos(t) * Math.sin(a) + 34 * Math.sin(t) * Math.cos(a) };
  };
  const dots: Dot[] = [{ x: 150, y: 150, r: 9, t: 0 }, ...[on(0, 0), on(60, Math.PI), on(120, 0)].map((p, i) => ({ ...p, r: 4, t: 420 + i * 40 }))];
  return { lines, dots };
}

const DRAW: Record<MotifKey, () => { lines: Line[]; dots: Dot[] }> = { cse, aiml, ds, cyber, iot, it, ece, eee, mech, civil, mba, mtech, hs };

/** The latest delay in a drawing, so a drawing scrubbed by scroll knows the length of its whole run. */
export const motifSpan = (name: MotifKey) => {
  const { lines, dots } = DRAW[name]();
  return Math.max(...lines.map((l) => l.t), ...dots.map((d) => d.t));
};

const delay = (t: number) => ({ "--d": Math.round(t) }) as CSSProperties;

export function Motif({ name, className = "px-motif", pulse = false }: { name: MotifKey; className?: string; pulse?: boolean }): ReactNode {
  const { lines, dots } = DRAW[name]();
  // a department page's figure, once drawn, carries signal: a short bright dash runs along each
  // main line, staggered by the order the lines were drawn in
  const live = pulse ? (
    <g className="pulse">
      {lines
        .filter((l) => !l.faint)
        .map((l, i) => (
          <path key={`p${i}`} d={l.d} pathLength={1} style={delay(l.t)} />
        ))}
    </g>
  ) : null;
  return (
    <svg className={className} viewBox="0 0 480 300" aria-hidden="true" focusable="false">
      {lines.map((l, i) => (
        <path key={i} d={l.d} pathLength={1} className={l.faint ? "f" : undefined} style={delay(l.t)} />
      ))}
      {live}
      {dots.map((d, i) => (
        <circle key={`d${i}`} cx={f(d.x)} cy={f(d.y)} r={d.r} pathLength={1} className="n" style={delay(d.t)} />
      ))}
    </svg>
  );
}
