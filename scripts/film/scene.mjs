/**
 * The MREM main block (SRK Block) as an architectural model, for the First Light film.
 *
 * Built by hand from MREM's own elevated photograph of the main block (assets/raw/2024/05/College_Image-1.png,
 * IMAGE_AUDIT.md): five storeys, three white floors under two terracotta floors, the cream central tower
 * with the MREM lettering and the arched glass window, the red porch fascia, palms along the front,
 * the lawn with its round planter and the national flag (as in MREM's launch film), the yellow-and-black
 * kerbs and steps, and the aircraft on the right lawn. Dimensions are estimated from the photo (storey 3.2 m, bay about 3.3 m); it is a
 * model, shown as one, never presented as a photograph.
 *
 * Runs in the browser (headless Chromium, GPU). Each film frame is the average of many renders with
 * the sun jittered inside its disc, a random sky light for occlusion, and a sub-pixel camera jitter:
 * soft shadows, sky occlusion and anti-aliasing without a path tracer.
 */
import * as THREE from "three";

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

// Distance haze measured from the campus, not from the camera: the ground and the road fade into the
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
float fogFactor = smoothstep(fogNear, fogFar, length(vFogWorld.xz - vec2(0.0, 12.0)));
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;

// ------------------------------------------------------------------ palette (sampled from the photo)
const C = {
  white: "#efece4",
  terracotta: "#a9442c",
  terracottaDark: "#8e3824",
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

// ------------------------------------------------------------------ materials
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color: col(color), roughness: 0.9, metalness: 0, ...o });

