/**
 * MREM's campus as an architectural model, for the First Light film.
 *
 * The main block is built by hand from MREM's own elevated photograph (assets/raw/2024/05/College_Image-1.png,
 * IMAGE_AUDIT.md): five storeys, three white floors under two terracotta floors, the cream central tower
 * with the MREM lettering and the arched glass window, the red porch fascia, palms along the front, the
 * yellow-and-black kerbs and steps, and the aircraft on the right lawn. The rest of the campus follows
 * MREM's own drone films (Independence Day 2025, and the NCC unit's film by the Capture Crew): the long
 * wing that runs forward from the left end of the block the whole depth of the compound to a cream end
 * block, the fountain in front of the porch, the parade ground below the steps, the painted courts, the
 * hedges, the red-roofed shed and the long two-wheeler parking shed along the front, the main gate in
 * its cream wall past the far end of the long wing, the bare ground to the right with its lime-marked
 * track and the college's yellow buses parked along it, the single-storey building by the block's right
 * end, and the paddy fields and trees around.
 * Dimensions are estimated (storey 3.2 m, bay about 3.3 m); it is a model, shown as one, never
 * presented as a photograph.
 *
 * Runs in the browser (headless Chromium, GPU). Each film frame is the average of many renders with
 * the sun jittered inside its disc, a random sky light for occlusion, and a sub-pixel camera jitter:
 * soft shadows, sky occlusion and anti-aliasing without a path tracer.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { crownGeo, trunkGeo, SPECIES, fbm3, noise3 } from "./nature.mjs";
import { makeLand, LAND, CAMPUS } from "./land.mjs";
import { buildTown } from "./town.mjs";
import { palmCrown, trunksGeo, trunkTex, shrubGeo, stemsGeo, arecaGeo, tiGeo, araucariaGeo, plantMaterial, leafyCrownGeo, CROWN_BASE } from "./flora.mjs";

const rand = mulberry32(20080527); // MREM's founding date as the seed: the same model every run
function mulberry32(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const col = (h) => new THREE.Color(h);

// Distance haze measured from the middle of the campus, not from the camera: the fields fade into the
// sky's haze colour at the same radius whether the camera is high above or down at the lawn.
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
vFogWorld = (inverse(viewMatrix) * mvPosition).xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;
uniform float fogNear;
uniform float fogFar;
varying vec3 vFogWorld;
#endif`;
THREE.ShaderChunk.fog_fragment =
  `#ifdef USE_FOG
float fogFactor = smoothstep(fogNear, fogFar, length(vFogWorld.xz - vec2(0.0, 55.0)));
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;

// ------------------------------------------------------------------ palette (sampled from the photo)
const C = {
  white: "#efece4",
  terracotta: "#ae3b33",
  terracottaDark: "#92312b",
  tower: "#ecc16c",
  towerDark: "#d9a955",
  cream: "#e6d3a1",
  glass: "#3a6072",
  frame: "#f4f1ea",
  fascia: "#a8222a",
  pave: "#a9a397",
  paveDark: "#8d877c",
  grass: "#5f8a34",
  grassDark: "#3c5826",
  trunk: "#8a8172",
  frond: "#3e6a2a",
  shrub: "#3a5f28",
  tree: "#2f5524",
  kerbYellow: "#e3b021",
  kerbBlack: "#151515",
  road: "#3b3a38",
  plane: "#f2f1ee",
  planeStripe: "#b4252b",
  door: "#3a2a20",
  saffron: "#ff9933",
  indiaGreen: "#138808",
  chakra: "#000080",
  // the front compound, sampled from the drone film
  concrete: "#b9b6ad",
  courtLight: "#d4d6d0",
  courtTeal: "#7ec4c0",
  courtClay: "#b25f3c",
  courtDark: "#6f726d",
  water: "#4fb3d6",
  earth: "#9a6a44",
  dirt: "#8c7a62",
  blueShed: "#5aaed3",
  roofGrey: "#8f8c86",
};

// ------------------------------------------------------------------ textures drawn in canvas
function canvasTex(w, h, draw, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}

const grassTex = () =>
  canvasTex(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = C.grass;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(7);
      for (let i = 0; i < 9000; i++) {
        const shade = r();
        g.fillStyle = shade < 0.5 ? "rgba(40,66,24,0.35)" : "rgba(108,140,62,0.22)";
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 3);
      }
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${90 + r() * 40},${100 + r() * 30},${50},0.07)`;
        g.beginPath();
        g.arc(r() * w, r() * h, 30 + r() * 70, 0, Math.PI * 2);
        g.fill();
      }
    },
    { repeat: [6, 6] },
  );

/**
 * A lawn drawn whole, not tiled: blades, clumps, the mower's stripes, lusher and drier patches and
 * worn ground, at about 3 cm a pixel. A tiled grass texture repeats; a real lawn never does.
 */
const lawnTex = (wM, dM, seed = 1, ppm = 34) =>
  canvasTex(Math.min(2048, Math.round(wM * ppm)), Math.min(2048, Math.round(dM * ppm)), (g, w, h) => {
    const img = g.createImageData(w, h);
    const r = mulberry32(seed * 101 + 5);
    const sm = (a, b, v) => smooth(Math.min(a, b), Math.max(a, b), v) * (a > b ? -1 : 1) + (a > b ? 1 : 0);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const X = (x / w) * wM, Y = (y / h) * dM;
        const big = fbm3(X * 0.07, Y * 0.07, seed * 1.7, seed, 4);
        const mid = fbm3(X * 0.45, Y * 0.45, 3.3, seed + 3, 3);
        const fine = noise3(X * 7, Y * 7, 5.1, seed + 5);
        const grain = r();
        const stripe = 1 + 0.035 * Math.sign(Math.sin((X * Math.PI) / 1.5));
        const dry = sm(0.44, 0.3, big) * 0.55 + sm(0.36, 0.24, mid) * 0.3;
        const lush = sm(0.58, 0.7, big) * 0.5;
        let R = lerp(lerp(86, 58, lush), 146, dry), G = lerp(lerp(122, 98, lush), 134, dry), B = lerp(lerp(46, 36, lush), 72, dry);
        const v = (0.84 + 0.3 * mid) * (0.86 + 0.28 * fine) * (0.78 + 0.44 * grain * grain) * stripe;
        const k = (y * w + x) * 4;
        img.data[k] = R * v;
        img.data[k + 1] = G * v;
        img.data[k + 2] = B * v;
        img.data[k + 3] = 255;
      }
    g.putImageData(img, 0, 0);
  });

const paveTex = () =>
  canvasTex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = C.pave;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(11);
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.05)";
        g.fillRect(r() * w, r() * h, 1, 1);
      }
      g.strokeStyle = "rgba(60,56,50,0.35)";
      g.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        g.beginPath();
        g.moveTo(0, (i * h) / 4);
        g.lineTo(w, (i * h) / 4);
        g.stroke();
        g.beginPath();
        g.moveTo((i * w) / 4, 0);
        g.lineTo((i * w) / 4, h);
        g.stroke();
      }
    },
    { repeat: [20, 20] },
  );

const stripeTex = (n = 8) =>
  canvasTex(
    256,
    16,
    (g, w, h) => {
      for (let i = 0; i < n; i++) {
        g.fillStyle = i % 2 ? C.kerbBlack : C.kerbYellow;
        g.fillRect((i * w) / n, 0, w / n, h);
      }
    },
    {},
  );

const frondAlpha = () =>
  canvasTex(
    256,
    64,
    (g, w, h) => {
      g.fillStyle = "#000";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "#fff";
      g.lineCap = "round";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, h / 2);
      g.lineTo(w, h / 2);
      g.stroke();
      // leaflets angled toward the tip, shorter near the base and the tip
      for (let x = 6; x < w - 4; x += 3.6) {
        const u = x / w;
        const len = (h / 2 - 2) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * 0.98;
        g.lineWidth = 2.5;
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(x, h / 2);
          g.lineTo(x + len * 0.55, h / 2 + s * len);
          g.stroke();
        }
      }
    },
    { srgb: false },
  );

const signTex = (text, { w = 1024, h = 160, bg = null, fg = "#fbf3df", font = "700 112px Georgia, 'Times New Roman', serif", spacing = 18 } = {}) =>
  canvasTex(w, h, (g) => {
    if (bg) {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    } else g.clearRect(0, 0, w, h);
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = `${spacing}px`;
    const fit = Math.min(1, (w * 0.94) / g.measureText(text).width);
    g.setTransform(fit, 0, 0, 1, w / 2, h / 2 + 4);
    g.fillStyle = "rgba(40,20,8,0.45)";
    g.fillText(text, 2, 3);
    g.fillStyle = fg;
    g.fillText(text, 0, 0);
  });

/** Leaf texture for the trimmed shrubs and tree crowns: speckles of light and shadow. */
const leafTex = (base, seed) =>
  canvasTex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(seed);
      for (let i = 0; i < 2600; i++) {
        const u = r();
        g.fillStyle = u < 0.5 ? "rgba(12,30,8,0.45)" : u < 0.85 ? "rgba(120,160,70,0.32)" : "rgba(200,220,120,0.25)";
        g.beginPath();
        g.ellipse(r() * w, r() * h, 1.5 + r() * 2.5, 1 + r() * 1.5, r() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    },
    { repeat: [5, 3] },
  );

/** A court: its paint, a white boundary and the markings of the game, drawn to its proportions. */
const courtTex = (base, kind, wM, dM) =>
  canvasTex(
    512,
    Math.round((512 * dM) / wM),
    (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(Math.round(wM * 100 + dM));
      for (let i = 0; i < 1600; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.045)" : "rgba(255,255,255,0.05)";
        g.fillRect(r() * w, r() * h, 2, 2);
      }
      // weathering: lighter worn patches
      for (let i = 0; i < 10; i++) {
        g.fillStyle = "rgba(255,255,255,0.05)";
        g.beginPath();
        g.ellipse(r() * w, r() * h, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      const m = w / wM; // pixels a metre
      g.strokeStyle = "rgba(250,250,245,0.9)";
      g.lineWidth = Math.max(2, 0.08 * m);
      const pad = 1.2 * m;
      g.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);
      const long = h > w;
      if (kind === "basket") {
        g.beginPath();
        if (long) {
          g.moveTo(pad, h / 2);
          g.lineTo(w - pad, h / 2);
        } else {
          g.moveTo(w / 2, pad);
          g.lineTo(w / 2, h - pad);
        }
        g.stroke();
        g.beginPath();
        g.arc(w / 2, h / 2, 1.8 * m, 0, Math.PI * 2);
        g.stroke();
        for (const e of [0, 1]) {
          g.beginPath();
          if (long) g.arc(w / 2, e ? h - pad : pad, 6.75 * m, e ? Math.PI : 0, e ? 2 * Math.PI : Math.PI);
          else g.arc(e ? w - pad : pad, h / 2, 6.75 * m, e ? Math.PI / 2 : -Math.PI / 2, e ? (3 * Math.PI) / 2 : Math.PI / 2);
          g.stroke();
        }
      } else {
        // volleyball and the clay court: a centre line and the attack lines
        g.beginPath();
        if (long) {
          for (const k of [0.5, 0.33, 0.67]) {
            g.moveTo(pad, h * k);
            g.lineTo(w - pad, h * k);
          }
        } else {
          for (const k of [0.5, 0.33, 0.67]) {
            g.moveTo(w * k, pad);
            g.lineTo(w * k, h - pad);
          }
        }
        g.stroke();
      }
    },
    {},
  );

