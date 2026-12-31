/* ATOMRISE — neon monolith shaft renderer (Three.js).
   Reads live state from window.__omfWorld (defined by game.js).
   If three.js or WebGL is unavailable, does nothing and game.js keeps its 2D renderer. */

let THREE = null;
try {
  THREE = await import('three');
} catch (err) {
  console.warn('[OMF3D] three.js unavailable — staying 2D.', err);
}

const S = 0.01;            // world units per logical pixel
const FOV = 42;
const ZOOM = 1.24;         // camera pull-back: the shaft reads wider and vaster
const PLAYER_BASE = 1.92;  // climber scale: ~1.15 world units tall (clears floor spacing)
const TILT = 0.2;          // platform pitch toward camera
const PLAT_DEPTH = 1.85;   // max slab depth (depth scales with slab width)
const PLAT_Z = -0.2;
const PLAYER_Z = 0.16;
const CAMERA_FAR = 120;

/* ---- ledge traversal (mirrors game.js CLIMB_L and tools/build-climber.py) ---- */
const SCALE_NOM = 0.627;        // nominal PLAYER_BASE * rig-scale (Blender units -> world units)
const LIP_LOCAL_Y = 0.024;      // slab-local grip line: front edge of the top plate
const TOP_LOCAL_Y = 0.029;      // slab-local top surface of the top plate
const LIP_LOCAL_INSET = 0.002;
const CLIMB_REL = { mantle: 0.62, hop: 0.58 };     // progress where the hands let go of the lip
const CLIMB_REL_DROP = 86.0;    // feet drop at the release frame (px)
const CLIMB_HAND_CONST = 0.177; // 0.027 standing lift + 0.150 LIP_OFF baked into the hand IK targets
const CLIMB_L = {
  mantle: [[0, -1], [0.16, 133], [0.34, 133], [0.62, 86], [0.74, 50], [0.87, 0], [1, 0]],
  hop: [[0, -1], [0.12, 133], [0.26, 133], [0.58, 86], [0.74, 46], [0.84, 0], [1, 0]]
};
const CLIMB_Z = {
  mantle: [[0, 0.188], [0.46, 0.188], [0.62, 0.040], [0.74, 0.040], [0.87, 0], [1, 0]],
  hop: [[0, 0.188], [0.42, 0.188], [0.58, 0.055], [0.74, 0.050], [0.84, 0], [1, 0]]
};
const COS_TILT = Math.cos(TILT);
const SIN_TILT = Math.sin(TILT);
const TAN_TILT = Math.tan(TILT);

const PV = {
  yaw: 0,            // damped facing yaw: 0 = toward camera, PI = facing the slab (back to camera)
  target: 0,
  z: PLAYER_Z,       // damped root depth while airborne / standing
  climbRef: null,    // climb object currently visualised
  fromX: 0,          // visual root x at the instant the current climb began
  startZ: PLAYER_Z   // visual root z at the instant the current climb began
};

function smooth01(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); }
function angDiff(a, b) {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function climbCurve(pts, u, drop0) {
  for (let i = 1; i < pts.length; i++) {
    if (u <= pts[i][0]) {
      const u0 = pts[i - 1][0], u1 = pts[i][0];
      let v0 = pts[i - 1][1], v1 = pts[i][1];
      if (v0 < 0) v0 = drop0;
      if (v1 < 0) v1 = drop0;
      return v0 + (v1 - v0) * smooth01((u - u0) / (u1 - u0));
    }
  }
  return 0;
}
function slabDepth(p) { return Math.max(1.08, Math.min(PLAT_DEPTH, p.w * S * 1.18)); }
function slabFrame(p, camY, H) {
  const d = slabDepth(p);
  const lz = d / 2 - LIP_LOCAL_INSET;
  const gy = (p.y - camY) * S - H * S * 0.5 - 0.03;
  return {
    gy: gy,
    d: d,
    lz: lz,
    lipY: gy + LIP_LOCAL_Y * COS_TILT - lz * SIN_TILT,
    lipZ: PLAT_Z + LIP_LOCAL_Y * SIN_TILT + lz * COS_TILT
  };
}
// world y of the slab top plate surface at world depth z
function slabSurfaceY(gy, z) {
  const lz = (z - PLAT_Z - TOP_LOCAL_Y * SIN_TILT) / COS_TILT;
  return gy + TOP_LOCAL_Y * COS_TILT - lz * SIN_TILT + 0.02;
}
function nextSlabAbove(minAbsY) {
  let best = null;
  for (let i = 0; i < world.platforms.length; i++) {
    const pf = world.platforms[i];
    if (pf.dead) continue;
    if (pf.y <= minAbsY) continue;
    if (!best || pf.y < best.y) best = pf;
  }
  return best;
}
// facing while airborne: 3/4 profile toward the direction of travel, turning toward the next slab
function flightYaw(p, floorY) {
  const pf = nextSlabAbove(Math.max(p.y + 28, floorY || -1e9));
  let tx = 0;
  if (pf) {
    const dx = pf.x - p.x;
    const s = dx >= 0 ? 1 : -1;
    tx = s * (0.55 + 0.30 * clamp01(Math.abs(dx) / 150));
  }
  const av = Math.abs(p.vx);
  if (av > 40) {
    const vy = p.vx > 0 ? 1.0 : -1.0;
    if (!pf) return vy;
    return tx + (vy - tx) * clamp01((av - 40) / 120);
  }
  return pf ? tx : null;
}

let renderer = null;
let scene = null;
let cam3 = null;
let world = null;
let active = false;

const FONT = '"Exo 2", "Segoe UI", "Helvetica Neue", Arial, sans-serif';

/* ---- palette ---------------------------------------------------- */
const C_VIOLET = 0xc4a6ff;
const C_MAGENTA = 0xe879f9;
const C_PINK = 0xff6fa5;
const C_ICE = 0x9ad8ff;

const EDGE_COLORS = {
  solid: 0xc4a6ff,
  start: 0xf0e8ff,
  move: C_MAGENTA,
  vmove: 0x8fa2ff,
  crumble: C_PINK,
  spring: C_ICE
};

/* ---- floor silhouettes -------------------------------------------------
   Seven hull archetypes cycle under the always-flat top lip (floor 0 is a
   grand dais). Mirrors PLAT_PROFILES in game.js: points are
   [half-width multiple, depth below the top]; `glow` indexes profile edges
   (i -> i+1) traced with neon trim on the front face. */
const PLAT_SHAPES = ['wedge', 'crystal', 'zig', 'slab', 'gate', 'anvil', 'lantern'];
const PLAT_PROFILES = {
  slab: {
    pts: [[-1, 0], [1, 0], [1, -0.24], [0.86, -0.34], [-0.86, -0.34], [-1, -0.24]],
    glow: [2, 3, 4], decoW: 0.86, decoH: 0.2
  },
  wedge: {
    pts: [[-1, 0], [1, 0], [1, -0.22], [0.72, -0.42], [0.18, -0.86], [-0.35, -0.52], [-0.8, -0.38], [-1, -0.24]],
    glow: [2, 3, 4, 5, 6], decoW: 0.66, decoH: 0.15
  },
  crystal: {
    pts: [[-1, 0], [1, 0], [1, -0.16], [0.62, -0.3], [0.14, -0.92], [-0.14, -0.92], [-0.62, -0.3], [-1, -0.16]],
    glow: [2, 3, 4, 5, 6], decoW: 0.62, decoH: 0.11
  },
  gate: {
    pts: [[-1, 0], [1, 0], [1, -0.52], [0.82, -0.7], [0.7, -0.7], [0.58, -0.3], [-0.58, -0.3], [-0.7, -0.7], [-0.82, -0.7], [-1, -0.52]],
    glow: [2, 3, 4, 5, 6, 7, 8], decoW: 0.78, decoH: 0.22
  },
  zig: {
    pts: [[-1, 0], [1, 0], [1, -0.22], [0.56, -0.22], [0.56, -0.42], [0.06, -0.42], [0.06, -0.62], [-0.48, -0.62], [-0.48, -0.84], [-0.82, -0.84], [-0.82, -0.22], [-1, -0.22]],
    glow: [2, 3, 4, 5, 6, 7, 8, 9, 10], decoW: 0.7, decoH: 0.15
  },
  anvil: {
    pts: [[-1, 0], [1, 0], [1, -0.2], [0.74, -0.44], [0.62, -0.44], [0.62, -0.62], [0.42, -0.72], [-0.42, -0.72], [-0.62, -0.62], [-0.62, -0.44], [-0.74, -0.44], [-1, -0.2]],
    glow: [2, 3, 4, 5, 6, 7, 8, 9, 10], decoW: 0.8, decoH: 0.15
  },
  lantern: {
    pts: [[-1, 0], [1, 0], [1, -0.2], [0.42, -0.2], [0.16, -0.52], [0.36, -0.6], [0.36, -0.8], [0.18, -0.94], [-0.18, -0.94], [-0.36, -0.8], [-0.36, -0.6], [-0.16, -0.52], [-0.42, -0.2], [-1, -0.2]],
    glow: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], decoW: 0, decoH: 0
  },
  dais: {
    pts: [[-1, 0], [1, 0], [1, -0.26], [0.84, -0.26], [0.84, -0.44], [0.64, -0.58], [0.36, -0.58], [0.36, -0.76], [-0.36, -0.76], [-0.36, -0.58], [-0.64, -0.58], [-0.84, -0.44], [-0.84, -0.26], [-1, -0.26]],
    glow: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], decoW: 0.8, decoH: 0.2
  }
};

function shapeInfoFor(p) {
  if (p.shape && PLAT_PROFILES[p.shape]) {
    return { shape: p.shape, flip: p.flip === -1 ? -1 : 1 };
  }
  if (p.index <= 0) return { shape: 'dais', flip: 1 };
  return {
    shape: PLAT_SHAPES[(p.index - 1) % PLAT_SHAPES.length],
    flip: (p.index * 7 + (p.index >> 2) * 3) % 2 ? 1 : -1
  };
}

/* ---- zone maps: a new environment every 20 floors (cycles through 5) ---- */
const ZONE_SIZE = 20;
const ZONE_DEFS = [
  {
    id: 'monolith', name: 'VIOLET MONOLITH',
    fog: 0x07060f, key: 0xe2d0ff, hemiSky: 0xa58cff, hemiGnd: 0x0b0618, rim: 0x8a5cff, rim2: 0xff5fc0, glow: 0xb794ff,
    slitV: 0xb58cff, slitP: 0xff5fb0, slitPBright: 0xffb0d8, slitW: 0xf0e2ff, slitWDim: 0x8a68ff,
    sigilA: 0x9d84ff, sigilB: 0xff86cf,
    haze0: 0x6438ff, haze1: 0xff5fb0, haze2: 0x3f2ab8, haze3: 0x7046ff,
    dust: 0xb794ff, walk: 0x8f6bff,
    col: 0x1a143c, colEm: 0x0c0724, collar: 0x322566, collarEm: 0x190c3a, pod: 0x181030, pipe: 0x2a2060, beam: 0x0d0a1d, sub: 0x070512, topEm: 0x6a52c8,
    edgeSolid: 0xc4a6ff, edgeStart: 0xf0e8ff, edgeMove: 0xe879f9, edgeVmove: 0x8fa2ff, edgeCrumble: 0xff6fa5, edgeSpring: 0x9ad8ff,
    endStrip: 0xff6fa5, stud: 0xffd3ec,
    slabSolid: 0x06040f, slabStart: 0x0b0822, slabMove: 0x190622, slabVmove: 0x061326, slabCrumble: 0x1e0513, slabSpring: 0x071823,
    lm: [0x120e28, 0x2c2264, 0x9d7bff, 0xff6fc0],
    msText: 'rgba(222,206,255,0.86)', msSub: 'rgba(196,166,255,0.55)',
    bd: {
      bg: ['#06050d', '#0c091b', '#0a0716', '#06050d'], twA: [23, 18, 50], twB: [13, 10, 30], twC: [7, 5, 16],
      band: [140, 116, 240], ant: [15, 11, 34], bridge: [17, 13, 38], winA: [186, 150, 255], winB: [255, 118, 196],
      bloomA: ['rgba(118,78,232,0.32)', 'rgba(76,48,168,0.12)'], bloomB: ['rgba(255,96,184,0.16)', 'rgba(0,0,0,0)']
    }
  },
  {
    id: 'reactor', name: 'REACTOR CORE',
    fog: 0x040c12, key: 0xc6f2ff, hemiSky: 0x63d8ff, hemiGnd: 0x031018, rim: 0x1fd0c4, rim2: 0x3f8cff, glow: 0x45dcff,
    slitV: 0x4fe3ff, slitP: 0x2cffd0, slitPBright: 0xc8fff2, slitW: 0xd6f8ff, slitWDim: 0x3fa8ff,
    sigilA: 0x49d8ff, sigilB: 0x63ffd2,
    haze0: 0x1a8cff, haze1: 0x2cffd8, haze2: 0x0e4f9e, haze3: 0x2fb6ff,
    dust: 0x7fe6ff, walk: 0x35c8ff,
    col: 0x0c2a3c, colEm: 0x04141f, collar: 0x184a63, collarEm: 0x072433, pod: 0x0c2433, pipe: 0x1a556e, beam: 0x07161f, sub: 0x03101a, topEm: 0x2a8fc0,
    edgeSolid: 0x66e2ff, edgeStart: 0xe2fbff, edgeMove: 0x3cf2c8, edgeVmove: 0x6f9bff, edgeCrumble: 0xff6f8f, edgeSpring: 0xd4ff6e,
    endStrip: 0x2cffd0, stud: 0xd6fff4,
    slabSolid: 0x03101a, slabStart: 0x06202c, slabMove: 0x06261f, slabVmove: 0x061a33, slabCrumble: 0x240a14, slabSpring: 0x1a2408,
    lm: [0x0a1c28, 0x1c4b63, 0x4fe3ff, 0x6cffd8],
    msText: 'rgba(214,248,255,0.88)', msSub: 'rgba(100,220,255,0.55)',
    bd: {
      bg: ['#030b11', '#071a26', '#05131c', '#030b11'], twA: [14, 44, 63], twB: [8, 28, 42], twC: [4, 13, 20],
      band: [80, 200, 240], ant: [8, 26, 38], bridge: [9, 30, 44], winA: [110, 230, 255], winB: [105, 255, 214],
      bloomA: ['rgba(40,170,255,0.30)', 'rgba(20,100,180,0.12)'], bloomB: ['rgba(60,255,215,0.14)', 'rgba(0,0,0,0)']
    }
  },
  {
    id: 'forge', name: 'FORGE HEART',
    fog: 0x110509, key: 0xffd6c2, hemiSky: 0xff8a62, hemiGnd: 0x160405, rim: 0xff4a2a, rim2: 0xffb347, glow: 0xff7040,
    slitV: 0xff7a45, slitP: 0xffb347, slitPBright: 0xffe6a8, slitW: 0xffe9d6, slitWDim: 0xc23a1c,
    sigilA: 0xff6d3d, sigilB: 0xffb347,
    haze0: 0xff4a1f, haze1: 0xff9d2e, haze2: 0x9e1f12, haze3: 0xff6a3a,
    dust: 0xff9a66, walk: 0xff5a2a,
    col: 0x3a1512, colEm: 0x1f0806, collar: 0x66281c, collarEm: 0x33100a, pod: 0x2e1210, pipe: 0x74301c, beam: 0x1d0a08, sub: 0x140504, topEm: 0xb8431f,
    edgeSolid: 0xff8a5c, edgeStart: 0xffe8d8, edgeMove: 0xffc24a, edgeVmove: 0xff5fa2, edgeCrumble: 0xff4d5e, edgeSpring: 0x5ce6ff,
    endStrip: 0xffb347, stud: 0xffe2b8,
    slabSolid: 0x160606, slabStart: 0x260c08, slabMove: 0x241704, slabVmove: 0x210a14, slabCrumble: 0x2c0709, slabSpring: 0x08202a,
    lm: [0x220c0a, 0x5a2216, 0xff6a34, 0xffc24a],
    msText: 'rgba(255,230,214,0.88)', msSub: 'rgba(255,150,100,0.55)',
    bd: {
      bg: ['#0d0406', '#1f0a0a', '#170708', '#0d0406'], twA: [58, 20, 16], twB: [36, 12, 10], twC: [18, 6, 6],
      band: [255, 130, 80], ant: [40, 14, 10], bridge: [44, 15, 11], winA: [255, 150, 90], winB: [255, 205, 90],
      bloomA: ['rgba(255,90,40,0.30)', 'rgba(180,50,20,0.12)'], bloomB: ['rgba(255,190,80,0.15)', 'rgba(0,0,0,0)']
    }
  },
  {
    id: 'eclipse', name: 'ECLIPSE CATHEDRAL',
    fog: 0x120e04, key: 0xfff0c0, hemiSky: 0xffcf6a, hemiGnd: 0x140c03, rim: 0xffaa2e, rim2: 0x9a6bff, glow: 0xffc24a,
    slitV: 0xffcf5a, slitP: 0x9a78ff, slitPBright: 0xd6c2ff, slitW: 0xfff4d8, slitWDim: 0xff9d3a,
    sigilA: 0xffc84f, sigilB: 0xb08cff,
    haze0: 0xffa82e, haze1: 0x7a55ff, haze2: 0xb87a1f, haze3: 0xffd27a,
    dust: 0xffdd8a, walk: 0xffc24a,
    col: 0x32260c, colEm: 0x1b1304, collar: 0x5c4718, collarEm: 0x2c2007, pod: 0x2a200a, pipe: 0x6b521c, beam: 0x1b1506, sub: 0x130e03, topEm: 0xa87c22,
    edgeSolid: 0xffd166, edgeStart: 0xfff6dc, edgeMove: 0xff9a3d, edgeVmove: 0xb48cff, edgeCrumble: 0xff6f8f, edgeSpring: 0x8fe8ff,
    endStrip: 0xffb84a, stud: 0xfff0c8,
    slabSolid: 0x130f03, slabStart: 0x221a06, slabMove: 0x241304, slabVmove: 0x160f26, slabCrumble: 0x260a12, slabSpring: 0x071c26,
    lm: [0x1e1706, 0x4f3d13, 0xffd166, 0xa886ff],
    msText: 'rgba(255,244,214,0.88)', msSub: 'rgba(255,205,100,0.55)',
    bd: {
      bg: ['#0e0a03', '#1e1706', '#171105', '#0e0a03'], twA: [56, 42, 14], twB: [34, 25, 9], twC: [17, 12, 5],
      band: [240, 200, 110], ant: [38, 27, 9], bridge: [42, 31, 10], winA: [255, 214, 110], winB: [180, 140, 255],
      bloomA: ['rgba(255,180,60,0.28)', 'rgba(160,100,30,0.12)'], bloomB: ['rgba(150,110,255,0.14)', 'rgba(0,0,0,0)']
    }
  },
  {
    id: 'void', name: 'VOID BLOOM',
    fog: 0x04110c, key: 0xd2ffe8, hemiSky: 0x63f0b4, hemiGnd: 0x03120b, rim: 0x24d88a, rim2: 0xb56bff, glow: 0x52f5ae,
    slitV: 0x56f0b0, slitP: 0xc07bff, slitPBright: 0xe6c8ff, slitW: 0xe2fff2, slitWDim: 0x3fd0a0,
    sigilA: 0x55f0b4, sigilB: 0xd18cff,
    haze0: 0x1fe08a, haze1: 0x9b5cff, haze2: 0x0f7a4e, haze3: 0x38d8ff,
    dust: 0x8affd0, walk: 0x3ee8a4,
    col: 0x0c2e22, colEm: 0x04170f, collar: 0x1a4f3c, collarEm: 0x08281c, pod: 0x0c261d, pipe: 0x1d5a43, beam: 0x071812, sub: 0x03110c, topEm: 0x2a9a6c,
    edgeSolid: 0x63f5b8, edgeStart: 0xe6fff2, edgeMove: 0xd58bff, edgeVmove: 0x5fb8ff, edgeCrumble: 0xff6f9a, edgeSpring: 0xd8ff6a,
    endStrip: 0xd58bff, stud: 0xe2ffe9,
    slabSolid: 0x04120c, slabStart: 0x082218, slabMove: 0x1c0e26, slabVmove: 0x06192a, slabCrumble: 0x240a16, slabSpring: 0x1c2408,
    lm: [0x0a1f17, 0x1c5140, 0x52f5ae, 0xd58bff],
    msText: 'rgba(226,255,242,0.88)', msSub: 'rgba(100,245,180,0.55)',
    bd: {
      bg: ['#03100a', '#081f16', '#061710', '#03100a'], twA: [13, 46, 34], twB: [8, 28, 21], twC: [4, 14, 10],
      band: [100, 235, 180], ant: [8, 26, 19], bridge: [9, 30, 23], winA: [110, 255, 190], winB: [205, 135, 255],
      bloomA: ['rgba(40,230,150,0.28)', 'rgba(20,130,90,0.12)'], bloomB: ['rgba(170,100,255,0.14)', 'rgba(0,0,0,0)']
    }
  }
];
const ZONES = ZONE_DEFS.map(function (z) {
  const o = {};
  for (const k in z) o[k] = z[k];
  o.edge = { solid: z.edgeSolid, start: z.edgeStart, move: z.edgeMove, vmove: z.edgeVmove, crumble: z.edgeCrumble, spring: z.edgeSpring };
  o.slab = { solid: z.slabSolid, start: z.slabStart, move: z.slabMove, vmove: z.slabVmove, crumble: z.slabCrumble, spring: z.slabSpring };
  return o;
});
const ZONE_COLOR_KEYS = [
  'fog', 'key', 'hemiSky', 'hemiGnd', 'rim', 'rim2', 'glow', 'slitV', 'slitP', 'slitPBright', 'slitW', 'slitWDim',
  'sigilA', 'sigilB', 'haze0', 'haze1', 'haze2', 'haze3', 'dust', 'walk',
  'col', 'colEm', 'collar', 'collarEm', 'pod', 'pipe', 'beam', 'sub', 'topEm',
  'edgeSolid', 'edgeStart', 'edgeMove', 'edgeVmove', 'edgeCrumble', 'edgeSpring', 'endStrip', 'stud',
  'slabSolid', 'slabStart', 'slabMove', 'slabVmove', 'slabCrumble', 'slabSpring'
];
const zoneNow = {};
const zoneTo = {};
let zoneTarget = 0;
(function initZoneState() {
  if (!THREE) return;
  for (let i = 0; i < ZONE_COLOR_KEYS.length; i++) {
    const k = ZONE_COLOR_KEYS[i];
    zoneNow[k] = new THREE.Color(ZONES[0][k]);
    zoneTo[k] = new THREE.Color(ZONES[0][k]);
  }
})();

/* ---- shared state ----------------------------------------------- */
const GEO = {};
const MAT = {};
const views = [];          // { p, g, spark, sparkGlow, numberPlane }
const sigilPlanes = [];    // decorative hologlyphs (exposed as stencilPlanes)
const numCache = new Map();
const numOrder = [];
const dummy = THREE ? new THREE.Object3D() : null;

let keyLight = null;
let hemiLight = null;
let rimLight = null;
let rimLight2 = null;
let torch = null;

let backdropTex = null;
let topTex = null;
let frontTex = null;
let glowTex = null;
let shadowTex = null;
let milestoneMat = null;
let milestoneTex = null;
let milestoneCanvas = null;
let milestoneShown = -1;
let milestonePlane = null;

let arch = null;           // architecture handles
const DUST_N = 150;
const dustMeta = [];
let dustGeo = null;
const dustPos = new Float32Array(DUST_N * 3);

function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function mod(n, m) { return ((n % m) + m) % m; }
function frand(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function hash1(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
function paletteColor(hex) {
  return THREE ? new THREE.Color(hex) : null;
}
function pad3(n) {
  n = Math.max(0, Math.floor(n));
  return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n);
}
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function srgbTex(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}

/* ---- procedural textures ---------------------------------------- */

function makeGlowTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 1, 64, 64, 63);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.22, 'rgba(255,255,255,0.62)');
  grd.addColorStop(0.55, 'rgba(255,255,255,0.2)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeShadowTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,0.72)');
  grd.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* far megastructure silhouettes + window sparks + zone bloom */
function bdRgb(a) { return a[0] + ',' + a[1] + ',' + a[2]; }
function makeBackdrop(zone) {
  const bd = (zone || ZONES[0]).bd;
  const size = 1024;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, bd.bg[0]);
  bg.addColorStop(0.42, bd.bg[1]);
  bg.addColorStop(0.78, bd.bg[2]);
  bg.addColorStop(1, bd.bg[3]);
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);

  // side towers, drawn back-to-front
  for (let i = 0; i < 34; i++) {
    const f1 = frand(i * 3.1 + 1.2);
    const f2 = frand(i * 5.7 + 2.4);
    const f3 = frand(i * 7.3 + 0.6);
    const left = i % 2 === 0;
    const u = f1;
    const cx = left ? u * 310 - 20 : size - u * 310 + 20;
    const w = 34 + f2 * 84;
    const top = 30 + f3 * 430;
    const depth = 0.55 + f1 * 0.45;
    const tg = g.createLinearGradient(0, top, 0, size);
    tg.addColorStop(0, 'rgba(' + bdRgb(bd.twA) + ',' + (0.5 * depth + 0.25).toFixed(3) + ')');
    tg.addColorStop(0.55, 'rgba(' + bdRgb(bd.twB) + ',0.55)');
    tg.addColorStop(1, 'rgba(' + bdRgb(bd.twC) + ',0.3)');
    g.fillStyle = tg;
    g.fillRect(cx - w / 2, top, w, size - top);

    // lit ledges / structural bands
    const bandStep = 24 + f2 * 34;
    for (let y = top + 8; y < size; y += bandStep) {
      g.fillStyle = 'rgba(' + bdRgb(bd.band) + ',' + (0.03 + f3 * 0.05).toFixed(3) + ')';
      g.fillRect(cx - w / 2, y, w, 1.4);
    }
    // crown antenna
    g.fillStyle = 'rgba(' + bdRgb(bd.ant) + ',0.9)';
    g.fillRect(cx - 1.5, top - 26 - f1 * 30, 3, 30 + f1 * 30);

    // tiny window slits
    const cols = Math.max(3, Math.round(w / 11));
    for (let r = 0; r < 54; r++) {
      for (let ci = 0; ci < cols; ci++) {
        const lit = frand(i * 31.7 + r * 7.1 + ci * 2.3 + 0.5);
        if (lit > 0.13) continue;
        const wx = cx - w / 2 + 5 + (ci + 0.5) * ((w - 10) / cols);
        const wy = top + 14 + r * 17;
        if (wy > size - 4) continue;
        const hue = frand(i * 13.3 + r * 3.9 + ci * 5.1);
        g.fillStyle = hue < 0.62
          ? 'rgba(' + bdRgb(bd.winA) + ',' + (0.25 + lit * 4.2).toFixed(2) + ')'
          : 'rgba(' + bdRgb(bd.winB) + ',' + (0.22 + lit * 3.6).toFixed(2) + ')';
        g.fillRect(wx, wy, 3.2, 7);
      }
    }
  }

  // skybridges linking silhouettes
  for (let b = 64; b < 1024; b += 192) {
    const y = b + frand(b * 1.3) * 60;
    g.fillStyle = 'rgba(' + bdRgb(bd.bridge) + ',0.85)';
    g.fillRect(0, y, 320, 7);
    g.fillRect(size - 320, y + 84, 320, 7);
    // (skybridge underglow is carried by the bloom below)
  }

  // atmospheric bloom
  let rg = g.createRadialGradient(512, 720, 10, 512, 720, 500);
  rg.addColorStop(0, bd.bloomA[0]);
  rg.addColorStop(0.5, bd.bloomA[1]);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, size, size);

  rg = g.createRadialGradient(560, 900, 10, 560, 900, 300);
  rg.addColorStop(0, bd.bloomB[0]);
  rg.addColorStop(1, bd.bloomB[1]);
  g.fillStyle = rg;
  g.fillRect(0, 0, size, size);

  // soft dark vignette on the far edges
  const vg = g.createLinearGradient(0, 0, size, 0);
  vg.addColorStop(0, 'rgba(4,3,10,0.55)');
  vg.addColorStop(0.18, 'rgba(4,3,10,0)');
  vg.addColorStop(0.82, 'rgba(4,3,10,0)');
  vg.addColorStop(1, 'rgba(4,3,10,0.55)');
  g.fillStyle = vg;
  g.fillRect(0, 0, size, size);

  return srgbTex(c);
}

