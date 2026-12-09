/**
 * After the path tracer: the air and the lens.
 *
 * The tracer renders the campus against nothing (alpha 0 where a ray leaves the scene), and a raster
 * pass gives the distance to whatever each pixel sees. From those this module makes the photograph:
 *
 *   haze     the light the air scatters into each view in proportion to the distance through it, and
 *            the light it takes away; its colour is the sky's at the horizon in that direction, which
 *            is what an endless path through the same air would show
 *   sky      the physical sky (pt.mjs) at full resolution behind the campus, with the sun's disc
 *   clouds   a layer of fair-weather cumulus, flat-based and heaped, lit by the sun at their height
 *            (so they blush before sunrise and go white by morning) and by the sky, and faded into
 *            the air with distance; they drift on the wind over the film
 *   lens     a little veiling glare round bright things, vignetting, lateral colour at the edges,
 *            then the grade (AgX), a touch of sharpening and grain, as a drone camera would
 */

// ------------------------------------------------------------------ noise
const N = 256;
const LAT = new Float32Array(N * N);
{
  let a = 90210;
  for (let i = 0; i < N * N; i++) {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    LAT[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const x0 = xi & 255, y0 = yi & 255, x1 = (x0 + 1) & 255, y1 = (y0 + 1) & 255;
  const a = LAT[y0 * N + x0], b = LAT[y0 * N + x1], c = LAT[y1 * N + x0], d = LAT[y1 * N + x1];
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
/** Fractal noise in [0, 1]; each octave turned, so the lattice never shows. */
function fbm(x, y, oct) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(x, y);
    n += a;
    const nx = 1.6 * x + 1.2 * y + 5.3, ny = -1.2 * x + 1.6 * y - 2.9;
    x = nx;
    y = ny;
    a *= 0.5;
  }
  return s / n;
}
const smooth = (a, b, v) => {
  const x = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// ------------------------------------------------------------------ the clouds
/** base and greatest depth in metres, the size of a cloud cell, and how much of the sky is clear */
export const CLOUDS = { base: 1500, thick: 1300, scale: 2600, clear: 0.5, sigma: 0.035 };

// ------------------------------------------------------------------ the air between
/** ∫ exp(-h/H) ds along a straight path from height h0 rising vy per metre, for d metres. */
function column(h0, vy, d, H) {
  const e0 = Math.exp(-Math.max(0, h0) / H);
  const k = (vy * d) / H;
  if (Math.abs(k) < 1e-4) return d * e0 * (1 - k / 2);
  return (e0 * H * (1 - Math.exp(-k))) / vy;
}

/**
 * The atmosphere for this frame: extinction of Rayleigh air, Mie aerosol and a low layer of haze
 * (moisture and dust under the morning inversion), with their scale heights.
 */
export function makeAir({ mie, haze, BR, hazeH = 650 }) {
  const BME = mie * 1.11;
  const T = [0, 0, 0];
  /** transmittance along a path from height h0 to h1 of length d (metres) */
  const air = (h0, h1, d) => {
    const vy = d > 0 ? (h1 - h0) / d : 0;
    const r = column(h0, vy, d, 8000), m = column(h0, vy, d, 1200), z = column(h0, vy, d, hazeH);
    for (let c = 0; c < 3; c++) T[c] = Math.exp(-(BR[c] * r + BME * m + haze * z));
    return T;
  };
  return air;
}

// ------------------------------------------------------------------ the frame
/**
 * px: the tracer's linear RGBA (alpha 0 where nothing was hit). dist: distances at twice the
 * resolution (0 where nothing was hit). Returns the finished linear radiance, RGB per pixel.
 */
export function composeFrame({ px, dist, skyImg, width: W, height: H, cam, sky, air, lens = {} }) {
  const out = new Float32Array(W * H * 3);
  const { pos, right, up, fwd, tanX, tanY } = cam;
  const L = [0, 0, 0];
  const DW = W * 2;
  // the haze's glow toward a low sun, held to a few times the horizon's mean: enough for the warmth of
  // looking into the morning, not so much that it veils the land the way a dirty lens would
  const hm = [0, 0, 0], tmp = [0, 0, 0];
  for (let k = 0; k < 64; k++) {
    sky.horizon(Math.cos((k / 64) * 2 * Math.PI), Math.sin((k / 64) * 2 * Math.PI), tmp);
    for (let c = 0; c < 3; c++) hm[c] += tmp[c] / 64;
  }
  const capLum = 2.0 * (0.2126 * hm[0] + 0.7152 * hm[1] + 0.0722 * hm[2]);
  for (let y = 0; y < H; y++) {
    const ny = (1 - (2 * (y + 0.5)) / H) * tanY;
    for (let x = 0; x < W; x++) {
      const nx = ((2 * (x + 0.5)) / W - 1) * tanX;
      let dx = fwd[0] + right[0] * nx + up[0] * ny;
      let dy = fwd[1] + right[1] * nx + up[1] * ny;
      let dz = fwd[2] + right[2] * nx + up[2] * ny;
      const n = 1 / Math.hypot(dx, dy, dz);
      dx *= n;
      dy *= n;
      dz *= n;
      const i = y * W + x;
      const A = px[i * 4 + 3];
      let r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
      if (A > 0.0005) {
        // haze: the transmittance averaged over the hit sub-samples of this pixel
        let tr = 0, tg = 0, tb = 0, hits = 0;
        for (let sy = 0; sy < 2; sy++)
          for (let sx = 0; sx < 2; sx++) {
            const d = dist[(y * 2 + sy) * DW + x * 2 + sx];
            if (d > 0) {
              const T = air(pos[1], pos[1] + dy * d, d);
              tr += T[0];
              tg += T[1];
              tb += T[2];
              hits++;
            }
          }
        if (!hits) {
          // an edge the raster pass missed: the nearest hit next to it
          let best = 0;
          for (let oy = -2; oy <= 3 && !best; oy++)
            for (let ox = -2; ox <= 3; ox++) {
              const yy = y * 2 + oy, xx = x * 2 + ox;
              if (yy < 0 || xx < 0 || yy >= H * 2 || xx >= DW) continue;
              const d = dist[yy * DW + xx];
              if (d > 0 && (!best || d < best)) best = d;
            }
          const T = best ? air(pos[1], pos[1] + dy * best, best) : [1, 1, 1];
          tr = T[0];
          tg = T[1];
          tb = T[2];
          hits = 1;
        }
        tr /= hits;
        tg /= hits;
        tb /= hits;
        sky.horizon(dx, dz, L);
        const lum = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
        if (lum > capLum) {
          const k = capLum / lum;
          L[0] *= k;
          L[1] *= k;
          L[2] *= k;
        }
        r = r * tr + A * (1 - tr) * L[0];
        g = g * tg + A * (1 - tg) * L[1];
        b = b * tb + A * (1 - tb) * L[2];
      }
      if (A < 0.9995) {
        // the sky behind, with the sun and the clouds (skypass.mjs)
        const k = 1 - A;
        r += k * skyImg[i * 4];
        g += k * skyImg[i * 4 + 1];
        b += k * skyImg[i * 4 + 2];
      }
      out[i * 3] = r;
      out[i * 3 + 1] = g;
      out[i * 3 + 2] = b;
    }
  }
  return applyLens(out, W, H, cam, lens);
}

// ------------------------------------------------------------------ the lens
function blurH(src, w, h, r, dst) {
  const k = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let x = -r; x <= r; x++) s += src[(y * w + Math.min(w - 1, Math.max(0, x))) * 3 + c];
      for (let x = 0; x < w; x++) {
        dst[(y * w + x) * 3 + c] = s * k;
        s += src[(y * w + Math.min(w - 1, x + r + 1)) * 3 + c] - src[(y * w + Math.max(0, x - r)) * 3 + c];
      }
    }
  }
}
function blurV(src, w, h, r, dst) {
  const k = 1 / (2 * r + 1);
  for (let x = 0; x < w; x++) {
    for (let c = 0; c < 3; c++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += src[(Math.min(h - 1, Math.max(0, y)) * w + x) * 3 + c];
      for (let y = 0; y < h; y++) {
        dst[(y * w + x) * 3 + c] = s * k;
        s += src[(Math.min(h - 1, y + r + 1) * w + x) * 3 + c] - src[(Math.max(0, y - r) * w + x) * 3 + c];
      }
    }
  }
}
/** A soft glow at 1/f resolution: box-downsampled, three box passes each way (close to a Gaussian). */
function glow(src, W, H, f, r, clampTo) {
  const w = Math.ceil(W / f), h = Math.ceil(H / f);
  let a = new Float32Array(w * h * 3), b = new Float32Array(w * h * 3);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = (Math.floor(y / f) * w + Math.floor(x / f)) * 3, s = (y * W + x) * 3;
      for (let c = 0; c < 3; c++) a[o + c] += Math.min(clampTo, src[s + c]) / (f * f);
    }
  for (let p = 0; p < 3; p++) {
    blurH(a, w, h, r, b);
    blurV(b, w, h, r, a);
  }
  return { data: a, w, h, f };
}
function sampleGlow(G, x, y, out) {
  const fx = Math.min(G.w - 1.001, Math.max(0, x / G.f - 0.5)), fy = Math.min(G.h - 1.001, Math.max(0, y / G.f - 0.5));
  const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
  for (let c = 0; c < 3; c++) {
    const p = (yy, xx) => G.data[(yy * G.w + xx) * 3 + c];
    out[c] = (p(y0, x0) * (1 - tx) + p(y0, x0 + 1) * tx) * (1 - ty) + (p(y0 + 1, x0) * (1 - tx) + p(y0 + 1, x0 + 1) * tx) * ty;
  }
}