/** Concrete: a pale slab with expansion joints and rain stains, for the parade ground. */
const concreteTex = (wM, dM) =>
  canvasTex(
    1024,
    Math.round((1024 * dM) / wM),
    (g, w, h) => {
      g.fillStyle = C.concrete;
      g.fillRect(0, 0, w, h);
      const r = mulberry32(51);
      for (let i = 0; i < 18; i++) {
        g.fillStyle = `rgba(${70 + r() * 30},${70 + r() * 30},${66 + r() * 30},${0.06 + r() * 0.08})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 40 + r() * 160, 20 + r() * 90, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)";
        g.fillRect(r() * w, r() * h, 1.5, 1.5);
      }
      const m = w / wM;
      g.strokeStyle = "rgba(60,58,54,0.35)";
      g.lineWidth = 1.5;
      for (let x = 6 * m; x < w; x += 6 * m) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 6 * m; y < h; y += 6 * m) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
    },
    {},
  );

/**
 * The bare ground to the right of the block, drawn whole at about 9 px a metre: dusty red-brown earth,
 * damp and worn patches, the buses' tyre tracks, grass creeping in at the edges, and the athletics
 * track and football pitch marked out in lime, as MREM's drone film shows them. `t` is the track's
 * centre, the radius of its inner line and the half-length of its straights, in metres from the corner.
 */
const busGroundTex = (wM, dM, t) =>
  canvasTex(
    1024,
    Math.round((1024 * dM) / wM),
    (g, w, h) => {
      const m = w / wM;
      const r = mulberry32(88);
      g.fillStyle = "#a47a5a";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) {
        const dry = r() < 0.55;
        g.fillStyle = dry ? `rgba(${196 + r() * 30},${160 + r() * 26},${124 + r() * 20},${0.1 + r() * 0.12})` : `rgba(${92 + r() * 30},${64 + r() * 20},${44 + r() * 16},${0.08 + r() * 0.1})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, (4 + r() * 16) * m, (3 + r() * 10) * m, r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      // grass creeping in from the edges and in tufts where nobody walks
      for (let i = 0; i < 5200; i++) {
        const x = r() * w, y = r() * h;
        const edge = Math.min(x, y, w - x, h - y) / m;
        if (r() > Math.exp(-edge / 3.5) && r() > 0.035) continue;
        g.fillStyle = r() < 0.5 ? "rgba(88,112,52,0.5)" : "rgba(122,132,70,0.45)";
        g.fillRect(x, y, 1 + r() * 3, 1 + r() * 3);
      }
      // the buses' tyre tracks, from the road along the back round to where they park
      g.lineCap = "round";
      for (let k = 0; k < 9; k++) {
        const x0 = (6 + r() * 20) * m, y0 = 0;
        const x1 = (52 + r() * 14) * m, y1 = (6 + r() * 40) * m;
        const bend = (r() - 0.3) * 40 * m;
        for (const off of [0, 2.1 * m]) {
          g.strokeStyle = `rgba(78,56,40,${0.1 + r() * 0.08})`;
          g.lineWidth = 0.5 * m;
          g.beginPath();
          g.moveTo(x0 + off, y0);
          g.bezierCurveTo(x0 + off + bend, y0 + 30 * m, x1 - 20 * m, y1 + off, x1, y1 + off);
          g.stroke();
        }
      }
      for (let i = 0; i < 60000; i++) {
        g.fillStyle = r() < 0.5 ? "rgba(0,0,0,0.07)" : "rgba(255,236,214,0.06)";
        g.fillRect(r() * w, r() * h, 1.2, 1.2);
      }
      // lime markings, worn and broken in places
      const lime = (draw) => {
        g.strokeStyle = `rgba(236,230,214,${0.34 + r() * 0.14})`;
        g.lineWidth = Math.max(1.4, 0.1 * m);
        g.setLineDash([(3 + r() * 6) * m, 0.4 * m, (6 + r() * 8) * m, 0.8 * m]);
        g.beginPath();
        draw();
        g.stroke();
      };
      const cx = t.x * m, cy = t.z * m, half = t.half * m;
      for (let lane = 0; lane <= 4; lane++) {
        const R = (t.r + lane * 1.22) * m;
        lime(() => {
          g.moveTo(cx - R, cy - half);
          g.lineTo(cx - R, cy + half);
          g.arc(cx, cy + half, R, Math.PI, 0, true);
          g.lineTo(cx + R, cy - half);
          g.arc(cx, cy - half, R, 0, Math.PI, true);
        });
      }
      // the pitch inside it: touch lines, halfway line, centre circle, the boxes at each end
      const pw = (t.r - 2) * m, pl = (t.half + t.r - 3) * m;
      lime(() => g.rect(cx - pw, cy - pl, pw * 2, pl * 2));
      lime(() => {
        g.moveTo(cx - pw, cy);
        g.lineTo(cx + pw, cy);
      });
      lime(() => g.arc(cx, cy, 6 * m, 0, Math.PI * 2));
      for (const s of [-1, 1]) {
        lime(() => g.rect(cx - 9 * m, s < 0 ? cy - pl : cy + pl - 11 * m, 18 * m, 11 * m));
        lime(() => g.rect(cx - 4 * m, s < 0 ? cy - pl : cy + pl - 4 * m, 8 * m, 4 * m));
      }
      g.setLineDash([]);
    },
    {},
  );

/** A corrugated metal roof drawn whole along its length: ribs across it, rust and dust, optional painted bands. */
const roofTex = (base, lenM, { band = null, every = 10 } = {}) =>
  canvasTex(
    2048,
    128,
    (g, w, h) => {
      const m = w / lenM;
      const r = mulberry32(lenM | 0);
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      if (band) {
        g.fillStyle = band;
        for (let x = every * m; x < w - m; x += every * m) g.fillRect(x - 0.35 * m, 0, 0.7 * m, h);
      }
      for (let x = 0; x < w; x += 0.19 * m) {
        g.fillStyle = "rgba(0,0,0,0.16)";
        g.fillRect(x, 0, 0.05 * m, h);
        g.fillStyle = "rgba(255,255,255,0.12)";
        g.fillRect(x + 0.08 * m, 0, 0.04 * m, h);
      }
      for (let i = 0; i < 90; i++) {
        g.fillStyle = `rgba(${90 + r() * 50},${80 + r() * 40},${70 + r() * 30},${0.04 + r() * 0.07})`;
        g.fillRect(r() * w, r() * h, (1 + r() * 5) * m, (0.3 + r()) * h);
      }
    },
    {},
  );

/** An earth road: dust, two worn wheel tracks, shallow ruts and potholes. One tile is 60 m of road. */
const dirtRoadTex = (widthM) =>
  canvasTex(
    2048,
    Math.round((2048 * widthM) / 60),
    (g, w, h) => {
      const m = w / 60;
      const r = mulberry32(64);
      g.fillStyle = "#a88a6c";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = r() < 0.5 ? `rgba(196,168,136,${0.08 + r() * 0.1})` : `rgba(130,102,78,${0.06 + r() * 0.08})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, (2 + r() * 6) * m, (0.6 + r() * 1.4) * m, 0, 0, Math.PI * 2);
        g.fill();
      }
      // the two wheel tracks, wandering a little
      for (const side of [-1, 1]) {
        g.strokeStyle = "rgba(118,90,66,0.22)";
        g.lineWidth = 0.55 * m;
        g.beginPath();
        for (let x = 0; x <= w; x += 2 * m) {
          const yy = h / 2 + side * 0.95 * m + Math.sin(x / (9 * m) + side) * 0.18 * m;
          x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy);
        }
        g.stroke();
      }
      for (let i = 0; i < 26; i++) {
        g.fillStyle = `rgba(${88 + r() * 24},${68 + r() * 18},${52 + r() * 12},${0.1 + r() * 0.14})`;
        g.beginPath();
        g.ellipse(r() * w, h / 2 + (r() - 0.5) * 2.6 * m, (0.3 + r() * 1.2) * m, (0.2 + r() * 0.45) * m, (r() - 0.5) * 0.4, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 24000; i++) {
        const y = r() * h, edge = Math.min(y, h - y) / m;
        g.fillStyle = edge < 0.5 && r() < 0.5 ? "rgba(96,116,58,0.45)" : r() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,240,220,0.06)";
        g.fillRect(r() * w, y, 1.4, 1.4);
      }
    },
    { repeat: [1, 1] },
  );

// ------------------------------------------------------------------ materials
/**
 * Weathering for painted walls, multiplied over the paint: rain streaks down from the ledges and
 * parapet, faint blotches where the paint was touched up. Subtle: it is what stops a wall reading as
 * a flat colour in a render.
 */
const grimeTex = (seed) =>
  canvasTex(
    1024,
    1024,
    (g, w, h) => {
      const r = mulberry32(seed);
      g.fillStyle = "#ffffff";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) {
        g.fillStyle = `rgba(${150 + r() * 60},${140 + r() * 60},${130 + r() * 50},${0.03 + r() * 0.04})`;
        g.beginPath();
        g.ellipse(r() * w, r() * h, 40 + r() * 160, 30 + r() * 120, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (let i = 0; i < 900; i++) {
        const x = r() * w, y0 = Math.floor(r() * 5) * (h / 5) + r() * 6, len = 20 + r() ** 2 * 260;
        const grd = g.createLinearGradient(0, y0, 0, y0 + len);
        const a = 0.04 + r() * 0.08;
        grd.addColorStop(0, `rgba(80,72,64,${a})`);
        grd.addColorStop(1, "rgba(80,72,64,0)");
        g.fillStyle = grd;
        g.fillRect(x, y0, 1 + r() * 4, len);
      }
    },
    { repeat: [6, 1] },
  );

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color: col(color), roughness: 0.9, metalness: 0, ...o });

// ------------------------------------------------------------------ the model
export function buildCampus() {
  const scene = new THREE.Scene();
  const edgeHosts = []; // meshes that get a line drawing at night

  const M = {
    white: std(C.white, { roughness: 0.85, map: grimeTex(91) }),
    terracotta: std(C.terracotta, { roughness: 0.92, map: grimeTex(92) }),
    terracottaDark: std(C.terracottaDark),
    tower: std(C.tower, { roughness: 0.85 }),
    towerDark: std(C.towerDark),
    cream: std(C.cream),
    frame: std(C.frame, { roughness: 0.7 }),
    // a window: what is behind the pane (each window's own colour, from its instance) under a glossy
    // pane that reflects the sky more the more obliquely it is seen
    glass: new THREE.MeshPhysicalMaterial({ color: col("#ffffff"), roughness: 0.9, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 }),
    // the tower's tall lobby window: blue-grey tinted glass, dark inside
    towerGlass: new THREE.MeshPhysicalMaterial({ color: col("#33505e"), roughness: 0.7, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.015 }),
    fascia: std(C.fascia, { roughness: 0.6 }),
    door: std(C.door, { roughness: 0.6 }),
    trunk: std(C.trunk, { roughness: 1 }),
    shrub: std("#ffffff", { roughness: 1, map: leafTex(C.shrub, 21) }),
    tree: std("#ffffff", { roughness: 1, map: leafTex(C.tree, 22) }),
    road: std(C.road, { roughness: 0.95 }),
    plane: std(C.plane, { roughness: 0.35 }),
    planeStripe: std(C.planeStripe, { roughness: 0.4 }),
    pole: std("#d9d6cf", { roughness: 0.3, metalness: 0.6 }),
    lit: new THREE.MeshStandardMaterial({ color: col("#000"), emissive: col("#ffc77d"), emissiveIntensity: 0, roughness: 1 }),
    // the lobby and the porch ceiling: light added over the glass, so nothing is left when it is off
    glow: new THREE.MeshBasicMaterial({ color: col("#000"), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }),
  };

  const box = (w, h, d, mat, x, y, z, { edges = true, cast = true, receive = true, parent = scene } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = receive;
    parent.add(m);
    if (edges) edgeHosts.push(m);
    return m;
  };

  // ---- dimensions (metres) ----
  const ST = 3.2; // storey
  const FLOORS = 5;
  const H = ST * FLOORS; // 16
  const TW = 4.6; // half the tower's width
  const D = 15; // depth
  /** Where each half of the front block ends: seven bays to the left, where the long wing joins, twelve to the right. */
  const WING = { [-1]: 28.6, [1]: 46 };
  const WX = WING[1];
  /**
   * The long wing that runs forward from the left end of the front block, and the cream block at its end:
   * it reaches the front of the compound, its end beside the parking sheds and the main gate.
   */
  const LL = { x0: -43.6, x1: -28.6, z0: -D, z1: 118 };
  const EB = { x0: -44.6, x1: -27.6, z0: 118, z1: 127 };
  const LOW = -0.95; // the ground below the terrace the block stands on
  /** The bare ground to the right of the block where the buses park; its lime-marked track, from the ground's corner. */
  const BG = { x0: 47, x1: 118, z0: -4, z1: 128, track: { x: 37, z: 74, r: 16, half: 20 } };
  /** The main gate: its line across the road out of the campus, west of the long wing's far end. */
  const GATE = { x: -52, z0: 142, z1: 147.5 };

  // ---- the front block: three white floors, two terracotta floors, a terracotta parapet with a white coping ----
  for (const s of [-1, 1]) {
    const end = WING[s];
    const cx = (s * (TW + end)) / 2;
    const len = end - TW;
    box(len, ST * 3, D, M.white, cx, ST * 1.5, -D / 2);
    box(len, ST * 2, D, M.terracotta, cx, ST * 4, -D / 2);
    box(len, 1.0, D, M.terracotta, cx, H + 0.5, -D / 2);
    box(len + 0.2, 0.16, D + 0.3, M.white, cx, H + 1.08, -D / 2, { edges: false });
    // floor ledges: thin white lines that throw a shadow line in low sun
    for (let f = 1; f <= FLOORS; f++) box(len, 0.16, 0.34, M.white, cx, f * ST, 0.12, { edges: false });
    // the right wing's end wall catches the sunrise
    if (s > 0) box(0.3, H + 1, D, M.terracottaDark, WX + 0.15, (H + 1) / 2, -D / 2, { edges: false });
  }

  // ---- the long wing: the same floors, standing on the lower ground where it runs past the terrace ----
  {
    const { x0, x1, z0, z1 } = LL;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    box(w, ST * 3 - LOW, d, M.white, cx, (ST * 3 + LOW) / 2, cz);
    box(w, ST * 2, d, M.terracotta, cx, ST * 4, cz);
    box(w, 1.0, d, M.terracotta, cx, H + 0.5, cz);
    box(w + 0.3, 0.16, d + 0.2, M.white, cx, H + 1.08, cz, { edges: false });
    for (let f = 1; f <= FLOORS; f++) {
      box(0.34, 0.16, z1, M.white, x1 + 0.12, f * ST, z1 / 2, { edges: false }); // the courtyard face, from the corner
      box(0.34, 0.16, d, M.white, x0 - 0.12, f * ST, cz, { edges: false }); // the outer face
    }
    // its own entrance about a third of the way along: a cream bay, a red canopy
    box(1.0, ST * 3, 10, M.cream, x1 + 0.5, ST * 1.5, 23);
    box(4.6, 0.36, 9.4, M.white, x1 + 2.3, 4.3, 23);
    box(0.3, 1.0, 9.6, M.fascia, x1 + 4.6, 4.8, 23);
    for (const z of [19, 27]) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 4.1, 16), M.white);
      c.position.set(x1 + 4.2, 2.05, z);
      c.castShadow = c.receiveShadow = true;
      scene.add(c);
    }
    // the cream end block, a little wider and taller, with the college's initials
    const ex = (EB.x0 + EB.x1) / 2, ez = (EB.z0 + EB.z1) / 2, ew = EB.x1 - EB.x0, ed = EB.z1 - EB.z0;
    box(ew, H + 1.8 - LOW, ed, M.cream, ex, (H + 1.8 + LOW) / 2, ez);
    box(ew + 0.4, 0.2, ed + 0.4, M.white, ex, H + 1.9, ez, { edges: false });
    for (let f = 1; f < FLOORS; f++) box(ew, 0.16, 0.3, M.white, ex, f * ST, EB.z1 + 0.1, { edges: false });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 1.3),
      new THREE.MeshStandardMaterial({ map: signTex("MREM", { fg: "#b3202a", font: "700 118px Georgia, 'Times New Roman', serif", spacing: 30 }), transparent: true, roughness: 0.6 }),
    );
    sign.position.set(ex, H + 0.85, EB.z1 + 0.03);
    scene.add(sign);
  }

  // ---- windows: glass, white frames, and a lit pane in front for the night ----
  // faces: front (+z), side (+x, the long wing's courtyard face), west (-x, its outer face)
  const bayW = (WX - TW - 1.4) / 12;
  const bayX = (b) => TW + 0.7 + bayW * (b + 0.5);
  const winSpots = [];
  const win = (x, z, face, f, w = 1.5) => winSpots.push({ x, y: f * ST + 1.75, z, w, h: 1.45, face });
  for (const s of [-1, 1])
    for (let b = 0; b < (s < 0 ? 7 : 12); b++)
      for (let f = 0; f < FLOORS; f++) win(s * bayX(b), 0, "front", f, b === 2 && f >= 3 ? 3.1 : 1.5); // wide windows over the arched frames
  for (let b = 0; b < Math.floor((LL.z1 - 1.2) / bayW); b++) {
    const z = 1.2 + bayW * (b + 0.5);
    for (let f = 0; f < FLOORS; f++) if (!(f < 3 && z > 17.5 && z < 28.5)) win(LL.x1, z, "side", f);
  }
  for (let b = 0; b < Math.floor((LL.z1 - LL.z0 - 1.2) / bayW); b++) for (let f = 0; f < FLOORS; f++) win(LL.x0, LL.z0 + 1.2 + bayW * (b + 0.5), "west", f);
  for (const x of [-40.6, -36.1, -31.6]) for (let f = 0; f < FLOORS; f++) win(x, EB.z1, "front", f);
  // the back of the front block and the long wing's back end, seen as the film opens from behind
  for (let b = 0; b < 12; b++) for (let f = 0; f < FLOORS; f++) win(bayX(b), -D, "back", f);
  for (let b = 0; b < 7; b++) for (let f = 0; f < FLOORS; f++) win(-bayX(b), -D, "back", f);
  for (const x of [-40.6, -36.1, -31.6]) for (let f = 0; f < FLOORS; f++) win(x, -D, "back", f);
  for (const z of [EB.z0 + 2.6, EB.z0 + 6.4])
    for (let f = 0; f < FLOORS; f++) {
      win(EB.x1, z, "side", f);
      win(EB.x0, z, "west", f);
    }

  const glassGeo = new THREE.BoxGeometry(1, 1, 0.06);
  const barGeo = new THREE.BoxGeometry(1, 1, 1);
  const glassI = new THREE.InstancedMesh(glassGeo, M.glass, winSpots.length);
  const litI = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), M.lit, winSpots.length);
  const barsI = new THREE.InstancedMesh(barGeo, M.frame, winSpots.length * 5);
  glassI.receiveShadow = true;
  barsI.castShadow = barsI.receiveShadow = true;
  const o = new THREE.Object3D();
  const litOff = []; // the time each lit window switches off at sunrise
  let bi = 0;
  const ROT = { front: 0, side: Math.PI / 2, west: -Math.PI / 2, back: Math.PI };
  winSpots.forEach((w, i) => {
    const rotY = ROT[w.face];
    const put = (mesh, idx, px, py, pz, sx, sy, sz) => {
      o.position.set(px, py, pz);
      o.rotation.set(0, rotY, 0);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      mesh.setMatrixAt(idx, o.matrix);
    };
    // (dx along the face, dy up, out from the face) to world
    const at = (dx, dy, out) =>
      w.face === "side"
        ? [w.x + out, w.y + dy, w.z - dx]
        : w.face === "west"
          ? [w.x - out, w.y + dy, w.z + dx]
          : w.face === "back"
            ? [w.x - dx, w.y + dy, w.z - out]
            : [w.x + dx, w.y + dy, w.z + out];
    put(glassI, i, ...at(0, 0, 0.02), w.w, w.h, 1);
    put(litI, i, ...at(0, 0, 0.06), w.w * 0.94, w.h * 0.92, 1);
    const fw = 0.16;
    put(barsI, bi++, ...at(0, w.h / 2 + fw / 2, 0.08), w.w + fw * 2, fw, 0.16);
    put(barsI, bi++, ...at(0, -w.h / 2 - fw / 2, 0.11), w.w + fw * 2 + 0.2, fw, 0.22);
    put(barsI, bi++, ...at(-w.w / 2 - fw / 2, 0, 0.08), fw, w.h, 0.16);
    put(barsI, bi++, ...at(w.w / 2 + fw / 2, 0, 0.08), fw, w.h, 0.16);
    put(barsI, bi++, ...at(0, 0, 0.05), 0.07, w.h, 0.08);
    litOff.push(rand() < 0.45 ? lerp(0.16, 0.5, rand()) : -1); // -1: dark all night
  });
  // what each window shows behind its pane: mostly a dim room, some with curtains or blinds drawn
  {
    const wr = mulberry32(4417);
    const ROOMS = [
      [0.42, ["#1b1f22", "#22272b", "#2a2e31", "#30302c"]], // a room in shadow
      [0.16, ["#b8ab90", "#c4b89c", "#a89b7f"]], // cream curtains
      [0.12, ["#8ea4b4", "#7d93a5", "#9fb3c0"]], // pale blue curtains and blinds
      [0.12, ["#c9c8c0", "#d6d4cb", "#bdbcb4"]], // white blinds
      [0.08, ["#6a6e70", "#5c6264"]], // grey blinds
      [0.06, ["#6b3a39", "#7a4a3a"]], // maroon curtains
      [0.04, ["#58664c", "#4b5a45"]], // green curtains
    ];
    const pick = () => {
      let u = wr();
      for (const [p, set] of ROOMS) {
        if ((u -= p) <= 0) return set[Math.floor(wr() * set.length)];
      }
      return ROOMS[0][1][0];
    };
    const c = new THREE.Color();
    for (let i = 0; i < winSpots.length; i++) glassI.setColorAt(i, c.set(pick()).multiplyScalar(lerp(0.85, 1.1, wr())));
    glassI.instanceColor.needsUpdate = true;
  }
  scene.add(glassI, litI, barsI);

  // ---- the arched white frames on each wing (third bay from the tower, first and second floors) ----
  const archShape = (w, h, rise) => {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0);
    sh.lineTo(-w / 2, h);
    sh.quadraticCurveTo(0, h + rise * 2, w / 2, h);
    sh.lineTo(w / 2, 0);
    sh.lineTo(-w / 2, 0);
    const hole = new THREE.Path();
    const t = 0.45;
    hole.moveTo(-w / 2 + t, t);
    hole.lineTo(-w / 2 + t, h - 0.05);
    hole.quadraticCurveTo(0, h + rise * 2 - t * 1.6, w / 2 - t, h - 0.05);
    hole.lineTo(w / 2 - t, t);
    hole.lineTo(-w / 2 + t, t);
    sh.holes.push(hole);
    return sh;
  };
  for (const s of [-1, 1]) {
    const x = s * bayX(2);
    const g = new THREE.ExtrudeGeometry(archShape(bayW * 1.5, ST * 2 + 0.6, 0.7), { depth: 0.55, bevelEnabled: false, curveSegments: 24 });
    const m = new THREE.Mesh(g, M.white);
    m.position.set(x, ST + 0.2, 0.05);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    edgeHosts.push(m);
  }

  // ---- the central tower ----
  const TD0 = -D, TD1 = 1.7;
  const TH = H + 2.0; // the tower stands a little above the parapet
  box(TW * 2, TH, TD1 - TD0, M.tower, 0, TH / 2, (TD0 + TD1) / 2);
  box(TW * 2 + 0.6, 0.5, TD1 - TD0 + 0.6, M.white, 0, TH + 0.25, (TD0 + TD1) / 2);
  box(TW * 2 + 0.3, 0.22, 0.3, M.white, 0, 13.9, TD1 + 0.1, { edges: false });
  // the white frame around the tower face
  for (const s of [-1, 1]) box(0.75, TH, 0.4, M.white, s * (TW - 0.37), TH / 2, TD1 + 0.15);
  // the arched glass window, with its mullions
  {
    const w = 6.2, h = 4.6, rise = 0.9;
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0);
    sh.lineTo(-w / 2, h);
    sh.quadraticCurveTo(0, h + rise * 2, w / 2, h);
    sh.lineTo(w / 2, 0);
    sh.lineTo(-w / 2, 0);
    const surround = new THREE.Shape();
    const p = 0.45;
    surround.moveTo(-w / 2 - p, -p);
    surround.lineTo(-w / 2 - p, h);
    surround.quadraticCurveTo(0, h + rise * 2 + p * 1.6, w / 2 + p, h);
    surround.lineTo(w / 2 + p, -p);
    surround.lineTo(-w / 2 - p, -p);
    surround.holes.push(sh);
    const y0 = 8.3;
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(surround, { depth: 0.35, bevelEnabled: false, curveSegments: 32 }), M.frame);
    frame.position.set(0, y0, TD1);
    frame.castShadow = frame.receiveShadow = true;
    scene.add(frame);
    edgeHosts.push(frame);
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(sh, 32), M.towerGlass);
    glass.position.set(0, y0, TD1 + 0.02);
    glass.receiveShadow = true;
    scene.add(glass);
    const lobby = new THREE.Mesh(new THREE.ShapeGeometry(sh, 32), M.glow);
    lobby.position.set(0, y0, TD1 + 0.04);
    lobby.scale.setScalar(0.96);
    lobby.userData.lobby = true;
    scene.add(lobby);
    for (let i = 1; i < 6; i++) box(0.09, h + (i === 3 ? rise * 2 : rise), 0.12, M.frame, -w / 2 + (i * w) / 6, y0 + (h + rise) / 2, TD1 + 0.08, { edges: false });
    for (const yy of [1.5, 3.1]) box(w, 0.09, 0.12, M.frame, 0, y0 + yy, TD1 + 0.08, { edges: false });
  }
  // the MREM lettering on the tower
  {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 1.6),
      new THREE.MeshStandardMaterial({ map: signTex("MREM", { font: "700 118px Georgia, 'Times New Roman', serif", spacing: 30 }), transparent: true, roughness: 0.6, emissive: col("#fff1cf"), emissiveIntensity: 0 }),
    );
    sign.position.set(0, 15.6, TD1 + 0.05);
    sign.userData.sign = true;
    scene.add(sign);
  }
  // the band of small windows under the arch
  for (let i = -2; i <= 2; i++) box(0.9, 0.9, 0.08, M.towerGlass, i * 1.25, 6.6, TD1 + 0.02, { edges: false, cast: false });

  // ---- the porch: slab, red fascia with the college's name, the eyebrow arch, pillars, doors, steps ----
  const PZ = 6.6;
  box(14.6, 0.45, PZ - TD1 + 0.4, M.white, 0, 4.35, (TD1 + PZ) / 2);
  const fascia = box(14.8, 1.2, 0.3, M.fascia, 0, 5.15, PZ, { edges: true });
  {
    const t = new THREE.Mesh(
      new THREE.PlaneGeometry(14.2, 0.75),
      new THREE.MeshStandardMaterial({
        map: signTex("MALLA REDDY ENGINEERING COLLEGE AND MANAGEMENT SCIENCES", { w: 2048, h: 108, font: "700 58px Georgia, 'Times New Roman', serif", spacing: 4 }),
        transparent: true,
        roughness: 0.6,
      }),
    );
    t.position.set(0, 5.15, PZ + 0.16);
    scene.add(t);
    void fascia;
    const g = new THREE.ExtrudeGeometry(archShape(13.4, 0.2, 0.75), { depth: 0.35, bevelEnabled: false, curveSegments: 40 });
    const arch = new THREE.Mesh(g, M.white);
    arch.position.set(0, 5.6, PZ - 0.2);
    arch.castShadow = arch.receiveShadow = true;
    scene.add(arch);
    edgeHosts.push(arch);
  }
  for (const s of [-1, 1]) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 4.1, 24), M.white);
    c.position.set(s * 6.5, 2.05, PZ - 0.2);
    c.castShadow = c.receiveShadow = true;
    scene.add(c);
    edgeHosts.push(c);
    box(1.3, 1.9, 0.12, std("#2a4f8f", { roughness: 0.5 }), s * 4.2, 1.6, PZ - 0.6, { edges: false }); // notice boards
  }
  box(3.4, 3.1, 0.2, M.door, 0, 1.55, TD1 + 0.05, { edges: false });
  const porchLight = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.6), M.glow);
  porchLight.rotation.x = Math.PI / 2;
  porchLight.position.set(0, 4.1, (TD1 + PZ) / 2);
  porchLight.userData.porch = true;
  scene.add(porchLight);
  for (let i = 0; i < 3; i++) box(9 - i * 0.6, 0.18, 1.0, M.white, 0, 0.09 + i * 0.18, PZ + 1.6 - i * 0.9, { edges: false });

  // ---- rooftop details ----
  box(4.2, 2.6, 5, M.white, 27, H + 1 + 1.3, -9);
  box(2.4, 1.6, 2.4, M.white, -16, H + 1 + 0.8, -6);
  box(3.4, 2.2, 4.2, M.white, -36, H + 1 + 1.1, 30);
  box(2.4, 1.6, 2.4, M.white, -36, H + 1 + 0.8, 6);

  // ---- ground ----
  const flat = (w, d, mat, x, z, y = 0.0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  /** A flat between two corners. */
  const area = (x0, z0, x1, z1, mat, y) => flat(x1 - x0, z1 - z0, mat, (x0 + x1) / 2, (z0 + z1) / 2, y);
  const paveOf = (w, d) => {
    const t = paveTex();
    t.repeat.set(w / 6.6, d / 6.6);
    return std("#ffffff", { map: t, roughness: 0.85 });
  };
  const grassOf = (w, d, tint = "#ffffff") => {
    const t = grassTex();
    t.repeat.set(w / 7, d / 7);
    return std(tint, { map: t, roughness: 1 });
  };
  /** Line outlines drawn at night with the buildings' edges: the courts, the parade ground, the track. */
  const outlines = [];
  const outline = (x0, z0, x1, z1, y) => outlines.push([x0, z0, x1, z1, y]);

  // the land (land.mjs): a sharp square under the campus, a coarse one out to the haze, the lakes,
  // the town's houses in 3D within reach (town.mjs)
  const land = makeLand();
  {
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(LAND.inner, LAND.inner), std("#ffffff", { map: land.inner, roughness: 1 }));
    inner.rotation.x = -Math.PI / 2;
    inner.position.set(LAND.cx, LOW - 0.08, LAND.cz);
    inner.receiveShadow = true;
    scene.add(inner);
    const outer = new THREE.Mesh(new THREE.PlaneGeometry(LAND.outer, LAND.outer), std("#ffffff", { map: land.outer, roughness: 1 }));
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(LAND.cx, LOW - 0.3, LAND.cz);
    outer.receiveShadow = true;
    scene.add(outer);
    const water = std("#1c2a26", { roughness: 0.05, metalness: 0 });
    for (const ring of land.lakeRings) {
      const sh = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, -z)));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh, 4), water);
      m.rotation.x = -Math.PI / 2;
      m.position.y = LOW - 0.02;
      scene.add(m);
    }
    // the bare ground to the right: the athletics track and pitch in lime, and where the buses park
    area(BG.x0, BG.z0, BG.x1, BG.z1, std("#ffffff", { map: busGroundTex(BG.x1 - BG.x0, BG.z1 - BG.z0, BG.track), roughness: 1 }), LOW - 0.02);
    area(40, 9.6, 47, 186, std(C.dirt, { roughness: 1 }), LOW - 0.01); // the track down the right side
    {
      const t = dirtRoadTex(9);
      t.repeat.set((BG.x1 + 2 - 40) / 60, 1);
      area(40, -16, BG.x1 + 2, -7, std("#ffffff", { map: t, roughness: 1 }), LOW - 0.015); // the earth road along the back
    }
    // the earth road out of the main gate, west to the road into the town
    {
      const t = dirtRoadTex(GATE.z1 - GATE.z0);
      t.repeat.set((GATE.x + 0.4 - -129) / 60, 1);
      area(-129, GATE.z0, GATE.x + 0.4, GATE.z1, std("#ffffff", { map: t, roughness: 1 }), LOW - 0.012);
    }
    scene.add(buildTown(land.houses, LOW - 0.05));
  }

  // ---- the main gate, past the far end of the long wing: two cream pillars under a flat white canopy,
  // the college's name above it in blue on grey, sliding gates, a cream compound wall, a security cabin ----
  {
    const y = LOW;
    const cream = std("#e3cf98", { roughness: 0.88, map: grimeTex(93) });
    const creamDark = std("#cdb57a", { roughness: 0.9 });
    const white = std("#f1efe8", { roughness: 0.8 });
    const steel = std("#e9e4d4", { roughness: 0.45, metalness: 0.35 });
    const { x, z0, z1 } = GATE;
    const zc = (z0 + z1) / 2;
    const pz = [zc - 3.55, zc + 3.55]; // the pillars' centres
    for (const z of pz) {
      box(0.78, 4.6, 0.78, cream, x, y + 2.3, z);
      box(0.98, 0.3, 0.98, creamDark, x, y + 0.15, z, { edges: false });
      box(0.92, 0.22, 0.92, creamDark, x, y + 4.3, z, { edges: false });
    }
    // the canopy: a thin white slab with a deep fascia, overhanging both pillars
    box(2.9, 0.32, 12.4, white, x, y + 4.76, zc);
    box(3.0, 0.08, 12.5, std("#d9d6cd", { roughness: 0.7 }), x, y + 4.56, zc, { edges: false });
    // above it a low railing of cream posts, then the name board
    for (let k = 0; k <= 7; k++) box(0.22, 0.7, 0.22, cream, x, y + 5.27, zc - 5.6 + (k * 11.2) / 7, { edges: false });
    box(0.22, 0.12, 11.6, cream, x, y + 5.62, zc, { edges: false });
    box(0.32, 1.12, 11.8, std("#c9d1d8", { roughness: 0.6 }), x, y + 6.28, zc);
    box(0.4, 0.1, 12.0, white, x, y + 6.88, zc, { edges: false });
    const name = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 0.92),
      new THREE.MeshStandardMaterial({
        map: signTex("MALLA REDDY ENGINEERING COLLEGE AND MANAGEMENT SCIENCES", { w: 2048, h: 168, bg: "#c9d2da", fg: "#24509a", font: "700 108px Arial, Helvetica, sans-serif", spacing: 4 }),
        roughness: 0.55,
      }),
    );
    name.rotation.y = -Math.PI / 2; // facing out of the campus, reading left to right from the road
    name.position.set(x - 0.17, y + 6.28, zc);
    scene.add(name);
    // the sliding gates, shut: louvred above, open lattice below; a wicket gate beyond each pillar
    const gateLeaf = (za, zb, hgt) => {
      const parts = [];
      const len = zb - za, mid = (za + zb) / 2;
      for (const yy of [0.12, hgt * 0.5, hgt]) parts.push(new THREE.BoxGeometry(0.07, 0.07, len).translate(0, yy, mid));
      for (let zz = za; zz <= zb + 1e-6; zz += len / Math.max(1, Math.round(len / 1.6))) parts.push(new THREE.BoxGeometry(0.08, hgt, 0.08).translate(0, hgt / 2, zz));
      for (let zz = za + 0.11; zz < zb; zz += 0.11) parts.push(new THREE.BoxGeometry(0.025, hgt * 0.5 - 0.12, 0.025).translate(0, 0.12 + (hgt * 0.5 - 0.12) / 2, zz));
      for (let yy = hgt * 0.5 + 0.1; yy < hgt - 0.05; yy += 0.13) parts.push(new THREE.BoxGeometry(0.05, 0.07, len).translate(0, yy, mid));
      const m = new THREE.Mesh(mergeGeometries(parts), steel);
      m.position.set(x, y, 0);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    };
    gateLeaf(pz[0] + 0.42, zc - 0.02, 1.95);
    gateLeaf(zc + 0.02, pz[1] - 0.42, 1.95);
    gateLeaf(pz[0] - 1.6, pz[0] - 0.42, 1.95);
    gateLeaf(pz[1] + 0.42, pz[1] + 1.6, 1.95);
    for (const z of [pz[0] - 1.85, pz[1] + 1.85]) box(0.5, 2.6, 0.5, cream, x, y + 1.3, z);
    // the compound wall: along the west side to the left of the gate, a short return to its right
    const wall = (za, zb) => {
      box(0.26, 2.3, zb - za, cream, x, y + 1.15, (za + zb) / 2);
      box(0.4, 0.1, zb - za, creamDark, x, y + 2.35, (za + zb) / 2, { edges: false });
    };
    wall(96, pz[0] - 2.1);
    wall(pz[1] + 2.1, pz[1] + 4.2);
    // the security cabin just inside, by the left pillar: cream, a grey slab roof, a window on the road
    const cx = x + 3.2, cz = pz[0] - 3.2;
    box(3.0, 2.7, 3.2, cream, cx, y + 1.35, cz);
    box(3.6, 0.16, 3.8, std("#8e8b84", { roughness: 0.8 }), cx, y + 2.78, cz, { edges: false });
    box(1.3, 0.9, 0.05, M.door, cx, y + 1.5, cz + 1.62, { edges: false });
    box(0.05, 2.0, 0.9, M.door, cx + 1.52, y + 1.0, cz + 0.6, { edges: false });
  }

  // ---- the single-storey building by the right end of the block, and the college's buses on the ground ----
  {
    const y = LOW;
    const roof = std("#a29f98", { roughness: 0.85, map: grimeTex(94) });
    box(18, 4.2, 13, M.white, 62, y + 2.1, 6.5);
    box(18.3, 0.5, 13.3, roof, 62, y + 4.45, 6.5);
    box(17.4, 0.08, 12.4, std("#8f8b83", { roughness: 0.9 }), 62, y + 4.72, 6.5, { edges: false });
    for (let k = 0; k < 6; k++) box(1.5, 1.3, 0.06, std("#2b3236", { roughness: 0.3 }), 54.5 + k * 3, y + 2.3, 13.02, { edges: false });
    for (let k = 0; k < 4; k++) box(0.06, 1.3, 1.5, std("#2b3236", { roughness: 0.3 }), 71.02, y + 2.3, 1.5 + k * 3, { edges: false });
    // the east boundary wall, white, with the paddy beyond it
    box(0.24, 1.9, BG.z1 + 16, std("#e6e3da", { roughness: 0.9, map: grimeTex(95) }), BG.x1 + 1.6, y + 0.95, (BG.z1 - 16) / 2);
    // goalposts at each end of the pitch
    const post = std("#f4f4f0", { roughness: 0.4, metalness: 0.2 });
    const tx = BG.x0 + BG.track.x, tz = BG.z0 + BG.track.z, pl = BG.track.half + BG.track.r - 3;
    for (const s of [-1, 1]) {
      const gz = tz + s * pl;
      for (const dx of [-3.66, 3.66]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.44, 10), post);
        p.position.set(tx + dx, y + 1.22, gz);
        p.castShadow = true;
        scene.add(p);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.44, 10).rotateZ(Math.PI / 2), post);
      bar.position.set(tx, y + 2.44, gz);
      bar.castShadow = true;
      scene.add(bar);
    }
    // the buses: yellow college buses, a dark window band, a pale roof; parked side by side along the
    // east wall, two more by the building and one on its own, as the drone film shows them
    const parts = { body: [], glass: [], roof: [], black: [] };
    const bus = (bx, bz, rot) => {
      const add = (k, geo) => parts[k].push(geo.rotateY(rot).translate(bx, y, bz));
      add("body", new THREE.BoxGeometry(11.2, 1.25, 2.5).translate(0, 1.03, 0));
      add("body", new THREE.BoxGeometry(11.2, 0.3, 2.5).translate(0, 2.78, 0));
      add("glass", new THREE.BoxGeometry(11.12, 0.98, 2.44).translate(0, 2.14, 0));
      for (let k = -4; k <= 4; k++) add("body", new THREE.BoxGeometry(0.12, 0.98, 2.47).translate(k * 1.2 + 0.3, 2.14, 0));
      add("roof", new THREE.BoxGeometry(10.9, 0.14, 2.3).translate(0, 3.0, 0));
      add("black", new THREE.BoxGeometry(11.24, 0.1, 2.53).translate(0, 1.6, 0));
      for (const s of [-1, 1]) add("black", new THREE.BoxGeometry(0.16, 0.32, 2.52).translate(s * 5.62, 0.58, 0));
      for (const wx of [3.5, -3.0]) for (const s of [-1, 1]) add("black", new THREE.CylinderGeometry(0.5, 0.5, 0.32, 16).rotateX(Math.PI / 2).translate(wx, 0.5, s * 1.08));
    };
    const br = mulberry32(905);
    for (let k = 0; k < 7; k++) bus(BG.x1 - 9, 7 + k * 3.55 + (br() - 0.5) * 0.4, Math.PI + (br() - 0.5) * 0.06);
    bus(79, 9.5, 0.04);
    bus(80.5, 13.2, -0.02);
    bus(BG.x1 - 7.5, 50, Math.PI + 0.12);
    const busMat = {
      body: new THREE.MeshPhysicalMaterial({ color: col("#e8ad14"), roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      glass: new THREE.MeshPhysicalMaterial({ color: col("#1d2328"), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
      roof: std("#e7e1cf", { roughness: 0.6 }),
      black: std("#1a1a1a", { roughness: 0.8 }),
    };
    for (const [k, list] of Object.entries(parts)) {
      const m = new THREE.Mesh(mergeGeometries(list), busMat[k]);
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    }
  }

  // the terrace the block stands on: the driveway, the road along the long wing, the lawns either side of the path
  {
    const terrace = (x0, z0, x1, z1) => box(x1 - x0, -LOW, z1 - z0, std(C.pave, { roughness: 0.9 }), (x0 + x1) / 2, LOW / 2, (z0 + z1) / 2, { edges: false, cast: false });
    terrace(LL.x1, -D, 32, 38.4);
    terrace(32, -D, 52, 9.6);
    area(LL.x1, 0, 52, 9.6, paveOf(80.6, 9.6), 0.005); // the driveway along the block
    area(LL.x1, 9.6, -24, 38.4, paveOf(4.6, 28.8), 0.005); // the road along the long wing
    area(-24, 9.6, -22, 37.6, grassOf(2, 28), 0.006); // the strip its palms stand in
    area(-4, 9.6, 4, 38.4, paveOf(8, 28.8), 0.006); // the path to the steps
    for (const [x0, x1] of [[-22, -4], [4, 32]]) {
      const g = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.25, 28), std("#ffffff", { map: lawnTex(x1 - x0, 28, x0 < 0 ? 2 : 3), roughness: 0.95 }));
      g.position.set((x0 + x1) / 2, 0.125, 23.6);
      g.receiveShadow = true;
      scene.add(g);
    }
    // the road ramps down past the end of the terrace
    const ramp = new THREE.Mesh(new THREE.PlaneGeometry(4.6, Math.hypot(3.6, -LOW)), paveOf(4.6, 3.6));
    ramp.rotation.x = -Math.PI / 2 - Math.atan2(-LOW, 3.6);
    ramp.position.set((LL.x1 - 24) / 2, LOW / 2, 38.4 + 1.8);
    ramp.receiveShadow = true;
    scene.add(ramp);
  }

  // the yellow-and-black kerbs round the lawns and down the side of the compound
  const kerbMat = (len) => {
    const t = stripeTex(8);
    t.repeat.set(len / 8, 1);
    return std("#ffffff", { map: t, roughness: 0.7 });
  };
  const kerb = (len, x, z, rot = 0, y = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.32), kerbMat(len));
    m.position.set(x, y + 0.21, z);
    m.rotation.y = rot;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  const kerbX = (x0, x1, z, y = 0) => kerb(x1 - x0, (x0 + x1) / 2, z, 0, y);
  const kerbZ = (z0, z1, x, y = 0) => kerb(z1 - z0, x, (z0 + z1) / 2, Math.PI / 2, y);
  kerbX(-22, -4, 9.6);
  kerbX(4, 32, 9.6);
  kerbX(-22, -8.2, 37.6);
  kerbX(8.2, 32, 37.6);
  for (const x of [-4.1, 4.1]) kerbZ(9.6, 37.6, x);
  kerbZ(9.6, 37.6, -22.1);
  kerbZ(9.6, 37.6, 32.1);
  kerbZ(42, 130, -23.9, LOW); // between the road and the hedge
  kerbZ(38.6, 76, 32.1, LOW);

  // steps down from the lawn to the parade ground, with striped nosings
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(16 - i * 0.2, 0.24, 1.0), [std(C.pave), std(C.pave), kerbMat(16), std(C.pave), kerbMat(16), std(C.pave)]);
    m.position.set(0, -0.12 - i * 0.24, 38 + i * 0.95);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

  // the front compound on the lower ground: the parade ground, then the courts on a lawn, the track and the shed
  {
    const y = LOW;
    area(LL.x1, 42, -24, 132, paveOf(4.6, 90), y + 0.006); // the road continues down the side of the compound
    area(-22, 38.4, 32, 76, std("#ffffff", { map: concreteTex(54, 37.6), roughness: 0.92 }), y + 0.02);
    outline(-22, 38.4, 32, 76, y + 0.03);
    area(-22, 76, 32, 130, std("#ffffff", { map: lawnTex(54, 54, 4, 22), roughness: 0.95 }), y + 0.015);
    area(-23.9, 38.4, -22, 130, grassOf(2, 92, "#c9d1b0"), y + 0.012); // the hedge's strip
    area(32, 9.6, 40, 132, grassOf(8, 122, "#aab78f"), y + 0.01); // under the belt of palms on the right
    // the courts, laid out as the drone film shows them: light, teal, the red clay court, a dark one
    const COURTS = [
      [-19.5, 79.5, -4.5, 96, C.courtTeal, "basket"],
      [-1.5, 79.5, 11.5, 92.5, C.courtLight, "volley"],
      [15, 82, 29, 99, C.courtClay, "volley"],
      [-19.5, 99.5, -5.5, 113, C.courtLight, "volley"],
      [-2, 96.5, 11.5, 110, C.courtDark, "volley"],
      [15, 103, 29, 116, C.courtLight, "volley"],
      [-19.5, 116.5, 11.5, 128, C.courtTeal, "basket"],
      [15, 119.5, 29, 128, C.courtLight, "volley"],
    ];
    for (const [x0, z0, x1, z1, c, kind] of COURTS) {
      area(x0, z0, x1, z1, std("#ffffff", { map: courtTex(c, kind, x1 - x0, z1 - z0), roughness: 0.8 }), y + 0.03);
      outline(x0, z0, x1, z1, y + 0.04);
    }
    // the parking along the front: a red-roofed shed by the courts, then the long two-wheeler shed under
    // a pale blue roof, both full of motorcycles and scooters, and the road along the front beyond them
    const S0 = -22, S1 = 34, SL = S1 - S0, SX = (S0 + S1) / 2;
    const post = std("#9aa3a8", { roughness: 0.5, metalness: 0.4 });
    const postXs = [];
    for (let x = S0 + 0.5; x <= S1 - 0.4; x += SL / 10) postXs.push(x);
    const red = box(SL, 0.12, 4.9, std("#ffffff", { map: roofTex("#b3262b", SL, { band: "#e2b324", every: 7 }), roughness: 0.5, metalness: 0.25 }), SX, y + 3.05, 131.65);
    red.rotation.x = -0.05; // falling toward the courts
    for (const x of postXs) for (const z of [129.7, 133.6]) box(0.18, 3.0, 0.18, post, x, y + 1.5 + (z < 131 ? -0.1 : 0.1), z, { edges: false });
    const blue = box(SL, 0.14, 7.4, std("#ffffff", { map: roofTex("#bcd4e3", SL), roughness: 0.45, metalness: 0.3 }), SX, y + 3.55, 137.8);
    blue.rotation.x = 0.06; // falling toward the road
    for (const x of postXs) for (const z of [134.7, 140.9]) box(0.22, 3.4, 0.22, post, x, y + 1.7 + (z > 138 ? -0.2 : 0.2), z, { edges: false });
    area(S0, 129.2, S1, 141.6, std("#77726a", { roughness: 1 }), y + 0.02); // the sheds' floor
    {
      // a motorcycle, forward +x: the painted parts take each one's colour, the rest is black
      const paintG = mergeGeometries([
        new THREE.BoxGeometry(0.95, 0.32, 0.26).translate(0.05, 0.62, 0),
        new THREE.BoxGeometry(0.2, 0.32, 0.26).translate(0.62, 0.9, 0),
        new THREE.BoxGeometry(0.5, 0.06, 0.16).translate(-0.68, 0.66, 0),
      ]);
      const darkG = mergeGeometries([
        new THREE.CylinderGeometry(0.3, 0.3, 0.1, 14).rotateX(Math.PI / 2).translate(0.66, 0.3, 0),
        new THREE.CylinderGeometry(0.3, 0.3, 0.11, 14).rotateX(Math.PI / 2).translate(-0.66, 0.3, 0),
        new THREE.BoxGeometry(0.62, 0.1, 0.27).translate(-0.28, 0.84, 0),
        new THREE.BoxGeometry(0.06, 0.06, 0.7).translate(0.56, 1.07, 0),
        new THREE.BoxGeometry(0.05, 0.55, 0.07).translate(0.62, 0.6, 0),
        new THREE.BoxGeometry(0.42, 0.26, 0.22).translate(0.0, 0.36, 0),
      ]);
      const PAINTS = ["#141414", "#141414", "#141414", "#1a2f6b", "#8c1414", "#5d6063", "#c9c9c9", "#20232a", "#7a1d24", "#2d4f7c", "#e9e7e2"];
      const spots = [];
      const kr = mulberry32(1906);
      const row = (z, yaw) => {
        for (let x = S0 + 0.6; x < S1 - 0.5; x += 0.8 + kr() * 0.12) {
          if (kr() < 0.16 || postXs.some((p) => Math.abs(p - x) < 0.45)) continue;
          spots.push({ x: x + (kr() - 0.5) * 0.1, z: z + (kr() - 0.5) * 0.35, yaw: yaw + (kr() - 0.5) * 0.24, lean: 0.07 + kr() * 0.07, c: PAINTS[Math.floor(kr() * PAINTS.length)] });
        }
      };
      row(131.65, Math.PI / 2);
      row(135.7, Math.PI / 2);
      row(139.9, -Math.PI / 2);
      const paintI = new THREE.InstancedMesh(paintG, new THREE.MeshPhysicalMaterial({ color: col("#ffffff"), roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.1 }), spots.length);
      const darkI = new THREE.InstancedMesh(darkG, std("#161616", { roughness: 0.7 }), spots.length);
      const ob = new THREE.Object3D();
      spots.forEach((s, i) => {
        ob.position.set(s.x, y + 0.02, s.z);
        ob.rotation.set(0, s.yaw, 0);
        ob.rotateX(s.lean); // on its side stand
        ob.updateMatrix();
        paintI.setMatrixAt(i, ob.matrix);
        darkI.setMatrixAt(i, ob.matrix);
        paintI.setColorAt(i, col(s.c));
      });
      paintI.instanceMatrix.needsUpdate = darkI.instanceMatrix.needsUpdate = true;
      paintI.instanceColor.needsUpdate = true;
      paintI.castShadow = paintI.receiveShadow = darkI.castShadow = darkI.receiveShadow = true;
      scene.add(paintI, darkI);
    }
    // the road along the front, in from the main gate, with its kerb; the road by the long wing joins it
    area(LL.x1, 132, -24, GATE.z0, paveOf(4.6, 10), y + 0.006);
    area(GATE.x, GATE.z0, 40, GATE.z1, paveOf(92, GATE.z1 - GATE.z0), y + 0.007);
    kerbX(GATE.x + 7, 40, GATE.z1 + 0.5, y);
    // a small car park between the end of the long wing and the gate road, a few cars in it
    area(-46.5, 128.4, LL.x1, GATE.z0, paveOf(17.9, 13.6), y + 0.005);
    const cr = mulberry32(2207);
    for (const [cx, colr] of [[-44.4, "#e9e9e6"], [-41.6, "#b9bcbe"], [-38.8, "#8a1d1d"], [-33.2, "#e9e9e6"], [-30.4, "#6b6e70"]]) {
      const g = new THREE.Group();
      const paint = new THREE.MeshPhysicalMaterial({ color: col(colr), roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 });
      const add = (geo, mat) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      };
      add(mergeGeometries([new THREE.BoxGeometry(4.1, 0.72, 1.74).translate(0, 0.62, 0), new THREE.BoxGeometry(2.2, 0.08, 1.5).translate(-0.25, 1.5, 0)]), paint);
      add(new THREE.BoxGeometry(2.25, 0.5, 1.56).translate(-0.2, 1.22, 0), new THREE.MeshPhysicalMaterial({ color: col("#151a1e"), roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02 }));
      add(mergeGeometries([1.3, -1.3].flatMap((wx) => [-0.78, 0.78].map((wz) => new THREE.CylinderGeometry(0.31, 0.31, 0.22, 14).rotateX(Math.PI / 2).translate(wx, 0.31, wz)))), std("#141414", { roughness: 0.9 }));
      g.position.set(cx + (cr() - 0.5) * 0.3, y, 132.4 + (cr() - 0.5) * 0.5);
      g.rotation.y = Math.PI / 2 + (cr() - 0.5) * 0.08; // nose in, toward the wing
      scene.add(g);
    }
  }

  // sheds and the blue store behind the long wing, as the drone film shows them
  box(18, 6.5, 11, std(C.blueShed, { roughness: 0.6 }), -66, LOW + 3.25, -54);
  box(12, 3.8, 9, std("#cfc8b8"), -60, LOW + 1.9, 18);
  box(12.6, 0.2, 9.6, std(C.roofGrey, { roughness: 0.6, metalness: 0.3 }), -60, LOW + 3.9, 18, { edges: false });
  box(15, 3.4, 8, std("#d8d2c4"), -63, LOW + 1.7, 40);
  box(15.6, 0.2, 8.6, std(C.roofGrey, { roughness: 0.6, metalness: 0.3 }), -63, LOW + 3.5, 40, { edges: false });

  // the fountain in front of the porch (a round blue basin with a jet in MREM's drone film), the flag beside it
  {
    // a raised round pool faced with pale blue tiles under a white coping, blue water, a single jet
    const FZ0 = 23, R = 4.0, TOP = 0.78;
    const tiles = (rx, ry) =>
      canvasTex(
        512,
        256,
        (g, w, h) => {
          const r = mulberry32(31);
          const n = 8, m = 4; // 15 cm tiles: the image is 1.2 m by 0.6 m
          for (let j = 0; j < m; j++)
            for (let i = 0; i < n; i++) {
              const v = 0.94 + r() * 0.1;
              g.fillStyle = `rgb(${(132 * v) | 0},${(203 * v) | 0},${(226 * v) | 0})`;
              g.fillRect((i * w) / n, (j * h) / m, w / n, h / m);
            }
          g.strokeStyle = "rgba(236,244,246,0.85)";
          g.lineWidth = 3;
          for (let i = 0; i <= n; i++) {
            g.beginPath();
            g.moveTo((i * w) / n, 0);
            g.lineTo((i * w) / n, h);
            g.stroke();
          }
          for (let j = 0; j <= m; j++) {
            g.beginPath();
            g.moveTo(0, (j * h) / m);
            g.lineTo(w, (j * h) / m);
            g.stroke();
          }
          // water marks: a darker line where the water stands, streaks below the coping
          for (let k = 0; k < 40; k++) {
            g.fillStyle = `rgba(70,90,90,${0.03 + r() * 0.05})`;
            g.fillRect(r() * w, 0, 2 + r() * 6, h * (0.3 + r() * 0.7));
          }
        },
        { repeat: [rx, ry] },
      );
    const tileMat = (rx, ry) => std("#ffffff", { map: tiles(rx, ry), roughness: 0.25 });
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, TOP, 128, 1, true), tileMat((2 * Math.PI * R) / 1.2, TOP / 0.6));
    outer.position.set(0, TOP / 2, FZ0);
    outer.castShadow = outer.receiveShadow = true;
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.26, R - 0.26, TOP - 0.1, 128, 1, true), new THREE.MeshStandardMaterial({ color: col("#ffffff"), map: tiles(19, 1.2), roughness: 0.25, side: THREE.BackSide }));
    inner.position.set(0, 0.1 + (TOP - 0.1) / 2, FZ0);
    inner.receiveShadow = true;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 0.26, 96), tileMat(6, 6));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.1, FZ0);
    floor.receiveShadow = true;
    const coping = new THREE.Mesh(
      new THREE.LatheGeometry([[R - 0.3, TOP - 0.06], [R - 0.3, TOP + 0.06], [R + 0.1, TOP + 0.06], [R + 0.1, TOP - 0.06]].map(([r, y]) => new THREE.Vector2(r, y)), 128),
      std("#ecebe6", { roughness: 0.6 }),
    );
    coping.position.set(0, 0, FZ0);
    coping.castShadow = coping.receiveShadow = true;
    // the water: a fine ring mesh with ripples running out from the jet, so the sky's reflection shivers
    const wg = new THREE.RingGeometry(0.02, R - 0.27, 160, 48);
    {
      const p = wg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y);
        const h = 0.012 * Math.sin(d * 9) * Math.exp(-d * 0.45) + 0.006 * (fbm3(x * 1.6, y * 1.6, 0.5, 9, 3) - 0.5);
        p.setZ(i, h);
      }
      wg.computeVertexNormals();
    }
    const water = new THREE.Mesh(wg, new THREE.MeshPhysicalMaterial({ color: col("#2f93b8"), roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, TOP - 0.18, FZ0);
    water.receiveShadow = true;
    // the jet: a frothy white column with a crown of falling water, and foam where it lands
    const froth = new THREE.MeshStandardMaterial({ color: col("#f4f8f8"), roughness: 0.45, transparent: true, opacity: 0.82 });
    const jetProf = [[0.0, 0], [0.09, 0], [0.07, 0.4], [0.06, 1.1], [0.09, 1.55], [0.16, 1.72], [0.12, 1.86], [0.0, 1.9]].map(([r, y]) => new THREE.Vector2(r, y));
    const jg = new THREE.LatheGeometry(jetProf, 24);
    {
      const p = jg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = 1 + 0.35 * (fbm3(x * 9 + y * 3, z * 9 - y * 5, 0.5, 10, 3) - 0.5);
        p.setX(i, x * k);
        p.setZ(i, z * k);
      }
      jg.computeVertexNormals();
    }
    const jet = new THREE.Mesh(jg, froth);
    jet.position.set(0, TOP - 0.2, FZ0);
    jet.scale.set(1.7, 1.35, 1.7);
    jet.castShadow = true;
    const foam = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 10, 40), froth);
    foam.rotation.x = Math.PI / 2;
    foam.position.set(0, TOP - 0.17, FZ0);
    foam.scale.set(1.5, 1.5, 0.7);
    scene.add(outer, inner, floor, coping, water, jet, foam);
    const FX = -6.2, FZ = 22.5;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 14, 12), M.pole);
    pole.position.set(FX, 7.25, FZ);
    pole.castShadow = true;
    scene.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), std("#c9a13b", { roughness: 0.3, metalness: 0.8 }));
    finial.position.set(FX, 14.37, FZ);
    scene.add(finial);
    // flying to the left in a light breeze; the hoist is at the pole
    const fg = new THREE.PlaneGeometry(3, 2, 24, 6);
    const pos = fg.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const d = 1.5 - pos.getX(i); // distance from the hoist
      pos.setZ(i, Math.sin(d * 2.1) * 0.13 * (d / 3));
      pos.setY(i, pos.getY(i) - d * 0.05);
    }
    fg.computeVertexNormals();
    const flag = new THREE.Mesh(
      fg,
      new THREE.MeshStandardMaterial({
        side: THREE.DoubleSide,
        roughness: 0.8,
        map: canvasTex(300, 200, (g, w, h) => {
          g.fillStyle = C.saffron;
          g.fillRect(0, 0, w, h / 3);
          g.fillStyle = "#ffffff";
          g.fillRect(0, h / 3, w, h / 3);
          g.fillStyle = C.indiaGreen;
          g.fillRect(0, (2 * h) / 3, w, h / 3);
          g.strokeStyle = C.chakra;
          g.lineWidth = 3;
          g.beginPath();
          g.arc(w / 2, h / 2, h / 6 - 3, 0, Math.PI * 2);
          g.stroke();
          g.lineWidth = 1;
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * Math.PI * 2;
            g.beginPath();
            g.moveTo(w / 2, h / 2);
            g.lineTo(w / 2 + Math.cos(a) * (h / 6 - 3), h / 2 + Math.sin(a) * (h / 6 - 3));
            g.stroke();
          }
        }),
      }),
    );
    flag.position.set(FX - 1.57, 13, FZ);
    flag.castShadow = true;
    scene.add(flag);
  }

  // ---- palms (flora.mjs): every ringed trunk in one mesh, crowns leaf by leaf, instanced by variant ----
  const plantMat = plantMaterial(THREE);
  const palms = []; // { at, h, lean, rot, r, size, kind, seed, top }
  const palm = (x, z, h, lean = 0, y0 = 0, size = 1) =>
    palms.push({ at: new THREE.Vector3(x, y0, z), h, lean: lean * 1.4, rot: rand() * Math.PI * 2, r: lerp(0.17, 0.22, rand()) * size, size, shaft: lerp(1.0, 1.4, rand()), kind: "fox", seed: palms.length + 1 });
  for (const s of [-1, 1]) {
    for (const x of [8.2, 12.3, 16.8, 21.2, 25.9, 30.4, 35.2, 39.6, 43.6]) {
      if (s < 0 && x > 26) continue; // the left half of the block is shorter: the long wing joins there
      palm(s * x + (rand() - 0.5) * 0.8, 7.6 + (rand() - 0.5) * 1.2, lerp(8.6, 12, rand()), (rand() - 0.5) * 0.6);
    }
    palm(s * 6.2, 13.5, 6.8, s * 0.2);
    palm(s * 6.8, 29.5, 5.2, -s * 0.15);
  }
  // along the long wing, on the strip beside its road
  for (let z = 12; z < 37; z += 4.1) palm(-23 + (rand() - 0.5) * 0.5, z, lerp(7.5, 10.5, rand()), (rand() - 0.5) * 0.5);
  for (let z = 44; z < LL.z1 - 2; z += 4.6) palm(LL.x1 + 1.6, z, lerp(8, 11, rand()), (rand() - 0.5) * 0.5, LOW);
  // the belt of palms down the right side of the compound
  for (let z = 12; z < 130; z += 3.4) {
    palm(34 + (rand() - 0.5) * 1.6, z + (rand() - 0.5) * 1.2, lerp(7, 11.5, rand()), (rand() - 0.5) * 0.8, LOW);
    if (rand() < 0.55) palm(37.5 + (rand() - 0.5) * 1.4, z + 1.7, lerp(6, 10, rand()), (rand() - 0.5) * 0.8, LOW, 0.9);
  }
  {
    const trunks = new THREE.Mesh(trunksGeo(palms), new THREE.MeshStandardMaterial({ color: col("#ffffff"), vertexColors: true, map: trunkTex(), roughness: 0.88 }));
    trunks.castShadow = trunks.receiveShadow = true;
    scene.add(trunks);
    const VAR = 4;
    const crowns = Array.from({ length: VAR }, (_, v) => palmCrown("fox", 300 + v));
    const lists = crowns.map(() => []);
    const pr = mulberry32(6060);
    for (const p of palms) lists[Math.floor(pr() * VAR)].push(p);
    const ob = new THREE.Object3D();
    lists.forEach((list, v) => {
      if (!list.length) return;
      const m = new THREE.InstancedMesh(crowns[v], plantMat, list.length);
      list.forEach((p, i) => {
        ob.position.copy(p.top);
        ob.rotation.set((pr() - 0.5) * 0.1, pr() * Math.PI * 2, (pr() - 0.5) * 0.1);
        ob.scale.setScalar(p.size * lerp(0.88, 1.08, pr()));
        ob.updateMatrix();
        m.setMatrixAt(i, ob.matrix);
        m.setColorAt(i, new THREE.Color(lerp(0.88, 1.08, pr()), lerp(0.92, 1.06, pr()), lerp(0.85, 1.05, pr())));
      });
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    });
  }

  // ---- trees and bushes (nature.mjs): crowns of leafy clumps, instanced by kind, detail and species ----
  // Placed as MREM's drone film shows them: a hedge of round bushes down the left of the parade ground,
  // broad trees among the palms on the right, a dark belt along the back wall, trees in clumps on the
  // rough ground, rows along the field edges and among the houses.
  const trees = []; // { x, z, y, r, kind, sp }
  const hedge = []; // the round bushes, built leaf by leaf (flora.mjs)
  {
    const tr = mulberry32(4242);
    const T = (x, z, r, kind, sp, y = LOW) => trees.push({ x, z, y, r, kind, sp });
    // the hedge of round bushes between the road and the parade ground and courts
    for (let z = 42; z < 130; z += 2.9) T(-23 + (tr() - 0.5) * 0.5, z + (tr() - 0.5) * 0.6, lerp(1.5, 1.95, tr()), "bush", "bush");
    // broad trees among the palms down the right
    for (let z = 14; z < 132; z += 6.2) T(36.5 + (tr() - 0.5) * 3, z + (tr() - 0.5) * 3, lerp(2.4, 3.6, tr()), tr() < 0.6 ? "round" : "umbrella", tr() < 0.5 ? "plumeria" : "neem");
    // by the block and behind it: a belt of false ashoka along the back wall, neem and mango behind
    for (const [x, z] of [[48, 16], [49.5, -9], [-49, -8], [-50, 6], [-48.5, 28], [-49.5, 50], [-49, 74], [-48.5, 92]]) T(x, z, lerp(2.6, 3.6, tr()), "round", tr() < 0.5 ? "neem" : "mango");
    for (let x = -46; x < 50; x += 2.6) T(x + (tr() - 0.5) * 0.6, -21 + (tr() - 0.5) * 0.6, lerp(1.3, 1.7, tr()), "column", "ashoka");
    for (let x = -40; x < 50; x += 6.5) T(x + (tr() - 0.5) * 3, -28 - tr() * 8, lerp(2.6, 3.8, tr()), tr() < 0.7 ? "round" : "umbrella", tr() < 0.5 ? "mango" : "rain");
    // trees and scrub on the rough ground round the campus, clear of the buildings and the compound
    const busy = (x, z) =>
      (x > -56 && x < 48 && z > -24 && z < 153) || // the buildings, the compound, the front road and the gate
      (x > 38 && x < 127 && z > -19 && z < 134) || // the bus ground, its building and the road behind it
      (x < -50 && z > 138 && z < 152); // the earth road out of the gate
    for (let k = 0; k < 70; k++) {
      const cx = lerp(CAMPUS.x0 + 4, CAMPUS.x1 - 4, tr()), cz = lerp(CAMPUS.z0 + 4, CAMPUS.z1 - 4, tr());
      const n = tr() < 0.25 ? 1 : 3 + Math.floor(tr() * 8);
      const sp = ["neem", "mango", "rain", "gulmohar"][Math.floor(tr() * 4)];
      for (let j = 0; j < n; j++) {
        const x = cx + (tr() - 0.5) * (n > 1 ? 22 : 0), z = cz + (tr() - 0.5) * (n > 1 ? 22 : 0);
        if (!busy(x, z)) T(x, z, lerp(2.2, 4.6, tr()), tr() < 0.75 ? "round" : "umbrella", sp);
      }
    }
    for (let k = 0; k < 420; k++) {
      const x = lerp(CAMPUS.x0, CAMPUS.x1, tr()), z = lerp(CAMPUS.z0, CAMPUS.z1, tr());
      if (!busy(x, z)) T(x, z, lerp(0.7, 1.6, tr()), "bush", "scrub");
    }
    // the trees, rows and bushes from the plan of the land
    for (const [x, z, r, kind, sp] of land.trees) if (!(x < -50 && z > 137 && z < 153)) T(x, z, r, kind, sp);
  }
  {
    const VARIANTS = 4;
    const KINDS = ["round", "umbrella", "column", "bush"];
    const crownMat = new THREE.MeshStandardMaterial({ color: col("#ffffff"), vertexColors: true, roughness: 0.92 });
    const groups = new Map(); // `${kind}/${lod}/${variant}` -> { geo, list }
    const trunkLists = { round: [], umbrella: [] };
    const tr = mulberry32(5151);
    for (const t of trees) {
      if (t.sp === "bush") {
        hedge.push(t);
        continue;
      }
      const lod = Math.hypot(t.x, t.z - 55) < 260 ? 0 : 1;
      const v = Math.floor(tr() * VARIANTS);
      const key = `${t.kind}/${lod}/${v}`;
      if (!groups.has(key)) groups.set(key, { kind: t.kind, lod, v, list: [] });
      // crown centre above the ground, by kind: a dome on a short trunk, a spread on a tall one,
      // a column down to the ground, a bush sitting on it
      const h =
        t.kind === "round" ? t.r * lerp(1.2, 1.55, tr()) :
        t.kind === "umbrella" ? t.r * lerp(0.75, 1.0, tr()) + 2.2 :
        t.kind === "column" ? t.r * 2.6 + 0.4 : t.r * 0.62;
      const shades = SPECIES[t.sp];
      const c = col(shades[Math.floor(tr() * shades.length)]).multiplyScalar(lerp(0.9, 1.1, tr()));
      groups.get(key).list.push({ ...t, h, c, rot: tr() * Math.PI * 2, sy: lerp(0.88, 1.08, tr()) });
      if (trunkLists[t.kind]) trunkLists[t.kind].push({ ...t, h });
    }
    const ob = new THREE.Object3D();
    for (const g of groups.values()) {
      // near the campus every crown is built leaf by leaf (flora.mjs); far off, the lighter clumped crowns
      const leafy = g.lod === 0;
      const seedK = 100 + KINDS.indexOf(g.kind) * 10 + g.v;
      const geo = !leafy ? crownGeo(g.kind, seedK, g.lod) : g.kind === "bush" ? shrubGeo(seedK, { n: 9000, leaf: [0.09, 0.05], squash: 0.75, lumps: 0.22, cols: ["#3d6a2b", "#45722f", "#365f27"], youngShare: 0.08 }) : leafyCrownGeo(g.kind, seedK);
      const m = new THREE.InstancedMesh(geo, leafy ? plantMat : crownMat, g.list.length);
      m.castShadow = m.receiveShadow = true;
      g.list.forEach((t, i) => {
        ob.position.set(t.x, t.y + t.h, t.z);
        ob.rotation.set(0, t.rot, 0);
        ob.scale.set(t.r, t.r * t.sy, t.r);
        ob.updateMatrix();
        m.setMatrixAt(i, ob.matrix);
        m.setColorAt(i, leafy ? new THREE.Color((t.c.r / CROWN_BASE.r) ** 0.75, (t.c.g / CROWN_BASE.g) ** 0.75, (t.c.b / CROWN_BASE.b) ** 0.75) : t.c);
      });
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      scene.add(m);
    }
    for (const kind of ["round", "umbrella"]) {
      const list = trunkLists[kind];
      if (!list.length) continue;
      const m = new THREE.InstancedMesh(trunkGeo(kind, 7), M.trunk, list.length);
      m.castShadow = m.receiveShadow = true;
      list.forEach((t, i) => {
        ob.position.set(t.x, t.y, t.z);
        ob.rotation.set(0, tr() * Math.PI * 2, 0);
        ob.scale.set(t.r * 1.6, t.h, t.r * 1.6);
        ob.updateMatrix();
        m.setMatrixAt(i, ob.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
      scene.add(m);
    }
  }

  // ---- the hedge and the beds in front of the porch (flora.mjs), as MREM's drone film and Green Campus video show them ----
  // clipped ficus on white-painted stems, round shrubs, a golden duranta, flowering shrubs, clumps of
  // areca palm and red ti plants in round beds edged in white, a Norfolk pine by the porch
  {
    const ob = new THREE.Object3D();
    const pr = mulberry32(7070);
    const inst = (geo, list) => {
      if (!list.length) return;
      const m = new THREE.InstancedMesh(geo, plantMat, list.length);
      list.forEach((p, i) => {
        ob.position.set(p.x, p.y, p.z);
        ob.rotation.set(0, p.rot ?? pr() * Math.PI * 2, 0);
        ob.scale.set(p.s, p.s * (p.sy ?? 1), p.s);
        ob.updateMatrix();
        m.setMatrixAt(i, ob.matrix);
        m.setColorAt(i, p.c ?? new THREE.Color(lerp(0.9, 1.08, pr()), lerp(0.93, 1.06, pr()), lerp(0.9, 1.05, pr())));
      });
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor.needsUpdate = true;
      m.castShadow = m.receiveShadow = true;
      scene.add(m);
    };
    const by = (n, list) => {
      const out = Array.from({ length: n }, () => []);
      list.forEach((p) => out[Math.floor(pr() * n)].push(p));
      return out;
    };
    // the round bushes of the hedge by the parade ground and the scrub-free planting
    const ROUND = [0, 1, 2].map((v) => shrubGeo(21 + v, { n: 26000, leaf: [0.055, 0.032], squash: 0.8, lumps: 0.15, flat: 0.55 }));
    by(3, hedge.map((t) => ({ x: t.x, y: t.y + t.r * 0.42, z: t.z, s: t.r, sy: lerp(0.9, 1.05, pr()) }))).forEach((l, v) => inst(ROUND[v], l));

    const G = 0.25; // the lawns' surface
    const FICUS = [0, 1].map((v) => shrubGeo(11 + v, { n: 15000, leaf: [0.075, 0.042], squash: 0.95, lumps: 0.08, cols: ["#2d5b20", "#386a25", "#2a521d"], young: "#a4c040", youngShare: 0.45, flat: 1 }));
    const GOLD = shrubGeo(41, { n: 16000, leaf: [0.08, 0.045], squash: 0.75, lumps: 0.14, cols: ["#8f9f2c", "#a6ac34", "#7d902a"], young: "#d1c548", youngShare: 0.5, flat: 0.5 });
    const BLOOM = shrubGeo(31, { n: 14000, leaf: [0.08, 0.045], squash: 0.8, lumps: 0.12, cols: ["#2f5a22", "#3a6a28"], flowers: ["#d4304f", 0.16], flat: 0.5 });
    const ARECA = [0, 1, 2].map((v) => arecaGeo(51 + v));
    const TI = [0, 1].map((v) => tiGeo(61 + v));
    const stems = [], balls = [], gold = [], bloom = [], areca = [], ti = [];
    const topiary = (x, z, h = 1.5, r = 0.72) => {
      stems.push({ at: new THREE.Vector3(x, G, z), h, r: 0.06, seed: stems.length + 3 });
      balls.push({ x, y: G + h + r * 0.45, z, s: r });
    };
    // round beds edged in white, with areca and red ti
    const bedMat = std("#4a3829", { roughness: 1 });
    const edgeMat = std("#e9e6dd", { roughness: 0.7 });
    const bed = (x, z, r, nAreca) => {
      const soil = new THREE.Mesh(new THREE.CircleGeometry(r, 48), bedMat);
      soil.rotation.x = -Math.PI / 2;
      soil.position.set(x, G + 0.02, z);
      soil.receiveShadow = true;
      scene.add(soil);
      const kerbRing = new THREE.Mesh(new THREE.TorusGeometry(r, 0.11, 8, 64), edgeMat);
      kerbRing.rotation.x = Math.PI / 2;
      kerbRing.position.set(x, G + 0.06, z);
      kerbRing.scale.z = 1.6;
      kerbRing.castShadow = kerbRing.receiveShadow = true;
      scene.add(kerbRing);
      for (let k = 0; k < nAreca; k++) {
        const a = (k / nAreca) * Math.PI * 2 + pr();
        const d = nAreca > 1 ? r * 0.38 : 0;
        areca.push({ x: x + Math.cos(a) * d, y: G, z: z + Math.sin(a) * d, s: lerp(0.95, 1.2, pr()) });
      }
      const nTi = Math.round(r * 3.4);
      for (let k = 0; k < nTi; k++) {
        const a = (k / nTi) * Math.PI * 2 + pr() * 0.3;
        ti.push({ x: x + Math.cos(a) * (r - 0.45), y: G, z: z + Math.sin(a) * (r - 0.45), s: lerp(0.85, 1.15, pr()) });
      }
    };
    bed(-13, 22.5, 2.6, 3);
    bed(12.5, 24, 2.2, 2);
    bed(-16.5, 33.5, 1.5, 1);
    // clipped ficus along the lawns' edges
    for (const x of [-8, -12.5, -17, -21]) topiary(x, 11.2, lerp(1.35, 1.6, pr()), lerp(0.65, 0.78, pr()));
    for (const x of [7.5, 11.5, 15.5]) topiary(x, 11.2, lerp(1.35, 1.6, pr()), lerp(0.65, 0.78, pr()));
    for (const x of [7.5, 13.5, 19.5, 25.5, 31]) topiary(x, 36.6, lerp(1.25, 1.5, pr()), lerp(0.6, 0.72, pr()));
    for (const x of [-8, -14, -20]) topiary(x, 36.6, lerp(1.25, 1.5, pr()), lerp(0.6, 0.72, pr()));
    // a golden duranta hedge along the path, flowering shrubs by the beds
    for (const s of [-1, 1]) for (let z = 10.6; z < 37; z += 1.15) if (Math.abs(z - 23) > 5.2) gold.push({ x: s * 4.75, y: G + 0.2, z, s: lerp(0.5, 0.62, pr()), sy: 0.9 });
    for (const [x, z, r] of [[-9.5, 29.5, 0.8], [-18.5, 16.5, 0.9], [-9, 16, 0.75], [9, 30.5, 0.85], [15.5, 31, 0.75], [8.5, 17, 0.8], [30.5, 13, 0.9]]) bloom.push({ x, y: G + r * 0.38, z, s: r });
    const stemMesh = new THREE.Mesh(stemsGeo(stems), plantMat);
    stemMesh.castShadow = stemMesh.receiveShadow = true;
    scene.add(stemMesh);
    by(2, balls).forEach((l, v) => inst(FICUS[v], l));
    inst(GOLD, gold);
    inst(BLOOM, bloom);
    by(3, areca).forEach((l, v) => inst(ARECA[v], l));
    by(2, ti).forEach((l, v) => inst(TI[v], l));
    // the Norfolk pine by the porch
    inst(araucariaGeo(71, 13), [{ x: -10.2, y: G, z: 12.6, s: 1 }]);
  }

  // ---- the aircraft on the right lawn: a white high-wing light aircraft, its nose out toward the parade ground ----
  {
    const ac = new THREE.Group();
    const part = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      ac.add(m);
      return m;
    };
    /** A round rod between two points (struts and gear legs). */
    const rod = (a, b, r, mat) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
      const m = part(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 8), mat, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
      return m;
    };
    // fuselage: a lathe turned onto the x axis, nose at -x
    const prof = [
      [0.0, -4.2], [0.24, -4.12], [0.44, -3.82], [0.57, -3.25], [0.62, -2.4], [0.62, -1.3],
      [0.55, -0.3], [0.42, 0.9], [0.28, 2.3], [0.17, 3.4], [0.1, 3.95], [0.0, 4.02],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    // its skin: u runs around the body (0 and 0.5 are the two sides, 0.75 the top), v runs nose to tail
    const skin = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = C.plane;
      g.fillRect(0, 0, w, h);
      const band = (u0, u1, v0, v1, c) => {
        g.fillStyle = c;
        g.fillRect(u0 * w, (1 - v1) * h, (u1 - u0) * w, (v1 - v0) * h);
      };
      for (const [u0, u1] of [[0.02, 0.055], [0.445, 0.48]]) band(u0, u1, 0.12, 0.92, C.planeStripe); // the cheat line
      for (const [u0, u1] of [[0.9, 0.965], [0.535, 0.6]]) band(u0, u1, 0.29, 0.44, "#1d2a33"); // cabin windows
      band(0.56, 0.94, 0.02, 0.24, C.planeStripe); // the red top of the cowling
    });
    const body = part(new THREE.LatheGeometry(prof, 40), std("#ffffff", { map: skin, roughness: 0.35 }), 0, 0, 0);
    body.rotation.z = -Math.PI / 2;
    // the wing sits on the cabin roof; struts brace it from the lower fuselage
    part(new THREE.BoxGeometry(1.45, 0.13, 10.6), M.plane, -2.0, 0.7, 0);
    for (const s of [-1, 1]) {
      part(new THREE.BoxGeometry(1.2, 0.03, 0.9), M.planeStripe, -2.05, 0.78, s * 4.85); // red wing tips
      rod([-2.0, -0.28, s * 0.52], [-2.0, 0.64, s * 2.9], 0.035, M.plane);
    }
    // tail: tailplane and a red fin
    part(new THREE.BoxGeometry(0.95, 0.06, 3.4), M.plane, 3.55, 0.12, 0);
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.9, 0);
    finShape.lineTo(0.45, 0);
    finShape.lineTo(0.3, 1.45);
    finShape.lineTo(-0.15, 1.45);
    finShape.lineTo(-0.9, 0);
    const fin = part(new THREE.ExtrudeGeometry(finShape, { depth: 0.07, bevelEnabled: false }), M.planeStripe, 3.55, 0.12, -0.035);
    void fin;
    // propeller: spinner and two blades
    part(new THREE.ConeGeometry(0.2, 0.42, 20).rotateZ(Math.PI / 2), std("#d8d6d0", { roughness: 0.3, metalness: 0.5 }), -4.32, 0, 0);
    const blades = part(new THREE.BoxGeometry(0.05, 1.85, 0.13), std("#232323", { roughness: 0.5 }), -4.24, 0, 0);
    blades.rotation.x = 0.5;
    // gear: two mains on spring legs and a nose wheel
    const tyre = std("#1d1d1d", { roughness: 0.8 });
    const wheel = (x, z) => part(new THREE.CylinderGeometry(0.27, 0.27, 0.17, 20).rotateX(Math.PI / 2), tyre, x, -1.32, z);
    for (const s of [-1, 1]) {
      rod([-1.5, -0.42, s * 0.32], [-1.5, -1.3, s * 1.08], 0.045, M.plane);
      wheel(-1.5, s * 1.12);
    }
    rod([-3.55, -0.38, 0], [-3.55, -1.3, 0], 0.045, M.plane);
    wheel(-3.55, 0);
    // on the lawn (top at 0.25): wheel centres at 0.52
    ac.position.set(24, 1.84, 22.5);
    ac.rotation.y = Math.PI / 2 + 0.12; // the nose (local -x) toward +z, away from the building
    scene.add(ac);
    ac.traverse((m) => m.isMesh && edgeHosts.push(m));
  }

  // ---- the night line drawing ----
  const edgeMat = new THREE.LineBasicMaterial({ color: col("#aeb6f5"), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
  const edges = new THREE.Group();
  for (const m of edgeHosts) {
    m.updateWorldMatrix(true, false);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 28), edgeMat);
    e.matrixAutoUpdate = false;
    e.matrix.copy(m.matrixWorld);
    edges.add(e);
    m.material.polygonOffset = true;
    m.material.polygonOffsetFactor = 1;
    m.material.polygonOffsetUnits = 1;
  }
  // the plan of the compound, drawn on the ground
  {
    const pts = [];
    for (const [x0, z0, x1, z1, y] of outlines)
      for (const [a, b] of [
        [[x0, z0], [x1, z0]],
        [[x1, z0], [x1, z1]],
        [[x1, z1], [x0, z1]],
        [[x0, z1], [x0, z0]],
      ])
        pts.push(a[0], y, a[1], b[0], y, b[1]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    edges.add(new THREE.LineSegments(g, edgeMat));
  }
  scene.add(edges);

  return { scene, M, edgeMat, litI, litOff, winSpots, glassI };
}

// ------------------------------------------------------------------ sky: deep above, lit at the horizon, haze below
function makeSky() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uZen: { value: new THREE.Color("#000") },
      uMid: { value: new THREE.Color("#000") },
      uHorizon: { value: new THREE.Color("#000") },
      uGlow: { value: new THREE.Color("#000") },
      uHaze: { value: new THREE.Color("#000") },
      uSunDir: { value: new THREE.Vector3(0, -1, 0) },
      uLine: { value: 0 },
      uWide: { value: 0 },
      uSunI: { value: 0 },
      uCloud: { value: 0 },
      uCloudLit: { value: new THREE.Color("#000") },
      uCloudShade: { value: new THREE.Color("#000") },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
        gl_Position.z = gl_Position.w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uZen; uniform vec3 uMid; uniform vec3 uHorizon; uniform vec3 uGlow; uniform vec3 uHaze;
      uniform vec3 uSunDir; uniform float uLine; uniform float uWide; uniform float uSunI;
      uniform float uCloud; uniform vec3 uCloudLit; uniform vec3 uCloudShade;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
        for (int i = 0; i < 6; i++) { s += a * noise(p); p = r * p * 2.03 + 0.17; a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        float hp = max(h, 0.0);
        vec2 flatD = normalize(d.xz + 1e-5);
        vec2 flatS = normalize(uSunDir.xz + 1e-5);
        float toward = pow(max(dot(flatD, flatS), 0.0), 2.0);
        vec3 c = uZen;
        c += uMid * exp(-hp * 5.0);
        c += uHorizon * exp(-hp * 20.0) * uWide * (0.5 + 0.5 * toward);
        // a deck of broken cloud, stretched into streaks, thinning toward the horizon; lit on the side
        // that faces the sun, so at dawn the undersides catch the colour before anything else does
        if (uCloud > 0.001 && h > 0.0) {
          vec2 cp = d.xz / (h + 0.07) * vec2(0.6, 1.35);
          vec2 off = vec2(3.1, 7.4);
          float n = fbm(cp * 0.85 + off);
          float n2 = fbm((cp + flatS * 0.16) * 0.85 + off);
          float cov = smoothstep(0.5, 0.74, n) * smoothstep(0.015, 0.14, h) * (1.0 - 0.5 * smoothstep(0.5, 0.95, h));
          float lit = clamp(0.3 + (n - n2) * 5.0 + toward * 0.45, 0.0, 1.0);
          vec3 cc = mix(uCloudShade, uCloudLit, lit);
          c = mix(c, cc, cov * uCloud);
        }
        float line = exp(-abs(h) * 220.0) * uLine * (0.4 + 0.6 * toward);
        // below the horizon the land is in haze; the horizon line glows across the join
        c = mix(c, uHaze, smoothstep(0.0, -0.02, h));
        c += uGlow * line;
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        c += uGlow * (pow(sd, 1600.0) * 40.0 + pow(sd, 60.0) * 0.6) * uSunI * smoothstep(-0.03, 0.01, h);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 64, 32), mat);
  m.frustumCulled = false;
  return m;
}

// ------------------------------------------------------------------ the film
const FS_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * The sky over the film, keyed by film time: night, the horizon igniting, sunrise, morning. haze is
 * the colour the fields fade into at a distance; cl is how much of the cloud shows, lit and shade its
 * two sides.
 */
const SKY = [
  { t: 0.0, zen: "#000000", mid: "#000000", hor: "#2e3092", haze: "#000000", cl: 0.0, lit: "#0a0c22", shade: "#000002" },
  { t: 0.1, zen: "#010208", mid: "#0a0c30", hor: "#4a58d8", haze: "#020309", cl: 0.45, lit: "#34358a", shade: "#05061a" },
  { t: 0.24, zen: "#040518", mid: "#1d1f62", hor: "#ee8714", haze: "#140c10", cl: 1.0, lit: "#ff7f45", shade: "#33264e" },
  { t: 0.42, zen: "#05102a", mid: "#1f5a86", hor: "#ffc27a", haze: "#3a3438", cl: 1.0, lit: "#ffc996", shade: "#6c6584" },
  { t: 0.7, zen: "#0a1f4a", mid: "#3d84bd", hor: "#fff1cf", haze: "#66778c", cl: 0.9, lit: "#fff3e2", shade: "#a6b4ca" },
  { t: 1.0, zen: "#0d2556", mid: "#5a94c8", hor: "#fff6e0", haze: "#8296ad", cl: 0.85, lit: "#ffffff", shade: "#c0cddf" },
];
const skyKey = (t) => {
  let k = 0;
  while (k < SKY.length - 2 && t > SKY[k + 1].t) k++;
  return [SKY[k], SKY[k + 1]];
};
const skyAt = (t, key) => {
  const [a, b] = skyKey(t);
  return col(a[key]).lerp(col(b[key]), smooth(a.t, b.t, t));
};
const skyNum = (t, key) => {
  const [a, b] = skyKey(t);
  return lerp(a[key], b[key], smooth(a.t, b.t, t));
};

export function createFilm(canvas, { width, height, variant, end, cam }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.autoClear = false;

  const { scene, M, edgeMat, litI, litOff, winSpots } = buildCampus();
  const sky = makeSky();
  scene.add(sky);
  scene.fog = new THREE.Fog(0x000000, 230, 760);

  const camera = new THREE.PerspectiveCamera(variant === "port" ? 40 : 28, width / height, 1, 2400);

  const sun = new THREE.DirectionalLight(0xffffff, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, { left: -85, right: 85, top: 85, bottom: -85, near: 10, far: 600 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const skyLight = new THREE.DirectionalLight(0xffffff, 0);
  skyLight.castShadow = true;
  skyLight.shadow.mapSize.set(2048, 2048);
  Object.assign(skyLight.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 600 });
  skyLight.shadow.bias = -0.0006;
  skyLight.shadow.normalBias = 0.05;
  const target = new THREE.Object3D();
  target.position.set(0, 0, 8);
  scene.add(target, sun, skyLight);
  sun.target = target;
  skyLight.target = target;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x222018, 0);
  scene.add(hemi);

  // ---- render targets: one sample, the running sum, and a quarter-size pair for the glow ----
  const sampleRT = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, depthBuffer: true });
  const accumRT = new THREE.WebGLRenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });
  const bw = Math.round(width / 4), bh = Math.round(height / 4);
  const bloomA = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false });
  const bloomB = new THREE.WebGLRenderTarget(bw, bh, { type: THREE.HalfFloatType, depthBuffer: false });
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const pass = (material, target) => {
    quad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(quadScene, quadCam);
  };

  const addMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uW: { value: 1 } },
    vertexShader: FS_VERT,
    fragmentShader: `uniform sampler2D tSrc; uniform float uW; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(tSrc, vUv).rgb * uW, 1.0); }`,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    depthTest: false,
    depthWrite: false,
  });
  // the bright parts, at a quarter size (a 4x4 box filter from four bilinear taps)
  const brightMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: accumRT.texture }, uTexel: { value: new THREE.Vector2(1 / width, 1 / height) }, uTh: { value: 1.0 } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uTexel; uniform float uTh; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, -1.0)).rgb
               + texture2D(tSrc, vUv + uTexel * vec2(-1.0, 1.0)).rgb + texture2D(tSrc, vUv + uTexel * vec2(1.0, 1.0)).rgb;
        c *= 0.25;
        float l = max(max(c.r, c.g), c.b);
        gl_FragColor = vec4(c * smoothstep(uTh, uTh * 2.0, l), 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tSrc, vUv).rgb * 0.2270270270;
        c += (texture2D(tSrc, vUv + uDir * 1.3846153846).rgb + texture2D(tSrc, vUv - uDir * 1.3846153846).rgb) * 0.3162162162;
        c += (texture2D(tSrc, vUv + uDir * 3.2307692308).rgb + texture2D(tSrc, vUv - uDir * 3.2307692308).rgb) * 0.0702702703;
        gl_FragColor = vec4(c, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const outMat = new THREE.ShaderMaterial({
    uniforms: { tSrc: { value: accumRT.texture }, tBloom: { value: bloomA.texture }, uBloom: { value: 0.5 }, uVig: { value: 0.0 } },
    vertexShader: FS_VERT,
    fragmentShader: `
      uniform sampler2D tSrc; uniform sampler2D tBloom; uniform float uBloom; uniform float uVig; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tSrc, vUv).rgb + texture2D(tBloom, vUv).rgb * uBloom;
        vec2 d = vUv - 0.5;
        c *= 1.0 - smoothstep(0.32, 0.92, length(d * vec2(1.0, 1.1))) * uVig;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    toneMapped: true,
    depthTest: false,
    depthWrite: false,
  });

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = makeSky();
  envScene.add(envSky);

  const shot = makeShot(variant, { end, cam });
  const setTime = lightAt;

  const tmpM = new THREE.Matrix4();
  const tmpO = new THREE.Object3D();

  async function render(t, samples = 32, seedBase = 1) {
    const L = setTime(t);
    const S = shot(t);
    camera.position.copy(S.pos);
    camera.fov = S.fov;
    const look = S.look;
    // the shadows cover the whole campus from high up and close in on the entrance as the camera does
    const sc = V(4, 0, 62).lerp(V(0, 0, 16), smooth(0.15, 0.95, S.u));
    const half = lerp(165, 72, smooth(0.15, 0.95, S.u));
    target.position.copy(sc);
    for (const l of [sun, skyLight]) {
      Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
      l.shadow.camera.updateProjectionMatrix();
    }

    // the sky, and the same sky as the environment for reflections
    const hor = skyAt(t, "hor");
    const haze = skyAt(t, "haze");
    for (const s of [sky, envSky]) {
      const U = s.material.uniforms;
      U.uZen.value.copy(skyAt(t, "zen")).multiplyScalar(0.3);
      U.uMid.value.copy(skyAt(t, "mid")).multiplyScalar(0.6 * L.midI);
      U.uHorizon.value.copy(hor).multiplyScalar(1.25);
      U.uGlow.value.copy(hor).multiplyScalar(2.4);
      U.uHaze.value.copy(haze);
      U.uSunDir.value.copy(L.dir);
      U.uLine.value = L.line;
      U.uWide.value = L.wide;
      U.uSunI.value = smooth(-2, 2, L.e);
      U.uCloud.value = skyNum(t, "cl");
      U.uCloudLit.value.copy(skyAt(t, "lit"));
      U.uCloudShade.value.copy(skyAt(t, "shade"));
    }
    scene.fog.color.copy(haze);
    const env = pmrem.fromScene(envScene, 0.02);
    scene.environment = env.texture;
    scene.environmentIntensity = lerp(0.2, 0.75, 1 - L.night);

    // night: the line drawing, the lit windows, the lobby and the porch
    edgeMat.opacity = 0.85 * (1 - smooth(0.16, 0.4, t));
    M.lit.emissiveIntensity = 2.2 * (1 - smooth(0.25, 0.7, t));
    M.glow.color.set("#ffc77d").multiplyScalar(2.2 * (1 - smooth(0.25, 0.62, t)));
    scene.traverse((m) => {
      if (m.userData?.sign) m.material.emissiveIntensity = 0.3 * L.night;
    });
    winSpots.forEach((w, i) => {
      litI.getMatrixAt(i, tmpM);
      tmpM.decompose(tmpO.position, tmpO.quaternion, tmpO.scale);
      const off = litOff[i];
      const on = off > 0 && t < off;
      tmpO.scale.set(on ? w.w * 0.94 : 0.0001, on ? w.h * 0.92 : 0.0001, 1);
      tmpO.updateMatrix();
      litI.setMatrixAt(i, tmpO.matrix);
    });
    litI.instanceMatrix.needsUpdate = true;

    hemi.color.copy(L.skyCol);
    hemi.groundColor.copy(haze).lerp(col("#3b3324"), 1 - L.night);
    hemi.intensity = 0.1 + 0.15 * (1 - L.night);
    renderer.toneMappingExposure = lerp(1.35, 1.0, smooth(0.2, 0.6, t));

    // accumulate
    renderer.setRenderTarget(accumRT);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    const r = mulberry32(seedBase * 7919 + Math.round(t * 10000));
    const sunR = 1.4 * (Math.PI / 180); // the sun's disc, widened a little for softer shadows
    for (let i = 0; i < samples; i++) {
      camera.setViewOffset(width, height, r() - 0.5, r() - 0.5, width, height);
      camera.lookAt(look);
      camera.updateProjectionMatrix();
      const jd = L.dir.clone();
      const a = r() * Math.PI * 2, rad = Math.sqrt(r()) * sunR;
      const perp1 = new THREE.Vector3().crossVectors(jd, new THREE.Vector3(0, 1, 0)).normalize();
      const perp2 = new THREE.Vector3().crossVectors(jd, perp1).normalize();
      jd.addScaledVector(perp1, Math.cos(a) * rad).addScaledVector(perp2, Math.sin(a) * rad).normalize();
      sun.position.copy(target.position).addScaledVector(jd, 300);
      sun.color.copy(L.sunCol);
      sun.intensity = L.sunI;
      const u1 = r(), u2 = r();
      const st = Math.sqrt(u1), phi = 2 * Math.PI * u2;
      const sd = new THREE.Vector3(st * Math.cos(phi), Math.sqrt(1 - u1), st * Math.sin(phi));
      skyLight.position.copy(target.position).addScaledVector(sd, 300);
      skyLight.color.copy(L.skyCol);
      skyLight.intensity = L.skyI * 2.0;
      renderer.setRenderTarget(sampleRT);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      renderer.render(scene, camera);
      addMat.uniforms.tSrc.value = sampleRT.texture;
      addMat.uniforms.uW.value = 1 / samples;
      pass(addMat, accumRT);
    }
    camera.clearViewOffset();
    env.dispose();

    // glow: the bright parts, blurred wide
    pass(brightMat, bloomA);
    for (const [k, rr] of [[1, 1], [1, 2], [1, 3.5]]) {
      blurMat.uniforms.tSrc.value = bloomA.texture;
      blurMat.uniforms.uDir.value.set((rr * k) / bw, 0);
      pass(blurMat, bloomB);
      blurMat.uniforms.tSrc.value = bloomB.texture;
      blurMat.uniforms.uDir.value.set(0, (rr * k) / bh);
      pass(blurMat, bloomA);
    }
    outMat.uniforms.uBloom.value = lerp(0.55, 0.28, smooth(0.3, 0.7, t));
    outMat.uniforms.uVig.value = 0.5;
    renderer.setRenderTarget(null);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    quad.material = outMat;
    renderer.render(quadScene, quadCam);
    await new Promise((res) => requestAnimationFrame(res));
  }

  return { render, renderer };
}

