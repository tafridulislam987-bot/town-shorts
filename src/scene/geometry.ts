import * as THREE from "three";
import { mulberry32 } from "./utils";

// ---------------------------------------------------------------------------
// Seeded procedural architecture / street grammar helpers.
// Every generator takes an explicit seed, so the same seed gives identical
// geometry across re-renders. Pieces get micro-imperfection offsets and hero
// edges get a small chamfer.
// ---------------------------------------------------------------------------

export type P3 = [number, number, number];
export type Piece = {
  p: P3;
  r?: P3;
  s?: P3 | number;
  c?: string;
};

const DEG = Math.PI / 180;

/** Micro-imperfection: position jitter, tilt jitter, scale jitter, optional colour shift. */
export function imperfect(
  base: Piece,
  rng: () => number,
  opts: { pos?: number; tiltDeg?: number; scale?: number; tint?: number } = {},
): Piece {
  const pos = opts.pos ?? 0.012;
  const tilt = (opts.tiltDeg ?? 1.2) * DEG;
  const sc = opts.scale ?? 0.05;
  const bp = base.p;
  const br = base.r ?? [0, 0, 0];
  const bs = typeof base.s === "number" ? ([base.s, base.s, base.s] as P3) : base.s ?? ([1, 1, 1] as P3);
  const p: P3 = [bp[0] + (rng() - 0.5) * 2 * pos, bp[1] + (rng() - 0.5) * 2 * pos, bp[2] + (rng() - 0.5) * 2 * pos];
  const r: P3 = [br[0] + (rng() - 0.5) * 2 * tilt, br[1] + (rng() - 0.5) * 2 * tilt, br[2] + (rng() - 0.5) * 2 * tilt];
  const k = 1 + (rng() - 0.5) * 2 * sc;
  const s: P3 = [bs[0] * k, bs[1] * (1 + (rng() - 0.5) * 2 * sc), bs[2] * k];
  const out: Piece = { ...base, p, r, s };
  if (opts.tint && base.c) {
    const c = new THREE.Color(base.c);
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(
      (hsl.h + (rng() - 0.5) * opts.tint * 0.35 + 1) % 1,
      Math.min(1, Math.max(0, hsl.s + (rng() - 0.5) * opts.tint)),
      Math.min(1, Math.max(0, hsl.l * (1 + (rng() - 0.5) * opts.tint * 1.4))),
    );
    out.c = `#${c.getHexString()}`;
  }
  return out;
}

