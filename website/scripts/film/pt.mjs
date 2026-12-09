/**
 * The First Light film, path traced on the GPU (three-gpu-pathtracer over WebGPU).
 *
 * The campus is the model in scene.mjs, lit the way a real morning lights it. The sky is computed
 * from scattering in the atmosphere (Rayleigh, Mie and ozone) and the sun is part of it: a small
 * bright disc in the sky map whose colour is what the air lets through at its height, so its shadows
 * have the soft edge a hazy sun gives and the light in the shadows, the warmth at sunrise and the
 * haze all come from one physical sky. Every bounce of light is traced: light off the white walls
 * into the courtyard, the dark under trees, the soft occlusion where a wall meets the ground.
 *
 * The tracer renders the campus against nothing; post.mjs adds the air, the sky with its clouds and
 * the lens, from a distance pass rasterised from the same camera.
 *
 * render(t) returns the finished frame as linear radiance (RGB floats), and the exposure for it.
 */
import * as THREE from "three/webgpu";
import { length, positionView, vec4 } from "three/tsl";
import { WebGPUPathTracer } from "three-gpu-pathtracer/webgpu";
import { buildCampus, makeShot, sunElev, sunBearing } from "./scene.mjs";
import { buildTraffic } from "./traffic.mjs";
import { CLOUDS, composeFrame, makeAir } from "./post.mjs";
import { createSkyPass } from "./skypass.mjs";
export { gradeRGB } from "./post.mjs";