// ---- the camera's path: from high over the whole campus down to the main entrance ----
// Each key is the point looked at, the bearing from the front axis (degrees, toward the right), the
// elevation above it, the distance and the vertical field of view. The distances fall by about a
// third from key to key, so the picture moves at an even pace although the camera covers far more
// ground at the start than at the end; the bearing swings steadily from the front right to the front.
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const KEYS = {
  land: [
    // the opening: high behind the campus, looking across it into the glow where the sun will rise,
    // the horizon and the dawn sky in the top of the frame; then the camera swings round the right
    // side and comes down to the front as the sun comes up behind it
    { pos: V(461, 140, -205), look: V(0, 60, 40), fov: 40 },
    { look: V(4, 1, 50), bearing: 74, elev: 17, dist: 280, fov: 37 },
    { look: V(2, 3, 34), bearing: 40, elev: 13, dist: 178, fov: 34 },
    { look: V(0, 6, 16), bearing: 24, elev: 8.5, dist: 115, fov: 31 },
    { pos: V(26, 7.5, 70), look: V(-1, 9.4, 0), fov: 28 },
  ],
  port: [
    { pos: V(470, 150, -230), look: V(0, 50, 40), fov: 62 },
    { look: V(4, 1, 50), bearing: 66, elev: 18, dist: 300, fov: 56 },
    { look: V(2, 3, 34), bearing: 32, elev: 14, dist: 195, fov: 50 },
    { look: V(0, 6, 16), bearing: 12, elev: 9, dist: 128, fov: 45 },
    { pos: V(10, 7, 76), look: V(0, 10.8, 0), fov: 40 },
  ],
};
/** The camera over the film for one variant, as a function of film time. */
export function makeShot(variant, { end = null, cam = null } = {}) {
  const keys = KEYS[variant === "port" ? "port" : "land"].map((k) => {
    if (k.pos) return k;
    const b = (k.bearing * Math.PI) / 180, e = (k.elev * Math.PI) / 180;
    return { ...k, pos: k.look.clone().add(V(Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e)).multiplyScalar(k.dist)) };
  });
  if (end) Object.assign(keys[keys.length - 1], { pos: V(end[0], end[1], end[2]), look: V(end[3], end[4], end[5]) });
  const posCurve = new THREE.CatmullRomCurve3(keys.map((k) => k.pos), false, "centripetal");
  const tgtCurve = new THREE.CatmullRomCurve3(keys.map((k) => k.look), false, "centripetal");
  const fovAt = (u) => {
    const f = u * (keys.length - 1);
    const i = Math.min(keys.length - 2, Math.floor(f));
    return lerp(keys[i].fov, keys[i + 1].fov, smooth(0, 1, f - i));
  };
  // gentle at both ends: the film settles on the campus at night and on the entrance in the morning
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
  /** The camera at film time t: position, the point looked at, the field of view, and how far along the path. */
  const shot = (t) => {
    if (cam) return { pos: V(cam[0], cam[1], cam[2]), look: V(cam[3], cam[4], cam[5]), fov: cam[6] ?? 40, u: 0.5 };
    const u = easeInOut(t);
    return { pos: posCurve.getPoint(u), look: tgtCurve.getPoint(u), fov: fovAt(u), u };
  };
  return shot;
}