/* dark monolithic slab top plate with etched circuit lines */
function makeTopTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = '#0b0918';
  g.fillRect(0, 0, size, size);

  for (let i = 0; i < 46; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = rnd(18, 80);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, Math.random() < 0.6 ? 'rgba(4,3,10,0.28)' : 'rgba(70,54,140,0.14)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // inlaid panel seams
  g.strokeStyle = 'rgba(126,102,224,0.24)';
  g.lineWidth = 1.4;
  g.strokeRect(14, 18, size - 28, size - 36);
  g.beginPath();
  g.moveTo(size / 2, 18); g.lineTo(size / 2, size - 18);
  g.moveTo(14, size / 2); g.lineTo(size - 14, size / 2);
  g.stroke();

  // circuit traces
  g.strokeStyle = 'rgba(150,124,246,0.34)';
  g.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const sx = 26 + frand(i * 2.7) * (size - 52);
    const sy = 26 + frand(i * 4.1 + 1.3) * (size - 52);
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + (frand(i * 1.9) - 0.5) * 72, sy);
    g.lineTo(sx + (frand(i * 1.9) - 0.5) * 72, sy + (frand(i * 3.3) - 0.5) * 72);
    g.stroke();
    g.fillStyle = 'rgba(196,168,255,0.5)';
    g.beginPath();
    g.arc(sx, sy, 2.2, 0, Math.PI * 2);
    g.fill();
  }

  // faint central glyph
  g.strokeStyle = 'rgba(196,168,255,0.3)';
  g.lineWidth = 2;
  g.save();
  g.translate(size / 2, size / 2);
  g.rotate(Math.PI / 4);
  g.strokeRect(-22, -22, 44, 44);
  g.restore();

  return srgbTex(c);
}

/* front-face neon etching: outline triangle, bars, diamond, rune glyphs */
function makeFrontTexture() {
  const W = 1024;
  const H = 128;
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  g.lineJoin = 'miter';
  g.lineCap = 'square';
  g.shadowColor = 'rgba(255,255,255,0.9)';

  // outline triangle
  g.shadowBlur = 14;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(92, 22);
  g.lineTo(136, 92);
  g.lineTo(48, 92);
  g.closePath();
  g.stroke();
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(92, 48);
  g.lineTo(108, 76);
  g.lineTo(76, 76);
  g.closePath();
  g.stroke();

  // horizontal bars
  g.shadowBlur = 10;
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(170, 46); g.lineTo(345, 46); g.stroke();
  g.globalAlpha = 0.62;
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(170, 80); g.lineTo(270, 80); g.stroke();
  g.globalAlpha = 1;

  // diamond node
  g.save();
  g.translate(392, 64);
  g.rotate(Math.PI / 4);
  g.lineWidth = 5;
  g.strokeRect(-15, -15, 30, 30);
  g.fillRect(-4.5, -4.5, 9, 9);
  g.restore();

  // rune glyphs
  g.lineWidth = 5;
  g.shadowBlur = 9;
  for (let k = 0; k < 8; k++) {
    const ox = 452 + k * 70;
    const oy = 64;
    const s = k * 13.7 + 3;
    const kind = Math.floor(frand(s + 0.4) * 5);
    g.beginPath();
    if (kind === 0) {
      g.moveTo(ox - 13, oy - 24); g.lineTo(ox, oy + 4); g.lineTo(ox + 13, oy - 24);
      g.moveTo(ox, oy + 4); g.lineTo(ox, oy + 26);
    } else if (kind === 1) {
      g.moveTo(ox - 14, oy - 22); g.lineTo(ox + 14, oy - 22); g.lineTo(ox - 6, oy + 20); g.lineTo(ox + 12, oy + 20);
      g.moveTo(ox + 2, oy - 6); g.lineTo(ox + 14, oy - 6);
    } else if (kind === 2) {
      g.moveTo(ox - 12, oy - 24); g.lineTo(ox + 10, oy - 4); g.lineTo(ox - 12, oy + 14);
      g.moveTo(ox + 2, oy + 22); g.lineTo(ox + 14, oy + 22);
    } else if (kind === 3) {
      g.arc(ox, oy - 6, 13, 0, Math.PI * 2);
      g.moveTo(ox, oy + 8); g.lineTo(ox, oy + 26);
      g.moveTo(ox - 10, oy + 18); g.lineTo(ox + 10, oy + 18);
    } else {
      g.moveTo(ox - 14, oy - 26); g.lineTo(ox - 14, oy + 16);
      g.moveTo(ox - 14, oy - 10); g.lineTo(ox + 12, oy - 24);
      g.moveTo(ox - 14, oy + 2); g.lineTo(ox + 14, oy + 18);
      g.moveTo(ox + 10, oy + 18); g.lineTo(ox + 10, oy + 28);
    }
    if (frand(s + 2.1) < 0.42) g.closePath();
    g.stroke();
  }
  return srgbTex(c);
}

/* large hologlyph sigils that drift behind the play field */
function makeSigilTexture(variant) {
  const size = 256;
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  g.strokeStyle = '#ffffff';
  g.fillStyle = '#ffffff';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(255,255,255,0.95)';
  g.shadowBlur = 14;
  const v = variant % 4;

  function diamond(r) {
    g.beginPath();
    g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0);
    g.closePath();
    g.stroke();
  }

  if (v === 0) {
    g.lineWidth = 5; diamond(96); diamond(64);
    g.lineWidth = 3; diamond(30);
    g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); g.fill();
    g.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      g.beginPath();
      g.moveTo(Math.cos(a) * 104, Math.sin(a) * 104);
      g.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
      g.stroke();
    }
  } else if (v === 1) {
    g.lineWidth = 5;
    g.beginPath(); g.arc(0, 0, 98, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 84, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(0, -68); g.lineTo(64, 42); g.lineTo(-64, 42);
    g.closePath(); g.stroke();
    g.beginPath(); g.arc(0, 6, 12, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.3;
      g.beginPath();
      g.moveTo(Math.cos(a) * 100, Math.sin(a) * 100);
      g.lineTo(Math.cos(a) * 116, Math.sin(a) * 116);
      g.stroke();
    }
  } else if (v === 2) {
    g.lineWidth = 5;
    for (let k = 0; k < 3; k++) {
      const r = 104 - k * 26;
      g.beginPath();
      g.moveTo(-r, 22); g.lineTo(0, -r * 0.72); g.lineTo(r, 22);
      g.stroke();
    }
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-70, 62); g.quadraticCurveTo(0, 88, 70, 62);
    g.stroke();
    g.beginPath(); g.arc(0, 46, 6, 0, Math.PI * 2); g.fill();
  } else {
    g.lineWidth = 5;
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 - Math.PI / 2;
      const x = Math.cos(a) * 100, y = Math.sin(a) * 100;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.closePath(); g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-100, 0); g.lineTo(100, 0);
    g.moveTo(0, -100); g.lineTo(0, 100);
    g.stroke();
    g.lineWidth = 4;
    diamond(46);
    g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
  }

  // drifting rune ticks around the rim
  g.shadowBlur = 8;
  g.lineWidth = 3.5;
  for (let i = 0; i < 10; i++) {
    const a = frand(v * 7.3 + i * 2.9) * Math.PI * 884;
    const r = 118;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (frand(i * 3.1 + v) - 0.5) * 12, y + (frand(i * 5.7 + v) - 0.5) * 12);
    g.stroke();
  }

  const t = srgbTex(c);
  return t;
}

function makeNumberTexture(n) {
  const c = makeCanvas(256, 128);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 128);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(226,212,255,0.92)';
  if ('letterSpacing' in g) g.letterSpacing = '6px';
  g.font = '600 68px ' + FONT;
  g.fillText(pad3(n), 128, 52);
  if ('letterSpacing' in g) g.letterSpacing = '9px';
  g.fillStyle = 'rgba(196,166,255,0.62)';
  g.font = '500 17px ' + FONT;
  g.fillText('FLOOR', 128, 104);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  return srgbTex(c);
}

function numberTexture(n) {
  if (numCache.has(n)) return numCache.get(n);
  const t = makeNumberTexture(n);
  numCache.set(n, t);
  numOrder.push(n);
  if (numOrder.length > 260) {
    const old = numOrder.shift();
    const ot = numCache.get(old);
    if (ot) ot.dispose();
    numCache.delete(old);
  }
  return t;
}

/* ---- geometry + materials --------------------------------------- */

function buildGeometry() {
  GEO.box = new THREE.BoxGeometry(1, 1, 1);
  GEO.plane = new THREE.PlaneGeometry(1, 1);
  GEO.octa = new THREE.OctahedronGeometry(1, 0);
  GEO.sphere = new THREE.SphereGeometry(1, 18, 12);
  GEO.torso = new THREE.CapsuleGeometry(0.062, 0.1, 4, 12);
  GEO.cyl = new THREE.CylinderGeometry(1, 1, 1, 32);
  GEO.cylLo = new THREE.CylinderGeometry(1, 1, 1, 12);
  GEO.ring = new THREE.TorusGeometry(1, 0.06, 8, 56);
  GEO.torus = new THREE.TorusGeometry(1, 0.16, 8, 24);
  GEO.cone = new THREE.ConeGeometry(1, 1, 14);
}

function slabMat(tintHex) {
  return new THREE.MeshStandardMaterial({
    color: 0x08070f,
    roughness: 0.34,
    metalness: 0.58,
    emissive: new THREE.Color(tintHex),
    emissiveIntensity: 0.9,
    side: THREE.DoubleSide
  });
}

function buildMaterials() {
  glowTex = makeGlowTexture();
  shadowTex = makeShadowTexture();
  backdropTex = makeBackdrop(ZONES[0]);
  topTex = makeTopTexture();
  frontTex = makeFrontTexture();

  MAT.backdrop = new THREE.MeshBasicMaterial({
    map: backdropTex, fog: false, depthWrite: false, toneMapped: false, transparent: true, opacity: 1
  });
  MAT.backdropB = new THREE.MeshBasicMaterial({
    map: null, fog: false, depthWrite: false, transparent: true, opacity: 0, toneMapped: false
  });

  MAT.col = new THREE.MeshStandardMaterial({
    color: 0x1a143c, roughness: 0.66, metalness: 0.4, emissive: 0x0c0724, emissiveIntensity: 0.55
  });
  MAT.collar = new THREE.MeshStandardMaterial({
    color: 0x322566, roughness: 0.46, metalness: 0.56, emissive: 0x190c3a, emissiveIntensity: 0.85
  });
  MAT.pod = new THREE.MeshStandardMaterial({
    color: 0x181030, roughness: 0.66, metalness: 0.48, emissive: 0x0a0618, emissiveIntensity: 0.6
  });
  MAT.pipe = new THREE.MeshStandardMaterial({
    color: 0x2a2060, roughness: 0.36, metalness: 0.76, emissive: 0x100a2c, emissiveIntensity: 0.6
  });
  MAT.beam = new THREE.MeshStandardMaterial({
    color: 0x0d0a1d, roughness: 0.82, metalness: 0.4, emissive: 0x050310, emissiveIntensity: 0.45
  });

  MAT.slitV = new THREE.MeshBasicMaterial({ color: 0xb58cff, toneMapped: false });
  MAT.slitP = new THREE.MeshBasicMaterial({ color: 0xff5fb0, toneMapped: false });
  MAT.slitW = new THREE.MeshBasicMaterial({ color: 0xf0e2ff, toneMapped: false });

  MAT.slab = {
    solid: slabMat(0x06040f),
    start: slabMat(0x0b0822),
    move: slabMat(0x190622),
    vmove: slabMat(0x061326),
    crumble: slabMat(0x1e0513),
    spring: slabMat(0x071823)
  };
  MAT.top = new THREE.MeshStandardMaterial({
    map: topTex, color: 0xffffff, roughness: 0.44, metalness: 0.5,
    emissiveMap: topTex, emissive: 0x6a52c8, emissiveIntensity: 0.24
  });
  MAT.sub = new THREE.MeshStandardMaterial({
    color: 0x0c0a19, roughness: 0.5, metalness: 0.6, emissive: 0x070512, emissiveIntensity: 0.55
  });

  MAT.edge = {};
  MAT.deco = {};
  Object.keys(EDGE_COLORS).forEach(function (k) {
    MAT.edge[k] = new THREE.MeshBasicMaterial({ color: EDGE_COLORS[k], toneMapped: false });
    MAT.deco[k] = new THREE.MeshBasicMaterial({
      map: frontTex, color: EDGE_COLORS[k], transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.95
    });
  });

  MAT.endStrip = new THREE.MeshBasicMaterial({ color: 0xff6fa5, toneMapped: false });
  MAT.stud = new THREE.MeshBasicMaterial({ color: 0xffd3ec, toneMapped: false });

  MAT.shadow = new THREE.MeshBasicMaterial({
    map: shadowTex, transparent: true, opacity: 0.44, depthWrite: false, toneMapped: false, color: 0x000000
  });
  MAT.spark = new THREE.MeshBasicMaterial({ color: 0xf2fdff, toneMapped: false });
  MAT.sparkCyan = new THREE.MeshBasicMaterial({
    color: 0x5cecff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending,
    depthWrite: false, depthTest: false, toneMapped: false
  });
  MAT.sparkMagenta = new THREE.MeshBasicMaterial({
    color: 0xff5fe0, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending,
    depthWrite: false, depthTest: false, toneMapped: false
  });
  MAT.sparkWire = new THREE.MeshBasicMaterial({
    color: 0xb4f6ff, wireframe: true, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false
  });
  MAT.sparkGlow = new THREE.SpriteMaterial({
    map: glowTex, color: 0xb388ff, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.82, toneMapped: false
  });
  MAT.playerGlow = new THREE.SpriteMaterial({
    map: glowTex, color: 0xb388ff, transparent: true, blending: THREE.AdditiveBlending,
    depthWrite: false, opacity: 0.34, toneMapped: false
  });
  MAT.ink = new THREE.MeshBasicMaterial({ color: 0x04030a });
}

/* ---- lights + megastructure ------------------------------------- */

function buildLights() {
  hemiLight = new THREE.HemisphereLight(0xa58cff, 0x0b0618, 0.92);
  scene.add(hemiLight);

  keyLight = new THREE.DirectionalLight(0xe2d0ff, 1.8);
  keyLight.position.set(4.5, 7, 9);
  scene.add(keyLight);

  rimLight = new THREE.DirectionalLight(0x8a5cff, 1.3);
  rimLight.position.set(-7, 3, -4);
  scene.add(rimLight);

  rimLight2 = new THREE.DirectionalLight(0xff5fc0, 0.85);
  rimLight2.position.set(6, -2, 3);
  scene.add(rimLight2);

  torch = new THREE.PointLight(0xb794ff, 7.2, 9.0, 2);
  torch.position.set(0, 0.75, 2.2);
  scene.add(torch);
}

// megastructure skyline: hero column + inner flanks + outer giants + hazy distant towers
const COLS = [
  { x: 0.12,  z: -5.30,  r: 2.05, collar: 6.1, ring: 2.95, slitV: 2.30, slitP: 3.70, slitW: 5.30, pod: 4.80, ph: 0.0, dens: 1.00 },
  { x: -3.15, z: -3.00,  r: 1.12, collar: 5.5, ring: 2.55, slitV: 2.40, slitP: 3.80, slitW: 5.60, pod: 4.30, ph: 1.7, dens: 0.86 },
  { x: 3.35,  z: -3.60,  r: 1.34, collar: 5.8, ring: 2.70, slitV: 2.35, slitP: 3.70, slitW: 5.40, pod: 4.60, ph: 3.1, dens: 0.90 },
  { x: -5.35, z: -7.60,  r: 1.85, collar: 6.6, ring: 3.20, slitV: 2.70, slitP: 4.20, slitW: 6.00, pod: 5.20, ph: 4.4, dens: 0.95 },
  { x: 5.50,  z: -8.20,  r: 2.00, collar: 6.8, ring: 3.30, slitV: 2.80, slitP: 4.40, slitW: 6.20, pod: 5.40, ph: 5.6, dens: 0.95 },
  { x: -2.60, z: -13.50, r: 2.10, collar: 7.4, ring: 3.60, slitV: 3.10, slitP: 4.80, slitW: 6.80, pod: 6.00, ph: 2.3, dens: 0.90 },
  { x: 4.30,  z: -14.50, r: 2.30, collar: 7.8, ring: 3.80, slitV: 3.20, slitP: 5.00, slitW: 7.00, pod: 6.20, ph: 0.9, dens: 0.90 }
];

function makeItems(key, base, offset, minCount) {
  const out = [];
  const off = offset || 0;
  const mc = minCount === undefined ? 3 : minCount;
  for (let ci = 0; ci < COLS.length; ci++) {
    const c = COLS[ci];
    const n = Math.max(mc, Math.round(base * c.r * (c.dens || 1)));
    const sp = c[key];
    for (let i = 0; i < n; i++) {
      out.push({
        ci: ci, base: i * sp + c.ph + off, span: n * sp,
        seed: (ci + 1) * 100 + i * 7 + Math.round(off * 10)
      });
    }
  }
  return out;
}

const ITEMS = {
  collars: makeItems('collar', 3.9, 0, 3),
  rings: makeItems('ring', 6.6, 0.4, 5),
  slitsV: makeItems('slitV', 12.0, 0.2, 9),
  slitsP: makeItems('slitP', 7.2, 1.1, 5),
  slitsW: makeItems('slitW', 4.8, 2.3, 4),
  slitsH: makeItems('slitW', 2.3, 3.9, 2),
  pods: makeItems('pod', 4.2, 0.7, 3)
};

function instanced(geo, mat, count) {
  const m = new THREE.InstancedMesh(geo, mat, count);
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

function buildArchitecture() {
  arch = {};

  // distant megastructure backdrop
  const back = new THREE.Mesh(GEO.plane, MAT.backdrop);
  back.scale.set(19, 28, 1);
  back.position.set(0, 0, -11.5);
  back.renderOrder = -10;
  scene.add(back);
  arch.backdrop = back;
  const back2 = new THREE.Mesh(GEO.plane, MAT.backdropB);
  back2.scale.set(19, 28, 1);
  back2.position.set(0, 0, -11.45);
  back2.renderOrder = -9;
  back2.visible = false;
  scene.add(back2);
  arch.back2 = back2;
  arch.backOld = null;
  arch.backFade = 0;
  arch.backActive = false;

  // fog bloom layers floating in front of the columns, behind the play field
  function addHaze(color, opacity, x, y, z, sx, sy) {
    const mat = new THREE.MeshBasicMaterial({
      map: glowTex, color: color, transparent: true, opacity: opacity,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false
    });
    const m = new THREE.Mesh(GEO.plane, mat);
    m.scale.set(sx, sy, 1);
    m.position.set(x, y, z);
    m.renderOrder = -5;
    scene.add(m);
    return m;
  }
  arch.haze = [
    addHaze(0x6438ff, 0.25, 0.0, -3.5, -2.09, 13.8, 10.2),
    addHaze(0xff5fb0, 0.11, 0.6, -4.3, -2.07, 8.6, 5.2),
    addHaze(0x3f2ab8, 0.11, -2.3, 3.6, -2.08, 9.6, 7.0),
    addHaze(0x7046ff, 0.09, 2.4, 2.4, -2.08, 7.6, 7.2)
  ];

  // megastructure columns
  arch.cols = instanced(GEO.cyl, MAT.col, COLS.length);
  COLS.forEach(function (c, i) {
    dummy.position.set(c.x, 0, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.r, 70, c.r);
    dummy.updateMatrix();
    arch.cols.setMatrixAt(i, dummy.matrix);
  });
  arch.cols.instanceMatrix.needsUpdate = true;

  arch.collars = instanced(GEO.cyl, MAT.collar, ITEMS.collars.length);
  arch.rings = instanced(GEO.ring, MAT.pipe, ITEMS.rings.length);
  arch.slitsV = instanced(GEO.box, MAT.slitV, ITEMS.slitsV.length);
  arch.slitsP = instanced(GEO.box, MAT.slitP, ITEMS.slitsP.length);
  arch.slitsW = instanced(GEO.box, MAT.slitW, ITEMS.slitsW.length);
  arch.slitsH = instanced(GEO.box, MAT.slitV, ITEMS.slitsH.length);
  arch.pods = instanced(GEO.box, MAT.pod, ITEMS.pods.length);

  // megastructure cross-bridges and distant girders
  MAT.walkLight = new THREE.MeshBasicMaterial({ color: 0x8f6bff, toneMapped: false });
  arch.bridgeLights = instanced(GEO.box, MAT.walkLight, 4);
  arch.bridges = instanced(GEO.box, MAT.beam, 4);
  arch.beams = instanced(GEO.box, MAT.beam, 4);

  // pipes hugging every column flank (static vertical runs)
  const pipes = [];
  COLS.forEach(function (c) {
    const k = c.r / 2.05;
    pipes.push([c.x - c.r - 0.14 * k, c.z + 0.40 * k, 0.07 * k]);
    pipes.push([c.x - c.r * 0.72, c.z + 0.56 * k, 0.042 * k]);
    pipes.push([c.x + c.r + 0.16 * k, c.z + 0.42 * k, 0.075 * k]);
    pipes.push([c.x + c.r * 0.78, c.z + 0.58 * k, 0.04 * k]);
    pipes.push([c.x - c.r * 1.01, c.z + 0.08 * k, 0.034 * k]);
    pipes.push([c.x + c.r * 1.01, c.z + 0.06 * k, 0.034 * k]);
  });
  arch.pipesDefs = pipes;
  arch.pipes = instanced(GEO.cylLo, MAT.pipe, pipes.length);
  pipes.forEach(function (p, i) {
    dummy.position.set(p[0], 0, p[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(p[2], 70, p[2]);
    dummy.updateMatrix();
    arch.pipes.setMatrixAt(i, dummy.matrix);
  });
  arch.pipes.instanceMatrix.needsUpdate = true;

  // hologlyphs drifting behind the play field
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: makeSigilTexture(i % 4), transparent: true, opacity: 0.18, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
      color: i % 2 ? 0xff86cf : 0x9d84ff
    });
    const plane = new THREE.Mesh(GEO.plane, mat);
    plane.userData = {
      x: (i % 2 === 0 ? -1 : 1) * (2.2 + (i % 3) * 0.34),
      z: -1.9 - (i % 2) * 0.1,
      ph: i * 1.9,
      spin: (i % 2 ? -1 : 1) * (0.05 + (i % 3) * 0.025),
      size: 1.55 + (i % 3) * 0.34
    };
    plane.position.z = plane.userData.z;
    plane.renderOrder = 1;
    scene.add(plane);
    sigilPlanes.push(plane);
  }

  // milestone ghost number
  milestoneCanvas = makeCanvas(512, 256);
  milestoneTex = new THREE.CanvasTexture(milestoneCanvas);
  milestoneTex.colorSpace = THREE.SRGBColorSpace;
  milestoneMat = new THREE.MeshBasicMaterial({
    map: milestoneTex, transparent: true, opacity: 0.06, depthWrite: false, toneMapped: false, color: 0xd9c8ff
  });
  milestonePlane = new THREE.Mesh(GEO.plane, milestoneMat);
  milestonePlane.scale.set(4.3, 2.15, 1);
  milestonePlane.position.set(0, -0.2, -2.03);
  milestonePlane.renderOrder = 2;
  scene.add(milestonePlane);
  drawMilestone(0);

  // floating dust motes
  for (let i = 0; i < DUST_N; i++) {
    dustMeta.push({
      x: rnd(-4.7, 4.7), z: rnd(-2.4, 1.0), y0: rnd(0, 44),
      speed: rnd(0.3, 0.9), sway: rnd(0.15, 0.5), ph: rnd(0, Math.PI * 2)
    });
    dustPos[i * 3] = dustMeta[i].x;
    dustPos[i * 3 + 1] = 0;
    dustPos[i * 3 + 2] = dustMeta[i].z;
  }
  dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowTex, color: 0xb794ff, size: 0.085, sizeAttenuation: true, transparent: true,
    opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  });
  arch.dustMat = dustMat;
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  scene.add(dust);
  arch.dust = dust;
}

function drawMilestone(n) {
  if (!milestoneCanvas) return;
  const g = milestoneCanvas.getContext('2d');
  g.clearRect(0, 0, 512, 256);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = '10px';
  g.fillStyle = ZONES[zoneTarget].msText;
  g.font = '300 172px ' + FONT;
  g.fillText(pad3(n), 260, 108);
  if ('letterSpacing' in g) g.letterSpacing = '16px';
  g.fillStyle = ZONES[zoneTarget].msSub;
  g.font = '500 26px ' + FONT;
  g.fillText('FLOOR', 264, 220);
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  milestoneTex.needsUpdate = true;
  milestoneShown = n;
}

const numMats = new Map();