const smooth = (a, b, v) => {
  const x = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;

// ------------------------------------------------------------------ the atmosphere
// Metres. Rayleigh and Mie scale heights; the Mie coefficient is several times a clear day's,
// for the dust and moisture of a Deccan morning.
const RE = 6360e3, RA = 6420e3, HR = 8000, HM = 1200;
export const BR = [5.802e-6, 13.558e-6, 33.1e-6];
const BO = [0.65e-6, 1.881e-6, 0.085e-6];
const ozone = (h) => Math.max(0, 1 - Math.abs(h - 25000) / 15000);

/** Optical depth from a point toward a direction, out to the top of the atmosphere: [rayleigh, mie, ozone]. */
function depthTo(px, py, pz, dx, dy, dz, steps) {
  const b = px * dx + py * dy + pz * dz;
  const c = px * px + py * py + pz * pz - RA * RA;
  const t = -b + Math.sqrt(Math.max(0, b * b - c));
  let r = 0, m = 0, o = 0;
  // steps grow with distance: the air is densest, and changes fastest, near the start
  for (let i = 0; i < steps; i++) {
    const s0 = t * (i / steps) ** 2, s1 = t * ((i + 1) / steps) ** 2;
    const ds = s1 - s0, s = (s0 + s1) / 2;
    const h = Math.hypot(px + dx * s, py + dy * s, pz + dz * s) - RE;
    r += Math.exp(-h / HR) * ds;
    m += Math.exp(-h / HM) * ds;
    o += ozone(h) * ds;
  }
  return [r, m, o];
}

/**
 * The sky. Directions are computed on a coarse grid (the sky is smooth) and filled into an
 * equirectangular float texture the path tracer samples for light and shows as the background.
 */
export class Sky {
  constructor(width = 512, height = 256) {
    this.width = width;
    this.height = height;
    this.data = new Float32Array(width * height * 4);
    this.texture = new THREE.DataTexture(this.data, width, height, THREE.RGBAFormat, THREE.FloatType);
    this.texture.mapping = THREE.EquirectangularReflectionMapping;
    this.texture.colorSpace = THREE.LinearSRGBColorSpace;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
  }

  /**
   * sun: unit vector toward the sun. mie: the Mie scattering coefficient (haze). E: the sun's
   * irradiance above the atmosphere. Returns the sunlight that reaches the ground, as linear RGB.
   */
  update(sun, { mie = 2.4e-5, g = 0.8, E = 20, ms = 0, boost = 1.7, msK = 1 } = {}) {
    const { width: W, height: H, data } = this;
    this.odR = this.odR ?? new Float32Array(W * H);
    this.odM = this.odM ?? new Float32Array(W * H);
    const BM = mie, BME = mie * 1.11;
    const oy = RE + 120;
    const out = [0, 0, 0];
    const mu0 = Math.max(-1, Math.min(1, sun.y));
    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) / H;
      const lat = (v - 0.5) * Math.PI;
      const dy = Math.sin(lat), cl = Math.cos(lat);
      for (let x = 0; x < W; x++) {
        const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
        const dx = Math.cos(phi) * cl, dz = Math.sin(phi) * cl;
        // below the horizon the view ends on the ground far off; keep it just under the horizon so
        // the haze over distant land has the horizon's colour
        const ddy = Math.max(dy, 0.004);
        const n = 1 / Math.hypot(dx, ddy, dz);
        this.#scatter(0, oy, 0, dx * n, ddy * n, dz * n, sun, BM, BME, g, E, out);
        // a little light scattered more than once: lifts the twilight sky from black to blue
        const i = (y * W + x) * 4;
        // boost: single scattering leaves out the light scattered more than once, about as much again
        data[i] = out[0] * boost + ms * 0.010 * (1 + ddy);
        data[i + 1] = out[1] * boost + ms * 0.018 * (1 + ddy);
        data[i + 2] = out[2] * boost + ms * 0.040 * (1 + ddy);
        data[i + 3] = 1;
        this.odR[y * W + x] = this.#od[0];
        this.odM[y * W + x] = this.#od[1];
      }
    }
    // light scattered more than once: an even glow of the light already in the air (the sun's on the
    // ground and the sky's), gathered along each view in proportion to the air it crosses. It is
    // what makes a hazy horizon bright and milky instead of dim.
    const sunG = (() => {
      const [r, m, o] = depthTo(0, RE + 10, 0, sun.x, Math.max(sun.y, 0.002), sun.z, 64);
      return [0, 1, 2].map((k) => E * Math.exp(-(BR[k] * r + BME * m + BO[k] * o)) * smooth(-0.6, 0.4, (Math.asin(sun.y) * 180) / Math.PI));
    })();
    this.clear = data;
    const mean = this.average();
    this.psi = [0, 1, 2].map((k) => (msK * (mean[k] * Math.PI + sunG[k] * Math.max(0, sun.y) * 1.2)) / (4 * Math.PI));
    for (let p = 0; p < W * H; p++) {
      for (let k = 0; k < 3; k++) data[p * 4 + k] += this.psi[k] * (1 - Math.exp(-(BR[k] * this.odR[p] + BME * this.odM[p])));
    }
    this.texture.needsUpdate = true;
    this.clearBuf = this.clearBuf ?? new Float32Array(data.length);
    this.clearBuf.set(data);
    this.clear = this.clearBuf;
    this.E = E;
    this.BME = BME;
    // the sunlight at the ground, through the whole air mass in the sun's direction
    // (below the horizon the caller turns the sun off, so the path need not end on the planet)
    const [r, m, o] = depthTo(0, RE + 10, 0, sun.x, Math.max(sun.y, 0.002), sun.z, 64);
    return [0, 1, 2].map((k) => E * Math.exp(-(BR[k] * r + BME * m + BO[k] * o)));
  }

  /**
   * Dims the sky in the lighting map only (the haze and the sky behind keep the full sky). Single
   * scattering plus the boost over-lights the shade by day: under a clear morning sky the shade gets
   * a third of what the sun gives, not as much, and the contrast between them is what reads as sunlight.
   */
  scaleEnv(k) {
    const { data } = this;
    for (let p = 0; p < data.length; p += 4) {
      data[p] *= k;
      data[p + 1] *= k;
      data[p + 2] *= k;
    }
    this.texture.needsUpdate = true;
  }

  /** Sunlight at a height (metres) in the sun's direction, or none where the planet hides the sun. */
  sunAt(sun, alt) {
    const oy = RE + alt;
    const b = oy * sun.y;
    if (sun.y < 0 && b * b - (oy * oy - RE * RE) > 0) return [0, 0, 0];
    const [r, m, o] = depthTo(0, oy, 0, sun.x, sun.y, sun.z, 96);
    return [0, 1, 2].map((k) => this.E * Math.exp(-(BR[k] * r + this.BME * m + BO[k] * o)));
  }

  /**
   * Puts the sun into the sky map as a small soft disc carrying the given irradiance, so the tracer
   * finds it by importance sampling and its shadows get a penumbra (radius in degrees: a little more
   * than the true disc, for the glow of a hazy morning sun round it).
   */
  addSun(sun, rgb, radiusDeg = 0.55) {
    const { width: W, height: H, data } = this;
    const rad = (radiusDeg * Math.PI) / 180;
    const u = Math.atan2(sun.z, sun.x) / (2 * Math.PI) + 0.5, v = Math.asin(Math.max(-1, Math.min(1, sun.y))) / Math.PI + 0.5;
    const cx = u * W - 0.5, cy = v * H - 0.5;
    const span = Math.ceil((rad * 3) / ((2 * Math.PI) / W) / Math.max(0.05, Math.cos(Math.asin(sun.y)))) + 2;
    const spanY = Math.ceil((rad * 3) / (Math.PI / H)) + 2;
    const cells = [];
    let sum = 0;
    for (let y = Math.max(0, Math.floor(cy) - spanY); y <= Math.min(H - 1, Math.ceil(cy) + spanY); y++) {
      const lat = ((y + 0.5) / H - 0.5) * Math.PI;
      const omega = ((2 * Math.PI) / W) * (Math.PI / H) * Math.cos(lat);
      for (let xx = Math.floor(cx) - span; xx <= Math.ceil(cx) + span; xx++) {
        const x = ((xx % W) + W) % W;
        const phi = ((x + 0.5) / W - 0.5) * 2 * Math.PI;
        const dx = Math.cos(phi) * Math.cos(lat), dy = Math.sin(lat), dz = Math.sin(phi) * Math.cos(lat);
        const ang = Math.acos(Math.min(1, dx * sun.x + dy * sun.y + dz * sun.z));
        const w = Math.exp(-((ang / rad) ** 2));
        if (w < 1e-3) continue;
        cells.push([(y * W + x) * 4, w]);
        sum += w * omega;
      }
    }
    for (const [i, w] of cells) for (let k = 0; k < 3; k++) data[i + k] += (rgb[k] * w) / sum;
    this.texture.needsUpdate = true;
  }

  /** The clear sky's radiance in a direction (bilinear in the map, without the sun's disc). */
  lookup(dx, dy, dz, out) {
    const { width: W, height: H, clear } = this;
    const l = Math.hypot(dx, dy, dz);
    const u = Math.atan2(dz, dx) / (2 * Math.PI) + 0.5, v = Math.asin(Math.max(-1, Math.min(1, dy / l))) / Math.PI + 0.5;
    const fx = u * W - 0.5, fy = Math.min(H - 1.001, Math.max(0, v * H - 0.5));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const xa = ((x0 % W) + W) % W, xb = (xa + 1) % W;
    for (let k = 0; k < 3; k++) {
      const p = (y, x) => clear[(y * W + x) * 4 + k];
      out[k] = (p(y0, xa) * (1 - tx) + p(y0, xb) * tx) * (1 - ty) + (p(y0 + 1, xa) * (1 - tx) + p(y0 + 1, xb) * tx) * ty;
    }
    return out;
  }

  /** The clear sky's mean radiance over the upper hemisphere (what lights a cloud from above). */
  average() {
    const { width: W, height: H, clear } = this;
    const out = [0, 0, 0];
    let w = 0;
    for (let y = H / 2; y < H; y++) {
      const c = Math.cos(((y + 0.5) / H - 0.5) * Math.PI);
      for (let x = 0; x < W; x += 4) {
        const i = (y * W + x) * 4;
        out[0] += clear[i] * c;
        out[1] += clear[i + 1] * c;
        out[2] += clear[i + 2] * c;
        w += c;
      }
    }
    return out.map((v) => v / w);
  }

  /** The sky just over the horizon in a compass direction: the colour of an endless path through the air. */
  horizon(dx, dz, out) {
    return this.lookup(dx, 0.0035 * Math.hypot(dx, dz), dz, out);
  }

  #od = [0, 0];

  #scatter(ox, oy, oz, dx, dy, dz, sun, BM, BME, g, E, out) {
    const b = oy * dy;
    const c = oy * oy - RA * RA;
    let tMax = -b + Math.sqrt(b * b - c);
    const dG = b * b - (oy * oy - RE * RE);
    if (dy < 0 && dG > 0) {
      const tg = -b - Math.sqrt(dG);
      if (tg > 0) tMax = tg;
    }
    // steps grow with distance, so a view along the horizon is sampled finely where the air is thick;
    // each sample sees the air up to its own middle
    const N = 32;
    let odR = 0, odM = 0, odO = 0;
    let sR0 = 0, sR1 = 0, sR2 = 0, sM0 = 0, sM1 = 0, sM2 = 0;
    for (let i = 0; i < N; i++) {
      const s0 = tMax * (i / N) ** 2, s1 = tMax * ((i + 1) / N) ** 2;
      const ds = s1 - s0, s = (s0 + s1) / 2;
      const px = ox + dx * s, py = oy + dy * s, pz = oz + dz * s;
      const h = Math.hypot(px, py, pz) - RE;
      const hr = Math.exp(-h / HR) * ds, hm = Math.exp(-h / HM) * ds, ho = ozone(h) * ds;
      const mR = odR + hr / 2, mM = odM + hm / 2, mO = odO + ho / 2;
      odR += hr;
      odM += hm;
      odO += ho;
      // in the planet's shadow?
      const bl = px * sun.x + py * sun.y + pz * sun.z;
      if (bl < 0 && bl * bl - (px * px + py * py + pz * pz - RE * RE) > 0) continue;
      const [lR, lM, lO] = depthTo(px, py, pz, sun.x, sun.y, sun.z, 10);
      const a0 = Math.exp(-(BR[0] * (mR + lR) + BME * (mM + lM) + BO[0] * (mO + lO)));
      const a1 = Math.exp(-(BR[1] * (mR + lR) + BME * (mM + lM) + BO[1] * (mO + lO)));
      const a2 = Math.exp(-(BR[2] * (mR + lR) + BME * (mM + lM) + BO[2] * (mO + lO)));
      sR0 += a0 * hr;
      sR1 += a1 * hr;
      sR2 += a2 * hr;
      sM0 += a0 * hm;
      sM1 += a1 * hm;
      sM2 += a2 * hm;
    }
    const mu = dx * sun.x + dy * sun.y + dz * sun.z;
    const pR = (3 / (16 * Math.PI)) * (1 + mu * mu);
    const pM = ((3 / (8 * Math.PI)) * ((1 - g * g) * (1 + mu * mu))) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * mu, 1.5));
    this.#od[0] = odR;
    this.#od[1] = odM;
    out[0] = E * (sR0 * BR[0] * pR + sM0 * BM * pM);
    out[1] = E * (sR1 * BR[1] * pR + sM1 * BM * pM);
    out[2] = E * (sR2 * BR[2] * pR + sM2 * BM * pM);
  }
}