/** Sun elevation in degrees over the film: below the horizon, rising, morning. */
export const sunElev = (t) => (t < 0.18 ? lerp(-9, -1.5, t / 0.18) : t < 0.42 ? lerp(-1.5, 8, (t - 0.18) / 0.24) : lerp(8, 22, smooth(0.42, 1, t)));
/** The sun's bearing from the building's front axis toward its left: raking at dawn, more frontal by morning. */
export const sunBearing = (t) => lerp(66, 40, smooth(0.15, 1, t)) * (Math.PI / 180);
export const sunColor = (e) =>
  e < 2 ? col("#ff6a12") : e < 8 ? col("#ff6a12").lerp(col("#ffb860"), (e - 2) / 6) : col("#ffb860").lerp(col("#ffe6c2"), smooth(8, 22, e));

/** The light at film time t: the sun's direction, colour and strength, the sky's, and the night's share. */
export function lightAt(t) {
  const e = sunElev(t);
  const er = (e * Math.PI) / 180;
  const b = sunBearing(t);
  const dir = new THREE.Vector3(-Math.sin(b) * Math.cos(er), Math.sin(er), Math.cos(b) * Math.cos(er)).normalize();
  const above = smooth(-1.5, 3.5, e);
  const sunI = above * lerp(2.6, 3.6, smooth(3, 30, e));
  const night = 1 - smooth(-6, 2, e);
  // the light from the sky: indigo night, a saffron dawn, then a cool morning sky
  const skyCol = col("#3a3fb0").lerp(col("#ffae6b"), smooth(-4, 5, e)).lerp(col("#c8d6f2"), smooth(8, 26, e));
  const skyI = lerp(0.2, 0.5, smooth(-6, 4, e)) + smooth(6, 26, e) * 0.55;
  // the horizon line ignites before sunrise, widens into a glow, then settles into the morning sky
  const line = smooth(0.03, 0.12, t) * (1 - smooth(0.45, 0.8, t) * 0.85);
  const wide = smooth(0.08, 0.3, t) * (1 - smooth(0.6, 1, t) * 0.45);
  const midI = smooth(0.08, 0.5, t);
  return { dir, e, sunI, sunCol: sunColor(e), skyCol, skyI, night, line, wide, midI };
}