function numberMaterial(n) {
  if (numMats.has(n)) return numMats.get(n);
  const m = new THREE.MeshBasicMaterial({
    map: numberTexture(n), transparent: true, depthWrite: false, toneMapped: false,
    opacity: 0.88, color: 0xd9c8ff
  });
  numMats.set(n, m);
  return m;
}

/* ---- floating monolith slabs ------------------------------------ */

function buildPlatformView(p) {
  const type = p.type;
  const edgeKey = EDGE_COLORS[type] ? type : 'solid';
  const w = p.w * S;
  const d = Math.max(1.08, Math.min(PLAT_DEPTH, w * 1.18));
  const TH = 0.34;               // nominal slab thickness used by type extras
  const front = d / 2;
  const g = new THREE.Group();
  const hw = w / 2;
  const shapeInfo = shapeInfoFor(p);
  const prof = PLAT_PROFILES[shapeInfo.shape] || PLAT_PROFILES.slab;
  const flip = shapeInfo.flip;
  const bodyD = Math.max(0.9, d - 0.06);
  const frontBody = bodyD / 2;
  const disposables = [];

  // silhouette hull: the profile is extruded through the slab depth, so every
  // floor keeps the same flat walkable top while its underside changes shape
  const contour = [];
  for (let i = 0; i < prof.pts.length; i++) {
    contour.push(new THREE.Vector2(prof.pts[i][0] * hw * flip, prof.pts[i][1]));
  }
  contour.reverse();
  const bodyGeo = new THREE.ExtrudeGeometry(new THREE.Shape(contour), {
    depth: bodyD, bevelEnabled: false, curveSegments: 1, steps: 1
  });
  bodyGeo.translate(0, 0, -bodyD / 2);
  disposables.push(bodyGeo);
  const body = new THREE.Mesh(bodyGeo, MAT.slab[edgeKey] || MAT.slab.solid);
  g.add(body);

  // neon trim tracing the lower silhouette edges on the front face
  for (let gi = 0; gi < prof.glow.length; gi++) {
    const i = prof.glow[gi];
    const j = (i + 1) % prof.pts.length;
    const ax = prof.pts[i][0] * hw * flip;
    const ay = prof.pts[i][1];
    const bx = prof.pts[j][0] * hw * flip;
    const by = prof.pts[j][1];
    const len = Math.hypot(bx - ax, by - ay);
    if (len < 0.03) continue;
    const trim = new THREE.Mesh(GEO.box, MAT.edge[edgeKey]);
    trim.scale.set(len, 0.018, 0.022);
    trim.position.set((ax + bx) / 2, (ay + by) / 2, frontBody + 0.007);
    trim.rotation.z = Math.atan2(by - ay, bx - ax);
    g.add(trim);
  }

  // neon edge frame around the top lip
  const edge = new THREE.Mesh(GEO.box, MAT.edge[edgeKey]);
  edge.scale.set(w + 0.05, 0.036, d + 0.05);
  edge.position.y = -0.018;
  g.add(edge);

  // top plate
  const top = new THREE.Mesh(GEO.box, MAT.top);
  top.scale.set(w - 0.02, 0.03, d - 0.02);
  top.position.y = 0.014;
  g.add(top);

  // per-archetype understructure and glowing accents
  if (shapeInfo.shape === 'slab') {
    const sub = new THREE.Mesh(GEO.box, MAT.sub);
    sub.scale.set(w * 0.76, 0.14, d * 0.72);
    sub.position.y = -0.41;
    g.add(sub);
    const sub2 = new THREE.Mesh(GEO.box, MAT.sub);
    sub2.scale.set(w * 0.46, 0.1, d * 0.46);
    sub2.position.y = -0.53;
    g.add(sub2);
  } else if (shapeInfo.shape === 'dais') {
    const base = new THREE.Mesh(GEO.box, MAT.sub);
    base.scale.set(w * 0.5, 0.08, d * 0.5);
    base.position.y = -0.8;
    g.add(base);
  } else if (shapeInfo.shape === 'wedge') {
    const shard = new THREE.Mesh(GEO.octa, MAT.edge[edgeKey]);
    shard.scale.set(0.045, 0.085, 0.045);
    shard.position.set(0.18 * hw * flip, -0.93, frontBody * 0.4);
    g.add(shard);
  } else if (shapeInfo.shape === 'crystal') {
    const gem = new THREE.Mesh(GEO.octa, MAT.edge[edgeKey]);
    gem.scale.set(0.055, 0.11, 0.055);
    gem.position.set(0, -0.97, frontBody * 0.3);
    g.add(gem);
  } else if (shapeInfo.shape === 'gate') {
    const cable = new THREE.Mesh(GEO.box, MAT.edge[edgeKey]);
    cable.scale.set(0.014, 0.15, 0.014);
    cable.position.set(0, -0.365, 0.02);
    g.add(cable);
    const core = new THREE.Mesh(GEO.octa, MAT.edge[edgeKey]);
    core.scale.set(0.07, 0.11, 0.07);
    core.position.set(0, -0.5, 0.04);
    g.add(core);
    for (let s = -1; s <= 1; s += 2) {
      const foot = new THREE.Mesh(GEO.box, MAT.sub);
      foot.scale.set(w * 0.16, 0.07, d * 0.8);
      foot.position.set(s * 0.76 * hw * flip, -0.735, 0);
      g.add(foot);
    }
  } else if (shapeInfo.shape === 'anvil') {
    const plinth = new THREE.Mesh(GEO.box, MAT.sub);
    plinth.scale.set(w * 0.6, 0.07, d * 0.6);
    plinth.position.y = -0.75;
    g.add(plinth);
  } else if (shapeInfo.shape === 'lantern') {
    const slot = new THREE.Mesh(GEO.box, MAT.endStrip);
    slot.scale.set(0.03, 0.16, 0.012);
    slot.position.set(0, -0.7, frontBody + 0.006);
    g.add(slot);
    const core = new THREE.Mesh(GEO.octa, MAT.edge[edgeKey]);
    core.scale.set(0.065, 0.1, 0.05);
    core.position.set(0, -0.7, frontBody + 0.03);
    g.add(core);
  }

  // etched neon front plate: triangle, bars, runes
  if (prof.decoW > 0) {
    const decoH = prof.decoH || 0.18;
    const deco = new THREE.Mesh(GEO.plane, MAT.deco[edgeKey]);
    deco.scale.set(w * prof.decoW, decoH, 1);
    deco.position.set((prof.decoX || 0) * hw * flip, -decoH / 2 - 0.02, frontBody + 0.012);
    g.add(deco);
  }

  // short pink light strips at the top corners
  for (let s = -1; s <= 1; s += 2) {
    const strip = new THREE.Mesh(GEO.box, MAT.endStrip);
    strip.scale.set(0.026, 0.12, 0.034);
    strip.position.set(s * (w / 2 + 0.017), -0.075, frontBody + 0.008);
    g.add(strip);
  }

  if (edgeKey === 'spring') {
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(GEO.torus, MAT.edge.spring);
      ring.scale.setScalar(0.135 - i * 0.018);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.055 + i * 0.06, -d * 0.2);
      g.add(ring);
    }
  } else if (edgeKey === 'crumble') {
    for (let i = 0; i < 2; i++) {
      const crack = new THREE.Mesh(GEO.box, MAT.edge.crumble);
      crack.scale.set(w * (0.58 - i * 0.16), 0.012, 0.022);
      crack.position.set((i ? -1 : 1) * w * 0.1, 0.034, 0.08 - i * d * 0.26);
      crack.rotation.y = (i ? -1 : 1) * 0.5;
      g.add(crack);
    }
  } else if (edgeKey === 'move') {
    const rail = new THREE.Mesh(GEO.box, MAT.edge.move);
    rail.scale.set(w * 0.74, 0.034, 0.06);
    rail.position.set(0, -TH - 0.13, front * 0.4);
    g.add(rail);
    for (let s = -1; s <= 1; s += 2) {
      const notch = new THREE.Mesh(GEO.box, MAT.edge.move);
      notch.scale.set(0.06, 0.06, 0.06);
      notch.position.set(s * w * 0.36, -TH - 0.1, front * 0.4);
      g.add(notch);
    }
  } else if (edgeKey === 'vmove') {
    const piston = new THREE.Mesh(GEO.cylLo, MAT.edge.vmove);
    piston.scale.set(0.055, 0.34, 0.055);
    piston.position.set(0, -TH - 0.22, 0);
    g.add(piston);
    const collar = new THREE.Mesh(GEO.cylLo, MAT.sub);
    collar.scale.set(0.09, 0.055, 0.09);
    collar.position.set(0, -TH - 0.085, 0);
    g.add(collar);
  }

  // glowing grip studs along the front lip of two-hand (mantle) slabs
  if (p.style === 'mantle') {
    const sx = Math.max(0.075, Math.min(0.2, w * 0.16));
    for (let s = -1; s <= 1; s += 2) {
      const stud = new THREE.Mesh(GEO.sphere, MAT.stud);
      stud.scale.set(0.03, 0.022, 0.034);
      stud.position.set(s * sx, 0.042, front - 0.062);
      g.add(stud);
    }
    const gripBar = new THREE.Mesh(GEO.box, MAT.edge[edgeKey]);
    gripBar.scale.set(sx * 2 - 0.05, 0.01, 0.022);
    gripBar.position.set(0, 0.033, front - 0.05);
    g.add(gripBar);
  }

  // floor tag painted on the top plate
  let numberPlane = null;
  if (p.index === 0 || p.index % 5 === 0) {
    numberPlane = new THREE.Mesh(GEO.plane, numberMaterial(p.index));
    numberPlane.rotation.x = -Math.PI / 2;
    numberPlane.scale.set(0.96, 0.48, 1);
    numberPlane.position.set(0, 0.035, -d * 0.25);
    g.add(numberPlane);
  }

  // point pickup: cyber-glitch shard — a core crystal, RGB-split ghosts, wire cage,
  // shaking lock-on brackets and snapping pixel debris (all animated in syncPlatforms)
  const spark = new THREE.Group();
  spark.position.set(0, 0.5, 0);
  spark.visible = false;
  g.add(spark);

  const sparkCore = new THREE.Mesh(GEO.octa, MAT.spark);
  sparkCore.scale.set(0.095, 0.15, 0.095);
  spark.add(sparkCore);

  const sparkGhostA = new THREE.Mesh(GEO.octa, MAT.sparkMagenta);
  sparkGhostA.scale.set(0.1, 0.156, 0.1);
  sparkGhostA.renderOrder = 6;
  spark.add(sparkGhostA);

  const sparkGhostB = new THREE.Mesh(GEO.octa, MAT.sparkCyan);
  sparkGhostB.scale.set(0.1, 0.156, 0.1);
  sparkGhostB.renderOrder = 6;
  spark.add(sparkGhostB);

  const sparkCage = new THREE.Mesh(GEO.octa, MAT.sparkWire);
  sparkCage.scale.set(0.155, 0.225, 0.155);
  sparkCage.renderOrder = 5;
  spark.add(sparkCage);

  const sparkReticle = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const bar = new THREE.Mesh(GEO.box, i % 2 ? MAT.sparkCyan : MAT.sparkMagenta);
    const corner = i >> 1;
    const cx = corner === 0 || corner === 3 ? -1 : 1;
    const cy = corner < 2 ? -1 : 1;
    const len = 0.075;
    const rr = 0.225;
    const horiz = i % 2 === 0;
    bar.scale.set(horiz ? len : 0.016, horiz ? 0.016 : len, 0.016);
    bar.position.set(horiz ? cx * (rr - len / 2) : cx * rr, horiz ? cy * rr : cy * (rr - len / 2), 0.03);
    bar.renderOrder = 7;
    sparkReticle.add(bar);
  }
  spark.add(sparkReticle);

  const sparkBits = [];
  for (let i = 0; i < 6; i++) {
    const bit = new THREE.Mesh(GEO.box, i % 2 ? MAT.sparkCyan : MAT.sparkMagenta);
    bit.scale.set(0.045, 0.016, 0.016);
    bit.position.set(0, 0, 0.05);
    bit.renderOrder = 7;
    spark.add(bit);
    sparkBits.push(bit);
  }

  const sparkGlow = new THREE.Sprite(MAT.sparkGlow);
  sparkGlow.scale.set(0.95, 0.95, 1);
  sparkGlow.position.set(0, 0.5, 0);
  sparkGlow.visible = false;
  g.add(sparkGlow);

  g.rotation.x = TILT;
  scene.add(g);

  const view = {
    p: p, g: g, spark: spark, sparkGlow: sparkGlow, numberPlane: numberPlane,
    sparkCore: sparkCore, sparkGhostA: sparkGhostA, sparkGhostB: sparkGhostB,
    sparkCage: sparkCage, sparkReticle: sparkReticle, sparkBits: sparkBits,
    disposables: disposables
  };
  p._omfView = view;
  views.push(view);
  return view;
}

function buildPlayer() {
  playerG = new THREE.Group();
  scene.add(playerG);

  shadowMesh = new THREE.Mesh(GEO.plane, MAT.shadow);
  shadowMesh.rotation.x = -Math.PI / 2 + TILT;
  shadowMesh.scale.set(0.64, 0.64, 1);
  shadowMesh.renderOrder = 3;
  scene.add(shadowMesh);

  buildRig();
}

// ------------------------------------------------------------------
// Climber rig (procedural fallback — hooded wraith)
// ------------------------------------------------------------------

let rig = null;
let playerG = null;
let shadowMesh = null;

const FALLBACK_CLIMBER = {
  id: 'worker', accent: '#c4a6ff', coat: '#271d4d', coatDark: '#130e2b', trim: '#e2d2ff',
  pants: '#1b1538', pantsDark: '#0f0b21', skin: '#0c091a', skinDark: '#080614',
  hat: 'hood', hatColor: '#120d28', hatDark: '#171030', goggles: false,
  pack: false, lamp: false, boots: '#0a0716', scarf: '#3b2b70', bulk: 1, tall: 1
};

function currentClimberData() {
  const c = world && world.climber;
  return c && c.id ? c : FALLBACK_CLIMBER;
}

function rigMat(mats, hex, rough, metal) {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: rough === undefined ? 0.85 : rough,
    metalness: metal === undefined ? 0.03 : metal
  });
  mats.push(m);
  return m;
}

function rigEmissive(mats, hex, intensity) {
  const m = new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    emissive: new THREE.Color(hex),
    emissiveIntensity: intensity === undefined ? 1.1 : intensity,
    roughness: 0.5,
    metalness: 0.05
  });
  mats.push(m);
  return m;
}

function partBox(parent, mat, sx, sy, sz, x, y, z) {
  const m = new THREE.Mesh(GEO.box, mat);
  m.scale.set(sx, sy, sz);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function disposeRig() {
  if (!rig) return;
  if (rig.group) playerG.remove(rig.group);
  for (let i = 0; i < rig.mats.length; i++) rig.mats[i].dispose();
  rig = null;
}

function buildRig() {
  disposeRig();

  const c = currentClimberData();
  const mats = [];
  const bulk = c.bulk || 1;

  const M = {
    coat: rigMat(mats, c.coat, 0.8),
    coatDark: rigMat(mats, c.coatDark, 0.86),
    pants: rigMat(mats, c.pants, 0.88),
    pantsDark: rigMat(mats, c.pantsDark, 0.9),
    skin: rigMat(mats, c.skin, 0.6),
    skinDark: rigMat(mats, c.skinDark, 0.65),
    hat: rigMat(mats, c.hatColor, 0.72, 0.05),
    hatDark: rigMat(mats, c.hatDark, 0.78),
    boots: rigMat(mats, c.boots, 0.45, 0.1),
    trim: rigEmissive(mats, c.trim, 1.25),
    accent: rigEmissive(mats, c.accent, 1.5),
    cape: rigMat(mats, c.scarf || c.coatDark, 0.86)
  };

  const group = new THREE.Group();
  group.scale.setScalar(1.22);
  playerG.add(group);

  const HIP_Y = 0.115;

  // Legs: hip pivot -> thigh -> knee pivot -> shin -> boot.
  const legs = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.043 * bulk, HIP_Y, 0);
    group.add(pivot);

    partBox(pivot, M.pants, 0.052 * bulk, 0.066, 0.056, 0, -0.033, 0);

    const knee = new THREE.Group();
    knee.position.set(0, -0.064, 0);
    pivot.add(knee);

    partBox(knee, M.pants, 0.046 * bulk, 0.052, 0.05, 0, -0.026, 0);
    partBox(knee, M.boots, 0.054, 0.028, 0.078, 0, -0.049, 0.013);
    partBox(knee, M.trim, 0.048, 0.007, 0.052, 0, -0.012, 0);

    legs.push({ pivot: pivot, knee: knee, side: side });
  }

  // Torso group: leans, breathes, carries hood, cloak, sigil, arms and pack.
  const torso = new THREE.Group();
  torso.position.set(0, HIP_Y, 0);
  group.add(torso);

  const chest = new THREE.Mesh(GEO.torso, M.coat);
  chest.position.set(0, 0.095, 0);
  chest.scale.set(1.08 * bulk, 0.92, 0.84);
  torso.add(chest);

  // Shoulder mantle + flared cloak skirt.
  partBox(torso, M.coatDark, 0.158 * bulk, 0.036, 0.108, 0, 0.156, 0);
  partBox(torso, M.trim, 0.105 * bulk, 0.006, 0.112, 0, 0.138, 0.0);

  const cloak = new THREE.Mesh(GEO.cone, M.coatDark);
  cloak.scale.set(0.108 * bulk, 0.165, 0.086);
  cloak.position.set(0, -0.022, -0.004);
  torso.add(cloak);

  // Glowing diamond sigil on the chest.
  const sigil = partBox(torso, M.trim, 0.052, 0.012, 0.052, 0, 0.108, 0.061);
  sigil.rotation.z = Math.PI / 4;
  const sigilCore = partBox(torso, M.accent, 0.024, 0.015, 0.024, 0, 0.108, 0.063);
  sigilCore.rotation.z = Math.PI / 4;

  if (c.pack) {
    partBox(torso, M.coatDark, 0.115, 0.14, 0.07, 0, 0.1, -0.088);
    partBox(torso, M.trim, 0.064, 0.011, 0.075, 0, 0.132, -0.089);
  }
  if (c.id === 'engineer') {
    partBox(torso, M.trim, 0.14, 0.011, 0.014, 0, 0.05, 0.074);
    partBox(torso, M.trim, 0.14, 0.011, 0.014, 0, 0.07, 0.074);
  }
  if (c.lamp) {
    partBox(torso, M.accent, 0.034, 0.026, 0.02, 0, 0.088, 0.07);
  }

  // Hood, peak, shadowed face void, glowing eyes.
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.222, 0);
  torso.add(headPivot);

  const hood = new THREE.Mesh(GEO.sphere, M.hat);
  hood.scale.set(0.076, 0.082, 0.078);
  hood.position.set(0, 0.012, -0.004);
  headPivot.add(hood);

  const peak = new THREE.Mesh(GEO.sphere, M.hat);
  peak.scale.set(0.045, 0.052, 0.05);
  peak.position.set(0, 0.062, -0.024);
  headPivot.add(peak);

  const voidFace = new THREE.Mesh(GEO.sphere, MAT.ink);
  voidFace.scale.set(0.054, 0.06, 0.03);
  voidFace.position.set(0, 0.006, 0.052);
  headPivot.add(voidFace);

  partBox(headPivot, M.accent, 0.022, 0.009, 0.008, -0.021, 0.012, 0.078);
  partBox(headPivot, M.accent, 0.022, 0.009, 0.008, 0.021, 0.012, 0.078);

  if (c.goggles) {
    partBox(headPivot, M.hatDark, 0.11, 0.022, 0.02, 0, 0.03, 0.07);
    partBox(headPivot, M.accent, 0.026, 0.016, 0.012, -0.024, 0.012, 0.083);
    partBox(headPivot, M.accent, 0.026, 0.016, 0.012, 0.024, 0.012, 0.083);
  }

  // Arms: shoulder pivot -> upper arm -> elbow pivot -> forearm -> hand.
  const arms = [];
  for (let i = 0; i < 2; i++) {
    const side = i === 0 ? -1 : 1;
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.068 * bulk, 0.178, 0);
    torso.add(pivot);

    partBox(pivot, M.coat, 0.042 * bulk, 0.062, 0.046, 0, -0.029, 0);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.058, 0);
    pivot.add(elbow);

    partBox(elbow, M.coatDark, 0.036, 0.055, 0.04, 0, -0.027, 0);
    partBox(elbow, M.skin, 0.036, 0.034, 0.038, 0, -0.064, 0.004);
    partBox(elbow, M.trim, 0.038, 0.007, 0.042, 0, -0.044, 0);

    arms.push({ pivot: pivot, elbow: elbow, side: side });
  }

  // Ragged cape tails: a chain of overlapping cloth segments trailing behind.
  const scarfSegs = [];
  for (let i = 0; i < 9; i++) {
    const seg = partBox(torso, M.cape, 0.06, 0.04, 0.05, 0, 0.16, -0.03);
    scarfSegs.push(seg);
  }

  const halo = new THREE.Sprite(MAT.playerGlow);
  halo.scale.set(0.50, 0.66, 1);
  halo.position.set(0, 0.245, -0.1);
  group.add(halo);

  rig = {
    group: group,
    mats: mats,
    parts: { torso: torso, head: headPivot, arms: arms, legs: legs, scarf: scarfSegs, halo: halo }
  };

  MAT.playerGlow.color.set(c.accent);
  MAT.playerGlow.opacity = 0.34;
}

// ------------------------------------------------------------------
// Authored climber (Blender glTF) — procedural rig stays as fallback
// ------------------------------------------------------------------

let authored = null;      // { root, matMap, gear, halo }
let mixer = null;
let clips = {};
let actionNow = null;
let actionName = '';
let landHold = 0;
let climbPhase = 0;

const TINT_KEYS = ['coat', 'coatDark', 'pants', 'pantsDark', 'skin', 'hat', 'hatDark', 'boots', 'trim', 'accent'];
const WHITE = THREE ? new THREE.Color(0xffffff) : null;

function tintMapFor(c) {
  return {
    coat: c.coat, coatDark: c.coatDark, pants: c.pants, pantsDark: c.pantsDark,
    skin: c.skin, hat: c.hatColor, hatDark: c.hatDark, boots: c.boots,
    trim: c.trim, accent: c.accent
  };
}

const GEAR_KEY = /^(acc_[a-z]+)/;

function applyTintMaps(matMap, gearList, c) {
  const tints = tintMapFor(c);
  const bright = { coat: 2.9, coatDark: 2.8, pants: 2.7, pantsDark: 2.7, hat: 2.7, hatDark: 2.6, boots: 2.2, skin: 1.25 };
  for (let i = 0; i < TINT_KEYS.length; i++) {
    const key = TINT_KEYS[i];
    const m = matMap[key];
    if (!m) continue;
    if (key === 'trim' || key === 'accent') {
      m.color.set(tints[key]);
      m.emissive.set(tints[key]);
      m.emissiveIntensity = key === 'trim' ? 1.25 : 1.6;
    } else {
      // the authored cloth is physically dark and the scene is dim; lift albedo + self-glow
      // so the hood rim, cowl, sigil ring and ragged cloak still read at game scale
      m.color.set(tints[key]).lerp(WHITE, 0.10).multiplyScalar(bright[key] || 2.2);
      m.emissive.set(tints[key]).multiplyScalar(0.30);
      m.emissiveIntensity = 1;
    }
  }

  const gear = {
    acc_hard: c.hat === 'hard',
    acc_cap: c.hat === 'cap',
    acc_helmet: c.hat === 'helmet',
    acc_beanie: c.hat === 'beanie',
    acc_goggles: !!c.goggles,
    acc_pack: !!c.pack,
    acc_lamp: !!c.lamp,
    acc_vest: c.id === 'engineer'
  };
  for (let i = 0; i < gearList.length; i++) {
    const g = gearList[i];
    const key = GEAR_KEY.exec(g.name || '');
    g.visible = !!(key && gear[key[1]]);
  }
}

function applyClimberVariant() {
  const c = currentClimberData();
  MAT.playerGlow.color.set(c.accent);
  MAT.playerGlow.opacity = 0.34;
  if (!authored) return;

  applyTintMaps(authored.matMap, authored.gear, c);
}

function playAuthored(name, fade, startAt) {
  const clip = clips[name];
  if (!clip || !mixer) return;
  if (actionName === name) return;

  const next = mixer.clipAction(clip);
  const f = fade === undefined ? 0.065 : fade;
  next.reset();
  if (startAt) next.time = startAt;
  next.enabled = true;
  next.setEffectiveWeight(1);
  next.setEffectiveTimeScale(1);

  const once = name === 'Death' || name === 'Land' || name === 'Mantle' || name === 'Hop';
  next.clampWhenFinished = once;
  next.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, once ? 1 : Infinity);

  if (actionNow && actionNow !== next) actionNow.fadeOut(f);
  if (f > 0) next.fadeIn(f); else next.setEffectiveWeight(1);

  next.play();
  actionNow = next;
  actionName = name;
}

function updateAuthored(dt, p) {
  const w = world;
  const mode = w.mode;
  const dying = mode === 'dying' || mode === 'dead';
  const idle = mode === 'menu' || mode === 'story' || mode === 'end';
  const paused = mode === 'paused';
  const speed = Math.min(1, Math.abs(p.vx) / 362);
  const c = p.climb;
  const climbName = c ? (c.type === 'mantle' ? 'Mantle' : 'Hop') : '';
  const ledgeClip = c && !dying && !idle ? clips[climbName] : null;

  if (p.squash > 0.5 && p.vy > 0 && !dying && !idle && !c) landHold = 0.13;
  else landHold = Math.max(0, landHold - dt);

  let want;
  if (dying) want = 'Death';
  else if (idle) want = 'Idle';
  else if (ledgeClip) want = climbName;
  else if (c) want = 'Climb';                  // fallback when the GLB has no ledge clip
  else if (landHold > 0) want = 'Land';
  else if (p.vy < -300) want = 'Fall';
  else want = 'Climb';

  if (want !== actionName) {
    const climbClip = clips.Climb;
    if (actionName === 'Climb' && actionNow && climbClip) {
      climbPhase = (actionNow.time % climbClip.duration) / climbClip.duration;
    }
    if (want === 'Idle' || want === 'Death') climbPhase = 0;
    // resume the climb cycle where it left off so brief landing dips don't reset the step
    const startAt = want === 'Climb' && climbClip ? climbPhase * climbClip.duration : 0;
    const fade = want === 'Death' ? 0.06 : (want === 'Mantle' || want === 'Hop' ? 0.035 : 0.075);
    playAuthored(want, fade, startAt);
  }

  if (ledgeClip && actionName === climbName && actionNow) {
    // the ledge clip is choreographed frame-exact: pose time follows traversal progress u
    const dur = ledgeClip.duration;
    const at = Math.min(dur, clamp01(c.t / c.dur) * dur);
    actionNow.setEffectiveTimeScale(0);
    actionNow.time = at;
    mixer.update(paused ? 0 : dt);        // let the short cross-fade settle
    actionNow.time = at;
    mixer.update(0);                      // pin the exact climb frame
    return;
  }

  if (actionNow) {
    if (actionName === 'Climb') {
      actionNow.setEffectiveTimeScale(0.95 + speed * 0.24 + clamp01(p.vy / 900) * 0.12);
    } else if (actionName === 'Fall') {
      actionNow.setEffectiveTimeScale(0.95 + clamp01(-p.vy / 1400) * 0.22);
    } else if (actionName === 'Land') {
      actionNow.setEffectiveTimeScale(1.15);
    } else {
      actionNow.setEffectiveTimeScale(1);
    }
  }

  mixer.update(paused ? 0 : dt);
}