/** Hero-edge chamfered box (bevel 0.01-0.03 units) so specular catches corners. */
const chamferCache = new Map<string, THREE.BufferGeometry>();
export function bevelBoxGeometry(w: number, h: number, d: number, bevel = 0.02): THREE.BufferGeometry {
  const b = Math.min(bevel, w * 0.2, h * 0.2, d * 0.2);
  const key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${b.toFixed(3)}`;
  const hit = chamferCache.get(key);
  if (hit) return hit;
  const shape = new THREE.Shape();
  const hw = w / 2 - b;
  const hh = h / 2 - b;
  shape.moveTo(-hw + b, -hh);
  shape.lineTo(hw - b, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + b);
  shape.lineTo(hw, hh - b);
  shape.quadraticCurveTo(hw, hh, hw - b, hh);
  shape.lineTo(-hw + b, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - b);
  shape.lineTo(-hw, -hh + b);
  shape.quadraticCurveTo(-hw, -hh, -hw + b, -hh);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.002, d - b * 2),
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.center();
  chamferCache.set(key, geo);
  return geo;
}

// ---------------------------------------------------------------------------
// Facade generator: plinth -> wall bays -> recessed windows + sills + mullions
// (inset 0.08-0.18) -> cornice/eave/parapet -> pipes, vents, door casing.
// Returns world-space pieces for the instanced town batches.
// ---------------------------------------------------------------------------
export type FacadeLot = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot: number;
  color?: string;
  door: string;
  lit: number;
  seed?: number;
};

export type FacadeParts = {
  bodies: Piece[];
  bays: Piece[];
  plinths: Piece[];
  roofs: Piece[];
  trims: Piece[];
  cornices: Piece[];
  chimneys: Piece[];
  doors: Piece[];
  doorCasings: Piece[];
  panes: Piece[];
  frames: Piece[];
  sills: Piece[];
  recesses: Piece[];
  pipes: Piece[];
  vents: Piece[];
  posts: Piece[];
};

export function generateFacade(lot: FacadeLot): FacadeParts {
  const rng = mulberry32(lot.seed ?? (Math.round(lot.x * 13 + lot.z * 7 + lot.w * 31) >>> 0));
  const out: FacadeParts = {
    bodies: [], bays: [], plinths: [], roofs: [], trims: [], cornices: [], chimneys: [],
    doors: [], doorCasings: [], panes: [], frames: [], sills: [], recesses: [], pipes: [], vents: [], posts: [],
  };
  const nz = lot.rot === 0 ? 1 : -1;
  const fz = lot.z + nz * (lot.d / 2);
  const roofH = 1.5 + (lot.w % 1) * 1.4;

  // 1. Base plinth / foundation. Slightly proud of the wall so it catches light.
  out.plinths.push(
    imperfect({ p: [lot.x, 0.22, lot.z], s: [lot.w + 0.08, 0.44, lot.d + 0.08], r: [0, lot.rot, 0], c: "#5C5A62" }, rng, { pos: 0.006, tiltDeg: 0.5, scale: 0.01 }),
  );
  // 2. Wall bays (3 bay panels per facade with slight inset variation).
  const bayW = lot.w / 3;
  for (let b = 0; b < 3; b++) {
    const bx = lot.x + (b - 1) * bayW;
    const proud = 0.03 + (rng() - 0.5) * 0.012;
    out.bays.push(
      imperfect({ p: [bx, 0.44 + (lot.h - 0.44) / 2, lot.z + nz * (proud / 2)], s: [bayW * 0.96, lot.h - 0.44, lot.d + proud], r: [0, lot.rot, 0], c: lot.color }, rng, { pos: 0.008, tiltDeg: 0.6, scale: 0.02 }),
    );
  }
  // 3. Roof, eave trim and cornice / parapet band.
  out.roofs.push({ p: [lot.x, lot.h + roofH / 2 - 0.03, lot.z], s: [lot.w * 0.8, roofH, lot.d * 0.8], c: "#ffffff", r: [0, Math.PI / 4, 0] });
  out.trims.push({ p: [lot.x, lot.h + 0.05, lot.z], s: [lot.w * 1.1, 0.13, lot.d * 1.1] });
  out.cornices.push(
    imperfect({ p: [lot.x, lot.h - 0.1, fz + nz * 0.1], s: [lot.w + 0.12, 0.16, 0.14], r: [0, lot.rot, 0] }, rng, { pos: 0.008, tiltDeg: 0.7, scale: 0.02 }),
    imperfect({ p: [lot.x + lot.w * 0.44, lot.h + 0.22, lot.z], s: [0.32, 0.56, lot.d + 0.1], r: [0, lot.rot, 0] }, rng, { pos: 0.008, tiltDeg: 0.6 }),
    imperfect({ p: [lot.x - lot.w * 0.44, lot.h + 0.22, lot.z], s: [0.32, 0.56, lot.d + 0.1], r: [0, lot.rot, 0] }, rng, { pos: 0.008, tiltDeg: 0.6 }),
  );
  // 4. Chimney with a cap and vent pipe.
  out.chimneys.push({ p: [lot.x + lot.w * 0.26, lot.h + roofH * 0.8, lot.z - lot.d * 0.14], s: [0.5, roofH * 0.95, 0.5], c: "#3A3242" });
  out.vents.push(
    imperfect({ p: [lot.x + lot.w * 0.26, lot.h + roofH * 0.8 + roofH * 0.5, lot.z - lot.d * 0.14], s: [0.62, 0.1, 0.62], c: "#2A2730" }, rng, { pos: 0.006, tiltDeg: 0.8 }),
    imperfect({ p: [lot.x - lot.w * 0.3, lot.h + 0.35, lot.z - lot.d * 0.18], s: [0.12, 0.34, 0.12], c: "#4A4A56" }, rng, { pos: 0.006, tiltDeg: 1.2 }),
  );
  // 5. Door casing (stepped trim) + leaf.
  const doorX = lot.x - lot.w * 0.18;
  out.doorCasings.push(
    imperfect({ p: [doorX, 1.08, fz + nz * 0.075], s: [1.04, 2.16, 0.06], r: [0, lot.rot, 0] }, rng, { pos: 0.006, tiltDeg: 0.6 }),
    imperfect({ p: [doorX, 2.2, fz + nz * 0.09], s: [1.24, 0.12, 0.09], r: [0, lot.rot, 0] }, rng, { pos: 0.005, tiltDeg: 0.6 }),
  );
  out.doors.push(imperfect({ p: [doorX, 1.0, fz + nz * 0.12], s: [0.86, 1.92, 0.08], c: lot.door, r: [0, lot.rot, 0] }, rng, { pos: 0.005, tiltDeg: 0.5, scale: 0.015 }));

  // 6. Windows: recessed aperture, frame, cross mullions, sill and head.
  const inset = 0.08 + rng() * 0.1;
  const rows = [1.55, 0.95];
  const cols = [-0.3, 0.22, 0.36];
  for (let r = 0; r < 2; r++) {
    if (rows[r] > lot.h - 0.55) continue;
    for (let c = 0; c < 3; c++) {
      if (c === 0 && r === 0 && lot.w > 5.5) continue;
      const cx = lot.x + lot.w * (cols[c] - 0.02);
      const on = ((c * 7 + r * 3 + Math.floor(lot.lit * 100)) % 10) < 7;
      const wy = rows[r];
      // Recessed reveal: darker inset box + pane pushed in by inset depth.
      out.recesses.push(imperfect({ p: [cx, wy, fz + nz * (0.06 - inset * 0.5)], s: [0.78, 0.96, inset], r: [0, lot.rot, 0], c: "#1A1C24" }, rng, { pos: 0.006, tiltDeg: 0.5, scale: 0.015 }));
      out.panes.push({ p: [cx, wy, fz + nz * (0.07 - inset)], r: [0, nz === 1 ? 0 : Math.PI, 0], s: [1, 1, 1], c: on ? "#FFC776" : "#19233C" });
      const fz2 = fz + nz * 0.085;
      out.frames.push(
        imperfect({ p: [cx, wy + 0.48, fz2], s: [0.78, 0.06, 0.05] }, rng, { pos: 0.005, tiltDeg: 0.7 }),
        imperfect({ p: [cx, wy - 0.48, fz2], s: [0.78, 0.06, 0.05] }, rng, { pos: 0.005, tiltDeg: 0.7 }),
        imperfect({ p: [cx - 0.36, wy, fz2], s: [0.06, 0.96, 0.05] }, rng, { pos: 0.005, tiltDeg: 0.7 }),
        imperfect({ p: [cx + 0.36, wy, fz2], s: [0.06, 0.96, 0.05] }, rng, { pos: 0.005, tiltDeg: 0.7 }),
        imperfect({ p: [cx, wy, fz2 + 0.005], s: [0.035, 0.9, 0.045] }, rng, { pos: 0.004, tiltDeg: 0.8 }),
        imperfect({ p: [cx, wy, fz2 + 0.005], s: [0.62, 0.035, 0.045] }, rng, { pos: 0.004, tiltDeg: 0.8 }),
      );
      out.sills.push(
        imperfect({ p: [cx, wy - 0.53, fz + nz * 0.16], s: [0.9, 0.07, 0.2], r: [0.08 * nz, lot.rot, 0] }, rng, { pos: 0.006, tiltDeg: 0.8 }),
      );
    }
  }
  // 7. Downpipe + gutter at one side, segmented with brackets.
  const px = lot.x + lot.w * 0.46;
  out.pipes.push(
    imperfect({ p: [px, lot.h * 0.52, fz + nz * 0.16], s: [0.09, lot.h * 0.96, 0.09], c: "#555A66" }, rng, { pos: 0.006, tiltDeg: 0.5 }),
    imperfect({ p: [px, 0.16, fz + nz * 0.2], s: [0.16, 0.1, 0.2], c: "#4A4E58" }, rng, { pos: 0.006, tiltDeg: 0.8 }),
    imperfect({ p: [lot.x, lot.h + 0.12, fz + nz * 0.08], s: [lot.w + 0.05, 0.09, 0.14], c: "#4E535E" }, rng, { pos: 0.006, tiltDeg: 0.5 }),
  );
  // 8. Porch posts + small porch roof overhang.
  out.posts.push(
    imperfect({ p: [lot.x - lot.w * 0.34, 0.78, fz + nz * 0.92], s: [0.13, 1.56, 0.13] }, rng, { pos: 0.008, tiltDeg: 0.9, scale: 0.025 }),
    imperfect({ p: [lot.x + lot.w * 0.05, 0.78, fz + nz * 0.92], s: [0.13, 1.56, 0.13] }, rng, { pos: 0.008, tiltDeg: 0.9, scale: 0.025 }),
  );
  out.trims.push(imperfect({ p: [lot.x - lot.w * 0.15, 1.62, fz + nz * 0.58], s: [lot.w * 0.52, 0.12, 1.12], r: [0, lot.rot, 0] }, rng, { pos: 0.008, tiltDeg: 0.6 }));
  out.bodies.push(imperfect({ p: [lot.x, lot.h / 2, lot.z], s: [lot.w, lot.h, lot.d], c: lot.color, r: [0, lot.rot, 0] }, rng, { pos: 0.01, tiltDeg: 0.35, scale: 0.025 }));
  return out;
}

// ---------------------------------------------------------------------------
// Jittered-grid scatter with mask rules. Better than pure random: no clumps
// without gaps, and masks keep props off paths, streets and hero lots.
// ---------------------------------------------------------------------------
export function jitteredGrid(opts: {
  seed: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cell: number;
  jitter?: number;
  keep?: (x: number, z: number, rng: () => number) => boolean;
}): Array<[number, number]> {
  const { seed, minX, maxX, minZ, maxZ, cell, jitter = 0.42, keep } = opts;
  const rng = mulberry32(seed);
  const out: Array<[number, number]> = [];
  for (let z = minZ; z <= maxZ; z += cell) {
    for (let x = minX; x <= maxX; x += cell) {
      if (!keep || keep(x, z, rng)) {
        out.push([x + (rng() - 0.5) * 2 * cell * jitter, z + (rng() - 0.5) * 2 * cell * jitter]);
      }
    }
  }
  return out;
}

// Poisson-disc style rejection sampling for hero detail patches (cluster debris
// along kerbs / walls). Keeps a minimum distance between points.
export function poissonScatter(opts: {
  seed: number;
  count: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minDist: number;
  keep?: (x: number, z: number) => boolean;
  attempts?: number;
}): Array<[number, number]> {
  const { seed, count, minX, maxX, minZ, maxZ, minDist, keep, attempts = count * 24 } = opts;
  const rng = mulberry32(seed);
  const pts: Array<[number, number]> = [];
  const minD2 = minDist * minDist;
  for (let a = 0; a < attempts && pts.length < count; a++) {
    const x = minX + rng() * (maxX - minX);
    const z = minZ + rng() * (maxZ - minZ);
    if (keep && !keep(x, z)) continue;
    let ok = true;
    for (const p of pts) {
      const dx = p[0] - x;
      const dz = p[1] - z;
      if (dx * dx + dz * dz < minD2) {
        ok = false;
        break;
      }
    }
    if (ok) pts.push([x, z]);
  }
  return pts;
}

// ---------------------------------------------------------------------------
// Sagging catenary utility wires as one line-segment batch (1 draw call).
// ---------------------------------------------------------------------------
export function buildCatenaryGeometry(
  spans: Array<{ a: P3; b: P3; sag?: number; segments?: number }>,
  height: number,
): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const span of spans) {
    const sag = span.sag ?? 0.8;
    const n = span.segments ?? 12;
    let prev: THREE.Vector3 | null = null;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const x = span.a[0] + (span.b[0] - span.a[0]) * t;
      const z = span.a[2] + (span.b[2] - span.a[2]) * t;
      const yTop = span.a[1] + (span.b[1] - span.a[1]) * t;
      const y = height + yTop - sag * 4 * t * (1 - t);
      const p = new THREE.Vector3(x, y, z);
      if (prev) pos.push(prev.x, prev.y, prev.z, p.x, p.y, p.z);
      prev = p;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return geo;
}
