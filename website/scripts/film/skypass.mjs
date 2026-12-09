/**
 * The sky behind the campus, drawn on the GPU at full resolution: the same scattering atmosphere as
 * the sky map that lights the scene (pt.mjs), the sun's disc, and a layer of fair-weather cumulus
 * marched as a volume.
 *
 * The clouds: cover comes from a broad 2-D noise (where cells merge, the clouds are big), each heaped
 * on a flat base, its top rounded, and billows eaten into its edges and crown by 3-D noise. Light is
 * marched toward the sun through the cloud, with the usual approximation for light scattered many
 * times (successively weaker, wider and less forward-peaked octaves), plus the sky's light from above
 * and the ground's from below. Each step is seen through the air between, so far clouds sink into
 * the haze at the horizon. The wind moves the whole layer over the film.
 */
import * as THREE from "three/webgpu";
import { screenCoordinate, uniform, wgsl, wgslFn } from "three/tsl";

const LIB = wgsl(/* wgsl */ `
const RE = 6360e3;
const RA = 6420e3;
const PI = 3.14159265;
const BR = vec3f(5.802e-6, 13.558e-6, 33.1e-6);
const BO = vec3f(0.65e-6, 1.881e-6, 0.085e-6);

fn hashu(x: u32) -> u32 {
  var v = x;
  v ^= v >> 16u; v *= 0x7feb352du; v ^= v >> 15u; v *= 0x846ca68bu; v ^= v >> 16u;
  return v;
}
fn h3(i: vec3i) -> f32 {
  return f32(hashu(bitcast<u32>(i.x) ^ hashu(bitcast<u32>(i.y) ^ hashu(bitcast<u32>(i.z) + 0x9e3779b9u)))) / 4294967295.0;
}
fn vn3(p: vec3f) -> f32 {
  let i = vec3i(floor(p));
  let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let a = h3(i);
  let b = h3(i + vec3i(1, 0, 0));
  let c = h3(i + vec3i(0, 1, 0));
  let d = h3(i + vec3i(1, 1, 0));
  let e = h3(i + vec3i(0, 0, 1));
  let f2 = h3(i + vec3i(1, 0, 1));
  let g = h3(i + vec3i(0, 1, 1));
  let h = h3(i + vec3i(1, 1, 1));
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, f2, u.x), mix(g, h, u.x), u.y), u.z);
}
fn vn2(p: vec2f) -> f32 {
  let i = vec2i(floor(p));
  let f = fract(p);
  let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  let a = h3(vec3i(i, 7));
  let b = h3(vec3i(i + vec2i(1, 0), 7));
  let c = h3(vec3i(i + vec2i(0, 1), 7));
  let d = h3(vec3i(i + vec2i(1, 1), 7));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
fn fbm2(p0: vec2f) -> f32 {
  var p = p0;
  var s = 0.0; var a = 0.5; var n = 0.0;
  for (var i = 0; i < 6; i++) {
    s += a * vn2(p); n += a;
    p = vec2f(1.6 * p.x + 1.2 * p.y + 5.3, -1.2 * p.x + 1.6 * p.y - 2.9);
    a *= 0.5;
  }
  return s / n;
}
fn fbm3(p0: vec3f, oct: i32) -> f32 {
  var p = p0;
  var s = 0.0; var a = 0.5; var n = 0.0;
  for (var i = 0; i < oct; i++) {
    s += a * vn3(p); n += a;
    p = p * 2.03 + vec3f(3.1, -1.7, 4.3);
    a *= 0.5;
  }
  return s / n;
}

// ---- the atmosphere (as pt.mjs's Sky computes it for the sky map)
fn ozone(h: f32) -> f32 { return max(0.0, 1.0 - abs(h - 25000.0) / 15000.0); }
fn depthTo(p: vec3f, d: vec3f, steps: i32) -> vec3f {
  let b = dot(p, d);
  let c = dot(p, p) - RA * RA;
  let t = -b + sqrt(max(0.0, b * b - c));
  var od = vec3f(0.0);
  for (var i = 0; i < steps; i++) {
    let s0 = t * pow(f32(i) / f32(steps), 2.0);
    let s1 = t * pow(f32(i + 1) / f32(steps), 2.0);
    let ds = s1 - s0;
    let q = p + d * ((s0 + s1) * 0.5);
    let h = length(q) - RE;
    od += vec3f(exp(-h / 8000.0), exp(-h / 1200.0), ozone(h)) * ds;
  }
  return od;
}
fn scatter(dir: vec3f, sun: vec3f, mie: f32, g: f32, E: f32, boost: f32, psi: vec3f) -> vec3f {
  let o = vec3f(0.0, RE + 120.0, 0.0);
  let bme = mie * 1.11;
  let b = dot(o, dir);
  var tMax = -b + sqrt(b * b - (dot(o, o) - RA * RA));
  let dG = b * b - (dot(o, o) - RE * RE);
  if (dir.y < 0.0 && dG > 0.0) {
    let tg = -b - sqrt(dG);
    if (tg > 0.0) { tMax = tg; }
  }
  let N = 32;
  var od = vec3f(0.0);
  var sR = vec3f(0.0);
  var sM = vec3f(0.0);
  for (var i = 0; i < N; i++) {
    let s0 = tMax * pow(f32(i) / f32(N), 2.0);
    let s1 = tMax * pow(f32(i + 1) / f32(N), 2.0);
    let ds = s1 - s0;
    let p = o + dir * ((s0 + s1) * 0.5);
    let h = length(p) - RE;
    let hr = exp(-h / 8000.0) * ds;
    let hm = exp(-h / 1200.0) * ds;
    let step = vec3f(hr, hm, ozone(h) * ds);
    let mid = od + step * 0.5;
    od += step;
    let bl = dot(p, sun);
    if (bl < 0.0 && bl * bl - (dot(p, p) - RE * RE) > 0.0) { continue; }
    let l = depthTo(p, sun, 10);
    let tau = BR * (mid.x + l.x) + vec3f(bme * (mid.y + l.y)) + BO * (mid.z + l.z);
    let a = exp(-tau);
    sR += a * hr;
    sM += a * hm;
  }
  let mu = dot(dir, sun);
  let pR = (3.0 / (16.0 * PI)) * (1.0 + mu * mu);
  let pM = (3.0 / (8.0 * PI)) * ((1.0 - g * g) * (1.0 + mu * mu)) / ((2.0 + g * g) * pow(1.0 + g * g - 2.0 * g * mu, 1.5));
  // single scattering, and the even glow of light scattered more than once (as pt.mjs's Sky)
  return E * (sR * BR * pR + sM * mie * pM) * boost + psi * (vec3f(1.0) - exp(-(BR * od.x + vec3f(bme * od.y))));
}

// ---- the air between the camera and a point (as post.mjs's makeAir)
fn column(h0: f32, vy: f32, d: f32, H: f32) -> f32 {
  let e0 = exp(-max(0.0, h0) / H);
  let k = vy * d / H;
  if (abs(k) < 1e-4) { return d * e0 * (1.0 - k / 2.0); }
  return e0 * H * (1.0 - exp(-k)) / vy;
}
fn airT(h0: f32, h1: f32, d: f32, mie: f32, haze: f32) -> vec3f {
  let vy = select(0.0, (h1 - h0) / d, d > 0.0);
  let r = column(h0, vy, d, 8000.0);
  let m = column(h0, vy, d, 1200.0);
  let z = column(h0, vy, d, 650.0);
  return exp(-(BR * r + vec3f(mie * 1.11 * m + haze * z)));
}

// ---- the clouds
fn hg(mu: f32, g: f32) -> f32 {
  return (1.0 - g * g) / (4.0 * PI * pow(max(1e-4, 1.0 + g * g - 2.0 * g * mu), 1.5));
}
fn coverAt(xz: vec2f, cl: vec4f) -> f32 {
  return clamp((fbm2(xz / cl.z) - cl.w) / (1.0 - cl.w), 0.0, 1.0);
}
fn cloudDensity(p: vec3f, cl: vec4f, wind: vec4f, full: bool) -> f32 {
  let q = p + vec3f(wind.x, 0.0, wind.y);
  // the base rises and falls a little from cloud to cloud
  let base = cl.x + (vn2(q.xz / 5200.0 + vec2f(11.0, 3.0)) - 0.5) * 260.0;
  let hf = (p.y - base) / cl.y;
  if (hf <= 0.0 || hf >= 1.0) { return 0.0; }
  let c = coverAt(q.xz, cl);
  if (c <= 0.0) { return 0.0; }
  // heaped: the more cover, the taller; a flat base, a rounded crown, thin at the rim
  let top = 0.1 + 0.9 * pow(c, 0.7);
  let prof = smoothstep(0.0, 0.06, hf) * (1.0 - smoothstep(top * 0.35, top, hf));
  var d = smoothstep(0.0, 0.5, c) * prof;
  if (full && d > 0.0) {
    // billows eaten into the edges and the crown, more toward the top, then finer wisps
    let n = fbm3(q / 420.0 + vec3f(0.0, wind.z, 0.0), 4);
    let er = (1.0 - n) * (0.42 + 0.4 * hf);
    d = smoothstep(er, er + 0.35, d);
    let w = fbm3(q / 95.0 + vec3f(wind.z * 3.0, 0.0, 0.0), 3);
    d *= smoothstep(0.18, 0.62, w + d * 0.6);
  }
  return d;
}
`);