async function loadAuthoredClimber() {
  try {
    const mods = await Promise.all([
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/utils/SkeletonUtils.js')
    ]);
    const loader = new mods[0].GLTFLoader();
    const gltf = await loader.loadAsync('assets/climber.glb?v=32');
    if (!gltf || !gltf.scene || !gltf.animations || !gltf.animations.length) {
      throw new Error('asset has no scene or clips');
    }

    const root = gltf.scene;
    // Measure the rest-pose geometry directly: skinned mesh node matrices follow the bones
    // and would skew a plain Box3.setFromObject().
    const box = new THREE.Box3();
    root.traverse(function (o) {
      if (!o.isMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox);
    });
    const size = new THREE.Vector3();
    box.getSize(size);
    const k = 0.60 / Math.max(0.2, size.y);
    root.scale.setScalar(k);
    root.position.set(
      -((box.min.x + box.max.x) * 0.5) * k,
      -box.min.y * k - 0.014,
      -((box.min.z + box.max.z) * 0.5) * k
    );

    const matMap = {};
    const gear = [];
    root.traverse(function (o) {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      o.castShadow = false;
      o.receiveShadow = false;
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        if (!m) continue;
        if (!matMap[m.name]) matMap[m.name] = m;
        m.side = THREE.FrontSide;
      }
      if (o.name && o.name.indexOf('acc_') === 0) gear.push(o);
    });

    const halo = new THREE.Sprite(MAT.playerGlow);
    halo.scale.set(0.62, 0.84, 1);
    halo.position.set(0, 0.30, -0.12);
    playerG.add(halo);

    if (rig && rig.group) rig.group.visible = false;
    playerG.add(root);

    authored = {
      root: root, matMap: matMap, gear: gear, halo: halo,
      k: k, px: root.position.x, py: root.position.y, pz: root.position.z
    };
    mixer = new THREE.AnimationMixer(root);
    clips = {};
    for (let i = 0; i < gltf.animations.length; i++) {
      clips[gltf.animations[i].name] = gltf.animations[i];
    }

    applyClimberVariant();
    playAuthored('Idle', 0);
    exitCompSrc = { gltf: gltf, root: root, SkeletonUtils: { clone: mods[1].clone || (mods[1].SkeletonUtils && mods[1].SkeletonUtils.clone) } };
    buildExitCompanions(gltf, root, exitCompSrc.SkeletonUtils);
    console.info('[OMF3D] authored climber online:', Object.keys(clips).join(', '));
  } catch (err) {
    console.info('[OMF3D] authored climber unavailable — procedural rig stays.', err && err.message);
  }
}

/* ---- per-frame world updates ------------------------------------ */

function cameraDistance() {
  return (world.H * S * 0.5 * ZOOM) / Math.tan(FOV * Math.PI / 360);
}

function scrollPos(it, scroll) {
  return mod(it.base - scroll + it.span * 0.5, it.span) - it.span * 0.5;
}

function layoutSlits(items, mesh, wMin, wVar, hMin, hVar, shift, scroll, capY) {
  const capped = capY !== undefined && capY !== null;
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const c = COLS[it.ci];
    const th = (frand(it.seed + shift) - 0.5) * 1.0;
    const rr = c.r + 0.025;
    const sy = scrollPos(it, scroll);
    const y = capped && sy > capY ? -999 : sy;
    dummy.position.set(
      c.x + Math.sin(th) * rr,
      y,
      c.z + Math.cos(th) * rr
    );
    dummy.rotation.set(0, th, 0);
    dummy.scale.set(
      wMin + frand(it.seed + 1.3 + shift) * wVar,
      hMin + frand(it.seed + 2.9 + shift) * hVar,
      0.04
    );
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

function updateArchitecture(camY, t, capY) {
  const scroll = camY * S;
  const capped = capY !== undefined && capY !== null;
  const cutY = function (y) { return capped && y > capY ? -999 : y; };

  // collars — broad drums stacked up each column
  for (let i = 0; i < ITEMS.collars.length; i++) {
    const it = ITEMS.collars[i];
    const c = COLS[it.ci];
    dummy.position.set(c.x, cutY(scrollPos(it, scroll)), c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.r * 1.065, 0.3, c.r * 1.065);
    dummy.updateMatrix();
    arch.collars.setMatrixAt(i, dummy.matrix);
  }
  arch.collars.instanceMatrix.needsUpdate = true;

  // rings — slim lit hoops between collars
  for (let i = 0; i < ITEMS.rings.length; i++) {
    const it = ITEMS.rings[i];
    const c = COLS[it.ci];
    dummy.position.set(c.x, cutY(scrollPos(it, scroll)), c.z);
    dummy.rotation.set(Math.PI / 2, 0, 0);
    dummy.scale.set(c.r * 1.03, c.r * 1.03, 2.4);
    dummy.updateMatrix();
    arch.rings.setMatrixAt(i, dummy.matrix);
  }
  arch.rings.instanceMatrix.needsUpdate = true;

  // window slits on the camera-facing arc of every column
  layoutSlits(ITEMS.slitsV, arch.slitsV, 0.03, 0.04, 0.13, 0.38, 0, scroll, capY);
  layoutSlits(ITEMS.slitsP, arch.slitsP, 0.026, 0.032, 0.4, 0.8, 17, scroll, capY);
  layoutSlits(ITEMS.slitsW, arch.slitsW, 0.032, 0.04, 0.09, 0.24, 31, scroll, capY);

  // sensor pods bolted to the column fronts
  for (let i = 0; i < ITEMS.pods.length; i++) {
    const it = ITEMS.pods[i];
    const c = COLS[it.ci];
    const th = (frand(it.seed + 3.3) - 0.5) * 1.15;
    const rr = c.r + 0.06;
    dummy.position.set(
      c.x + Math.sin(th) * rr,
      cutY(scrollPos(it, scroll)),
      c.z + Math.cos(th) * rr
    );
    dummy.rotation.set(0, th, 0);
    dummy.scale.set(
      0.34 + frand(it.seed + 4.1) * 0.5,
      0.5 + frand(it.seed + 5.3) * 0.75,
      0.42
    );
    dummy.updateMatrix();
    arch.pods.setMatrixAt(i, dummy.matrix);
  }
  arch.pods.instanceMatrix.needsUpdate = true;

  // slim distant girders + thick cross-bridges behind the play field
  const beamSpan = 4 * 9.4;
  for (let i = 0; i < 4; i++) {
    const y = cutY(mod(i * 9.4 - scroll + beamSpan * 0.5, beamSpan) - beamSpan * 0.5);
    dummy.position.set(0, y, -3.7);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(15.2, 0.085, 0.15);
    dummy.updateMatrix();
    arch.beams.setMatrixAt(i, dummy.matrix);
  }
  arch.beams.instanceMatrix.needsUpdate = true;

  const bridgeSpan = 4 * 13.5;
  for (let i = 0; i < 4; i++) {
    const y = cutY(mod(i * 13.5 + 3.2 - scroll + bridgeSpan * 0.5, bridgeSpan) - bridgeSpan * 0.5);
    dummy.position.set(0.3, y, -6.6);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(21, 0.46, 0.9);
    dummy.updateMatrix();
    arch.bridges.setMatrixAt(i, dummy.matrix);
    dummy.position.set(0.3, y - 0.25, -6.12);
    dummy.scale.set(19.4, 0.03, 0.03);
    dummy.updateMatrix();
    arch.bridgeLights.setMatrixAt(i, dummy.matrix);
  }
  arch.bridges.instanceMatrix.needsUpdate = true;
  arch.bridgeLights.instanceMatrix.needsUpdate = true;

  // horizontal window bands wrapping each column
  layoutSlits(ITEMS.slitsH, arch.slitsH, 0.13, 0.22, 0.022, 0.03, 43, scroll, capY);

  // hologlyphs drifting behind the play field
  const span = sigilPlanes.length * 5.7;
  for (let i = 0; i < sigilPlanes.length; i++) {
    const pl = sigilPlanes[i];
    const ud = pl.userData;
    pl.position.x = ud.x + Math.sin(t * 0.22 + ud.ph) * 0.14;
    pl.position.y = mod(i * 5.7 + ud.ph * 0.8 - scroll + span * 0.5, span) - span * 0.5;
    pl.rotation.z = ud.ph + t * ud.spin;
    pl.scale.set(ud.size, ud.size, 1);
    pl.material.opacity = 0.15 + 0.07 * Math.sin(t * 0.8 + ud.ph);
  }

  // breathing haze + blinking signage
  arch.haze[0].material.opacity = 0.24 + Math.sin(t * 0.6) * 0.028;
  arch.haze[1].material.opacity = 0.1 + Math.sin(t * 0.9 + 1.2) * 0.02;
  MAT.slitP.color.copy(Math.sin(t * 2.3) > 0.9 ? zoneNow.slitPBright : zoneNow.slitP);
  MAT.slitW.color.copy(Math.sin(t * 1.7 + 1.1) > 0.86 ? zoneNow.slitWDim : zoneNow.slitW);

  // floating dust motes
  const dspan = 44;
  for (let i = 0; i < DUST_N; i++) {
    const m = dustMeta[i];
    dustPos[i * 3] = m.x + Math.sin(t * m.sway + m.ph) * 0.32;
    dustPos[i * 3 + 1] = mod(m.y0 - scroll * (0.55 + m.speed * 0.45) + t * 0.07, dspan) - dspan * 0.5;
    dustPos[i * 3 + 2] = m.z;
  }
  dustGeo.attributes.position.needsUpdate = true;
}

function syncPlatforms(t, yShift, hideAll) {
  const w = world;
  const list = w.platforms;
  const capLogical = summitActive ? summitCapLogical : Infinity;

  for (let i = views.length - 1; i >= 0; i--) {
    const v = views[i];
    if (v.p.dead || list.indexOf(v.p) === -1) {
      scene.remove(v.g);
      if (v.disposables) {
        for (let di = 0; di < v.disposables.length; di++) v.disposables[di].dispose();
      }
      v.p._omfView = null;
      views.splice(i, 1);
    }
  }

  for (let j = 0; j < list.length; j++) {
    const p = list[j];
    if (p.dead) continue;
    if (!p._omfView) buildPlatformView(p);
  }

  for (let k = 0; k < views.length; k++) {
    const v = views[k];
    const p = v.p;
    const gy = (p.y - w.camY) * S - w.H * S * 0.5 - 0.03 - (yShift || 0);
    v.g.position.set((p.x - w.W / 2) * S, gy, PLAT_Z);
    v.g.rotation.x = TILT;
    v.g.visible = !hideAll && p.y <= capLogical;

    if (p.breaking) {
      const j2 = 1 - Math.max(0, Math.min(1, p.breakT / 0.3));
      v.g.position.x += Math.sin(t * 90 + p.index) * 0.012 * j2;
      v.g.position.y += Math.cos(t * 77 + p.index) * 0.009 * j2;
      v.g.rotation.z = Math.sin(t * 42 + p.index) * 0.02 * j2;
    } else {
      v.g.rotation.z = 0;
    }

    const visible = p.hasSpark && !p.sparkTaken;
    v.spark.visible = visible;
    v.sparkGlow.visible = visible;
    if (visible) {
      const bob = Math.sin(t * 3 + p.phase) * 0.05;
      // glitch ticks ~11 Hz with pseudo-random per-slab offsets; occasionally a hard snap
      const gt = t * 11 + p.phase * 4.1;
      const tick = Math.floor(gt);
      const tf = gt - tick;
      const h = function (n) { return hash1(n * 13.7 + tick * 9.31 + p.phase * 5.7); };
      const kick = h(1) > 0.68 && tf < 0.55 ? 1 : 0;
      const jx = (h(2) - 0.5) * 0.035 + (kick ? (h(3) - 0.5) * 0.13 : 0);
      const jy = (h(4) - 0.5) * 0.03 + (kick ? (h(5) - 0.5) * 0.08 : 0);
      v.spark.position.set(jx, 0.5 + bob + jy, 0);
      v.sparkGlow.position.set(jx * 1.5, 0.5 + bob + jy * 1.5, 0);
      const pulse = 1 + Math.sin(t * 6.2 + p.phase) * 0.1;
      const split = 0.034 + h(6) * 0.038 + kick * 0.075;
      const spin = t * 1.7 + p.phase + Math.floor(t * 4 + p.phase) * 0.35 * (kick ? 1 : 0.35);

      v.sparkCore.rotation.set(Math.sin(t * 2.1 + p.phase) * 0.2, spin, (h(7) - 0.5) * 0.25);
      v.sparkCore.scale.set(0.095 * pulse, 0.15 * pulse, 0.095 * pulse);

      v.sparkGhostA.position.set(-split, split * 0.45, 0.03);
      v.sparkGhostA.rotation.set(0.2, -spin * 1.15, -split * 4);
      v.sparkGhostA.scale.set(0.1 * pulse, 0.156 * pulse, 0.1 * pulse);

      v.sparkGhostB.position.set(split, -split * 0.45, 0.03);
      v.sparkGhostB.rotation.set(-0.2, spin * 1.15, split * 4);
      v.sparkGhostB.scale.set(0.1 * pulse, 0.156 * pulse, 0.1 * pulse);

      v.sparkCage.visible = h(8) > 0.12;
      v.sparkCage.rotation.set(0.35, -spin * 0.6, 0.25);
      const cs = (0.9 + 0.06 * pulse) * (kick ? 1.2 : 1);
      v.sparkCage.scale.set(0.155 * cs, 0.225 * cs, 0.155 * cs);

      v.sparkReticle.visible = h(11) > 0.08;
      v.sparkReticle.rotation.z = Math.floor(h(9) * 4) * Math.PI * 0.25 + (h(10) - 0.5) * 0.2;
      const rs = 0.9 + 0.12 * pulse + kick * 0.25;
      v.sparkReticle.scale.set(rs, rs, 1);

      for (let bi = 0; bi < v.sparkBits.length; bi++) {
        const bit = v.sparkBits[bi];
        const show = h(20 + bi) > (kick ? 0.18 : 0.4);
        bit.visible = show;
        if (show) {
          bit.position.set((h(30 + bi) - 0.5) * 0.72, (h(40 + bi) - 0.5) * 0.6, (h(50 + bi) - 0.5) * 0.2 + 0.04);
          const bs = 0.6 + h(60 + bi) * (kick ? 2.1 : 1.15);
          bit.scale.set(0.05 * bs, 0.02 * bs, 0.02);
          bit.rotation.z = h(70 + bi) * 0.8 - 0.4;
        }
      }

      const gs = (1.15 + Math.sin(t * 3.4 + p.phase) * 0.14) * (kick ? 1.16 : 1);
      v.sparkGlow.scale.set(gs, gs, 1);
    }
  }
}

function syncPlayer(t, dt) {
  const w = world;
  const p = w.player;
  const mode = w.mode;
  const idle = mode === 'menu' || mode === 'story' || mode === 'end';
  const dying = mode === 'dying' || mode === 'dead';
  const paused = mode === 'paused';
  const step = paused ? 0 : (dt || 0);

  const baseY = (p.y - w.camY) * S - w.H * S * 0.5;
  const px = (p.x - w.W / 2) * S;
  const standY = baseY + PLAYER_BASE * 0.014;
  const c = p.climb;
  const A = authored;

  let rootX = px;
  let rootY = standY;
  let rootZ = PLAYER_Z;
  let yawT = null;
  let climbing = false;
  let u = 0;

  if (c) {
    climbing = true;
    const type = c.type === 'mantle' ? 'mantle' : 'hop';
    const lTab = CLIMB_L[type] || CLIMB_L.hop;
    const zTab = CLIMB_Z[type] || CLIMB_Z.hop;
    const uRel = CLIMB_REL[type];
    const arrive = c.arrive;
    u = clamp01(c.t / c.dur);
    const slab = slabFrame(c.p, w.camY, w.H);
    const L = climbCurve(lTab, u, c.drop0);
    const zoff = climbCurve(zTab, u, c.drop0);

    if (PV.climbRef !== c) {
      PV.climbRef = c;
      PV.fromX = playerG.position.x;
      PV.startZ = PV.z;
      PV.target = PV.yaw;
    }

    // exact root placement that pins the baked hand-IK tips onto the slab lip
    const k = A ? A.k : 0.3266;
    const py = A ? A.py : -0.014;
    const pz = A ? A.pz : 0;
    const K = (PLAYER_BASE * k) / SCALE_NOM;
    const gripY = slab.lipY - PLAYER_BASE * py - K * (L * 0.01 - CLIMB_HAND_CONST);
    const gripZ = slab.lipZ + PLAYER_BASE * pz + K * zoff;

    if (u <= uRel) {
      // hang / pull-up: keep the body planted on the grip line in front of the slab
      // from the very first frame (no depth blend through the slab face).
      rootY = gripY;
      rootZ = gripZ;
    } else {
      // hands have released the lip: vault the rest of the way up onto the deck.
      // The body rises in front of the slab first and only swings over the top plate
      // once the hips clear the lip, so it never passes through the slab.
      const relY = slab.lipY - PLAYER_BASE * py - K * (CLIMB_REL_DROP * 0.01 - CLIMB_HAND_CONST);
      const relZ = slab.lipZ + PLAYER_BASE * pz + K * climbCurve(zTab, uRel, c.drop0);
      const k2 = smooth01((u - uRel) / Math.max(1e-4, arrive - uRel));
      rootY = standY + (relY - standY) * (1 - k2);
      const zK = smooth01(clamp01((k2 - 0.58) / 0.42));
      const zArc = Math.sin(Math.PI * zK) * 0.13;
      rootZ = PLAYER_Z + (relZ - PLAYER_Z) * (1 - zK) + zArc;
    }
    // catch slide-in: glide the visual root from the jump line onto the grip line
    const xLog = (c.p.x + c.offX - w.W / 2) * S;
    const kx = 1 - Math.pow(1 - clamp01(u / 0.14), 3);
    rootX = PV.fromX + (xLog - PV.fromX) * kx;

    // back + cape to the camera while hauling up the slab, slight 3/4 at the side edges;
    // only turn toward the next floor once both feet are on the deck.
    if (u < arrive) {
      const lean = Math.max(-1, Math.min(1, c.offX / (c.p.w * 0.5))) * 0.28;
      yawT = Math.PI + lean;
    } else {
      yawT = flightYaw(p, c.p.y + 24);
      if (yawT === null) yawT = PV.target;
    }
  } else {
    PV.climbRef = null;
    let zT = PLAYER_Z;
    if (idle) {
      rootY = standY + Math.sin(t * 2.2) * 0.02;
      yawT = 0;
    } else if (dying) {
      yawT = null;
      zT = Math.max(PLAYER_Z, PV.z - 0.6 * step);   // drift back toward the deck while collapsing
    } else {
      // rising toward a slab overhead: lean forward toward its lip instead of entering it
      let zT2 = PLAYER_Z;
      if (p.vy > 0) {
        let near = null;
        let nearGap = 1e9;
        for (let i = 0; i < w.platforms.length; i++) {
          const pf = w.platforms[i];
          if (pf.dead || pf.breaking) continue;
          const gap = pf.y - p.y;
          if (gap < 30 || gap > 280 || gap >= nearGap) continue;
          if (Math.abs(p.x - pf.x) > pf.w * 0.5 + 16) continue;
          near = pf;
          nearGap = gap;
        }
        if (near) {
          const sf = slabFrame(near, w.camY, w.H);
          const kz = smooth01((280 - nearGap) / 130);
          zT2 = PLAYER_Z + (sf.lipZ + 0.2 - PLAYER_Z) * kz;
        }
      }
      zT = zT2;
      yawT = flightYaw(p, 0);
    }
    PV.z += (zT - PV.z) * (1 - Math.exp(-16 * step));
    rootZ = PV.z;
  }

  if (yawT !== null && yawT !== undefined) PV.target = yawT;
  const yawRate = idle ? 8 : (climbing ? 16 : 12);
  if (!dying) PV.yaw += angDiff(PV.target, PV.yaw) * (1 - Math.exp(-yawRate * step));
  if (climbing) PV.z = rootZ;

  playerG.position.set(rootX, rootY, rootZ);
  playerG.rotation.y = PV.yaw;
  playerG.rotation.z = climbing ? -p.tilt * 0.15 : -p.tilt;

  const sq = climbing ? 0 : p.squash;
  const stretch = idle || climbing ? 0 : Math.max(-0.14, Math.min(0.14, p.vy / 2400));
  const base = PLAYER_BASE;
  playerG.scale.set(
    base * (1 + 0.24 * sq - stretch * 0.32),
    base * (1 - 0.27 * sq + stretch),
    base * (1 + 0.13 * sq)
  );

  const dir = p.vx > 8 ? 1 : p.vx < -8 ? -1 : (playerG.userData.dir || 1);
  playerG.userData.dir = dir;
  const speed = Math.min(1, Math.abs(p.vx) / 362);

  if (authored) {
    updateAuthored(step, p);
  } else if (rig && rig.parts) {
    const parts = rig.parts;
    const climb = idle ? 0 : (c ? 1 : clamp01(p.vy / 720));
    const fall = (idle || c) ? 0 : clamp01(-p.vy / 720);
    const land = clamp01(p.squash);
    const phase = t * (7.6 + speed * 4.4 + climb * 2.4);

    // Climbing: torso pitches into the wall, knees and elbows drive alternately.
    parts.torso.rotation.x = idle
      ? Math.sin(t * 1.4) * 0.02
      : -0.16 * climb + 0.2 * fall - land * 0.12;
    parts.torso.rotation.z = -p.tilt * 0.7 + Math.sin(phase * 0.5) * 0.02 * speed;
    parts.torso.position.y = 0.115 - land * 0.014 + (idle ? Math.sin(t * 2.1) * 0.003 : 0);

    parts.head.rotation.x = idle ? Math.sin(t * 1.1) * 0.04 - 0.03 : -0.2 * climb + 0.25 * fall;
    parts.head.rotation.z = Math.sin(t * 0.9) * (idle ? 0.03 : 0.012);

    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const arm = parts.arms[i];
      const ph = phase + (i === 0 ? Math.PI : 0);
      const reach = Math.max(0, Math.sin(ph));

      let raise = idle
        ? 0.2 + Math.sin(t * 1.5 + i * 1.6) * 0.05
        : 0.55 + climb * 1.45 + reach * 0.55;
      if (dying) raise = 1.9 + Math.sin(t * 17 + i * 2.1) * 0.55;
      else if (fall > 0.2) raise = 1.35 + fall * 0.75;

      arm.pivot.rotation.z = side * raise;
      arm.pivot.rotation.x = idle ? 0 : -Math.sin(ph) * 0.4 * (0.35 + speed * 0.65) * (1 - climb * 0.7);
      arm.elbow.rotation.x = idle
        ? 0.12 + Math.sin(t * 1.5 + i * 1.2) * 0.04
        : -0.22 - climb * (0.55 + reach * 0.5) - fall * 0.35;

      const leg = parts.legs[i];
      const lph = phase + (i === 0 ? 0 : Math.PI);
      const swing = Math.sin(lph);
      const lift = Math.max(0, swing);
      leg.pivot.rotation.x = idle ? 0.02 : -0.1 - climb * 0.2 - swing * 0.42 * (0.4 + speed * 0.6);
      leg.pivot.rotation.z = side * (idle ? 0.02 : 0.05 + climb * 0.1 + (fall > 0.25 ? 0.16 : 0));
      leg.knee.rotation.x = idle
        ? 0.05
        : 0.1 + climb * (0.4 + lift * 0.8) + speed * 0.3 * Math.max(0, swing);
      if (dying) leg.knee.rotation.x = 0.5 + Math.sin(t * 15 + i) * 0.3;
    }

    // ragged cape tails streaming behind the climb
    const segs = parts.scarf;
    for (let i = 0; i < segs.length; i++) {
      const f = i / (segs.length - 1);
      const wave = Math.sin(t * 8.5 - i * 0.82) * (0.014 + f * 0.05);
      const seg = segs[i];
      seg.position.set(
        -dir * (0.07 + f * (0.19 + 0.2 * speed)) + wave,
        0.168 - f * (0.15 + 0.03 * Math.sin(t * 6.4 - i * 0.66)),
        -0.03 - f * (0.1 + 0.08 * speed)
      );
      seg.scale.set(0.064 - f * 0.03, 0.04 - f * 0.014, 0.05 - f * 0.018);
      seg.rotation.z = wave * 2.8;
      seg.rotation.x = -0.2 - f * 0.3 + Math.sin(t * 6.1 - i * 0.6) * 0.12 * f;
    }

    parts.halo.position.set(0, 0.25 - land * 0.008, -0.1);
  }

  let best = null;
  let bestGap = 1e9;
  for (let i = 0; i < w.platforms.length; i++) {
    const pf = w.platforms[i];
    if (pf.dead) continue;
    const gap = p.y - pf.y;
    if (gap >= -10 && gap < 260 && gap < bestGap && Math.abs(p.x - pf.x) < pf.w / 2 + 42) {
      bestGap = gap;
      best = pf;
    }
  }

  if (best) {
    const sf = slabFrame(best, w.camY, w.H);
    const halfW = best.w * S * 0.5;
    const gx = (best.x - w.W / 2) * S;
    // shadow follows the real root, clamped onto the slab's top plate
    const sx = Math.max(gx - halfW + 0.07, Math.min(gx + halfW - 0.07, rootX));
    const zBack = PLAT_Z + TOP_LOCAL_Y * SIN_TILT - (sf.d / 2 - 0.04) * COS_TILT;
    const zFront = PLAT_Z + TOP_LOCAL_Y * SIN_TILT + (sf.d / 2 - 0.05) * COS_TILT;
    const sz = Math.max(zBack, Math.min(zFront, rootZ));
    const k = Math.max(0, Math.min(1, Math.max(0, p.y - best.y) / 220));
    shadowMesh.visible = true;
    shadowMesh.position.set(sx, slabSurfaceY(sf.gy, sz), sz);
    shadowMesh.rotation.x = -Math.PI / 2 + TILT;
    const ss = 0.37 + k * 0.30;
    shadowMesh.scale.set(ss, ss, 1);
    MAT.shadow.opacity = 0.44 * (1 - k * 0.74);
  } else {
    shadowMesh.visible = false;
  }

  torch.position.set(rootX, rootY + 0.55, rootZ + 1.95);
}