// ------------------------------------------------------------------ the model
export function buildCampus() {
  const scene = new THREE.Scene();
  const edgeHosts = []; // meshes that get a line drawing at night

  const M = {
    white: std(C.white, { roughness: 0.85 }),
    terracotta: std(C.terracotta, { roughness: 0.92 }),
    terracottaDark: std(C.terracottaDark),
    tower: std(C.tower, { roughness: 0.85 }),
    towerDark: std(C.towerDark),
    cream: std(C.cream),
    frame: std(C.frame, { roughness: 0.7 }),
    glass: std(C.glass, { roughness: 0.1, metalness: 0.25, envMapIntensity: 2.2 }),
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
  const WX = 46; // wing end
  const D = 15; // depth

  // ---- wings: two white floors, two terracotta floors, a terracotta parapet with a white coping ----
  for (const s of [-1, 1]) {
    const cx = (s * (TW + WX)) / 2;
    const len = WX - TW;
    box(len, ST * 3, D, M.white, cx, ST * 1.5, -D / 2);
    box(len, ST * 2, D, M.terracotta, cx, ST * 4, -D / 2);
    box(len, 1.0, D, M.terracotta, cx, H + 0.5, -D / 2);
    box(len + 0.2, 0.16, D + 0.3, M.white, cx, H + 1.08, -D / 2, { edges: false });
    // floor ledges: thin white lines that throw a shadow line in low sun
    for (let f = 1; f <= FLOORS; f++) box(len, 0.16, 0.34, M.white, cx, f * ST, 0.12, { edges: false });
    // wing end walls catch the sunrise
    box(0.3, H + 1, D, M.terracottaDark, s * (WX + 0.15), (H + 1) / 2, -D / 2, { edges: false });
  }

  // ---- windows: glass, white frames, and a lit pane in front for the night ----
  const BAYS = 12;
  const bayW = (WX - TW - 1.4) / BAYS;
  const bayX = (b) => TW + 0.7 + bayW * (b + 0.5);
  const winSpots = [];
  for (const s of [-1, 1])
    for (let b = 0; b < BAYS; b++) {
      const x = s * bayX(b);
      for (let f = 0; f < FLOORS; f++) {
        const wide = b === 2 && f >= 3; // the wide windows in the terracotta floors, over the arched frames
        winSpots.push({ x, y: f * ST + 1.75, z: 0, w: wide ? 3.1 : 1.5, h: 1.45, face: "front" });
      }
    }
  // the cream block on the left: windows on its end facing the lawn and on its front
  const LB = { x0: -64, x1: -48.5, z0: -15, z1: 22 };
  for (let b = 0; b < 8; b++) for (let f = 0; f < FLOORS; f++) winSpots.push({ x: LB.x1, y: f * ST + 1.75, z: LB.z0 + 3 + b * 4.6, w: 1.5, h: 1.45, face: "side" });
  for (const x of [-60.5, -56.25, -52]) for (let f = 0; f < FLOORS; f++) winSpots.push({ x, y: f * ST + 1.75, z: LB.z1, w: 1.5, h: 1.45, face: "front" });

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
  winSpots.forEach((w, i) => {
    const rotY = w.face === "side" ? Math.PI / 2 : 0;
    const put = (mesh, idx, px, py, pz, sx, sy, sz) => {
      o.position.set(px, py, pz);
      o.rotation.set(0, rotY, 0);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      mesh.setMatrixAt(idx, o.matrix);
    };
    const n = w.face === "side" ? [1, 0, 0] : [0, 0, 1];
    const at = (dx, dy, out) =>
      w.face === "side" ? [w.x + out, w.y + dy, w.z - dx] : [w.x + dx, w.y + dy, w.z + out];
    put(glassI, i, ...at(0, 0, 0.02), w.w, w.h, 1);
    put(litI, i, ...at(0, 0, 0.06), w.w * 0.94, w.h * 0.92, 1);
    const fw = 0.16;
    put(barsI, bi++, ...at(0, w.h / 2 + fw / 2, 0.08), w.w + fw * 2, fw, 0.16);
    put(barsI, bi++, ...at(0, -w.h / 2 - fw / 2, 0.11), w.w + fw * 2 + 0.2, fw, 0.22);
    put(barsI, bi++, ...at(-w.w / 2 - fw / 2, 0, 0.08), fw, w.h, 0.16);
    put(barsI, bi++, ...at(w.w / 2 + fw / 2, 0, 0.08), fw, w.h, 0.16);
    put(barsI, bi++, ...at(0, 0, 0.05), 0.07, w.h, 0.08);
    void n;
    litOff.push(rand() < 0.45 ? lerp(0.22, 0.62, rand()) : -1); // -1: dark all night
  });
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
    const glass = new THREE.Mesh(new THREE.ShapeGeometry(sh, 32), M.glass);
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
  for (let i = -2; i <= 2; i++) box(0.9, 0.9, 0.08, M.glass, i * 1.25, 6.6, TD1 + 0.02, { edges: false, cast: false });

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

  // ---- the cream block on the left ----
  box(LB.x1 - LB.x0, H + 1, LB.z1 - LB.z0, M.cream, (LB.x0 + LB.x1) / 2, (H + 1) / 2, (LB.z0 + LB.z1) / 2);
  for (let f = 1; f <= FLOORS; f++) {
    box(0.3, 0.16, LB.z1 - LB.z0, M.white, LB.x1 + 0.1, f * ST, (LB.z0 + LB.z1) / 2, { edges: false });
    box(LB.x1 - LB.x0, 0.16, 0.3, M.white, (LB.x0 + LB.x1) / 2, f * ST, LB.z1 + 0.1, { edges: false });
  }

  // ---- rooftop details ----
  box(4.2, 2.6, 5, M.white, 27, H + 1 + 1.3, -9);
  box(2.4, 1.6, 2.4, M.white, -22, H + 1 + 0.8, -6);

  // ---- ground: a plinth that fades to black, the driveway, lawns, path, kerbs, steps, road ----
  const plinth = new THREE.Mesh(new THREE.CircleGeometry(400, 96), std("#34352b", { roughness: 1 }));
  plinth.rotation.x = -Math.PI / 2;
  plinth.position.set(0, -0.95, 10);
  plinth.receiveShadow = true;
  scene.add(plinth);

  const flat = (w, d, mat, x, z, y = 0.0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const pave = std("#ffffff", { map: paveTex(), roughness: 0.85 });
  const grass = std("#ffffff", { map: grassTex(), roughness: 1 });
  flat(WX * 2 + 40, 9.5, pave, -8, 4.75); // driveway along the building
  flat(8, 30, pave, 0, 24); // the central path to the steps
  // lawns either side of the path, raised a little
  for (const s of [-1, 1]) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(WX - 4, 0.25, 28), grass);
    g.position.set(s * (4 + (WX - 4) / 2), 0.125, 23.5);
    g.receiveShadow = true;
    g.castShadow = false;
    scene.add(g);
  }
  // the yellow-and-black kerbs around the lawns
  const kerbMat = (len) => {
    const t = stripeTex(8);
    t.repeat.set(len / 8, 1);
    return std("#ffffff", { map: t, roughness: 0.7 });
  };
  const kerb = (len, x, z, rot = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.42, 0.32), kerbMat(len));
    m.position.set(x, 0.21, z);
    m.rotation.y = rot;
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  for (const s of [-1, 1]) {
    kerb(WX - 4, s * (4 + (WX - 4) / 2), 9.6);
    kerb(WX - 10, s * (10 + (WX - 10) / 2), 37.6);
    kerb(28, s * 4.1, 23.5, Math.PI / 2);
  }
  // steps down to the road, with striped nosings
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(16 - i * 0.2, 0.24, 1.0), [std(C.pave), std(C.pave), kerbMat(16), std(C.pave), kerbMat(16), std(C.pave)]);
    m.position.set(0, -0.12 - i * 0.24, 38 + i * 0.95);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
  flat(260, 12, M.road, 0, 46.5, -0.95);
  flat(260, 1.2, std(C.paveDark), 0, 40, -0.9);

  // the round planter, with the flag
  {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 10, 64), kerbMat(26));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.25, 23);
    ring.castShadow = ring.receiveShadow = true;
    scene.add(ring);
    const bed = new THREE.Mesh(
      new THREE.CylinderGeometry(4.1, 4.1, 0.35, 64),
      std("#ffffff", {
        map: canvasTex(256, 256, (g, w, h) => {
          g.fillStyle = "#3f5f27";
          g.fillRect(0, 0, w, h);
          const r = mulberry32(3);
          for (let i = 0; i < 1400; i++) {
            const u = r();
            g.fillStyle = u < 0.45 ? "#c0392b" : u < 0.7 ? "#e8b923" : u < 0.8 ? "#f2efe6" : "#2f4d1f";
            g.beginPath();
            g.arc(r() * w, r() * h, 2 + r() * 3, 0, Math.PI * 2);
            g.fill();
          }
        }),
      }),
    );
    bed.position.set(0, 0.2, 23);
    bed.receiveShadow = true;
    scene.add(bed);
    // the national flag on its pole in front of the tower (MREM's launch film shows it there, with a gold finial)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 14, 12), M.pole);
    pole.position.set(0, 7, 23);
    pole.castShadow = true;
    scene.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), std("#c9a13b", { roughness: 0.3, metalness: 0.8 }));
    finial.position.set(0, 14.12, 23);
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
    flag.position.set(-1.57, 12.75, 23);
    flag.castShadow = true;
    scene.add(flag);
  }

  // ---- palms ----
  const alpha = frondAlpha();
  const frondMat = new THREE.MeshStandardMaterial({ color: col(C.frond), alphaMap: alpha, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
  const frondGeo = (() => {
    const len = 4.4;
    const g = new THREE.PlaneGeometry(len, 1.7, 16, 2);
    g.translate(len / 2, 0, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const u = x / len;
      p.setY(i, p.getY(i) * (1 - u * 0.65));
      // rise, then droop
      const zz = p.getY(i);
      p.setZ(i, zz * 0.25);
      // leaflets hang down either side of the rib, so the frond reads as a V in section
      p.setY(i, Math.sin(u * Math.PI * 0.5) * 0.95 - u * u * 3.4 - Math.abs(zz) * 0.28);
    }
    g.computeVertexNormals();
    return g;
  })();
  const palm = (x, z, h, lean = 0) => {
    const grp = new THREE.Group();
    const trunkG = new THREE.CylinderGeometry(0.16, 0.26, h, 10, 10);
    trunkG.translate(0, h / 2, 0);
    const tp = trunkG.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const y = tp.getY(i) / h;
      tp.setX(i, tp.getX(i) + lean * y * y * 1.4);
    }
    trunkG.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkG, M.trunk);
    trunk.castShadow = trunk.receiveShadow = true;
    grp.add(trunk);
    const crown = new THREE.Group();
    crown.position.set(lean * 1.4, h, 0);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const f = new THREE.Mesh(frondGeo, frondMat);
      f.rotation.order = "YZX";
      f.rotation.y = (i / n) * Math.PI * 2 + rand() * 0.4;
      f.rotation.z = lerp(-0.05, 0.35, rand());
      f.rotation.x = lerp(-0.25, 0.25, rand());
      f.scale.setScalar(lerp(0.8, 1.1, rand()));
      f.castShadow = f.receiveShadow = true;
      crown.add(f);
    }
    grp.add(crown);
    grp.position.set(x, 0, z);
    grp.rotation.y = rand() * Math.PI;
    scene.add(grp);
  };
  for (const s of [-1, 1]) {
    for (const x of [8.2, 12.3, 16.8, 21.2, 25.9, 30.4, 35.2, 39.6, 43.6]) palm(s * x + (rand() - 0.5) * 0.8, 7.6 + (rand() - 0.5) * 1.2, lerp(8.2, 11.4, rand()), (rand() - 0.5) * 0.6);
    palm(s * 6.2, 13.5, 6.8, s * 0.2);
    palm(s * 6.8, 29.5, 5.2, -s * 0.15);
  }

  // ---- shrubs and trees ----
  const blob = (r, mat, x, y, z, sy = 0.85, seed = 1) => {
    const g = new THREE.SphereGeometry(r, 40, 24);
    const p = g.attributes.position;
    const rr = mulberry32(seed);
    const bumps = Array.from({ length: 9 }, () => new THREE.Vector3(rr() - 0.5, rr() - 0.5, rr() - 0.5).normalize());
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = v.clone().normalize();
      let d = 0;
      for (const b of bumps) d += Math.max(0, n.dot(b)) ** 4 * 0.16;
      d += Math.sin(n.x * 9.1 + seed) * Math.sin(n.y * 8.3) * Math.sin(n.z * 7.7 + seed * 0.5) * 0.035;
      v.multiplyScalar(1 + d);
      p.setXYZ(i, v.x, v.y * sy, v.z);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  let seed = 100;
  for (const s of [-1, 1]) {
    for (const [x, z, r] of [
      [12, 34, 1.3],
      [20, 31, 1.1],
      [29, 34, 1.2],
      [36, 28, 1.0],
      [9, 18, 0.9],
      [15, 24, 0.8],
    ])
      blob(r, M.shrub, s * x, r * 0.75 + 0.25, z, 0.8, seed++);
  }
  for (const [x, z] of [
    [44, 13],
    [48.5, 9],
    [41, 18],
    [-44, 30],
  ]) {
    for (let k = 0; k < 6; k++) blob(lerp(2.2, 3.2, rand()), M.tree, x + (rand() - 0.5) * 4, lerp(6, 9.5, rand()), z + (rand() - 0.5) * 4, 0.9, seed++);
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 7, 8), M.trunk);
    t.position.set(x, 3.5, z);
    t.castShadow = true;
    scene.add(t);
  }

  // ---- the aircraft on the right lawn: a white high-wing light aircraft, nose toward the building ----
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
    ac.rotation.y = -Math.PI / 2 + 0.12;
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
  scene.add(edges);

  return { scene, M, edgeMat, litI, litOff, winSpots };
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
      varying vec3 vDir;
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