const SKY = wgslFn(
  /* wgsl */ `
fn skyPixel(frag: vec2f, cam: vec3f, right: vec3f, up: vec3f, fwd: vec3f, view: vec4f, sun: vec3f, sunE: vec3f,
            disc: vec3f, amb: vec3f, gnd: vec3f, atm: vec4f, cl: vec4f, wind: vec4f, misc: vec4f, psi: vec3f) -> vec4f {
  // view: tanX, tanY, width, height. atm: mie, haze, twilight lift, multiple-scattering boost.
  // cl: base, depth, cell size, clear share. wind: x, z offsets, billow drift, extinction per metre.
  // misc: E (sun above the air), clouds on (1/0), jitter seed, unused
  let nx = (2.0 * frag.x / view.z - 1.0) * view.x;
  let ny = (1.0 - 2.0 * frag.y / view.w) * view.y;
  let dir = normalize(fwd + right * nx + up * ny);
  let dy = max(dir.y, 0.0035);
  let sd = normalize(vec3f(dir.x, dy, dir.z));
  var S = scatter(sd, sun, atm.x, 0.8, misc.x, atm.w, psi) + atm.z * vec3f(0.010, 0.018, 0.040) * (1.0 + dy);
  // the disc, darker at the limb
  let c = dot(dir, sun);
  let cosR = 0.99998889; // cos(0.27 degrees)
  if (c > cosR) {
    let mu = sqrt(max(0.0, 1.0 - (1.0 - c) / (1.0 - cosR)));
    S += disc * (0.4 + 0.6 * mu);
  }
  if (misc.y < 0.5 || dir.y < 0.004) { return vec4f(S, 1.0); }
  let t0 = max(0.0, (cl.x - cam.y) / dir.y);
  if (t0 > 120000.0) { return vec4f(S, 1.0); }
  let tEnd = min((cl.x + cl.y - cam.y) / dir.y, t0 + 45000.0);
  let N = 110;
  let dt = (tEnd - t0) / f32(N);
  let jit = f32(hashu(u32(frag.x) * 1973u + u32(frag.y) * 9277u + u32(misc.z) * 26699u)) / 4294967295.0;
  let mu = c;
  let behind = S;
  var col = vec3f(0.0);
  var T = 1.0;
  let sig = wind.w;
  for (var i = 0; i < N; i++) {
    let t = t0 + (f32(i) + jit) * dt;
    let p = cam + dir * t;
    let d = cloudDensity(p, cl, wind, true);
    if (d <= 0.002) { continue; }
    // light toward the sun through the cloud
    var od = 0.0;
    var ls = 25.0;
    var lp = p;
    for (var j = 0; j < 6; j++) {
      lp += sun * ls;
      od += cloudDensity(lp, cl, wind, j < 2) * sig * ls;
      ls *= 1.85;
    }
    let lsun = hg(mu, 0.72) * exp(-od) + 0.55 * hg(mu, 0.36) * exp(-od * 0.5) + 0.3 * hg(mu, 0.18) * exp(-od * 0.25) + 0.12 * hg(mu, -0.2) * exp(-od * 0.12);
    // powder: just inside the sunlit skin the light has not yet built up
    let powder = 1.0 - 0.6 * exp(-d * sig * 220.0);
    let hf = (p.y - cl.x) / cl.y;
    let La = amb * (0.45 + 0.75 * hf) + gnd * (1.0 - hf) * 0.6;
    let Lc = sunE * lsun * powder + La;
    let dT = exp(-d * sig * dt);
    let air = airT(cam.y, p.y, t, atm.x, atm.y);
    col += T * (1.0 - dT) * (Lc * air + behind * (vec3f(1.0) - air));
    T *= dT;
    if (T < 0.01) { break; }
  }
  return vec4f(col + T * S, 1.0);
}
`,
  [LIB],
);