function syncCamera() {
  const w = world;
  const ox = w.shakeX || 0;
  const oy = w.shakeY || 0;
  const d = cameraDistance();
  cam3.position.set(-ox * S, oy * S, d);
  cam3.lookAt(-ox * S, oy * S, 0);
}

function zoneIndexFor(floor) {
  const w = world || window.__omfWorld;
  const f = Math.max(0, floor);
  if (w && w.storyMode) {
    // Story Mode: five linear 45-floor strata, no wrap; floor 225 breaks out.
    const size = w.zoneSize || 45;
    const total = Math.max(1, Math.ceil((w.storyFloors || 225) / size));
    return Math.min(total - 1, Math.floor(f / size));
  }
  return Math.floor(f / ZONE_SIZE) % ZONES.length;
}

/* ---- zone landmarks: Blender-authored GLB, recoloured + faded per zone ---- */
const LM_SPAN = 42;
const LM_PLACE = [
  { x: -1.12, y: 0.5, z: -3.95, s: 0.90, ry: 0.10 },
  { x: 1.00, y: 14.5, z: -3.74, s: 0.85, ry: -0.11 },
  { x: -0.92, y: 28.5, z: -4.06, s: 0.95, ry: 0.06 }
];
const zoneLandmarks = [];
let landmarksReady = false;

function makeLandmarkMats(z) {
  const lm = z.lm;
  const mkStd = function (hex, rough, metal) {
    return new THREE.MeshStandardMaterial({
      color: hex, roughness: rough, metalness: metal, emissive: hex, emissiveIntensity: 0.34,
      transparent: true, opacity: 0, depthWrite: true
    });
  };
  return {
    body: mkStd(lm[0], 0.42, 0.62),
    accent: mkStd(lm[1], 0.34, 0.78),
    glow: new THREE.MeshBasicMaterial({
      color: lm[2], transparent: true, opacity: 0, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    }),
    hot: new THREE.MeshBasicMaterial({
      color: lm[3], transparent: true, opacity: 0, toneMapped: false,
      blending: THREE.AdditiveBlending, depthWrite: false, fog: false
    })
  };
}

function buildZoneLandmarks(src) {
  // the glTF exporter stores each authored landmark as a group (one child mesh per material slot)
  for (let zi = 0; zi < ZONES.length; zi++) {
    const z = ZONES[zi];
    const template = src.getObjectByName('lm_' + z.id);
    if (!template) continue;
    const mats = makeLandmarkMats(z);
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);
    const parts = [];
    for (let i = 0; i < LM_PLACE.length; i++) {
      const pl = LM_PLACE[i];
      const node = template.clone(true);
      node.traverse(function (o) {
        if (!o.isMesh) return;
        o.frustumCulled = false;
        const list = Array.isArray(o.material) ? o.material : [o.material];
        let hasGlow = false;
        const mapped = list.map(function (m) {
          const nm = (m && m.name) || '';
          const role = nm.slice(nm.lastIndexOf('_') + 1);
          const mm = mats[role] || mats.body;
          if (mm === mats.glow || mm === mats.hot) hasGlow = true;
          return mm;
        });
        o.material = Array.isArray(o.material) ? mapped : mapped[0];
        o.renderOrder = hasGlow ? 2 : 1;
      });
      node.position.set(pl.x, 0, pl.z);
      node.rotation.y = pl.ry;
      node.scale.setScalar(pl.s);
      group.add(node);
      parts.push({ node: node, pl: pl });
    }
    zoneLandmarks.push({ zi: zi, id: z.id, group: group, mats: mats, parts: parts, fade: 0 });
  }
  landmarksReady = zoneLandmarks.length > 0;
}

async function loadLandmarks() {
  if (!THREE) return;
  try {
    const mod = await import('three/addons/loaders/GLTFLoader.js');
    const loader = new mod.GLTFLoader();
    const gltf = await loader.loadAsync('assets/landmarks.glb?v=1');
    buildZoneLandmarks(gltf.scene);
    console.info('[OMF3D] zone landmarks online:', zoneLandmarks.map(function (l) { return l.id; }).join(', '));
  } catch (err) {
    console.info('[OMF3D] zone landmarks unavailable — column architecture only.', err && err.message);
  }
}

function updateLandmarks(t, dt) {
  if (!landmarksReady) return;
  const scroll = world.camY * S;
  for (let si = 0; si < zoneLandmarks.length; si++) {
    const set = zoneLandmarks[si];
    const target = set.zi === zoneTarget ? 1 : 0;
    set.fade += (target - set.fade) * Math.min(1, dt * 2.8);
    if (target === 0 && set.fade < 0.006) set.fade = 0;
    const op = set.fade;
    if (op <= 0.004) { set.group.visible = false; continue; }
    set.group.visible = true;
    set.mats.body.opacity = Math.min(1, op * 1.15);
    set.mats.accent.opacity = Math.min(1, op * 1.15);
    set.mats.glow.opacity = op * (0.72 + 0.2 * Math.sin(t * 1.7 + si * 1.3));
    set.mats.hot.opacity = op * (0.68 + 0.24 * Math.sin(t * 2.3 + si * 2.1 + 1.0));
    const sc = 0.88 + 0.12 * smooth01(Math.min(1, op * 1.1));
    for (let pi = 0; pi < set.parts.length; pi++) {
      const part = set.parts[pi];
      const wy = mod(part.pl.y - scroll + LM_SPAN * 0.5, LM_SPAN) - LM_SPAN * 0.5;
      part.node.position.set(part.pl.x * sc, wy + Math.sin(t * 0.42 + pi * 2.1 + si) * 0.12, part.pl.z);
      part.node.rotation.y = part.pl.ry + Math.sin(t * 0.3 + pi * 1.7 + si) * 0.09;
      part.node.scale.setScalar(part.pl.s * sc);
    }
  }
}

function swapBackdrop(zi) {
  if (!arch || !arch.back2) return;
  const tex = makeBackdrop(ZONES[zi]);
  arch.backOld = MAT.backdrop.map;
  MAT.backdropB.map = tex;
  MAT.backdropB.needsUpdate = true;
  MAT.backdropB.opacity = 0;
  arch.back2.visible = true;
  arch.backFade = 0;
  arch.backActive = true;
}

function applyZoneColors() {
  scene.fog.color.copy(zoneNow.fog);
  scene.background.copy(zoneNow.fog);
  keyLight.color.copy(zoneNow.key);
  hemiLight.color.copy(zoneNow.hemiSky);
  hemiLight.groundColor.copy(zoneNow.hemiGnd);
  rimLight.color.copy(zoneNow.rim);
  rimLight2.color.copy(zoneNow.rim2);
  torch.color.copy(zoneNow.glow);
  MAT.col.color.copy(zoneNow.col);
  MAT.col.emissive.copy(zoneNow.colEm);
  MAT.collar.color.copy(zoneNow.collar);
  MAT.collar.emissive.copy(zoneNow.collarEm);
  MAT.pod.color.copy(zoneNow.pod);
  MAT.pod.emissive.copy(zoneNow.collarEm);
  MAT.pipe.color.copy(zoneNow.pipe);
  MAT.pipe.emissive.copy(zoneNow.colEm);
  MAT.beam.color.copy(zoneNow.beam);
  MAT.beam.emissive.copy(zoneNow.colEm);
  MAT.sub.emissive.copy(zoneNow.sub);
  MAT.top.emissive.copy(zoneNow.topEm);
  ['solid', 'start', 'move', 'vmove', 'crumble', 'spring'].forEach(function (k) {
    const cap = k.charAt(0).toUpperCase() + k.slice(1);
    const c = zoneNow['edge' + cap];
    MAT.edge[k].color.copy(c);
    MAT.deco[k].color.copy(c);
    MAT.slab[k].emissive.copy(zoneNow['slab' + cap]);
  });
  MAT.endStrip.color.copy(zoneNow.endStrip);
  MAT.stud.color.copy(zoneNow.stud);
  MAT.slitV.color.copy(zoneNow.slitV);
  MAT.sparkGlow.color.copy(zoneNow.glow);
  MAT.playerGlow.color.copy(zoneNow.glow);
  MAT.walkLight.color.copy(zoneNow.walk);
  if (arch && arch.haze) {
    arch.haze[0].material.color.copy(zoneNow.haze0);
    arch.haze[1].material.color.copy(zoneNow.haze1);
    arch.haze[2].material.color.copy(zoneNow.haze2);
    arch.haze[3].material.color.copy(zoneNow.haze3);
  }
  if (arch && arch.dustMat) arch.dustMat.color.copy(zoneNow.dust);
  if (milestoneMat) milestoneMat.color.copy(zoneNow.sigilA);
  for (let i = 0; i < sigilPlanes.length; i++) {
    sigilPlanes[i].material.color.copy(i % 2 ? zoneNow.sigilB : zoneNow.sigilA);
  }
}

function updateZone(floorReached, t, dt) {
  const zi = zoneIndexFor(floorReached);
  if (zi !== zoneTarget) {
    zoneTarget = zi;
    swapBackdrop(zi);
    drawMilestone(world ? world.milestoneNum : 0);
  }
  const z = ZONES[zi];
  const k = Math.min(1, Math.max(0.02, dt * 1.7));
  for (let i = 0; i < ZONE_COLOR_KEYS.length; i++) {
    const key = ZONE_COLOR_KEYS[i];
    zoneTo[key].setHex(z[key]);
    zoneNow[key].lerp(zoneTo[key], k);
  }
  applyZoneColors();

  // cross-dissolve the far backdrop into the new zone's skyline
  if (arch && arch.backActive) {
    arch.backFade = Math.min(1, arch.backFade + dt / 1.15);
    const f = arch.backFade;
    MAT.backdropB.opacity = f * f * (3 - 2 * f);
    if (arch.backFade >= 1) {
      arch.backActive = false;
      MAT.backdrop.map = MAT.backdropB.map;
      MAT.backdrop.needsUpdate = true;
      MAT.backdropB.map = null;
      MAT.backdropB.opacity = 0;
      arch.back2.visible = false;
      if (arch.backOld && arch.backOld.dispose) arch.backOld.dispose();
      arch.backOld = null;
    }
  }
  updateLandmarks(t, dt);
}

/* ==================================================================
   THE CROWN BREACH — 3D exit ground above floor 225
   A newly designed crown terrace opens in the megastructure roof:
   four climbers rise out of the glowing breach and stand in open sky
   beneath the waiting ark, Earth's limb and the sunrise.
   ================================================================== */
const EXIT_DECK_Y = -0.12;
const EXIT_DECK_TILT = 0.42;
const EXIT_COS = Math.cos(EXIT_DECK_TILT);
const EXIT_SIN = Math.sin(EXIT_DECK_TILT);
const EXIT_HOLE = { x: 0, z: -0.05, r: 0.50 };
const EXIT_SLOTS = [
  { x: -1.22, z: 0.40 },
  { x: -0.42, z: 0.78 },
  { x: 0.42, z: 0.78 },
  { x: 1.22, z: 0.40 }
];
const EXIT_RISE = 0.66;
const EXIT_STEP = 0.62;
/* the crown is the physical roof of the megastructure: the terrace deck,
   its collar, buttress fins and piers all cap the same shaft the player
   just climbed. EXIT_ROOF_Y is where that roof plane settles in the exit
   frame; the summit sits SUMMIT_ABOVE logical px above the finish slab. */
const EXIT_ROOF_Y = -0.50;
const SUMMIT_ABOVE = 150;
const SUMMIT_SHOW_Y = 9.5;   // crown becomes visible once its roof is this close to the top of the frame
const EXIT_RISE_T = 1.05;
const EXIT_PALETTE = [0xb794ff, 0x6fe4ff, 0xff7a6e, 0xffd166, 0x63f5b8];
const exitTowerBase = [0.92, 1.8, 1.3, 0.85, 7.2];  // hemi, key, rim, rim2, torch
const exitLightBase = { hemi: 1.1, key: 2.6, rimA: 2.0, rimB: 1.9, portal: 5.4 };
const EXIT_OUTLINE = [
  [-1.30, -1.35], [1.30, -1.35], [2.05, -0.92], [2.42, -0.18],
  [2.42, 0.74], [2.02, 1.34], [1.25, 1.58], [-1.25, 1.58],
  [-2.02, 1.34], [-2.42, 0.74], [-2.42, -0.18], [-2.05, -0.92]
];
const EXIT_RIM_COLORS = [
  0xb794ff, 0xb794ff, 0xd58bff, 0xffd166, 0xffd166, 0xffd166,
  0xfff1cf, 0xb794ff, 0x6fe4ff, 0x6fe4ff, 0xb794ff, 0xb794ff
];

let exitSet = null;
let exitActive = false;
let exitT = 0;
let exitAnchorCam = 0;       // camY at the instant the breakout starts
let exitRiseUnits = 2.6;     // world units the camera rises through the breach
let exitRoofLogical = 0;     // logical y of the crown roof line (tower frame)
let exitHoldEt = -1;         // debug: freeze the breakout at a fixed exit time
const exitCompanions = [];
let exitCompSrc = null;

/* summit state shared by the gameplay approach and the breakout */
let summitActive = false;    // true whenever the shaft is capped by the crown
let summitCapLogical = Infinity; // logical y above which platforms are inside the roof
let summitCapWorld = null;   // world y cap handed to updateArchitecture this frame
let colsCapped = false;      // megastructure columns currently truncated at the crown
let crownSeen = false;       // summit preview has shown the crown (so keel fade resets once)
let exitTowerLights = null;  // tower lights fading out during the breakout

function exitDeckY(z) { return EXIT_DECK_Y - z * EXIT_SIN; }
function exitEase(k) { k = clamp01(k); return 1 - Math.pow(1 - k, 3); }
function exitCrownOffset(et) { return exitRiseUnits * (1 - exitEase(et / EXIT_RISE_T)); }
function exitRiseAt(et) { return exitRiseUnits * exitEase(et / EXIT_RISE_T); }
function exitSkyK(et) { return smooth01(clamp01((et - 0.10) / 0.95)); }
function exitLightK(et) { return smooth01(clamp01(et / 0.85)); }
function exitCamK(et) { return smooth01(clamp01(et / 1.15)); }

function summitFloor() {
  if (!world || !world.platforms || !world.storyMode) return null;
  const floors = world.storyFloors || 225;
  const list = world.platforms;
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p.dead && p.index === floors) return p;
  }
  return null;
}

/* truncate the megastructure columns + their pipe runs at the crown roof */
function capMegaColumns(topY) {
  if (!arch) return;
  const capped = topY !== null && topY !== undefined;
  if (!capped && !colsCapped) return;
  colsCapped = capped;
  const bottom = -35;
  const top = capped ? topY : 35;
  const h = Math.max(2, top - bottom);
  const cy = (top + bottom) / 2;
  for (let i = 0; i < COLS.length; i++) {
    const c = COLS[i];
    dummy.position.set(c.x, cy, c.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(c.r, h, c.r);
    dummy.updateMatrix();
    arch.cols.setMatrixAt(i, dummy.matrix);
  }
  arch.cols.instanceMatrix.needsUpdate = true;
  const pd = arch.pipesDefs || [];
  for (let i = 0; i < pd.length; i++) {
    const p = pd[i];
    dummy.position.set(p[0], cy, p[1]);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(p[2], h, p[2]);
    dummy.updateMatrix();
    arch.pipes.setMatrixAt(i, dummy.matrix);
  }
  if (arch.pipes) arch.pipes.instanceMatrix.needsUpdate = true;
}

function exitCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function exitTexture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function exitGlowMat(tex, color, opacity) {
  return new THREE.MeshBasicMaterial({
    map: tex, color: color, transparent: true, opacity: opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false
  });
}

function exitSpriteMat(tex, color, opacity) {
  return new THREE.SpriteMaterial({
    map: tex, color: color, transparent: true, opacity: opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false
  });
}

function exitNeonMat(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color: color, transparent: opacity !== undefined && opacity < 1, opacity: opacity === undefined ? 1 : opacity,
    toneMapped: false, fog: false
  });
}

function exitShapeGeo(pts, depth, bevel) {
  const sh = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) sh.moveTo(pts[i][0], pts[i][1]);
    else sh.lineTo(pts[i][0], pts[i][1]);
  }
  sh.closePath();
  const b = bevel || 0;
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: depth, bevelEnabled: b > 0, bevelSegments: 2, steps: 1,
    bevelSize: b, bevelThickness: b, curveSegments: 12
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function exitTrapezoidGeo(topW, botW, h) {
  const g = new THREE.BufferGeometry();
  const hwT = topW / 2, hwB = botW / 2, hh = h / 2;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    -hwB, -hh, 0, hwB, -hh, 0, hwT, hh, 0, -hwT, hh, 0
  ]), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

function exitEdgeBar(parent, x1, y1, x2, y2, color, z, thick) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  const th = thick || 0.032;
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(len + th * 0.8, th, 0.03),
    exitNeonMat(color)
  );
  m.position.set((x1 + x2) / 2, (y1 + y2) / 2, z);
  m.rotation.z = Math.atan2(dy, dx);
  parent.add(m);
  return m;
}

function exitBox(parent, mat, w, h, d, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

/* extruded XZ slab: polygon pts=[[x,z],...] with its top face at y, hanging height below */
function exitDeckSlabGeo(pts, y, height, bevel) {
  const sh = new THREE.Shape();
  for (let i = 0; i < pts.length; i++) {
    if (i === 0) sh.moveTo(pts[i][0], -pts[i][1]);
    else sh.lineTo(pts[i][0], -pts[i][1]);
  }
  sh.closePath();
  const b = bevel || 0;
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: Math.max(0.02, height - b * 2), bevelEnabled: b > 0, bevelSegments: 1, steps: 1,
    bevelSize: b, bevelThickness: b, curveSegments: 1
  });
  g.rotateX(-Math.PI / 2);
  g.computeBoundingBox();
  g.translate(0, y - g.boundingBox.max.y, 0);
  return g;
}

/* flat neon rim bar following an XZ polygon edge */
function exitRimBarXZ(parent, a, b, y, color, thick, opacity) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.sqrt(dx * dx + dz * dz) + 0.01;
  const th = thick || 0.04;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, Math.max(0.03, th * 0.8), th), exitNeonMat(color, opacity));
  m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
  m.rotation.y = Math.atan2(-dz, dx);
  parent.add(m);
  return m;
}

/* flat-shaded tapered block: top rectangle at yt tapers to bottom rectangle at yb */
function exitFrustumGeo(xt0, xt1, zt0, zt1, yt, xb0, xb1, zb0, zb1, yb) {
  const T0 = [xt0, yt, zt0], T1 = [xt1, yt, zt0], T2 = [xt1, yt, zt1], T3 = [xt0, yt, zt1];
  const B0 = [xb0, yb, zb0], B1 = [xb1, yb, zb0], B2 = [xb1, yb, zb1], B3 = [xb0, yb, zb1];
  const arr = [];
  function quad(a, b, c, d) {
    arr.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    arr.push(a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2]);
  }
  quad(B3, B2, T2, T3); // front (+z)
  quad(B1, B0, T0, T1); // back (-z)
  quad(B0, B3, T3, T0); // left (-x)
  quad(B2, B1, T1, T2); // right (+x)
  quad(T0, T3, T2, T1); // top (+y)
  quad(B0, B1, B2, B3); // bottom (-y)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3));
  g.computeVertexNormals();
  return g;
}

/* neon bar between two arbitrary 3D points */
function exitBar3(parent, p1, p2, color, thick, opacity) {
  const dx = p2[0] - p1[0], dy = p2[1] - p1[1], dz = p2[2] - p1[2];
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
  if (len < 0.001) return null;
  const th = thick || 0.036;
  const m = new THREE.Mesh(new THREE.BoxGeometry(len + th * 0.6, th, th), exitNeonMat(color, opacity));
  m.position.set((p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2, (p1[2] + p2[2]) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
  parent.add(m);
  return m;
}

/* ---- generated textures ----------------------------------------- */

function makeExitSkyTexture() {
  const c = exitCanvas(512, 1024);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 1024);
  gr.addColorStop(0, '#030216');
  gr.addColorStop(0.16, '#0a052b');
  gr.addColorStop(0.28, '#1a0c44');
  gr.addColorStop(0.36, '#261154');
  gr.addColorStop(0.42, '#6a2a7a');
  gr.addColorStop(0.455, '#c8547a');
  gr.addColorStop(0.48, '#f58c70');
  gr.addColorStop(0.5, '#ffc188');
  gr.addColorStop(0.525, '#ffe9bd');
  gr.addColorStop(0.55, '#fff2d4');
  gr.addColorStop(0.6, '#ffdca6');
  gr.addColorStop(0.78, '#ffd49a');
  gr.addColorStop(1, '#ffd49a');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 1024);

  // nebula washes
  g.globalCompositeOperation = 'lighter';
  const blobs = [
    [120, 190, 230, 160, 'rgba(104,62,255,0.32)'],
    [400, 250, 220, 150, 'rgba(232,96,206,0.2)'],
    [256, 520, 330, 92, 'rgba(255,214,150,0.4)'],
    [70, 380, 160, 90, 'rgba(64,180,255,0.13)'],
    [448, 400, 150, 80, 'rgba(255,150,110,0.18)']
  ];
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    const rg = g.createRadialGradient(b[0], b[1], 0, b[0], b[1], Math.max(b[2], b[3]));
    rg.addColorStop(0, b[4]);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.translate(b[0], b[1]);
    g.scale(1, b[3] / b[2]);
    g.translate(-b[0], -b[1]);
    g.fillStyle = rg;
    g.fillRect(b[0] - b[2], b[1] - b[2], b[2] * 2, b[2] * 2);
    g.restore();
  }
  // soft cloud streaks along the horizon
  for (let i = 0; i < 7; i++) {
    const y = 500 + i * 15;
    const rg = g.createRadialGradient(256 + (i % 2 ? 40 : -30), y, 0, 256, y, 300);
    rg.addColorStop(0, i % 2 ? 'rgba(255,196,170,0.18)' : 'rgba(214,150,255,0.14)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, y - 30, 512, 60);
  }
  g.globalCompositeOperation = 'source-over';
  return exitTexture(c);
}

function makeExitEarthTexture() {
  const c = exitCanvas(512, 256);
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#e8fcff');
  gr.addColorStop(0.07, '#8fe4ff');
  gr.addColorStop(0.2, '#4a9bff');
  gr.addColorStop(0.4, '#2f4fc4');
  gr.addColorStop(0.68, '#171552');
  gr.addColorStop(1, '#07061f');
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 256);

  function blob(cx, cy, rx, ry, col, alpha) {
    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(1, ry / rx);
    const rg = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    rg.addColorStop(0, col);
    rg.addColorStop(0.65, col);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.beginPath();
    g.arc(0, 0, rx, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }
  // continents / archipelagos on the visible cap
  blob(92, 58, 70, 26, '#58e6bd', 0.75);
  blob(160, 84, 54, 22, '#3fd0b0', 0.62);
  blob(300, 46, 82, 24, '#6c7cff', 0.66);
  blob(388, 86, 64, 24, '#54dfc4', 0.58);
  blob(222, 112, 60, 18, '#8a6cff', 0.45);
  blob(46, 108, 42, 16, '#5b8cff', 0.55);
  // cloud bands
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const x = (i * 73 + 20) % 512;
    const y = 18 + (i * 29) % 90;
    blob(x, y, 42 + (i % 4) * 12, 5 + (i % 3) * 2, 'rgba(255,255,255,0.55)', 0.34);
  }
  // warm city lights on the night side
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 46; i++) {
    const x = (i * 97 + 31) % 512;
    const y = 108 + (i * 37) % 80;
    g.fillStyle = i % 3 ? 'rgba(255,224,150,0.75)' : 'rgba(140,236,255,0.7)';
    g.beginPath();
    g.arc(x, y, 0.8 + (i % 3) * 0.45, 0, Math.PI * 2);
    g.fill();
  }
  return exitTexture(c);
}

function makeExitBeamTexture() {
  const c = exitCanvas(64, 256);
  const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(255,240,200,0)');
  v.addColorStop(0.45, 'rgba(255,225,165,0.32)');
  v.addColorStop(0.82, 'rgba(255,214,140,0.78)');
  v.addColorStop(1, 'rgba(255,244,215,0.95)');
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const hgr = g.createLinearGradient(0, 0, 64, 0);
  hgr.addColorStop(0, 'rgba(0,0,0,0)');
  hgr.addColorStop(0.32, 'rgba(0,0,0,0.75)');
  hgr.addColorStop(0.5, '#000');
  hgr.addColorStop(0.68, 'rgba(0,0,0,0.75)');
  hgr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hgr;
  g.fillRect(0, 0, 64, 256);
  return exitTexture(c);
}

function makeExitRayTexture() {
  const c = exitCanvas(64, 256);
  const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256);
  v.addColorStop(0, 'rgba(255,240,205,0)');
  v.addColorStop(0.55, 'rgba(255,214,150,0.22)');
  v.addColorStop(0.88, 'rgba(255,232,185,0.66)');
  v.addColorStop(1, 'rgba(255,246,225,0.9)');
  g.fillStyle = v;
  g.fillRect(0, 0, 64, 256);
  g.globalCompositeOperation = 'destination-in';
  const hgr = g.createLinearGradient(0, 0, 64, 0);
  hgr.addColorStop(0, 'rgba(0,0,0,0)');
  hgr.addColorStop(0.5, '#000');
  hgr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hgr;
  g.fillRect(0, 0, 64, 256);
  return exitTexture(c);
}

function makeExitStarTexture() {
  const c = exitCanvas(64, 64);
  const g = c.getContext('2d');
  g.translate(32, 32);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, 26);
  rg.addColorStop(0, 'rgba(255,246,225,0.9)');
  rg.addColorStop(0.35, 'rgba(255,224,170,0.34)');
  rg.addColorStop(1, 'rgba(255,224,170,0)');
  g.fillStyle = rg;
  g.fillRect(-32, -32, 64, 64);
  g.fillStyle = '#fff8e8';
  g.beginPath();
  const R = 24, r = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    const rr = i % 2 ? r : R;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();
  return exitTexture(c);
}