function applyLens(img, W, H, cam, { glare = 0.045, vignette = 1.15, ca = 0.9 } = {}) {
  const near = glow(img, W, H, 4, 5, 40);
  const wide = glow(img, W, H, 16, 5, 40);
  const out = new Float32Array(W * H * 3);
  const g1 = [0, 0, 0], g2 = [0, 0, 0];
  const cx = W / 2, cy = H / 2, R = Math.hypot(cx, cy);
  const bil = (x, y, c) => {
    const fx = Math.min(W - 1.001, Math.max(0, x)), fy = Math.min(H - 1.001, Math.max(0, y));
    const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0;
    const p = (yy, xx) => img[(yy * W + xx) * 3 + c];
    return (p(y0, x0) * (1 - tx) + p(y0, x0 + 1) * tx) * (1 - ty) + (p(y0 + 1, x0) * (1 - tx) + p(y0 + 1, x0 + 1) * tx) * ty;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3;
      const ox = x + 0.5 - cx, oy = y + 0.5 - cy;
      const rr = (ox * ox + oy * oy) / (R * R);
      // lateral colour: red a touch wider than green, blue a touch narrower, toward the corners
      const s = (ca * rr) / R;
      const r = bil(x + ox * s, y + oy * s, 0);
      const g = img[i + 1];
      const b = bil(x - ox * s, y - oy * s, 2);
      sampleGlow(near, x, y, g1);
      sampleGlow(wide, x, y, g2);
      // natural vignetting, much of it corrected as a drone camera's lens profile does
      const nx = ((2 * (x + 0.5)) / W - 1) * cam.tanX, ny = ((2 * (y + 0.5)) / H - 1) * cam.tanY;
      const v = Math.pow(1 / Math.sqrt(1 + nx * nx + ny * ny), vignette);
      out[i] = (r * (1 - glare) + glare * (0.6 * g1[0] + 0.4 * g2[0])) * v;
      out[i + 1] = (g * (1 - glare) + glare * (0.6 * g1[1] + 0.4 * g2[1])) * v;
      out[i + 2] = (b * (1 - glare) + glare * (0.6 * g1[2] + 0.4 * g2[2])) * v;
    }
  return out;
}