export function createSkyPass(renderer, width, height) {
  const u = {
    cam: uniform(new THREE.Vector3()),
    right: uniform(new THREE.Vector3()),
    up: uniform(new THREE.Vector3()),
    fwd: uniform(new THREE.Vector3()),
    view: uniform(new THREE.Vector4(1, 1, width, height)),
    sun: uniform(new THREE.Vector3(0, 1, 0)),
    sunE: uniform(new THREE.Vector3()),
    disc: uniform(new THREE.Vector3()),
    amb: uniform(new THREE.Vector3()),
    gnd: uniform(new THREE.Vector3()),
    atm: uniform(new THREE.Vector4()),
    cl: uniform(new THREE.Vector4()),
    wind: uniform(new THREE.Vector4()),
    misc: uniform(new THREE.Vector4()),
    psi: uniform(new THREE.Vector3()),
  };
  const mat = new THREE.MeshBasicNodeMaterial({ blending: THREE.NoBlending, transparent: false, depthTest: false, depthWrite: false });
  mat.fragmentNode = SKY({ frag: screenCoordinate, ...u });
  const quad = new THREE.QuadMesh(mat);
  const rt = new THREE.RenderTarget(width, height, { type: THREE.FloatType, depthBuffer: false });
  const v3 = (n, a) => n.value.set(a[0], a[1], a[2]);
  return {
    /** Renders the sky for this frame and reads it back (linear RGBA floats, top row first). */
    async render(p) {
      v3(u.cam, p.cam.pos);
      v3(u.right, p.cam.right);
      v3(u.up, p.cam.up);
      v3(u.fwd, p.cam.fwd);
      u.view.value.set(p.cam.tanX, p.cam.tanY, width, height);
      v3(u.sun, p.sun);
      v3(u.sunE, p.sunE);
      v3(u.disc, p.disc ?? [0, 0, 0]);
      v3(u.amb, p.amb);
      v3(u.gnd, p.gnd);
      u.atm.value.set(p.mie, p.haze, p.ms, p.boost);
      u.cl.value.set(p.clouds.base, p.clouds.thick, p.clouds.scale, p.clouds.clear);
      u.wind.value.set(p.wind[0], p.wind[1], p.wind[2], p.clouds.sigma);
      u.misc.value.set(p.E, p.cloudsOn ? 1 : 0, p.seed ?? 1, 0);
      v3(u.psi, p.psi);
      renderer.setRenderTarget(rt);
      quad.render(renderer);
      renderer.setRenderTarget(null);
      return renderer.readRenderTargetPixelsAsync(rt, 0, 0, width, height);
    },
  };
}