/* ---- open sky: gradient, sun, stars, clouds, Earth limb -------- */

function buildExitSky(E, skyRoot) {
  const glow = glowTex;

  // full-bleed sunrise / deep-space gradient
  const skyMat = new THREE.MeshBasicMaterial({
    map: makeExitSkyTexture(), fog: false, depthWrite: false, toneMapped: false, transparent: true, opacity: 0
  });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), skyMat);
  // stretched tall so the upper sky always runs past the top of the frame once
  // the camera lifts over the roof (horizon glow stays around y 0.2 .. 2.7)
  sky.position.set(0, 2, -30);
  sky.scale.set(1, 1.75, 1);
  sky.renderOrder = -20;
  skyRoot.add(sky);
  E.sky = sky;

  // stars above the atmosphere
  const N = 190;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 30;
    pos[i * 3 + 1] = 2.3 + Math.random() * 9.5;
    pos[i * 3 + 2] = -24 + Math.random() * 5;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({
    map: glow, color: 0xfff1e0, size: 0.15, sizeAttenuation: true, transparent: true,
    opacity: 0.82, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.frustumCulled = false;
  skyRoot.add(stars);
  E.stars = stars;

  const N2 = 70;
  const pos2 = new Float32Array(N2 * 3);
  const col2 = new Float32Array(N2 * 3);
  const palette = [[1, 0.86, 0.62], [0.78, 0.66, 1], [0.56, 0.9, 1], [1, 0.68, 0.84]];
  for (let i = 0; i < N2; i++) {
    pos2[i * 3] = (Math.random() - 0.5) * 28;
    pos2[i * 3 + 1] = 2.6 + Math.random() * 8.5;
    pos2[i * 3 + 2] = -23 + Math.random() * 4;
    const c = palette[i % palette.length];
    col2[i * 3] = c[0]; col2[i * 3 + 1] = c[1]; col2[i * 3 + 2] = c[2];
  }
  const starGeo2 = new THREE.BufferGeometry();
  starGeo2.setAttribute('position', new THREE.BufferAttribute(pos2, 3));
  starGeo2.setAttribute('color', new THREE.BufferAttribute(col2, 3));
  const starMat2 = new THREE.PointsMaterial({
    map: glow, vertexColors: true, size: 0.24, sizeAttenuation: true, transparent: true,
    opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const stars2 = new THREE.Points(starGeo2, starMat2);
  stars2.frustumCulled = false;
  skyRoot.add(stars2);
  E.stars2 = stars2;

  // four-point sparkle stars
  const starTex = makeExitStarTexture();
  const sparks = [];
  const spDefs = [[-2.15, 3.65, -19, 0.34], [2.25, 3.35, -19, 0.3], [-1.25, 2.95, -20, 0.22], [1.65, 4.05, -20, 0.26], [0.7, 3.2, -21, 0.2]];
  for (let i = 0; i < spDefs.length; i++) {
    const d = spDefs[i];
    const sp = new THREE.Sprite(exitSpriteMat(starTex, 0xfff4dc, 0.9));
    sp.position.set(d[0], d[1], d[2]);
    sp.scale.set(d[3], d[3], 1);
    sp.userData.ph = i * 1.37;
    skyRoot.add(sp);
    sparks.push(sp);
  }
  E.sparks = sparks;

  // small ringed neighbour planet
  const planet = new THREE.Group();
  planet.position.set(2.35, 3.55, -19.5);
  const pBody = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0x8b74e8, fog: false, toneMapped: false, transparent: true, opacity: 0 }));
  planet.add(pBody);
  E.planetBody = pBody;
  const pRing = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.012, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0, fog: false, toneMapped: false }));
  pRing.rotation.x = 1.15; pRing.rotation.z = 0.3;
  planet.add(pRing);
  E.planetRing = pRing;
  const pHalo = new THREE.Sprite(exitSpriteMat(glow, 0x8b74e8, 0));
  pHalo.scale.set(0.9, 0.9, 1);
  planet.add(pHalo);
  E.planetHalo = pHalo;
  skyRoot.add(planet);
  E.planet = planet;

  // sun bloom + core + rays behind the breach
  const sunGlow = new THREE.Sprite(exitSpriteMat(glow, 0xffc47e, 0.92));
  sunGlow.position.set(0, 1.85, -9.5);
  sunGlow.scale.set(12.0, 8.4, 1);
  skyRoot.add(sunGlow);
  E.sunGlow = sunGlow;

  const sunCore = new THREE.Sprite(exitSpriteMat(glow, 0xffedc8, 0.86));
  sunCore.position.set(0, 1.42, -9.2);
  sunCore.scale.set(3.5, 2.65, 1);
  skyRoot.add(sunCore);
  E.sunCore = sunCore;

  const rays = new THREE.Group();
  rays.position.set(0, 1.72, -9.8);
  const rayMat = exitGlowMat(makeExitRayTexture(), 0xffe0a8, 0.34);
  const rayGeo = new THREE.PlaneGeometry(1, 1);
  rayGeo.translate(0, 0.5, 0);
  const rayAngles = [-1.05, -0.55, -0.18, 0.18, 0.55, 1.05];
  for (let i = 0; i < rayAngles.length; i++) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    m.rotation.z = rayAngles[i];
    m.scale.set(0.62, 6.4 + (i % 2) * 0.9, 1);
    rays.add(m);
  }
  skyRoot.add(rays);
  E.rays = rays;
  E.rayMat = rayMat;

  // horizon clouds
  const cloudDefs = [
    [-2.6, 0.95, -14.5, 11.0, 2.2, 0xff9f8c, 0.26, 0.0],
    [2.8, 1.25, -15.0, 10.0, 2.0, 0xffc27a, 0.22, 1.3],
    [-1.1, 0.35, -13.5, 8.4, 1.5, 0xc884ff, 0.16, 2.1],
    [1.6, 0.42, -13.0, 8.0, 1.4, 0xffd6a0, 0.16, 3.2],
    [0.0, 1.75, -16.0, 12.0, 2.4, 0x7c55e6, 0.13, 4.0]
  ];
  const clouds = [];
  for (let i = 0; i < cloudDefs.length; i++) {
    const d = cloudDefs[i];
    const mat = exitGlowMat(glow, d[5], d[6]);
    const m = new THREE.Mesh(GEO.plane, mat);
    m.position.set(d[0], d[1], d[2]);
    m.scale.set(d[3], d[4], 1);
    m.renderOrder = -6;
    m.userData = { x: d[0], op: d[6], ph: d[7] };
    skyRoot.add(m);
    clouds.push(m);
  }
  E.clouds = clouds;

  // Earth limb curving up behind the crown terrace
  const earthPivot = new THREE.Group();
  earthPivot.position.set(0, -9.85, -24);
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(11, 48, 32),
    new THREE.MeshBasicMaterial({ map: makeExitEarthTexture(), fog: false, toneMapped: false, transparent: true, opacity: 0 })
  );
  earth.rotation.y = 0.35;
  earthPivot.add(earth);
  E.earth = earth;
  const limbArc = Math.PI * 0.92;
  const limb = new THREE.Mesh(
    new THREE.TorusGeometry(11.03, 0.024, 6, 120, limbArc),
    new THREE.MeshBasicMaterial({
      color: 0xc4f8ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, fog: false
    })
  );
  limb.rotation.z = (Math.PI - limbArc) / 2;
  earthPivot.add(limb);
  E.limb = limb;
  skyRoot.add(earthPivot);

  const atmo = new THREE.Sprite(exitSpriteMat(glow, 0x5fe4ff, 0.56));
  atmo.position.set(0, 0.82, -23.4);
  atmo.scale.set(18.4, 4.4, 1);
  skyRoot.add(atmo);
  E.atmo = atmo;

  const atmoWarm = new THREE.Sprite(exitSpriteMat(glow, 0xffd6a0, 0.3));
  atmoWarm.position.set(0, 1.42, -22.8);
  atmoWarm.scale.set(10.5, 2.6, 1);
  skyRoot.add(atmoWarm);
  E.atmoWarm = atmoWarm;
}

/* ---- the new crown terrace ground ------------------------------- */

function buildExitDeck(E, root) {
  const deck = new THREE.Group();
  deck.position.set(0, EXIT_DECK_Y, 0);
  deck.rotation.x = EXIT_DECK_TILT;
  root.add(deck);
  E.deck = deck;

  const topMat = new THREE.MeshStandardMaterial({
    color: 0x110c2c, roughness: 0.34, metalness: 0.62, emissive: 0x1b1148, emissiveIntensity: 0.72, fog: false
  });
  const sideMat = new THREE.MeshStandardMaterial({
    color: 0x070512, roughness: 0.42, metalness: 0.62, emissive: 0x1a0f44, emissiveIntensity: 0.72, fog: false
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0a0718, roughness: 0.36, metalness: 0.62, emissive: 0x160d3a, emissiveIntensity: 0.8, fog: false
  });
  E.mats.dark = darkMat;

  // extruded octagonal crown deck with a real circular breach hole
  const shape = new THREE.Shape();
  for (let i = 0; i < EXIT_OUTLINE.length; i++) {
    const x = EXIT_OUTLINE[i][0], y = -EXIT_OUTLINE[i][1];
    if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
  }
  shape.closePath();
  const hole = new THREE.Path();
  hole.absarc(EXIT_HOLE.x, -EXIT_HOLE.z, EXIT_HOLE.r, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const deckGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34, bevelEnabled: true, bevelSegments: 2, steps: 1,
    bevelSize: 0.05, bevelThickness: 0.045, curveSegments: 28
  });
  deckGeo.rotateX(-Math.PI / 2);
  deckGeo.computeBoundingBox();
  deckGeo.translate(0, -deckGeo.boundingBox.max.y, 0);
  const deckMesh = new THREE.Mesh(deckGeo, [topMat, sideMat]);
  deck.add(deckMesh);

  // glowing rim contour + front strata band (the five zones inlaid as memory)
  for (let i = 0; i < EXIT_OUTLINE.length; i++) {
    const a = EXIT_OUTLINE[i], b = EXIT_OUTLINE[(i + 1) % EXIT_OUTLINE.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.sqrt(dx * dx + dz * dz) + 0.02;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), exitNeonMat(EXIT_RIM_COLORS[i]));
    strip.position.set((a[0] + b[0]) / 2, -0.075, (a[1] + b[1]) / 2);
    strip.rotation.y = Math.atan2(-dz, dx);
    deck.add(strip);
  }
  for (let i = 0; i < 5; i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.065, 0.04), exitNeonMat(EXIT_PALETTE[i]));
    band.position.set(-1.0 + i * 0.5, -0.075, 1.59);
    deck.add(band);
  }

  // concentric inlays around the breach
  function flatRing(inner, outer, y, color, opacity, thetaStart, thetaLen) {
    const g = new THREE.RingGeometry(inner, outer, 72, 1, thetaStart || 0, thetaLen || Math.PI * 2);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, exitGlowMat(null, color, opacity));
    m.position.set(EXIT_HOLE.x, y, EXIT_HOLE.z);
    deck.add(m);
    return m;
  }
  flatRing(0.545, 0.60, 0.018, 0xffd166, 0.95);
  flatRing(0.665, 0.692, 0.016, 0xb794ff, 0.85);
  flatRing(0.80, 0.822, 0.015, 0xffe6b4, 0.42);
  // dashed zone-colour halo around the front half of the breach
  for (let k = 0; k < 16; k++) {
    const aC = -1.55 + k * 0.207;
    flatRing(1.10, 1.135, 0.014, EXIT_PALETTE[k % 5], 0.82, aC - Math.PI / 2 - 0.062, 0.124);
  }
  // five zone strata radiating from the breach to the front rim
  const stripAngles = [-1.0, -0.5, 0, 0.5, 1.0];
  for (let i = 0; i < 5; i++) {
    const a = stripAngles[i];
    const r0 = 0.72, len = 0.86, rC = r0 + len / 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.008, len), exitGlowMat(null, EXIT_PALETTE[i], 0.82));
    m.position.set(EXIT_HOLE.x + Math.sin(a) * rC, 0.016, EXIT_HOLE.z + Math.cos(a) * rC);
    m.rotation.y = a;
    deck.add(m);
  }
  // rim studs along the front lip
  for (let i = 0; i < 11; i++) {
    const st = new THREE.Mesh(GEO.octa, exitNeonMat(i % 2 ? 0xffd166 : 0xfff1cf));
    st.position.set(-1.15 + i * 0.23, 0.02, 1.61);
    st.scale.setScalar(i % 2 ? 0.032 : 0.026);
    deck.add(st);
  }

  // breach well: real recessed shaft + glowing portal floor
  const wellMat = new THREE.MeshStandardMaterial({
    color: 0x090616, roughness: 0.5, metalness: 0.5, emissive: 0x2c1760, emissiveIntensity: 0.7,
    side: THREE.DoubleSide, fog: false
  });
  const well = new THREE.Mesh(new THREE.CylinderGeometry(0.505, 0.46, 0.95, 40, 1, true), wellMat);
  well.position.set(EXIT_HOLE.x, -0.475, EXIT_HOLE.z);
  deck.add(well);
  const portalFloorGeo = new THREE.CircleGeometry(0.465, 36);
  portalFloorGeo.rotateX(-Math.PI / 2);
  const portalFloor = new THREE.Mesh(portalFloorGeo, new THREE.MeshBasicMaterial({
    color: 0xffe2a0, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false, fog: false
  }));
  portalFloor.position.set(EXIT_HOLE.x, -0.78, EXIT_HOLE.z);
  deck.add(portalFloor);
  E.portalCore = portalFloor;
  const portalGlow = new THREE.Sprite(exitSpriteMat(glowTex, 0xffcf80, 0.7));
  portalGlow.position.set(EXIT_HOLE.x, -0.18, EXIT_HOLE.z);
  portalGlow.scale.set(1.5, 1.0, 1);
  deck.add(portalGlow);
  E.portalGlow = portalGlow;

  const breachRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.522, 0.026, 8, 60),
    new THREE.MeshBasicMaterial({ color: 0xffd166, toneMapped: false, fog: false })
  );
  breachRing.rotation.x = Math.PI / 2;
  breachRing.position.set(EXIT_HOLE.x, 0.026, EXIT_HOLE.z);
  deck.add(breachRing);
  E.breachRing = breachRing;
  const breachRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.60, 0.012, 6, 60),
    new THREE.MeshBasicMaterial({ color: 0xb794ff, toneMapped: false, fog: false })
  );
  breachRing2.rotation.x = Math.PI / 2;
  breachRing2.position.set(EXIT_HOLE.x, 0.02, EXIT_HOLE.z);
  deck.add(breachRing2);

  // broken crown teeth rising around the back of the breach
  const petalH = [0.62, 0.84, 0.72, 0.94, 0.82, 1.02, 0.82, 0.94, 0.72];
  for (let i = 0; i < 9; i++) {
    const a = (170 + i * 25) * Math.PI / 180;
    const h = petalH[i];
    const w = 0.22 + (i % 2) * 0.05;
    const pts = [
      [-w * 0.5, 0], [w * 0.5, 0], [w * 0.34, h * 0.46],
      [w * 0.08, h], [-w * 0.18, h * 0.64], [-w * 0.5, h * 0.2]
    ];
    const geo = exitShapeGeo(pts, 0.085, 0);
    const wrap = new THREE.Group();
    const rad = 0.83 + (i % 2) * 0.06;
    wrap.position.set(EXIT_HOLE.x + Math.cos(a) * rad, 0.0, EXIT_HOLE.z + Math.sin(a) * rad);
    wrap.rotation.y = Math.PI / 2 - a;
    const tooth = new THREE.Mesh(geo, darkMat);
    tooth.rotation.x = 0.25;
    wrap.add(tooth);
    const col = [0xffd166, 0xb794ff, 0x6fe4ff][i % 3];
    const sm = exitNeonMat(col);
    for (let s = -1; s <= 1; s += 2) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.024, h * 0.58, 0.012), sm);
      strip.position.set(w * 0.04, h * 0.42, s * (0.085 / 2 + 0.008));
      strip.rotation.z = -0.16;
      tooth.add(strip);
    }
    deck.add(wrap);
  }

  // great broken crown ribs flanking the terrace
  function addRib(sign) {
    const src = [
      [-0.34, 0], [0.24, 0], [0.18, 0.5], [0.02, 0.9],
      [-0.10, 1.34], [-0.30, 1.05], [-0.50, 1.48], [-0.46, 0.66]
    ];
    const pts = src.map(function (p) { return [sign * p[0], p[1]]; });
    const geo = exitShapeGeo(pts, 0.16, 0);
    const grp = new THREE.Group();
    grp.position.set(sign * 2.12, 0.0, -0.92);
    grp.rotation.y = -sign * 0.28;
    const mesh = new THREE.Mesh(geo, darkMat);
    grp.add(mesh);
    const P = pts;
    const cA = sign < 0 ? 0x6fe4ff : 0xffd166;
    const cB = sign < 0 ? 0xb794ff : 0xf0a6ff;
    exitEdgeBar(grp, P[1][0], P[1][1], P[2][0], P[2][1], cA, 0.095, 0.034);
    exitEdgeBar(grp, P[2][0], P[2][1], P[3][0], P[3][1], cA, 0.095, 0.034);
    exitEdgeBar(grp, P[3][0], P[3][1], P[4][0], P[4][1], cA, 0.095, 0.034);
    exitEdgeBar(grp, P[4][0], P[4][1], P[5][0], P[5][1], cB, 0.095, 0.034);
    exitEdgeBar(grp, P[5][0], P[5][1], P[6][0], P[6][1], cB, 0.095, 0.034);
    exitEdgeBar(grp, P[6][0], P[6][1], P[7][0], P[7][1], cB, 0.095, 0.034);
    exitEdgeBar(grp, P[7][0], P[7][1], P[0][0], P[0][1], cB, 0.095, 0.028);
    for (let i = 0; i < 3; i++) {
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.02), exitNeonMat(i === 1 ? 0xfff1cf : cA, 0.9));
      slit.position.set(sign * (-0.02 + i * 0.05), 0.52 + i * 0.2, 0.095);
      grp.add(slit);
    }
    deck.add(grp);
  }
  addRib(-1);
  addRib(1);

  // beacon pylons
  const beaconDefs = [
    { x: -1.95, z: -0.42, h: 1.0, c: 0x6fe4ff },
    { x: 1.95, z: -0.42, h: 1.0, c: 0xffd166 },
    { x: -1.72, z: 0.84, h: 0.58, c: 0xb794ff },
    { x: 1.72, z: 0.84, h: 0.58, c: 0xf0a6ff }
  ];
  const beacons = [];
  for (let i = 0; i < beaconDefs.length; i++) {
    const b = beaconDefs[i];
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    exitBox(g, darkMat, 0.16, 0.05, 0.16, 0, 0.025, 0);
    exitBox(g, darkMat, 0.085, b.h, 0.085, 0, b.h / 2, 0);
    exitBox(g, darkMat, 0.14, 0.045, 0.14, 0, b.h + 0.02, 0);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.022, b.h * 0.72, 0.012), exitNeonMat(b.c, 0.9));
    strip.position.set(0, b.h * 0.46, 0.048);
    g.add(strip);
    const orb = new THREE.Mesh(GEO.octa, exitNeonMat(b.c));
    orb.position.set(0, b.h + 0.125, 0);
    orb.scale.setScalar(0.075);
    g.add(orb);
    const gl = new THREE.Sprite(exitSpriteMat(glowTex, b.c, 0.55));
    gl.position.set(0, b.h + 0.125, 0);
    gl.scale.set(0.66, 0.66, 1);
    g.add(gl);
    deck.add(g);
    beacons.push({ orb: orb, glow: gl, ph: i * 1.6 });
  }
  E.beacons = beacons;

  // ---- the crown collar: the terrace is the roof of the shaft below ----
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x0b0820, roughness: 0.4, metalness: 0.62, emissive: 0x1a0f44, emissiveIntensity: 0.82, fog: false
  });
  E.mats.collar = collarMat;

  // tier 1: broad octagonal collar hugging the deck, wider at the shoulders
  const collar1 = [
    [-2.95, -1.95], [2.95, -1.95], [3.35, -1.45], [3.35, 0.50],
    [2.85, 1.08], [-2.85, 1.08], [-3.35, 0.50], [-3.35, -1.45]
  ];
  deck.add(new THREE.Mesh(exitDeckSlabGeo(collar1, -0.40, 0.26, 0.045), collarMat));
  const col1 = [0x63f5b8, 0x63f5b8, 0xd58bff, 0xffd166, 0xd58bff, 0xd58bff, 0x63f5b8, 0x63f5b8];
  for (let i = 0; i < collar1.length; i++) {
    const a = collar1[i], b = collar1[(i + 1) % collar1.length];
    exitRimBarXZ(deck, a, b, -0.372, col1[i], 0.04, 0.95);
  }
  const collarIn = [
    [-2.60, -1.68], [2.60, -1.68], [2.95, -1.26], [2.95, 0.42],
    [2.54, 0.86], [-2.54, 0.86], [-2.95, 0.42], [-2.95, -1.26]
  ];
  for (let i = 0; i < collarIn.length; i++) {
    const a = collarIn[i], b = collarIn[(i + 1) % collarIn.length];
    exitRimBarXZ(deck, a, b, -0.375, 0x9f7bff, 0.026, 0.8);
  }

  // tier 2: wider shoulder stepping down toward the shaft walls
  const collar2 = [
    [-3.75, -2.35], [3.75, -2.35], [4.15, -1.80], [4.15, 0.65],
    [3.60, 1.38], [-3.60, 1.38], [-4.15, 0.65], [-4.15, -1.80]
  ];
  deck.add(new THREE.Mesh(exitDeckSlabGeo(collar2, -0.68, 0.30, 0.05), darkMat));
  const col2 = [0xd58bff, 0x63f5b8, 0x63f5b8, 0x63f5b8, 0x63f5b8, 0xd58bff, 0xd58bff, 0x63f5b8];
  for (let i = 0; i < collar2.length; i++) {
    const a = collar2[i], b = collar2[(i + 1) % collar2.length];
    exitRimBarXZ(deck, a, b, -0.648, col2[i], 0.038, 0.86);
  }

  // tier 3: deep plinth dropping back into the core spine
  const collar3 = [
    [-2.55, -1.75], [2.55, -1.75], [2.95, -1.25], [2.95, 0.35],
    [2.45, 0.88], [-2.45, 0.88], [-2.95, 0.35], [-2.95, -1.25]
  ];
  deck.add(new THREE.Mesh(exitDeckSlabGeo(collar3, -1.00, 0.50, 0.05), collarMat));
  const tierLights = [
    [0, -1.08, 0.888, 4.7, 0.036, 0x63f5b8],
    [0, -1.18, 0.888, 4.3, 0.032, 0xd58bff],
    [0, -1.28, 0.888, 3.9, 0.032, 0xffd166],
    [0, -1.38, 0.888, 3.5, 0.03, 0x63f5b8]
  ];
  for (let i = 0; i < tierLights.length; i++) {
    const t = tierLights[i];
    const m = new THREE.Mesh(new THREE.BoxGeometry(t[3], t[4], 0.028), exitNeonMat(t[5], 0.92));
    m.position.set(t[0], t[1], t[2]);
    deck.add(m);
  }
  // zone-memory strata tucked into the collar front
  for (let i = 0; i < 5; i++) {
    const sm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.03), exitNeonMat(EXIT_PALETTE[i], 0.95));
    sm.position.set(-1.0 + i * 0.5, -0.54, 1.092);
    deck.add(sm);
  }

  // buttress fins sweeping from the shaft up into the collar shoulders
  for (let s = -1; s <= 1; s += 2) {
    const finPts = [
      [s * 2.02, -0.36], [s * 3.04, -0.36], [s * 3.34, -0.72],
      [s * 2.56, -1.62], [s * 2.06, -2.55], [s * 1.50, -2.55], [s * 2.14, -1.30]
    ];
    const fg = new THREE.Group();
    fg.position.set(0, 0, -0.46);
    fg.add(new THREE.Mesh(exitShapeGeo(finPts, 0.18, 0), collarMat));
    for (let fz = -1; fz <= 1; fz += 2) {
      exitEdgeBar(fg, finPts[2][0], finPts[2][1], finPts[3][0], finPts[3][1], 0x63f5b8, fz * 0.1, 0.036);
      exitEdgeBar(fg, finPts[3][0], finPts[3][1], finPts[4][0], finPts[4][1], 0xd58bff, fz * 0.1, 0.036);
    }
    const slits = 3;
    for (let k = 0; k < slits; k++) {
      const sm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.02), exitNeonMat(k === 1 ? 0xffd166 : 0x63f5b8, 0.9));
      sm.position.set(s * (2.98 - k * 0.22), -0.62 - k * 0.02, 0.101);
      sm.rotation.z = s * -0.4;
      fg.add(sm);
    }
    deck.add(fg);
  }

  // soft blob shadows on the deck for the four climbers
  E.shadows = [];
  for (let i = 0; i < 4; i++) {
    const sm = new THREE.MeshBasicMaterial({
      map: shadowTex, transparent: true, opacity: 0, depthWrite: false,
      toneMapped: false, color: 0x000000, fog: false
    });
    const sh = new THREE.Mesh(GEO.plane, sm);
    sh.rotation.x = -Math.PI / 2;
    sh.position.set(0, 0.022, EXIT_HOLE.z);
    sh.renderOrder = 2;
    sh.visible = false;
    deck.add(sh);
    E.shadows.push(sh);
  }
}

/* ---- the summit body: pedestal, keel and flanking piers --------
   The tilted terrace deck is the roof; this block is what physically
   joins that roof to the megastructure shaft the player climbed. It
   lives in crown-local coordinates, so it travels with the deck when
   the crown is anchored to the tower in gameplay and during breakout. */