// ------------------------------------------------------------------ the grade
// AgX (as three.js implements it, after Filament), with an ASC CDL look in its log space.
const mul3 = (m, r, g, b) => [m[0] * r + m[3] * g + m[6] * b, m[1] * r + m[4] * g + m[7] * b, m[2] * r + m[5] * g + m[8] * b];
const SRGB_TO_2020 = [0.6274, 0.0691, 0.0164, 0.3293, 0.9195, 0.088, 0.0433, 0.0113, 0.8956];
const R2020_TO_SRGB = [1.6605, -0.1246, -0.0182, -0.5876, 1.1329, -0.1006, -0.0728, -0.0083, 1.1187];
// column-major, as three.js writes them: each row of the transform sums to one, so grey stays grey
const INSET = [0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859];
const OUTSET = [1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405];
const MIN_EV = -12.47393, MAX_EV = 4.026069;
const contrast = (x) => {
  const x2 = x * x, x4 = x2 * x2;
  return 15.5 * x4 * x2 - 40.14 * x4 * x + 31.96 * x4 - 6.868 * x2 * x + 0.4298 * x2 + 0.1191 * x - 0.00232;
};
const oetf = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

/**
 * Linear RGB (3 floats a pixel) to 8-bit sRGB RGBA through AgX, with a look: power and saturation in
 * the log space, white balance as a per-channel slope, then sharpening and grain in display space.
 */