/** The sky over the film, keyed by film time: night, the horizon igniting, sunrise, morning. */
const SKY = [
  { t: 0.0, zen: "#000000", mid: "#000000", hor: "#2e3092", haze: "#000000" },
  { t: 0.1, zen: "#010208", mid: "#0a0c30", hor: "#4a58d8", haze: "#010104" },
  { t: 0.24, zen: "#040518", mid: "#1d1f62", hor: "#ee8714", haze: "#0a0605" },
  { t: 0.42, zen: "#05102a", mid: "#1f5a86", hor: "#ffc27a", haze: "#0c0c12" },
  { t: 0.7, zen: "#0a1f4a", mid: "#3d84bd", hor: "#fff1cf", haze: "#10151e" },
  { t: 1.0, zen: "#0d2556", mid: "#5a94c8", hor: "#fff6e0", haze: "#121823" },
];
const skyAt = (t, key) => {
  let k = 0;
  while (k < SKY.length - 2 && t > SKY[k + 1].t) k++;
  const a = SKY[k], b = SKY[k + 1];
  return col(a[key]).lerp(col(b[key]), smooth(a.t, b.t, t));
};

export function createFilm(canvas, { width, height, variant, end }) {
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
  scene.fog = new THREE.Fog(0x000000, 70, 175);

  const camera = new THREE.PerspectiveCamera(variant === "port" ? 40 : 28, width / height, 1, 2000);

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

  // ---- the camera's path ----
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const endLand = end ? [V(end[0], end[1], end[2]), V(end[3], end[4], end[5])] : [V(28, 7, 66), V(-1, 9.6, 0)];
  const endPort = end ? [V(end[0], end[1], end[2]), V(end[3], end[4], end[5])] : [V(10, 7, 76), V(0, 10.8, 0)];
  const pathLand = [
    [V(-36, 30, 190), V(0, 8, 0)],
    [V(-22, 23, 150), V(0, 8.5, 1)],
    [V(4, 13, 104), V(0, 9.5, 1)],
    endLand,
  ];
  const pathPort = [
    [V(-30, 40, 240), V(0, 8, 0)],
    [V(-18, 28, 182), V(0, 8.5, 1)],
    [V(2, 15, 118), V(0, 9.5, 1)],
    endPort,
  ];
  const path = variant === "port" ? pathPort : pathLand;
  const posCurve = new THREE.CatmullRomCurve3(path.map((p) => p[0]), false, "centripetal");
  const tgtCurve = new THREE.CatmullRomCurve3(path.map((p) => p[1]), false, "centripetal");
  // slow at both ends: the film rests on the night and on the morning
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /** Sun elevation in degrees over the film: below the horizon, rising, morning. */
  const sunElev = (t) => (t < 0.18 ? lerp(-9, -1.5, t / 0.18) : t < 0.42 ? lerp(-1.5, 8, (t - 0.18) / 0.24) : lerp(8, 22, smooth(0.42, 1, t)));
  /** The sun's bearing from the building's front axis toward its left: raking at dawn, more frontal by morning. */
  const sunBearing = (t) => lerp(66, 40, smooth(0.15, 1, t)) * (Math.PI / 180);
  const sunColor = (e) =>
    e < 2 ? col("#ff6a12") : e < 8 ? col("#ff6a12").lerp(col("#ffb860"), (e - 2) / 6) : col("#ffb860").lerp(col("#ffe6c2"), smooth(8, 22, e));

  function setTime(t) {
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

  const tmpM = new THREE.Matrix4();
  const tmpO = new THREE.Object3D();

  async function render(t, samples = 32, seedBase = 1) {
    const L = setTime(t);
    const u = easeInOut(t);
    camera.position.copy(posCurve.getPoint(u));
    const look = tgtCurve.getPoint(u);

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