function buildExitCrown(E, crown) {
  const collarMat = E.mats.collar;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0c0922, roughness: 0.42, metalness: 0.6, emissive: 0x1a1046, emissiveIntensity: 0.86, fog: false
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x151036, roughness: 0.36, metalness: 0.68, emissive: 0x241458, emissiveIntensity: 0.9, fog: false
  });
  E.mats.summit = bodyMat;
  E.mats.trim = trimMat;

  const core = new THREE.Group();
  core.name = 'crownCore';
  crown.add(core);
  E.core = core;

  const EM = 0x63f5b8, OR = 0xd58bff, GO = 0xffd166;

  // 1. summit pedestal — an inverted keystone tapering into the hero column.
  //    Below the roof cut its front face stays behind the play field (z < -1).
  const PT = { y: -0.30, x: 3.08, z0: -3.35, z1: -0.42 };
  const PB = { y: -3.40, x: 2.30, z0: -2.75, z1: -1.12 };
  core.add(new THREE.Mesh(
    exitFrustumGeo(-PT.x, PT.x, PT.z0, PT.z1, PT.y, -PB.x, PB.x, PB.z0, PB.z1, PB.y),
    bodyMat
  ));
  const pedAt = function (y) {
    const k = (y - PT.y) / (PB.y - PT.y);
    return {
      x: PT.x + (PB.x - PT.x) * k,
      z0: PT.z0 + (PB.z0 - PT.z0) * k,
      z1: PT.z1 + (PB.z1 - PT.z1) * k
    };
  };
  // lit perimeter of the pedestal front + shoulder edges
  exitBar3(core, [-PT.x, PT.y, PT.z1 + 0.012], [PT.x, PT.y, PT.z1 + 0.012], GO, 0.045, 0.95);
  exitBar3(core, [-PT.x, PT.y, PT.z1 + 0.012], [-PB.x, PB.y, PB.z1 + 0.012], EM, 0.052, 0.95);
  exitBar3(core, [PT.x, PT.y, PT.z1 + 0.012], [PB.x, PB.y, PB.z1 + 0.012], OR, 0.052, 0.95);
  exitBar3(core, [-PB.x, PB.y, PB.z1 + 0.012], [PB.x, PB.y, PB.z1 + 0.012], GO, 0.042, 0.9);
  exitBar3(core, [-PT.x, PT.y, PT.z0], [-PT.x, PT.y, PT.z1], EM, 0.036, 0.85);
  exitBar3(core, [PT.x, PT.y, PT.z0], [PT.x, PT.y, PT.z1], OR, 0.036, 0.85);
  // horizontal strata wrapping the front face
  const strata = [-0.82, -1.42, -2.02, -2.62, -3.16];
  const strataCol = [EM, OR, GO, EM, OR];
  for (let i = 0; i < strata.length; i++) {
    const s = pedAt(strata[i]);
    exitBar3(core, [-s.x * 0.86, strata[i], s.z1 + 0.014], [s.x * 0.86, strata[i], s.z1 + 0.014], strataCol[i], 0.034, 0.9);
  }
  // the five zones carried up the spine as narrow light slits
  for (let i = 0; i < 5; i++) {
    const x0 = -1.72 + i * 0.86;
    const yA = -1.46, yB = -2.94;
    const sA = pedAt(yA), sB = pedAt(yB);
    exitBar3(core, [x0 * (sA.x / PT.x), yA, sA.z1 + 0.016], [x0 * (sB.x / PT.x), yB, sB.z1 + 0.016], EXIT_PALETTE[i], 0.055, 0.92);
  }

  // 2. the keel below the pedestal, continuing down the megastructure
  core.add(new THREE.Mesh(
    exitFrustumGeo(-2.22, 2.22, -2.85, -1.20, -3.15, -1.50, 1.50, -2.62, -1.52, -10.5),
    collarMat
  ));
  exitBar3(core, [-2.02, -4.4, -1.19], [2.02, -4.4, -1.19], EM, 0.04, 0.85);
  exitBar3(core, [-1.86, -5.9, -1.26], [1.86, -5.9, -1.26], OR, 0.04, 0.85);
  exitBar3(core, [-1.72, -7.4, -1.33], [1.72, -7.4, -1.33], GO, 0.04, 0.85);
  exitBar3(core, [-1.60, -9.0, -1.40], [1.60, -9.0, -1.40], EM, 0.04, 0.85);

  // 3. flanking summit piers: ringed shafts rising past the roof line into lit spires
  for (let s = -1; s <= 1; s += 2) {
    const px = s * 3.42, pz = -2.42;
    const topY = s < 0 ? 2.28 : 1.96;
    const cA = s < 0 ? EM : OR;
    const cB = s < 0 ? OR : EM;
    // tapered shaft from deep below the roof to the capital
    core.add(new THREE.Mesh(
      exitFrustumGeo(px - 0.50, px + 0.50, pz - 0.50, pz + 0.50, 0.70,
                     px - 0.42, px + 0.42, pz - 0.42, pz + 0.42, -9.5),
      bodyMat
    ));
    // neon corner seams running the full shaft
    exitBar3(core, [px - 0.46, 0.70, pz + 0.512], [px - 0.38, -9.4, pz + 0.432], cA, 0.036, 0.85);
    exitBar3(core, [px + 0.46, 0.70, pz + 0.512], [px + 0.38, -9.4, pz + 0.432], cB, 0.036, 0.85);
    // collar drums: two at the roof line, then memory rings down the shaft
    const rings = [
      [0.34, 1.22, 0.20, cB], [-0.46, 1.14, 0.20, cA], [-1.55, 1.06, 0.18, GO],
      [-2.75, 1.00, 0.18, cA], [-3.95, 0.96, 0.18, cB]
    ];
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      const big = i < 2;
      exitBox(core, big ? trimMat : bodyMat, r[1], r[2], big ? 1.20 : 1.08, px, r[0], pz);
      exitBox(core, exitNeonMat(r[3], 0.92), r[1] * 0.78, 0.034, 0.03, px, r[0], pz + (big ? 0.607 : 0.545));
    }
    // capital stack, crown window + breaks
    exitBox(core, trimMat, 1.28, 0.16, 1.28, px, 0.80, pz);
    exitBox(core, bodyMat, 0.94, 0.20, 0.94, px, 0.98, pz);
    exitBox(core, exitNeonMat(GO, 0.95), 0.62, 0.05, 0.03, px, 0.80, pz + 0.655);
    exitBox(core, exitNeonMat(cA, 0.9), 0.06, 0.62, 0.03, px, -0.02, pz + 0.515);
    exitBox(core, exitNeonMat(cB, 0.9), 0.06, 0.36, 0.03, px, -2.15, pz + 0.495);
    // lit spire on the capital
    const spBase = 1.08;
    core.add(new THREE.Mesh(
      exitFrustumGeo(px - 0.30, px + 0.30, pz - 0.30, pz + 0.30, spBase,
                     px - 0.05, px + 0.05, pz - 0.05, pz + 0.05, topY),
      bodyMat
    ));
    exitBar3(core, [px - 0.30, spBase, pz + 0.306], [px - 0.05, topY, pz + 0.056], cA, 0.036, 0.95);
    exitBar3(core, [px + 0.30, spBase, pz + 0.306], [px + 0.05, topY, pz + 0.056], GO, 0.036, 0.9);
    const orb = new THREE.Mesh(GEO.octa, exitNeonMat(s < 0 ? EM : OR));
    orb.position.set(px, topY + 0.10, pz);
    orb.scale.setScalar(0.085);
    core.add(orb);
    const gl = new THREE.Sprite(exitSpriteMat(glowTex, s < 0 ? EM : OR, 0.6));
    gl.position.set(px, topY + 0.10, pz);
    gl.scale.set(0.86, 0.86, 1);
    core.add(gl);
    E.beacons.push({ orb: orb, glow: gl, ph: s < 0 ? 0.7 : 2.4 });
  }

  // 4. thin halo ring circling the pedestal at the roof cut line
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(3.25, 0.022, 6, 96),
    new THREE.MeshBasicMaterial({
      color: EM, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, fog: false
    })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.set(0, -0.60, -1.95);
  halo.scale.set(1.04, 0.42, 1);
  core.add(halo);
  E.crownHalo = halo;

  // every keel material can fade in as the roof approaches the frame
  const cm = [];
  core.traverse(function (o) {
    if (!o.isMesh && !o.isSprite) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || cm.indexOf(m) !== -1) continue;
      m.userData.baseOp = m.opacity;
      m.transparent = true;
      m.needsUpdate = true;
      cm.push(m);
    }
  });
  E.coreMats = cm;
  E.coreFade = 1;
}

/* fade the summit keel (the part of the crown that hangs below the roof line) */
function setCoreFade(k, force) {
  const E = exitSet;
  if (!E || !E.core || !E.coreMats) return;
  const kk = clamp01(k);
  E.core.visible = kk > 0.003;
  if (!force && E.coreFade === kk) return;
  E.coreFade = kk;
  for (let i = 0; i < E.coreMats.length; i++) {
    const m = E.coreMats[i];
    const base = m.userData.baseOp === undefined ? 1 : m.userData.baseOp;
    m.opacity = base * kk;
  }
}

/* ---- drifting megastructure shards beyond the terrace -------- */

function buildExitShards(E, root) {
  const dark = E.mats.dark;
  const defs = [
    {
      x: -3.2, y: 1.55, z: -3.1, ry: 0.34, s: 1.0,
      pts: [[-0.45, 0], [0.32, 0], [0.46, 0.42], [0.12, 0.86], [-0.1, 0.62], [-0.4, 1.02], [-0.52, 0.48]],
      edges: [[1, 2, 0x6fe4ff], [2, 3, 0x6fe4ff], [3, 4, 0xb794ff], [4, 5, 0xb794ff], [5, 6, 0xb794ff]]
    },
    {
      x: 3.24, y: 1.72, z: -3.2, ry: -0.34, s: 1.0,
      pts: [[-0.34, 0], [0.44, 0], [0.5, 0.46], [0.3, 0.96], [0.08, 0.64], [-0.14, 1.0], [-0.42, 0.5]],
      edges: [[1, 2, 0xffd166], [2, 3, 0xffd166], [3, 4, 0xf0a6ff], [4, 5, 0xffd166], [5, 6, 0xf0a6ff]]
    },
    {
      x: -2.72, y: 0.42, z: -2.3, ry: 0.5, s: 0.52,
      pts: [[-0.4, 0], [0.34, 0], [0.42, 0.44], [0.06, 0.84], [-0.36, 0.46]],
      edges: [[1, 2, 0x63f5b8], [2, 3, 0x63f5b8], [3, 4, 0xb794ff]]
    },
    {
      x: 2.76, y: 0.55, z: -2.45, ry: -0.5, s: 0.5,
      pts: [[-0.36, 0], [0.4, 0], [0.44, 0.48], [0.1, 0.82], [-0.3, 0.4]],
      edges: [[1, 2, 0xf0a6ff], [2, 3, 0xffd166], [3, 4, 0xf0a6ff]]
    }
  ];
  const shards = [];
  for (let i = 0; i < defs.length; i++) {
    const d = defs[i];
    const g = new THREE.Group();
    g.position.set(d.x, d.y, d.z);
    g.rotation.y = d.ry;
    g.scale.setScalar(d.s);
    const mesh = new THREE.Mesh(exitShapeGeo(d.pts, 0.2, 0), dark);
    g.add(mesh);
    for (let e = 0; e < d.edges.length; e++) {
      const ed = d.edges[e];
      exitEdgeBar(g, d.pts[ed[0]][0], d.pts[ed[0]][1], d.pts[ed[1]][0], d.pts[ed[1]][1], ed[2], 0.115, 0.038);
      exitEdgeBar(g, d.pts[ed[0]][0], d.pts[ed[0]][1], d.pts[ed[1]][0], d.pts[ed[1]][1], ed[2], -0.115, 0.038);
    }
    root.add(g);
    shards.push({ group: g, baseY: d.y, rotY: d.ry, rotZ: 0, ph: i * 1.7 + 0.4 });
  }
  E.shards = shards;
}

/* ---- the waiting alien ark ------------------------------------ */

function buildExitArk(E, root) {
  const ark = new THREE.Group();
  const baseY = 2.78;
  ark.position.set(0, baseY, -1.6);
  ark.scale.setScalar(1.16);
  root.add(ark);
  E.ark = ark;
  E.arkBaseY = baseY;

  const glow = glowTex;
  const arkMat = new THREE.MeshStandardMaterial({
    color: 0x3a2588, roughness: 0.28, metalness: 0.7, emissive: 0x5a30d8, emissiveIntensity: 1.15, fog: false
  });
  const arkFinMat = new THREE.MeshStandardMaterial({
    color: 0x22165c, roughness: 0.36, metalness: 0.66, emissive: 0x32188c, emissiveIntensity: 1.05, fog: false
  });
  const arkInnerMat = new THREE.MeshStandardMaterial({
    color: 0x7650f0, roughness: 0.3, metalness: 0.55, emissive: 0x8a5cff, emissiveIntensity: 1.6, fog: false
  });

  const halo = new THREE.Sprite(exitSpriteMat(glow, 0xb58cff, 0.46));
  halo.position.set(0, 0.02, -0.3);
  halo.scale.set(3.0, 2.3, 1);
  ark.add(halo);
  E.arkHalo = halo;
  const haloWarm = new THREE.Sprite(exitSpriteMat(glow, 0xffd9a0, 0.34));
  haloWarm.position.set(0, 0.0, -0.22);
  haloWarm.scale.set(1.7, 1.35, 1);
  ark.add(haloWarm);

  // central diamond hull
  const hullPts = [[0, 0.58], [0.32, 0], [0, -0.54], [-0.32, 0]];
  const hull = new THREE.Mesh(exitShapeGeo(hullPts, 0.2, 0.03), arkMat);
  ark.add(hull);
  for (let i = 0; i < hullPts.length; i++) {
    const a = hullPts[i], b = hullPts[(i + 1) % hullPts.length];
    exitEdgeBar(ark, a[0], a[1], b[0], b[1], 0xf1e6ff, 0.145, 0.03);
  }
  const innerPts = [[0, 0.4], [0.22, 0], [0, -0.37], [-0.22, 0]];
  const inner = new THREE.Mesh(exitShapeGeo(innerPts, 0.05, 0), arkInnerMat);
  inner.position.z = 0.125;
  ark.add(inner);
  for (let i = 0; i < innerPts.length; i++) {
    const a = innerPts[i], b = innerPts[(i + 1) % innerPts.length];
    exitEdgeBar(ark, a[0], a[1], b[0], b[1], 0xb794ff, 0.16, 0.016);
  }

  // wings and lower fins
  const wings = [
    { pts: [[-0.26, 0.10], [-1.04, 0.30], [-0.68, 0.0], [-0.36, -0.12]], col: 0x6fe4ff },
    { pts: [[0.26, 0.10], [1.04, 0.30], [0.68, 0.0], [0.36, -0.12]], col: 0xffd166 },
    { pts: [[-0.22, -0.18], [-0.66, -0.46], [-0.38, -0.10]], col: 0xb794ff },
    { pts: [[0.22, -0.18], [0.66, -0.46], [0.38, -0.10]], col: 0xf0a6ff }
  ];
  for (let w = 0; w < wings.length; w++) {
    const wd = wings[w];
    const m = new THREE.Mesh(exitShapeGeo(wd.pts, 0.11, 0), arkFinMat);
    m.position.z = -0.02;
    ark.add(m);
    for (let i = 0; i < wd.pts.length; i++) {
      const a = wd.pts[i], b = wd.pts[(i + 1) % wd.pts.length];
      exitEdgeBar(ark, a[0], a[1], b[0], b[1], wd.col, 0.04, 0.028);
      exitEdgeBar(ark, a[0], a[1], b[0], b[1], wd.col, -0.08, 0.028);
    }
  }
  const tipL = new THREE.Mesh(GEO.octa, exitNeonMat(0x6fe4ff));
  tipL.position.set(-1.03, 0.30, 0.04); tipL.scale.setScalar(0.04); ark.add(tipL);
  const tipR = new THREE.Mesh(GEO.octa, exitNeonMat(0xffd166));
  tipR.position.set(1.03, 0.30, 0.04); tipR.scale.setScalar(0.04); ark.add(tipR);

  // pulsing core
  const core = new THREE.Mesh(GEO.octa, new THREE.MeshBasicMaterial({ color: 0xfff6dc, toneMapped: false, fog: false }));
  core.position.set(0, 0, 0.185);
  core.scale.set(0.10, 0.155, 0.07);
  ark.add(core);
  E.arkCore = core;
  const coreGlow = new THREE.Sprite(exitSpriteMat(glow, 0xffe9b0, 0.72));
  coreGlow.position.set(0, 0, 0.23);
  coreGlow.scale.set(0.95, 0.95, 1);
  ark.add(coreGlow);
  E.arkCoreGlow = coreGlow;

  // orbiting tori / dashed rings
  function addRing(radius, tube, color, tiltX, tiltZ, dashed, count, arc, opacity) {
    const outer = new THREE.Group();
    outer.rotation.x = tiltX;
    outer.rotation.z = tiltZ;
    ark.add(outer);
    const spin = new THREE.Group();
    outer.add(spin);
    const mat = new THREE.MeshBasicMaterial({
      color: color, transparent: true, opacity: opacity, blending: THREE.AdditiveBlending,
      depthWrite: false, toneMapped: false, fog: false
    });
    if (!dashed) {
      spin.add(new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 84), mat));
    } else {
      for (let k = 0; k < count; k++) {
        const seg = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 6, 8, arc), mat);
        seg.rotation.z = k * Math.PI * 2 / count;
        spin.add(seg);
      }
    }
    return spin;
  }
  const ringA = addRing(0.98, 0.015, 0xb794ff, 1.16, -0.22, false, 0, 0, 0.85);
  const nodeA = new THREE.Mesh(GEO.octa, exitNeonMat(0xfff1cf));
  nodeA.position.set(0.98, 0, 0); nodeA.scale.setScalar(0.045); ringA.add(nodeA);
  const nodeB = new THREE.Mesh(GEO.octa, exitNeonMat(0xd5b8ff));
  nodeB.position.set(-0.98, 0, 0); nodeB.scale.setScalar(0.035); ringA.add(nodeB);
  const ringB = addRing(1.22, 0.012, 0xffd166, 1.10, 0.34, true, 16, 0.2, 0.8);
  const ringC = addRing(0.72, 0.010, 0x6fe4ff, 1.28, 0.10, true, 10, 0.26, 0.72);
  E.ringA = ringA; E.ringB = ringB; E.ringC = ringC;

  // light beam descending from the ark to the breach
  const beam = new THREE.Mesh(
    exitTrapezoidGeo(0.55, 1.65, 2.85),
    new THREE.MeshBasicMaterial({
      map: makeExitBeamTexture(), color: 0xffe2a8, transparent: true, opacity: 0.55,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false
    })
  );
  beam.position.set(0, 0.82, -0.55);
  beam.renderOrder = 1;
  root.add(beam);
  E.beam = beam;
}

/* ---- rising motes of light from the breach -------------------- */