export function gradeRGB(src, W, H, { exposure = 1, wb = [1, 1, 1], power = 1.12, sat = 1.1, slope = [1, 1, 1], sharpen = 0.35, grain = 1.3, seed = 1 } = {}) {
  const disp = new Float32Array(W * H * 3);
  const enc = (v) => contrast(Math.min(1, Math.max(0, (Math.log2(Math.max(v, 1e-10)) - MIN_EV) / (MAX_EV - MIN_EV))));
  for (let i = 0; i < W * H; i++) {
    let [r, g, b] = mul3(SRGB_TO_2020, src[i * 3] * exposure * wb[0], src[i * 3 + 1] * exposure * wb[1], src[i * 3 + 2] * exposure * wb[2]);
    [r, g, b] = mul3(INSET, r, g, b);
    r = Math.pow(Math.max(0, enc(r) * slope[0]), power);
    g = Math.pow(Math.max(0, enc(g) * slope[1]), power);
    b = Math.pow(Math.max(0, enc(b) * slope[2]), power);
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    r = l + sat * (r - l);
    g = l + sat * (g - l);
    b = l + sat * (b - l);
    [r, g, b] = mul3(OUTSET, r, g, b);
    [r, g, b] = mul3(R2020_TO_SRGB, Math.pow(Math.max(0, r), 2.2), Math.pow(Math.max(0, g), 2.2), Math.pow(Math.max(0, b), 2.2));
    disp[i * 3] = oetf(Math.min(1, Math.max(0, r)));
    disp[i * 3 + 1] = oetf(Math.min(1, Math.max(0, g)));
    disp[i * 3 + 2] = oetf(Math.min(1, Math.max(0, b)));
  }
  const out = new Uint8ClampedArray(W * H * 4);
  let s = (seed * 2654435761) | 0;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) | 0;
    return (s >>> 0) / 4294967296;
  };
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      // sharpen the luminance against its four neighbours, as the camera's own processing does
      const lum = (j) => 0.2126 * disp[j * 3] + 0.7152 * disp[j * 3 + 1] + 0.0722 * disp[j * 3 + 2];
      const l0 = lum(i);
      const ln = (lum(y > 0 ? i - W : i) + lum(y < H - 1 ? i + W : i) + lum(x > 0 ? i - 1 : i) + lum(x < W - 1 ? i + 1 : i)) / 4;
      const dl = Math.max(-0.08, Math.min(0.08, (l0 - ln) * sharpen));
      // fine grain, strongest in the mid-tones
      const n = (rnd() + rnd() - 1) * grain * (0.35 + 1.3 * l0 * (1 - l0)) / 255;
      out[i * 4] = 255 * (disp[i * 3] + dl + n);
      out[i * 4 + 1] = 255 * (disp[i * 3 + 1] + dl + n);
      out[i * 4 + 2] = 255 * (disp[i * 3 + 2] + dl + n);
      out[i * 4 + 3] = 255;
    }
  return out;
}