// ------------------------------------------------------------------ exposure
/**
 * The camera's exposure over the morning, as a drone set to auto would meter it, held back at night
 * so the dark still reads as dark: log-interpolated over the sun's elevation in degrees.
 */
const EXPOSURE = [
  [-10, 30],
  [-7, 16],
  [-4, 7.5],
  [-1.5, 3.4],
  [2, 1.6],
  [6, 1.0],
  [12, 0.72],
  [22, 0.58],
];
export function exposureAt(e) {
  if (e <= EXPOSURE[0][0]) return EXPOSURE[0][1];
  for (let i = 1; i < EXPOSURE.length; i++) {
    const [e1, x1] = EXPOSURE[i];
    if (e <= e1) {
      const [e0, x0] = EXPOSURE[i - 1];
      const k = (e - e0) / (e1 - e0);
      return Math.exp(lerp(Math.log(x0), Math.log(x1), k));
    }
  }
  return EXPOSURE[EXPOSURE.length - 1][1];
}

// ------------------------------------------------------------------ the film
/** Windows lit at night, in groups that go dark one after another as the morning comes. */
const LIT_GROUPS = [
  { off: 0.2, color: "#e9f0ff" }, // tube lights
  { off: 0.255, color: "#fff0d8" },
  { off: 0.305, color: "#e9f0ff" },
  { off: 0.35, color: "#ffd9a6" }, // a warm lamp
  { off: 0.4, color: "#eef3ff" },
  { off: 0.46, color: "#ffe6c0" },
];