function buildExitMotes(E, root) {
  const N = 46;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const meta = [];
  const palette = [[1, 0.86, 0.58], [0.78, 0.64, 1], [0.52, 0.9, 1], [1, 0.96, 0.84]];
  for (let i = 0; i < N; i++) {
    const c = palette[i % palette.length];
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    meta.push({
      x0: (Math.random() - 0.5) * 1.15,
      z0: -0.35 + Math.random() * 0.85,
      y0: Math.random() * 3.6,
      speed: 0.32 + Math.random() * 0.5,
      sway: 0.5 + Math.random() * 1.1,
      ph: Math.random() * Math.PI * 2
    });
    pos[i * 3] = meta[i].x0;
    pos[i * 3 + 1] = -0.6 + meta[i].y0;
    pos[i * 3 + 2] = meta[i].z0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTex, vertexColors: true, size: 0.10, sizeAttenuation: true, transparent: true,
    opacity: 0.88, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  root.add(points);
  E.motes = points;
  E.moteMeta = meta;
}

/* ---- exit-only lighting rig ----------------------------------- */

function buildExitLights(E, root) {
  const grp = new THREE.Group();
  grp.name = 'exitLights';
  grp.visible = false;
  root.add(grp);
  E.lightsGrp = grp;
  const hemi = new THREE.HemisphereLight(0xd6c4ff, 0x3a2058, 0);
  grp.add(hemi);
  const key = new THREE.DirectionalLight(0xffe2bd, 0);
  key.position.set(2.8, 4.2, 7.5);
  grp.add(key);
  const rimA = new THREE.DirectionalLight(0x7fe6ff, 0);
  rimA.position.set(-4.5, 2.5, -5.0);
  grp.add(rimA);
  const rimB = new THREE.DirectionalLight(0xffc66e, 0);
  rimB.position.set(4.5, 1.5, -5.5);
  grp.add(rimB);
  const portal = new THREE.PointLight(0xffd27a, 0, 6.0, 2);
  portal.position.set(0, -0.35, 0.25);
  grp.add(portal);
  E.lights = { hemi: hemi, key: key, rimA: rimA, rimB: rimB, portal: portal };
}

/* ---- assemble the exit set piece ------------------------------ */

function buildExitScene() {
  if (exitSet || !THREE || !scene) return;
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const E = { root: root, mats: {}, shadows: [], beacons: [] };
  exitSet = E;

  // open sky + far vista: only lit up once the breakout lifts above the roof
  const skyRoot = new THREE.Group();
  skyRoot.name = 'exitSky';
  root.add(skyRoot);
  E.skyRoot = skyRoot;

  // the crown: the physical roof of the megastructure, anchored to the shaft
  const crown = new THREE.Group();
  crown.name = 'crown';
  root.add(crown);
  E.crown = crown;

  buildExitSky(E, skyRoot);
  buildExitDeck(E, crown);
  buildExitCrown(E, crown);
  buildExitShards(E, crown);
  buildExitArk(E, crown);
  buildExitMotes(E, crown);
  buildExitLights(E, root);
}

/* ---- companions: the other three climbers --------------------- */

function buildExitCompanions(gltf, sourceRoot, SkeletonUtils) {
  if (!exitSet || !world) return;
  const list = (world.climbers && world.climbers.length) ? world.climbers : [currentClimberData()];
  const heroIdx = world.climberIndex || 0;
  const order = [heroIdx];
  for (let i = 0; i < list.length; i++) if (i !== heroIdx) order.push(i);
  const starts = {};
  for (let k = 0; k < order.length; k++) starts[order[k]] = k === 0 ? 0.02 : 0.38 + (k - 1) * 0.30;

  const clipMap = {};
  for (let i = 0; i < gltf.animations.length; i++) clipMap[gltf.animations[i].name] = gltf.animations[i];

  for (let i = 0; i < exitCompanions.length; i++) {
    if (exitCompanions[i].wrap && exitCompanions[i].wrap.parent) exitCompanions[i].wrap.parent.remove(exitCompanions[i].wrap);
  }
  exitCompanions.length = 0;

  for (let ci = 0; ci < list.length; ci++) {
    if (ci === heroIdx) continue;
    const c = list[ci];
    const wrap = new THREE.Group();
    wrap.visible = false;
    exitSet.root.add(wrap);
    const clone = SkeletonUtils.clone(sourceRoot);
    const matMap = {};
    const gear = [];
    clone.traverse(function (o) {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const mapped = mats.map(function (m) {
        if (!m) return m;
        let cm = matMap[m.name];
        if (!cm) {
          cm = m.clone();
          cm.fog = false;
          matMap[m.name] = cm;
        }
        return cm;
      });
      o.material = Array.isArray(o.material) ? mapped : mapped[0];
      if (o.name && o.name.indexOf('acc_') === 0) gear.push(o);
    });
    applyTintMaps(matMap, gear, c);
    wrap.add(clone);
    const haloMat = new THREE.SpriteMaterial({
      map: glowTex, color: new THREE.Color(c.accent), transparent: true, opacity: 0.38,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(0.62, 0.84, 1);
    halo.position.set(0, 0.30, -0.12);
    wrap.add(halo);
    const mixer = new THREE.AnimationMixer(clone);
    exitCompanions.push({
      idx: ci, wrap: wrap, root: clone, halo: halo, haloMat: haloMat,
      mixer: mixer, clips: clipMap, actions: {}, cur: '', curAction: null,
      start: starts[ci] !== undefined ? starts[ci] : 1.3, accent: c.accent
    });
  }
  exitSet.companionOrder = order;
  exitSet.companionHero = heroIdx;
}

/* ---- climber choreography: rise through the breach, step out -- */

function exitPose(idx, start, t, et, isHero) {
  const slot = EXIT_SLOTS[idx] || EXIT_SLOTS[0];
  const holeX = EXIT_HOLE.x + Math.max(-0.26, Math.min(0.26, slot.x * 0.22));
  const holeY = exitDeckY(EXIT_HOLE.z) + 0.03;
  const holeZ = EXIT_HOLE.z * EXIT_COS;
  const slotY = exitDeckY(slot.z) + 0.035;
  const slotZ = slot.z * EXIT_COS;
  const base = isHero ? 1.03 : 0.94;
  const e = et - start;
  if (e < EXIT_RISE) {
    const k = clamp01(e / EXIT_RISE);
    const r = 1 - Math.pow(1 - k, 2.1);
    return {
      x: holeX + Math.sin(e * 8.5) * 0.007 * (1 - r),
      y: holeY - 1.5 + 1.5 * r, z: holeZ, yaw: 0,
      scale: base * (0.9 + 0.1 * r), clip: 'Climb', visible: e >= -0.02
    };
  }
  const se = e - EXIT_RISE;
  const side = slot.x < 0 ? -1 : 1;
  if (se < EXIT_STEP) {
    const k = smooth01(se / EXIT_STEP);
    const hop = Math.sin(Math.PI * k) * 0.15;
    const zl = EXIT_HOLE.z + (slot.z - EXIT_HOLE.z) * k;
    return {
      x: holeX + (slot.x - holeX) * k,
      y: holeY + (slotY - holeY) * k + hop,
      z: zl * EXIT_COS, yaw: side * 0.10 * k,
      scale: base, clip: 'Idle', visible: true
    };
  }
  return {
    x: slot.x,
    y: slotY + Math.sin(t * 1.5 + slot.x * 1.7) * 0.014,
    z: slotZ,
    yaw: side * 0.10 + Math.sin(t * 0.42 + slot.x * 1.2) * 0.11,
    scale: base, clip: 'Idle', visible: true
  };
}

function exitCompPlay(comp, name, fade) {
  let clip = comp.clips[name];
  if (!clip) clip = comp.clips.Idle;
  if (!clip || comp.cur === name) return;
  let act = comp.actions[name];
  if (!act) {
    act = comp.mixer.clipAction(clip);
    comp.actions[name] = act;
  }
  act.reset();
  act.enabled = true;
  act.setEffectiveWeight(1);
  act.setEffectiveTimeScale(1);
  act.setLoop(THREE.LoopRepeat, Infinity);
  act.clampWhenFinished = false;
  if (comp.curAction && comp.curAction !== act) comp.curAction.fadeOut(fade);
  act.fadeIn(fade).play();
  comp.cur = name;
  comp.curAction = act;
}

function syncExitHero(t, dt, et) {
  const heroIdx = (world && world.climberIndex) || 0;
  const pose = exitPose(heroIdx, 0.02, t, et, true);
  const crownY = (exitSet && exitSet.crown) ? exitSet.crown.position.y : 0;
  playerG.visible = true;
  playerG.position.set(pose.x, pose.y + crownY, pose.z);
  playerG.rotation.set(0, pose.yaw, 0);
  const sc = PLAYER_BASE * pose.scale;
  playerG.scale.set(sc, sc, sc);
  if (authored) {
    if (pose.clip === 'Climb') {
      if (actionName !== 'Climb') playAuthored('Climb', 0.08);
    } else if (actionName !== 'Idle') {
      playAuthored('Idle', 0.14);
    }
    if (actionNow) actionNow.setEffectiveTimeScale(pose.clip === 'Climb' ? 0.95 : 1);
    mixer.update(dt);
    if (authored.halo) {
      authored.halo.position.set(0, 0.30, -0.12);
      authored.halo.scale.set(0.68, 0.92, 1);
    }
    MAT.playerGlow.opacity = 0.42 + 0.08 * Math.sin(t * 2.2);
  } else if (rig && rig.parts) {
    const parts = rig.parts;
    parts.torso.rotation.x = -0.04 + Math.sin(t * 1.4) * 0.02;
    parts.torso.position.y = 0.115 + Math.sin(t * 2.0) * 0.004;
    parts.head.rotation.x = -0.05 + Math.sin(t * 1.1) * 0.03;
    for (let i = 0; i < 2; i++) {
      const arm = parts.arms[i];
      const side = i === 0 ? -1 : 1;
      arm.pivot.rotation.z = side * (0.22 + Math.sin(t * 1.5 + i * 1.6) * 0.05);
      arm.elbow.rotation.x = 0.12;
      const leg = parts.legs[i];
      leg.pivot.rotation.x = 0.02;
      leg.pivot.rotation.z = side * 0.02;
      leg.knee.rotation.x = 0.05;
    }
  }
}

function syncExitCompanions(t, dt, et) {
  for (let i = 0; i < exitCompanions.length; i++) {
    const comp = exitCompanions[i];
    const pose = exitPose(comp.idx, comp.start, t, et, false);
    comp.wrap.visible = pose.visible;
    if (!pose.visible) continue;
    const crownY = (exitSet && exitSet.crown) ? exitSet.crown.position.y : 0;
    comp.wrap.position.set(pose.x, pose.y + crownY, pose.z);
    comp.wrap.rotation.set(0, pose.yaw, 0);
    const sc = PLAYER_BASE * pose.scale;
    comp.wrap.scale.set(sc, sc, sc);
    exitCompPlay(comp, pose.clip, pose.clip === 'Climb' ? 0.08 : 0.14);
    if (comp.curAction) comp.curAction.setEffectiveTimeScale(pose.clip === 'Climb' ? 0.95 : 1);
    comp.mixer.update(dt);
    comp.haloMat.opacity = 0.36 + 0.08 * Math.sin(t * 2.1 + comp.idx * 1.3);
  }
}

function syncExitShadows(et) {
  const E = exitSet;
  if (!E || !E.shadows) return;
  const heroIdx = (world && world.climberIndex) || 0;
  for (let i = 0; i < 4; i++) {
    const sh = E.shadows[i];
    if (!sh) continue;
    let start = 0.02;
    if (i !== heroIdx) {
      let found = null;
      for (let k = 0; k < exitCompanions.length; k++) if (exitCompanions[k].idx === i) { found = exitCompanions[k]; break; }
      if (!found) { sh.visible = false; continue; }
      start = found.start;
    }
    const e = et - start;
    if (e < 0.02) { sh.visible = false; continue; }
    const slot = EXIT_SLOTS[i] || EXIT_SLOTS[0];
    const holeX = EXIT_HOLE.x + Math.max(-0.26, Math.min(0.26, slot.x * 0.22));
    const k = smooth01(clamp01(e / EXIT_RISE));
    const s = smooth01(clamp01((e - EXIT_RISE) / EXIT_STEP));
    const x = holeX + (slot.x - holeX) * s;
    const z = EXIT_HOLE.z + (slot.z - EXIT_HOLE.z) * s;
    sh.visible = true;
    sh.position.set(x, 0.022, z);
    const ss = 0.34 + 0.18 * s;
    sh.scale.set(ss, ss * 0.78, 1);
    sh.material.opacity = 0.42 * k;
  }
}

/* ---- per-frame exit animation --------------------------------- */

function updateExit(t, dt, et) {
  const E = exitSet;
  if (!E) return;
  const skyK = exitSkyK(et);
  const lightK = exitLightK(et);

  // the crown descends from the roof line into its settled exit framing
  const crownY = exitCrownOffset(et);
  if (E.crown) E.crown.position.y = crownY;
  if (E.skyRoot) E.skyRoot.visible = skyK > 0.002;

  // shaft lights hand off to the sunrise rig
  if (exitTowerLights) {
    for (let i = 0; i < exitTowerLights.length; i++) {
      const L = exitTowerLights[i];
      if (!L) continue;
      L.intensity = exitTowerBase[i] * (1 - lightK);
      L.visible = lightK < 0.998;
    }
  }
  const EL = E.lights;
  if (EL) {
    EL.hemi.intensity = exitLightBase.hemi * lightK;
    EL.key.intensity = exitLightBase.key * lightK;
    EL.rimA.intensity = exitLightBase.rimA * lightK;
    EL.rimB.intensity = exitLightBase.rimB * lightK;
    EL.portal.intensity = (exitLightBase.portal + 0.9 * Math.sin(t * 2.6)) * lightK;
  }
  const fogK = smooth01(clamp01((et - 0.05) / 0.85));
  scene.fog.density = 0.026 + (0.007 - 0.026) * fogK;

  // sky + far vista open up as the camera clears the roof
  E.sky.material.opacity = skyK;
  E.sunGlow.scale.set(12.0 + Math.sin(t * 0.7) * 0.55, 8.4 + Math.sin(t * 0.7) * 0.36, 1);
  E.sunGlow.material.opacity = 0.92 * skyK;
  E.sunCore.material.opacity = (0.8 + 0.1 * Math.sin(t * 1.6)) * skyK;
  E.rays.rotation.z = Math.sin(t * 0.12) * 0.05;
  E.rayMat.opacity = (0.28 + 0.08 * Math.sin(t * 0.9 + 0.4)) * skyK;

  for (let i = 0; i < E.clouds.length; i++) {
    const c = E.clouds[i];
    c.position.x = c.userData.x + Math.sin(t * 0.11 + c.userData.ph) * 0.45;
    c.material.opacity = (c.userData.op + Math.sin(t * 0.4 + c.userData.ph) * 0.035) * skyK;
  }
  E.stars.material.opacity = (0.72 + 0.14 * Math.sin(t * 0.9)) * skyK;
  E.stars2.material.opacity = (0.62 + 0.22 * Math.sin(t * 1.25 + 1.0)) * skyK;
  for (let i = 0; i < E.sparks.length; i++) {
    const sp = E.sparks[i];
    const k = 0.5 + 0.5 * Math.sin(t * 1.4 + sp.userData.ph);
    sp.material.opacity = (0.45 + 0.5 * k) * skyK;
    sp.scale.setScalar(0.22 + 0.2 * k);
  }
  E.planet.rotation.y = t * 0.04;
  if (E.planetBody) E.planetBody.material.opacity = skyK;
  if (E.planetRing) E.planetRing.material.opacity = 0.75 * skyK;
  if (E.planetHalo) E.planetHalo.material.opacity = 0.3 * skyK;

  E.earth.rotation.y = 0.35 + t * 0.007;
  E.earth.material.opacity = skyK;
  E.limb.material.opacity = (0.84 + 0.12 * Math.sin(t * 1.05)) * skyK;
  E.atmo.material.opacity = (0.52 + 0.09 * Math.sin(t * 0.7 + 0.6)) * skyK;
  E.atmoWarm.material.opacity = (0.26 + 0.06 * Math.sin(t * 0.8 + 1.7)) * skyK;

  E.ark.position.y = E.arkBaseY + Math.sin(t * 0.85) * 0.075;
  E.ark.rotation.y = Math.sin(t * 0.4) * 0.16;
  E.ark.rotation.z = Math.sin(t * 0.55) * 0.03;
  const kc = 1 + 0.09 * Math.sin(t * 2.4);
  E.arkCore.scale.set(0.10 * kc, 0.155 * kc, 0.07 * kc);
  E.arkCoreGlow.material.opacity = 0.66 + 0.16 * Math.sin(t * 2.1);
  E.arkCoreGlow.scale.set(0.95 * kc, 0.95 * kc, 1);
  E.arkHalo.material.opacity = 0.42 + 0.08 * Math.sin(t * 1.3);
  E.ringA.rotation.z += dt * 0.2;
  E.ringB.rotation.z -= dt * 0.28;
  E.ringC.rotation.z += dt * 0.36;
  E.beam.material.opacity = (0.5 + 0.14 * Math.sin(t * 2.0)) * (0.35 + 0.65 * skyK);

  E.portalGlow.material.opacity = 0.68 + 0.16 * Math.sin(t * 2.6);
  E.portalCore.material.opacity = 0.84 + 0.1 * Math.sin(t * 3.1);
  E.breachRing.scale.setScalar(1 + 0.018 * Math.sin(t * 2.2));

  for (let i = 0; i < E.beacons.length; i++) {
    const b = E.beacons[i];
    const k = Math.sin(t * 2.2 + b.ph);
    b.orb.scale.setScalar(0.075 + 0.012 * k);
    b.glow.material.opacity = 0.46 + 0.16 * k;
  }
  for (let i = 0; i < E.shards.length; i++) {
    const s = E.shards[i];
    s.group.position.y = s.baseY + Math.sin(t * 0.5 + s.ph) * 0.1;
    s.group.rotation.z = s.rotZ + Math.sin(t * 0.3 + s.ph) * 0.05;
    s.group.rotation.y = s.rotY + Math.sin(t * 0.24 + s.ph) * 0.08;
  }
  const arr = E.motes.geometry.attributes.position.array;
  for (let i = 0; i < E.moteMeta.length; i++) {
    const m = E.moteMeta[i];
    const yL = mod(m.y0 + t * m.speed, 3.6);
    arr[i * 3] = m.x0 + Math.sin(t * m.sway + m.ph) * 0.2 + yL * 0.05;
    arr[i * 3 + 1] = -0.6 + yL;
    arr[i * 3 + 2] = m.z0;
  }
  E.motes.geometry.attributes.position.needsUpdate = true;
  E.motes.material.opacity = 0.88 * (0.3 + 0.7 * skyK);

  syncExitHero(t, dt, et);
  syncExitCompanions(t, dt, et);
  syncExitShadows(et);
}

function syncExitCamera(t, dt, et) {
  // starts on the exact gameplay camera and eases into the settled exit framing
  const k = exitCamK(et);
  const dGame = cameraDistance();
  const d = dGame * 0.94;
  const sx = Math.sin(t * 0.22) * 0.05;
  const sy = Math.sin(t * 0.31 + 1.0) * 0.028;
  const ez = d + Math.sin(t * 0.17) * 0.04;
  cam3.position.set(sx * k, (-0.28 + sy) * k, dGame + (ez - dGame) * k);
  cam3.lookAt(sx * 0.35 * k, (-0.44 + sy * 0.5) * k, 0);
}

/* ---- enter / leave handoff with the shaft renderer ------------ */

function exitIsActive() {
  if (!world || !world.storyMode) return false;
  const floors = world.storyFloors || 225;
  if (world.floorReached < floors) return false;
  return world.mode === 'ending' || world.mode === 'end';
}

function exitEnter() {
  exitT = 0;
  exitActive = true;
  if (typeof document !== 'undefined' && document.body) document.body.classList.add('exit-3d');
  const E = exitSet;
  const w = world;

  // the crown is already anchored in the tower frame: record where its roof
  // sits in the gameplay camera and how far the camera must rise to clear it
  exitAnchorCam = w ? w.camY : 0;
  const top = summitFloor();
  const H = w ? w.H : 844;
  const yRoof = top ? top.y + SUMMIT_ABOVE : exitAnchorCam + H * 0.5 + SUMMIT_ABOVE;
  exitRoofLogical = yRoof;
  const roofG = (yRoof - exitAnchorCam) * S - H * S * 0.5;
  exitRiseUnits = Math.max(1.2, Math.min(6.0, roofG - EXIT_ROOF_Y));
  summitActive = true;
  summitCapLogical = yRoof;

  // the shaft the player climbed stays in the tower frame; only the play layer goes
  if (arch.dust) arch.dust.visible = false;
  if (milestonePlane) milestonePlane.visible = false;
  if (arch.back2) arch.back2.visible = false;
  if (arch.backdrop) arch.backdrop.visible = true;
  if (MAT.backdrop) { MAT.backdrop.transparent = true; MAT.backdrop.opacity = 1; }
  for (let i = 0; i < arch.haze.length; i++) arch.haze[i].visible = true;
  for (let i = 0; i < sigilPlanes.length; i++) sigilPlanes[i].visible = false;
  for (let i = 0; i < zoneLandmarks.length; i++) zoneLandmarks[i].group.visible = false;
  for (let i = 0; i < views.length; i++) views[i].g.visible = false;
  if (shadowMesh) shadowMesh.visible = false;

  // shaft lights fade out while the sunrise rig fades in (see updateExit)
  exitTowerLights = [hemiLight, keyLight, rimLight, rimLight2, torch];
  for (let i = 0; i < exitTowerLights.length; i++) if (exitTowerLights[i]) exitTowerLights[i].visible = true;
  scene.fog.density = 0.026;

  if (E) {
    E.root.visible = true;
    if (E.crown) E.crown.position.y = exitRiseUnits;
    if (E.skyRoot) E.skyRoot.visible = false;
    if (E.lightsGrp) E.lightsGrp.visible = true;
    setCoreFade(1, true);
  }
  if (authored) {
    for (const key in authored.matMap) {
      const m = authored.matMap[key];
      if (m) { m.fog = false; m.needsUpdate = true; }
    }
    if (authored.halo) authored.halo.scale.set(0.68, 0.92, 1);
    const c = currentClimberData();
    MAT.playerGlow.color.set(c.accent);
    MAT.playerGlow.opacity = 0.42;
  }
  for (let i = 0; i < exitCompanions.length; i++) {
    const c = exitCompanions[i];
    c.mixer.stopAllAction();
    c.cur = '';
    c.curAction = null;
    c.wrap.visible = false;
  }
  if (E && E.shadows) for (let i = 0; i < E.shadows.length; i++) E.shadows[i].visible = false;
}

function exitLeave() {
  exitActive = false;
  exitT = 0;
  if (typeof document !== 'undefined' && document.body) document.body.classList.remove('exit-3d');
  const E = exitSet;
  const showList = [
    arch.backdrop, arch.cols, arch.collars, arch.rings, arch.slitsV, arch.slitsP,
    arch.slitsW, arch.slitsH, arch.pods, arch.bridges, arch.beams, arch.bridgeLights,
    arch.pipes, arch.dust, milestonePlane
  ];
  for (let i = 0; i < showList.length; i++) if (showList[i]) showList[i].visible = true;
  if (arch.back2) arch.back2.visible = !!arch.backActive;
  if (MAT.backdrop) MAT.backdrop.opacity = 1;
  if (arch.haze) {
    for (let i = 0; i < arch.haze.length; i++) {
      arch.haze[i].visible = true;
      if (i === 2) arch.haze[i].material.opacity = 0.11;
      if (i === 3) arch.haze[i].material.opacity = 0.09;
    }
  }
  for (let i = 0; i < sigilPlanes.length; i++) sigilPlanes[i].visible = true;
  for (let i = 0; i < views.length; i++) views[i].g.visible = true;
  if (exitTowerLights) {
    for (let i = 0; i < exitTowerLights.length; i++) {
      const L = exitTowerLights[i];
      if (!L) continue;
      L.intensity = exitTowerBase[i];
      L.visible = true;
    }
    exitTowerLights = null;
  }
  scene.fog.density = 0.026;
  summitActive = false;
  summitCapLogical = Infinity;
  summitCapWorld = null;
  capMegaColumns(null);
  if (E) {
    E.root.visible = false;
    if (E.crown) E.crown.position.y = 0;
    if (E.skyRoot) E.skyRoot.visible = false;
    if (E.lightsGrp) E.lightsGrp.visible = false;
    if (E.shadows) for (let i = 0; i < E.shadows.length; i++) E.shadows[i].visible = false;
  }
  setCoreFade(0, true);
  if (authored) {
    for (const key in authored.matMap) {
      const m = authored.matMap[key];
      if (m) { m.fog = true; m.needsUpdate = true; }
    }
    if (authored.halo) authored.halo.scale.set(0.62, 0.84, 1);
    MAT.playerGlow.opacity = 0.34;
  }
  for (let i = 0; i < exitCompanions.length; i++) exitCompanions[i].wrap.visible = false;
}

function exitState() {
  const heroIdx = (world && world.climberIndex) || 0;
  let out = 0;
  if (exitActive) {
    if (exitT - 0.02 >= EXIT_RISE + EXIT_STEP) out += 1;
    for (let i = 0; i < exitCompanions.length; i++) {
      if (exitT - exitCompanions[i].start >= EXIT_RISE + EXIT_STEP) out += 1;
    }
  }
  const et = exitHoldEt >= 0 ? exitHoldEt : exitT;
  const rise = exitRiseAt(et);
  return {
    active: exitActive,
    t: Math.round(exitT * 1000) / 1000,
    companions: exitCompanions.length,
    emerged: out,
    hero: heroIdx,
    deckY: EXIT_DECK_Y,
    riseUnits: Math.round(exitRiseUnits * 1000) / 1000,
    rise: Math.round(rise * 1000) / 1000,
    crownY: Math.round((exitRiseUnits - rise) * 1000) / 1000,
    capY: Math.round((EXIT_ROOF_Y + exitRiseUnits - rise) * 1000) / 1000,
    anchorCam: Math.round(exitAnchorCam * 100) / 100,
    roofLocal: EXIT_ROOF_Y,
    sky: Math.round(exitSkyK(et) * 1000) / 1000
  };
}

/* ---- the breakout frame: the shaft stays in the tower frame and slides
        down while the camera lifts through the breach and skye opens --- */

function renderExitFrame(t, dt) {
  const w = world;
  const E = exitSet;
  const et = exitHoldEt >= 0 ? exitHoldEt : exitT;
  const crownY = exitCrownOffset(et);
  const rise = exitRiseUnits - crownY;
  const capY = EXIT_ROOF_Y + crownY;

  // rising through the breach lifts the camera, so the whole megastructure
  // (now capped at the crown roof) scrolls down below the terrace
  const camYEff = exitAnchorCam + rise / S;
  updateArchitecture(camYEff, t, capY);
  capMegaColumns(capY);
  syncPlatforms(t, 0, true);

  // fade the far skyline + fog bloom out so the sky opens behind the shaft
  const skyK = exitSkyK(et);
  if (MAT.backdrop) MAT.backdrop.opacity = 1 - skyK;
  if (arch.haze) {
    for (let i = 0; i < arch.haze.length; i++) arch.haze[i].material.opacity *= (1 - skyK);
  }

  updateExit(t, dt, et);
  syncExitCamera(t, dt, et);
  renderer.render(scene, cam3);
}

function render3D(dt) {
  if (!active) return;
  const w = world;
  const t = w.clock;

  // Story finale: the camera rises through the crown roof into the open sky.
  if (exitIsActive()) {
    if (!exitActive) exitEnter();
    exitT += dt;
    renderExitFrame(t, dt);
    return;
  }
  if (exitActive) exitLeave();

  updateZone(w.floorReached, t, dt);

  // Summit preview: on the last floors the crown roof of the megastructure
  // (the real exit terrace) comes into view capping the same shaft.
  const top = summitFloor();
  let crownOn = false;
  let crownIn = 0;
  let roofG = 0;
  let yRoof = 0;
  if (top) {
    yRoof = top.y + SUMMIT_ABOVE;
    roofG = (yRoof - w.camY) * S - w.H * S * 0.5;
    crownOn = roofG < SUMMIT_SHOW_Y;
    // the keel hanging under the roof fades in over the last stretch of ascent
    crownIn = smooth01(clamp01((SUMMIT_SHOW_Y - roofG) / 2.8));
    if (crownOn) crownSeen = true;
  }
  const E = exitSet;
  if (crownOn) {
    summitActive = true;
    summitCapLogical = yRoof;
    summitCapWorld = roofG;
    if (E) {
      E.root.visible = true;
      if (E.crown) E.crown.position.y = roofG - EXIT_ROOF_Y;
      if (E.skyRoot) E.skyRoot.visible = false;
      if (E.lightsGrp) E.lightsGrp.visible = false;
      setCoreFade(crownIn);
    }
    updateArchitecture(w.camY, t, roofG);
    capMegaColumns(roofG);
  } else {
    summitActive = false;
    summitCapLogical = Infinity;
    summitCapWorld = null;
    if (E && E.root.visible) E.root.visible = false;
    if (crownSeen) { setCoreFade(0); crownSeen = false; }
    updateArchitecture(w.camY, t);
    capMegaColumns(null);
  }

  syncPlatforms(t);
  syncPlayer(t, dt);
  syncCamera();

  if (w.milestoneNum !== milestoneShown) drawMilestone(w.milestoneNum);
  const pulse = w.milestonePulse;
  milestoneMat.opacity = 0.045 + pulse * 0.075;
  const ms = 1 + pulse * 0.035;
  milestonePlane.scale.set(3.5 * ms, 1.75 * ms, 1);

  renderer.render(scene, cam3);
}

function resize3D() {
  if (!active) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.setPixelRatio(dpr);
  renderer.setSize(world.W, world.H, false);
  cam3.aspect = world.W / world.H;
  cam3.fov = FOV;
  cam3.position.z = cameraDistance();
  cam3.updateProjectionMatrix();
}

function init3D() {
  if (/[?&]flat=1(?:&|$)/.test(location.search)) return false;
  if (!/[?&]flat=0(?:&|$)/.test(location.search)) {
    try {
      if (localStorage.getItem('utopia:omf:render') === '2d') return false;
    } catch (err) { /* storage unavailable — default to 3D */ }
  }
  world = window.__omfWorld;
  if (!THREE || !world) return false;

  const glCanvas = document.getElementById('game');
  if (!glCanvas) return false;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas: glCanvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('[OMF3D] WebGL renderer failed — staying 2D.', err);
    return false;
  }

  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setClearColor(0x07060f, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07060f);
  scene.fog = new THREE.FogExp2(0x07060f, 0.026);

  cam3 = new THREE.PerspectiveCamera(FOV, 1, 0.1, CAMERA_FAR);
  cam3.position.set(0, 0, cameraDistance());

  buildGeometry();
  buildMaterials();
  buildLights();
  buildArchitecture();
  buildExitScene();
  buildPlayer();
  loadAuthoredClimber();
  loadLandmarks();

  active = true;
  resize3D();
  window.__omf3d = {
    scene: scene, cam3: cam3, renderer: renderer, views: views,
    stencilPlanes: sigilPlanes, sigilPlanes: sigilPlanes, arch: arch,
    milestonePlane: milestonePlane,
    zones: ZONES, zoneLandmarks: zoneLandmarks,
    get zone() { return ZONES[zoneTarget]; },
    get zoneIndex() { return zoneTarget; },
    get rig() { return rig; },
    get player() { return playerG; },
    get authored() { return authored; },
    get mixer() { return mixer; },
    get exit() { return exitSet; },
    get exitActive() { return exitActive; },
    get exitCompanions() { return exitCompanions; },
    get summit() {
      return {
        active: summitActive, capLogical: summitCapLogical, capWorld: summitCapWorld,
        roofLogical: exitRoofLogical, colsCapped: colsCapped
      };
    },
    setExitTime: function (t) { exitHoldEt = (t === null || t === undefined) ? -1 : t; return exitHoldEt; }
  };
  return true;
}

try {
  if (init3D()) {
    window.OMF3D = {
      get active() { return active; },
      render: render3D,
      resize: resize3D,
      setClimber: function () {
        if (!active) return;
        if (authored) {
          applyClimberVariant();
          // the hero may have changed after the GLB loaded: rebuild the three companions
          // so every climber keeps its own slot around the breach.
          if (exitCompSrc && exitSet && world && exitSet.companionHero !== (world.climberIndex || 0)) {
            buildExitCompanions(exitCompSrc.gltf, exitCompSrc.root, exitCompSrc.SkeletonUtils);
            if (exitActive) {
              for (let i = 0; i < exitCompanions.length; i++) {
                exitCompanions[i].mixer.stopAllAction();
                exitCompanions[i].cur = '';
                exitCompanions[i].curAction = null;
                exitCompanions[i].wrap.visible = false;
              }
            }
          }
        } else {
          if (rig && rig.group) rig.group.visible = false;
          buildRig();
        }
      },
      state: function () {
        const c = world && world.player ? world.player.climb : null;
        return {
          active: active,
          calls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          views: views.length,
          climber: currentClimberData().id,
          character: authored ? 'glb' : 'procedural',
          clip: actionName || null,
          clips: Object.keys(clips),
          clipTime: actionNow ? Math.round(actionNow.time * 1000) / 1000 : 0,
          yaw: Math.round(PV.yaw * 1000) / 1000,
          z: playerG ? Math.round(playerG.position.z * 1000) / 1000 : 0,
          climb: c ? { type: c.type, u: Math.round(clamp01(c.t / c.dur) * 1000) / 1000 } : null,
          root: playerG ? [
            Math.round(playerG.position.x * 1000) / 1000,
            Math.round(playerG.position.y * 1000) / 1000,
            Math.round(playerG.position.z * 1000) / 1000
          ] : null,
          rig: authored ? { k: authored.k, px: authored.px, py: authored.py, pz: authored.pz } : null,
          zone: zoneTarget,
          zoneId: ZONES[zoneTarget].id,
          zoneName: ZONES[zoneTarget].name,
          zoneLinear: !!(world && world.storyMode),
          zoneSize: world && world.zoneSize ? world.zoneSize : ZONE_SIZE,
          zoneIndex: zoneTarget,
          landmarks: zoneLandmarks.filter(function (l) { return l.group.visible; }).map(function (l) { return l.id; }),
          backdropActive: !!(arch && arch.backActive),
          fog: '#' + zoneNow.fog.getHexString(),
          landmarkMeshes: landmarksReady ? zoneLandmarks.reduce(function (n, l) { return n + l.parts.length; }, 0) : 0,
          exit: exitState()
        };
      }
    };
    console.info('[OMF3D] neon monolith shaft online.');
  } else {
    window.OMF3D = { active: false };
  }
} catch (err) {
  console.warn('[OMF3D] init failed — staying 2D.', err);
  active = false;
  window.OMF3D = { active: false };
}