export async function createPTFilm(canvas, { width, height, variant, end = null, cam = null }) {
  // the leaf-by-leaf planting needs bigger storage buffers than WebGPU allows by default (128 MB)
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
  const big = Math.min(adapter.limits.maxStorageBufferBindingSize, adapter.limits.maxBufferSize, 2 ** 31 - 4);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: true, requiredLimits: { maxStorageBufferBindingSize: big, maxBufferSize: big } });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  await renderer.init();

  const tCampus = performance.now();
  const { scene, M, litI, litOff, glassI } = buildCampus();
  {
    let tris = 0, inst = 0;
    scene.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const g = o.geometry;
      const n = (g.index ? g.index.count : g.attributes.position.count) / 3;
      tris += n * (o.isInstancedMesh ? o.count : 1);
      if (o.isInstancedMesh) inst += n;
    });
    console.log(`[film] campus built in ${((performance.now() - tCampus) / 1000).toFixed(1)}s: ${(tris / 1e6).toFixed(2)}M triangles drawn, ${(inst / 1e6).toFixed(2)}M in instanced geometry`);
  }
  // what the tracer does not draw: the night line drawing, the additive glow cards, the raster film's lit panes
  scene.traverse((o) => {
    if (o.isLine || o.isLineSegments) o.visible = false;
    if (o.material && o.material.isMeshBasicMaterial) o.visible = false;
  });
  litI.visible = false;

  // the windows, split by when (if ever) their room is lit before dawn
  const lit = [];
  {
    const buckets = LIT_GROUPS.map(() => []);
    const dark = [];
    litOff.forEach((off, i) => {
      if (off < 0) return dark.push(i);
      const k = Math.min(LIT_GROUPS.length - 1, Math.max(0, Math.floor(((off - 0.16) / 0.34) * LIT_GROUPS.length)));
      buckets[k].push(i);
    });
    const m4 = new THREE.Matrix4(), c = new THREE.Color();
    const make = (ids, mat) => {
      const im = new THREE.InstancedMesh(glassI.geometry, mat, ids.length);
      ids.forEach((id, j) => {
        glassI.getMatrixAt(id, m4);
        im.setMatrixAt(j, m4);
        glassI.getColorAt(id, c);
        im.setColorAt(j, c);
      });
      im.instanceColor.needsUpdate = true;
      scene.add(im);
      return im;
    };
    make(dark, M.glass);
    buckets.forEach((ids, k) => {
      if (!ids.length) return;
      const mat = M.glass.clone();
      mat.emissive = new THREE.Color(LIT_GROUPS[k].color);
      mat.emissiveIntensity = 0;
      make(ids, mat);
      lit.push({ mat, off: LIT_GROUPS[k].off });
    });
    glassI.visible = false;
    // the town's lit rooms (town.mjs), on the same clock
    scene.traverse((o) => {
      if (o.isMesh && o.material?.userData?.litOff != null) lit.push({ mat: o.material, off: o.material.userData.litOff });
    });
  }

  // the traffic on the roads and the street lights (traffic.mjs), on the land's level
  const traffic = buildTraffic(scene, -1.03);
  console.log(`[film] ${traffic.count} vehicles on the roads`);

  // the land beyond the model, out past where the haze swallows it
  const far = new THREE.Mesh(new THREE.CircleGeometry(60000, 128), new THREE.MeshStandardMaterial({ color: new THREE.Color("#55633d"), roughness: 1 }));
  far.rotation.x = -Math.PI / 2;
  far.position.y = -1.6;
  scene.add(far);

  const camera = new THREE.PerspectiveCamera(40, width / height, 1, 200000);

  // the sky lights the scene; behind the scene the tracer sees nothing, for post.mjs to fill
  const sky = new Sky(512, 256);
  scene.environment = sky.texture;
  const none = new THREE.DataTexture(new Float32Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat, THREE.FloatType);
  none.mapping = THREE.EquirectangularReflectionMapping;
  none.needsUpdate = true;
  scene.background = none;

  const pt = new WebGPUPathTracer(renderer);
  pt.renderDelay = 0;
  pt.fadeDuration = 0;
  pt.minSamples = 1;
  pt.dynamicLowRes = false;
  pt.renderToCanvas = false;
  pt.synchronizeRenderSize = false;
  pt.setSize(width, height);
  pt.maxBounces = 6;
  pt.targetFrameTime = 120;
  pt.adaptiveFrameBudget = false; // needs timestamp queries, which this Chromium does not expose
  pt.frameBudget = Number(globalThis.FRAME_BUDGET ?? 3000000);
  let lastLog = 0;
  pt.addEventListener("progress", (ev) => {
    if (performance.now() - lastLog < 4000) return;
    lastLog = performance.now();
    const p = ev.progress == null ? "" : ev.progress.toFixed(2);
    console.log(`[film] ${ev.stage} ${p} ${ev.samples ? JSON.stringify(ev.samples) : ""}`);
  });

  // the distance pass: how far each view ray goes before it meets the campus, at twice the resolution
  const distMat = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, transparent: false });
  distMat.fragmentNode = vec4(length(positionView), 0, 0, 1);
  const distRT = new THREE.RenderTarget(width * 2, height * 2, { type: THREE.FloatType, format: THREE.RedFormat, depthBuffer: true });
  async function distances() {
    const bg = scene.background, env = scene.environment;
    scene.background = null;
    scene.environment = null;
    scene.overrideMaterial = distMat;
    const cc = new THREE.Color();
    renderer.getClearColor(cc);
    const ca = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 0);
    renderer.setRenderTarget(distRT);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(cc, ca);
    scene.overrideMaterial = null;
    scene.background = bg;
    scene.environment = env;
    return renderer.readRenderTargetPixelsAsync(distRT, 0, 0, width * 2, height * 2);
  }

  const skyPass = createSkyPass(renderer, width, height);

  const shot = makeShot(variant, { end, cam });
  let ready = false;
  const target = new THREE.RenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });

  /**
   * One frame at film time t. mie: aerosol scattering at the ground (per metre); haze: the low haze
   * layer's extinction at the ground; clouds: false for a clear sky.
   */
  async function render(t, samples = 64, { mie = 6e-5, haze = 1.0e-4, clouds = true, wind = 2600 } = {}) {
    const e = sunElev(t);
    const er = (e * Math.PI) / 180, b = sunBearing(t);
    const dir = new THREE.Vector3(-Math.sin(b) * Math.cos(er), Math.sin(er), Math.cos(b) * Math.cos(er)).normalize();
    const tSky = performance.now();
    const sunRGB = sky.update(dir, { mie, ms: smooth(-12, 4, e) * (1 - smooth(2, 12, e)) });
    // the sun in the sky map, while any of it is above the horizon
    const above = smooth(-0.6, 0.4, e);
    const kEnv = lerp(1, 0.42, smooth(1, 14, e));
    if (kEnv < 1) sky.scaleEnv(kEnv);
    if (above > 0) sky.addSun(dir, sunRGB.map((v) => v * above));
    const skyMs = performance.now() - tSky;

    const S = shot(t);
    camera.position.copy(S.pos);
    camera.fov = S.fov;
    camera.lookAt(S.look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // rooms lit before dawn, going dark group by group
    let litChanged = false;
    for (const g of lit) {
      const v = 0.06 * (1 - smooth(g.off - 0.006, g.off + 0.006, t));
      if (v !== g.mat.emissiveIntensity) {
        g.mat.emissiveIntensity = v;
        litChanged = true;
      }
    }

    if (traffic.update(t, e)) litChanged = true;

    const tBuild = performance.now();
    if (!ready) {
      await pt.setScene(scene, camera);
      ready = true;
    } else {
      pt.updateCamera();
      pt.updateTransforms();
      if (litChanged) pt.updateMaterials();
      pt.updateEnvironment();
    }
    const buildMs = performance.now() - tBuild;

    const distP = distances();

    pt.maxSamples = samples;
    pt.reset();
    const t0 = performance.now();
    let frames = 0;
    await new Promise((resolve) => {
      const done = () => {
        pt.removeEventListener("complete", done);
        resolve();
      };
      pt.addEventListener("complete", done);
      const tick = () => {
        if (pt.complete) return done();
        pt.renderSample();
        frames++;
        requestAnimationFrame(tick);
      };
      tick();
    });
    const traceMs = performance.now() - t0;
    pt.renderTo(target, { output: "accumulated" });
    const px = await renderer.readRenderTargetPixelsAsync(target, 0, 0, width, height);
    const dist = await distP;

    // the air, the sky, the clouds and the lens
    const tPost = performance.now();
    const m = camera.matrixWorld.elements;
    const tanY = Math.tan((camera.fov * Math.PI) / 360);
    const camInfo = {
      pos: [camera.position.x, camera.position.y, camera.position.z],
      right: [m[0], m[1], m[2]],
      up: [m[4], m[5], m[6]],
      fwd: [-m[8], -m[9], -m[10]],
      tanY,
      tanX: tanY * camera.aspect,
    };
    const air = makeAir({ mie, haze, BR });
    // the sky behind, with its clouds: light for them from the sun at their height, the sky above, the ground below
    const amb = sky.average();
    const gnd = [0, 1, 2].map((k) => (sunRGB[k] * Math.max(0, dir.y) + amb[k] * Math.PI) * (0.14 / Math.PI));
    const skyImg = await skyPass.render({
      cam: camInfo,
      sun: [dir.x, dir.y, dir.z],
      sunE: sky.sunAt(dir, CLOUDS.base + 400),
      disc: above > 0 ? sunRGB.map((v) => (v * above) / 6.8e-5) : null,
      amb,
      gnd,
      mie,
      haze,
      ms: smooth(-12, 4, e) * (1 - smooth(2, 12, e)),
      boost: 1.7,
      psi: sky.psi,
      E: sky.E,
      clouds: CLOUDS,
      cloudsOn: clouds,
      wind: [wind * t, wind * t * 0.35, t * 0.8],
      seed: Math.round(t * 1000) + 1,
    });
    const img = composeFrame({ px, dist, skyImg, width, height, cam: camInfo, sky, air });
    const postMs = performance.now() - tPost;
    // white balance, as the camera's auto setting would: neutral under the sun and sky's mix by day,
    // letting the warmth of sunrise and the blue of the hour before it stay
    const illum = [0, 1, 2].map((k) => sunRGB[k] * above * 0.7 + amb[k] * Math.PI * kEnv);
    // metered as before on what a sunlit horizontal surface gets, now that the shade gets less
    const sunH = sunRGB[1] * above * Math.max(0, dir.y), skyH = amb[1] * Math.PI;
    const comp = (sunH + skyH) / (sunH + kEnv * skyH);
    // strong at twilight (the sky's magenta would otherwise tint everything), light at sunrise (keep the
    // gold), back to near neutral by mid-morning; at night a little, to keep the blue of the hour
    const strength = e < -2 ? lerp(0.5, 0.85, smooth(-9, -2, e)) : e < 3 ? lerp(0.85, 0.3, smooth(-2, 3, e)) : lerp(0.3, 0.85, smooth(4, 20, e));
    const wb = illum.map((v) => Math.pow(illum[1] / Math.max(v, 1e-9), strength));
    return { img, exposure: exposureAt(e) * comp, wb, stats: { skyMs, buildMs, traceMs, postMs, frames, e, sunH: sunH * 1e3, skyH: skyH * kEnv * 1e3, comp } };
  }

  return { render, renderer, pt, scene };
}
