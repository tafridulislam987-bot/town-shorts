import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { getShotProgress } from "./shots";
import { mulberry32 } from "./utils";
import { BootPrint, Drift, Glow, Instanced, LightShaft, WindowPane, growTree, makeGrassClumpGeometry, type V3, type Xf } from "./world";
import { pbr } from "./pbr";
import { CloudSky, GroundMist, HorizonRings, MOODS } from "./atmosphere";
import { buildCatenaryGeometry, generateFacade, jitteredGrid, poissonScatter } from "./geometry";
import { getTreeVariants } from "./spaceColonize";
import { getTerrainMode } from "./lookConfig";
import { useQuality } from "./useQuality";
import {
  makeConcreteTexture,
  makeSkyTexture,
  makeSplatGrassTexture,
} from "./roomTextures";

const HOUSE_COLORS = ["#3B4A6E", "#4C3E62", "#3E5248", "#5C4A3E", "#2F3F60", "#4A4256"];
const ROOF_COLORS = ["#3A2E3E", "#2E3448", "#4A3830", "#333A44"];

type Lot = {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot: number;
  color: string;
  roof: string;
  door: string;
  lit: number;
};

// Compact deterministic layout pass (constrained grid = WFC-lite): road cells
// force a road, lots next to a road get a house, park cells get trees + a lamp.
function buildTown(): {
  lots: Lot[];
  parkTrees: Array<{ p: V3; h: number; seed: number }>;
  parkLamps: V3[];
  lamps: V3[];
} {
  const rng = mulberry32(20261228);
  const lots: Lot[] = [];
  const parkTrees: Array<{ p: V3; h: number; seed: number }> = [];
  const parkLamps: V3[] = [];
  const lamps: V3[] = [];
  const PARK: Record<string, boolean> = { "3,-1": true, "-4,-2": true, "2,1": true, "-1,2": true, "1,-3": true, "-5,1": true };
  for (let col = -5; col <= 5; col++) {
    for (let row = -3; row <= 2; row++) {
      const cx = col * 9;
      const cz = row * 9;
      const key = `${col},${row}`;
      // Road bands: main street between rows 0/1, cross street between cols -3/-2.
      if (col === 0 && row === 0) continue; // hero lot
      if (col === -3 && row <= 0) { parkLamps.push([cx + 4.2, 0, cz + 3.4]); continue; }
      if (PARK[key]) {
        for (let i = 0; i < 3; i++) {
          parkTrees.push({
            p: [cx + (rng() - 0.5) * 5.2, 0, cz + (rng() - 0.5) * 4.4],
            h: 3.2 + rng() * 1.8,
            seed: 100 + col * 31 + row * 17 + i * 7,
          });
        }
        parkLamps.push([cx + 3.6, 0, cz + 2.8]);
        continue;
      }
      const facing = row <= 0 ? 0 : Math.PI; // row <= 0 faces +z (main street), row >= 1 faces -z
      const w = 5.2 + rng() * 1.6;
      const d = 4.2 + rng() * 0.8;
      const h = 2.7 + rng() * 0.5;
      const zOff = row <= 0 ? -4.0 : 4.0;
      lots.push({
        x: cx + (rng() - 0.5) * 1.4,
        z: cz + zOff,
        w,
        d,
        h,
        rot: facing,
        color: HOUSE_COLORS[Math.floor(rng() * HOUSE_COLORS.length)],
        roof: ROOF_COLORS[Math.floor(rng() * ROOF_COLORS.length)],
        door: ["#2A1B12", "#3A2A3A", "#20303A", "#4A2A1A"][Math.floor(rng() * 4)],
        lit: rng(),
      });
    }
  }
  // Streetlamps along the main street on both kerbs.
  for (let x = -45; x <= 45; x += 9) {
    lamps.push([x + 1.5, 0, 2.3]);
    lamps.push([x - 2.2, 0, 6.9]);
  }
  // Cross-street lamps.
  for (let z = -32; z <= 30; z += 9) {
    if (Math.abs(z - 4.5) < 3) continue;
    lamps.push([-24.8, 0, z], [-20.2, 0, z + 2]);
  }
  return { lots, parkTrees, parkLamps, lamps };
}

const TOWN = buildTown();

// Pre-generated space-colonisation tree variants (4 each). Scattered via
// instancing, so 100+ trees never pay per-instance generation cost.
const LEAF_VARIANTS = getTreeVariants("temperate", 4, 420, 3.8);
const LEAF_PALETTE = ["#3E6A54", "#4A7C5E", "#35604C", "#568A68", "#4E6E44"];

// Streetlamps that the swoop passes over; these get soft ground glow pools.
const HERO_LAMPS: Array<[number, number]> = [[1.5, 2.3], [-7.5, 2.3], [-2.2, 6.9], [6.8, 6.9], [10.5, 2.3], [-11.2, 6.9]];

// Deterministic terrain clipmap: one shared height function, then a dense inner
// disc and two progressively coarser concentric rings. Seams match because all
// rings sample the same heightAt(x, z), so density falls off with distance.
const TERRAIN_LOW = new THREE.Color("#16243A");
const TERRAIN_MID = new THREE.Color("#1F3A44");
const TERRAIN_HIGH = new THREE.Color("#3A4E66");
function heightAt(x: number, z: number): number {
  const r = Math.sqrt(x * x + z * z);
  const edge = Math.max(0, Math.min(1, (r - 44) / 34));
  const ramp = edge * edge * (3 - 2 * edge);
  const ridge = Math.abs(Math.sin(x * 0.055 + 1.3) * Math.cos(z * 0.047 - 0.6));
  const valley = 0.5 + 0.5 * Math.sin(x * 0.033 - z * 0.041 + 2.1);
  return ramp * (2.5 + ridge * 7.5 + valley * 3.0 + Math.sin(r * 0.12) * 0.9) - 0.08;
}


function terrainColorAt(x: number, z: number, h: number, out: THREE.Color, t: number): THREE.Color {
  const _ = t;
  void _;
  const tt = Math.min(1, Math.max(0, h + 0.08) / 12);
  return out.copy(TERRAIN_LOW).lerp(TERRAIN_MID, Math.min(1, tt * 2)).lerp(TERRAIN_HIGH, Math.max(0, tt * 1.4 - 0.4));
}

// Annular grid between two square boxes (half-size a -> b) so rings share the
// inner grid's edge vertices at the seam.
function buildRingGeometry(a: number, b: number, n: number, ox = 0, oz = 0): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const tmp = new THREE.Color();
  const cols = n + 1;
  // Build a full (b) grid, then clamp vertices that fall inside the a-square to its edge.
  // That keeps a watertight seam with the inner dense grid.
  const clampToEdge = (v: number) => Math.max(-a, Math.min(a, v));
  for (let j = 0; j <= n; j++) {
    for (let i = 0; i <= n; i++) {
      const fx = (i / n) * 2 - 1;
      const fz = (j / n) * 2 - 1;
      const rawX = fx * b;
      const rawZ = fz * b;
      // Only clamp points where the coordinate lies on a side that touches the inner square.
      const x = Math.abs(rawX) <= a && Math.abs(rawZ) <= a ? clampToEdge(rawX) : rawX;
      const z = Math.abs(rawX) <= a && Math.abs(rawZ) <= a ? clampToEdge(rawZ) : rawZ;
      const h = heightAt(x + ox, z + oz);
      pos.push(x, h, z);
      terrainColorAt(x + ox, z + oz, h, tmp, 0);
      col.push(tmp.r, tmp.g, tmp.b);
    }
  }
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const a0 = j * cols + i;
      const b0 = a0 + 1;
      const c0 = a0 + cols;
      const d0 = c0 + 1;
      // skip quads that lie fully inside the inner square (clamped, zero area)
      const inA = (k: number) => Math.abs(pos[k * 3]) <= a + 1e-6 && Math.abs(pos[k * 3 + 2]) <= a + 1e-6 && (Math.abs(pos[k * 3]) === a || Math.abs(pos[k * 3 + 2]) === a);
      const allEdge = inA(a0) && inA(b0) && inA(c0) && inA(d0);
      if (!allEdge) idx.push(a0, c0, b0, b0, c0, d0);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildTerrain(ox = 0, oz = 0): { near: THREE.BufferGeometry; mid: THREE.BufferGeometry; far: THREE.BufferGeometry } {
  const size = 100;
  const seg = 40;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = heightAt(x + ox, z + oz);
    pos.setY(i, h);
    terrainColorAt(x + ox, z + oz, h, tmp, 0);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  // Ring seams must sample the same edge; near grid spans [-50, 50], so ring A = 50.
  return { near: geo, mid: buildRingGeometry(50, 130, 28, ox, oz), far: buildRingGeometry(130, 280, 18, ox, oz) };
}

// Cobblestone street texture (rounded stones + wet joints).
function buildCobbleTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#1A1E2C";
  ctx.fillRect(0, 0, 256, 256);
  const rng = mulberry32(9191);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const ox = (y % 2) * 16;
      const v = 58 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 16})`;
      ctx.beginPath();
      ctx.roundRect(x * 32 + ox - 14 + 2, y * 32 + 2, 28, 28, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fillRect(x * 32 + ox - 10, y * 32 + 5, 16, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 1.4);
  tex.needsUpdate = true;
  return tex;
}

export const TownSwoop: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const quality = useQuality();
  const terrainMode = getTerrainMode("town_swoop", quality);
  const camera = useThree((s) => s.camera);
  // Clipmap rings stay centred on a grid-snapped camera cell; 2x cell doubling
  // per ring keeps density near the camera and seams watertight.
  const snap = 12.5;
  const ox = terrainMode === "clipmap" ? Math.round(camera.position.x / snap) * snap : 0;
  const oz = terrainMode === "clipmap" ? Math.round(camera.position.z / snap) * snap : 0;
  const terrainGeos = useMemo(() => buildTerrain(ox, oz), [ox, oz]);
  const terrainMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        map: pbr("grass", "#ffffff", { roughness: 0.96, metalness: 0, bump: 0.04, repeat: [22, 22], seed: 8 }).map,
        bumpMap: pbr("grass", "#ffffff", { roughness: 0.96, metalness: 0, bump: 0.04, repeat: [22, 22], seed: 8 }).bumpMap,
        bumpScale: 0.06,
        roughness: 0.96,
        metalness: 0,
      }),
    [],
  );
  const skyTex = useMemo(() => makeSkyTexture("#070C20", "#1A2856", "#5A4E70"), []);
  const grassTex = useMemo(() => {
    const tex = makeSplatGrassTexture("night");
    tex.repeat.set(15, 11);
    return tex;
  }, []);
  const pathTex = useMemo(() => makeConcreteTexture("#8A8478"), []);
  const cobbleTex = useMemo(() => buildCobbleTexture(), []);

  const geos = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      roof: new THREE.CylinderGeometry(0.02, 1, 1, 4, 1),
      pane: new THREE.PlaneGeometry(0.62, 0.9),
      pole: new THREE.CylinderGeometry(0.055, 0.075, 3.4, 6),
      globe: new THREE.SphereGeometry(0.2, 10, 8),
      picket: new THREE.BoxGeometry(0.12, 0.9, 0.05),
      sphere: new THREE.SphereGeometry(1, 9, 7),
      cone: new THREE.ConeGeometry(1, 1, 9),
      trunk: new THREE.CylinderGeometry(0.7, 1, 1, 7),
      rock: new THREE.DodecahedronGeometry(1, 0),
      tuft: makeGrassClumpGeometry(7, 0.34, 0.22),
      leafCard: new THREE.PlaneGeometry(1, 1),
      manhole: new THREE.CylinderGeometry(0.42, 0.42, 0.028, 16),
      bollard: new THREE.CylinderGeometry(0.065, 0.085, 0.86, 8),
      seam: new THREE.BoxGeometry(1, 1, 1),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      body: pbr("siding", "#ffffff", { roughness: 0.86, metalness: 0.0, bump: 0.055, repeat: [2, 2], seed: 21 }),
      roof: pbr("roof", "#ffffff", { roughness: 0.8, metalness: 0.02, bump: 0.09, repeat: [2, 2], seed: 33 }),
      pane: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, side: THREE.DoubleSide }),
      trim: pbr("paint", "#EADFC6", { roughness: 0.72, metalness: 0.02, bump: 0.03, repeat: [1, 1], seed: 4 }),
      frame: pbr("paint", "#F2E6C8", { roughness: 0.68, metalness: 0.02, bump: 0.025, repeat: [1, 1], seed: 6 }),
      pole: pbr("metal", "#14161F", { roughness: 0.52, metalness: 0.6, bump: 0.025, repeat: [1, 2], seed: 9 }),
      globe: new THREE.MeshBasicMaterial({ color: "#FFD28A", toneMapped: false }),
      picket: pbr("paint", "#D8D2C4", { roughness: 0.84, metalness: 0.02, bump: 0.04, repeat: [1, 1], seed: 12 }),
      fence: pbr("wood", "#C8C0AE", { roughness: 0.85, metalness: 0.0, bump: 0.05, repeat: [2, 1], seed: 14 }),
      leaf: pbr("foliage", "#ffffff", { roughness: 0.95, metalness: 0, bump: 0.07, repeat: [1, 1], seed: 11 }),
      pine: pbr("foliage", "#27483C", { roughness: 0.95, metalness: 0, bump: 0.07, repeat: [2, 2], seed: 17 }),
      trunk: pbr("bark", "#3A2E2A", { roughness: 0.92, metalness: 0, bump: 0.06, repeat: [1, 2], seed: 5 }),
      rock: pbr("stone", "#8A8E98", { roughness: 0.9, metalness: 0.02, bump: 0.07, repeat: [1, 1], seed: 19 }),
      brick: pbr("brick", "#A05A44", { roughness: 0.88, metalness: 0, bump: 0.06, repeat: [1, 1], seed: 23 }),
      tuft: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, side: THREE.DoubleSide }),
      debris: pbr("wood", "#6A5A48", { roughness: 0.9, metalness: 0, bump: 0.05, repeat: [1, 1], seed: 27 }),
    }),
    [],
  );

  // ---- Instanced town geometry (houses, roofs, trims, chimneys, frames, fences,
  //      trees, pines, lamps). All seeded and deterministic.
  const town = useMemo(() => {
    const bodies: Xf[] = [];
    const roofs: Xf[] = [];
    const trims: Xf[] = [];
    const chimneys: Xf[] = [];
    const doors: Xf[] = [];
    const panes: Xf[] = [];
    const frames: Xf[] = [];
    const posts: Xf[] = [];
    const pickets: Xf[] = [];
    const fenceRails: Xf[] = [];
    const fencePosts: Xf[] = [];
    const trunks: Xf[] = [];
    const leaves: Xf[] = [];
    const leafCards: Xf[] = [];
    const pineTiers: Xf[] = [];
    const bays: Xf[] = [];
    const plinths: Xf[] = [];
    const cornices: Xf[] = [];
    const doorCasings: Xf[] = [];
    const sills: Xf[] = [];
    const recesses: Xf[] = [];
    const pipes: Xf[] = [];
    const vents: Xf[] = [];
    const poleArms: Xf[] = [];
    const utilityPoles: Xf[] = [];
    const manholes: Xf[] = [];
    const bollards: Xf[] = [];
    const seams: Xf[] = [];

    const leafPalette = LEAF_PALETTE;
    // Trees use one of four pre-generated space-colonisation variants. Leaf
    // cards attach strictly at terminal branch tips.
    const addLeafTree = (x: number, z: number, h: number, seed: number) => {
      const r2 = mulberry32(seed);
      const variant = LEAF_VARIANTS[Math.abs(seed) % LEAF_VARIANTS.length];
      const k = h / variant.height;
      const yaw = r2() * Math.PI * 2;
      const ca = Math.cos(yaw);
      const sa = Math.sin(yaw);
      const up = new THREE.Vector3(0, 1, 0);
      const xf = (v: THREE.Vector3): THREE.Vector3 => new THREE.Vector3((v.x * ca - v.z * sa) * k + x, v.y * k, (v.x * sa + v.z * ca) * k + z);
      for (const sg of variant.segs) {
        const a = xf(sg.a);
        const b = xf(sg.b);
        const dir = b.clone().sub(a);
        const len = dir.length();
        if (len < 0.01) continue;
        const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
        const mid = a.clone().add(b).multiplyScalar(0.5);
        trunks.push({ p: [mid.x, mid.y, mid.z], q, s: [sg.r * k, len, sg.r * k] });
      }
      for (const tip of variant.tips) {
        const p = xf(tip);
        const sz = h * (0.1 + r2() * 0.07);
        leafCards.push({
          p: [p.x, p.y + 0.05, p.z],
          r: [r2() * Math.PI, r2() * Math.PI, r2() * Math.PI],
          s: [sz * 1.55, sz, 1],
          c: leafPalette[Math.floor(r2() * leafPalette.length)],
        });
      }
    };
    const addPine = (x: number, z: number, h: number, seed: number) => {
      const r2 = mulberry32(seed);
      trunks.push({ p: [x, h * 0.1, z], s: [0.09, h * 0.2, 0.09] });
      for (let k = 0; k < 4; k++) {
        const kk = k / 3;
        const r = h * 0.23 * (1 - kk * 0.55);
        const th = h * 0.4;
        pineTiers.push({ p: [x + (r2() - 0.5) * 0.1, h * (0.16 + kk * 0.54) + th / 2, z + (r2() - 0.5) * 0.1], s: [r, th, r] });
      }
    };

    const addHouse = (lot: Lot) => {
      const roofH = 1.5 + (lot.w % 1) * 1.4;
      // Layered facade grammar: plinth -> bays -> recessed windows/sills/mullions
      // -> cornice/eaves -> pipes/vents; seeded micro-imperfection per piece.
      const fp = generateFacade({ ...lot, color: lot.color, seed: 900 + Math.floor(Math.abs(lot.x) * 3 + Math.abs(lot.z) * 5) });
      bodies.push(...(fp.bodies as Xf[]));
      roofs.push({ p: [lot.x, lot.h + roofH / 2 - 0.03, lot.z], s: [lot.w * 0.8, roofH, lot.d * 0.8], c: lot.roof, r: [0, Math.PI / 4, 0] });
      trims.push(...(fp.trims as Xf[]));
      chimneys.push(...(fp.chimneys as Xf[]));
      doors.push(...(fp.doors as Xf[]));
      panes.push(...(fp.panes as Xf[]));
      frames.push(...(fp.frames as Xf[]));
      posts.push(...(fp.posts as Xf[]));
      bays.push(...(fp.bays as Xf[]));
      plinths.push(...(fp.plinths as Xf[]));
      cornices.push(...(fp.cornices as Xf[]));
      doorCasings.push(...(fp.doorCasings as Xf[]));
      sills.push(...(fp.sills as Xf[]));
      recesses.push(...(fp.recesses as Xf[]));
      pipes.push(...(fp.pipes as Xf[]));
      vents.push(...(fp.vents as Xf[]));
      const fz = lot.z + (lot.rot === 0 ? lot.d / 2 : -lot.d / 2);
      const nz = lot.rot === 0 ? 1 : -1;
      // picket fence with rails and posts along the yard line
      if (Math.abs(lot.x) < 40) {
        const fenceZ = fz + nz * 3.1;
        for (let k = -3; k <= 3; k++) {
          if (k === 0) continue;
          pickets.push({ p: [lot.x + k * 0.62, 0.45, fenceZ], s: 1 });
        }
        fenceRails.push({ p: [lot.x, 0.28, fenceZ], s: [lot.w * 0.94, 0.06, 0.05] });
        fenceRails.push({ p: [lot.x, 0.66, fenceZ], s: [lot.w * 0.94, 0.06, 0.05] });
        fencePosts.push({ p: [lot.x - lot.w * 0.46, 0.48, fenceZ], s: [0.12, 0.96, 0.12] });
        fencePosts.push({ p: [lot.x + lot.w * 0.46, 0.48, fenceZ], s: [0.12, 0.96, 0.12] });
      }
      // front-yard tree (leafy or pine alternating) + rounded bushes at the porch
      if (Math.abs(lot.x) < 40) {
        const tx = lot.x + (lot.rot === 0 ? 2.6 : -2.6);
        const idx = Math.floor(Math.abs(lot.x) / 9);
        if (idx % 2 === 1) addLeafTree(tx, fz + nz * 2.2, 3.4 + (Math.abs(lot.x) % 3), 300 + Math.floor(Math.abs(lot.x) * 7));
        else addPine(tx, fz + nz * 2.3, 3.0 + (Math.abs(lot.x) % 2), 400 + Math.floor(Math.abs(lot.x) * 5));
        leaves.push({ p: [lot.x - lot.w * 0.38, 0.42, fz + nz * 0.78], s: [0.62, 0.5, 0.55], c: "#3E6A54" });
        leaves.push({ p: [lot.x + lot.w * 0.33, 0.4, fz + nz * 0.78], s: [0.58, 0.46, 0.5], c: "#35604C" });
      }
    };
    TOWN.lots.forEach(addHouse);

    // Park trees: alternating leafy canopies and layered pines.
    TOWN.parkTrees.forEach((t, i) => {
      if (i % 2 === 0) addLeafTree(t.p[0], t.p[2], t.h, t.seed);
      else addPine(t.p[0], t.p[2], t.h * 1.1, t.seed);
    });

    // Hero house: roof, chimney, gable, porch posts, hero yard trees, fences and bushes.
    const heroRoofH = 1.9;
    roofs.push({ p: [0, 3.05 + heroRoofH / 2 - 0.03, -5.0], s: [6.4 * 0.82, heroRoofH, 4.8 * 0.82], c: "#3A2A3A", r: [0, Math.PI / 4, 0] });
    trims.push({ p: [0, 3.1, -5.0], s: [7.1, 0.14, 5.5] });
    chimneys.push({ p: [1.9, 4.15, -5.9], s: [0.55, 1.75, 0.55], c: "#4A3A4A" });
    // Asymmetric front gable accent over the porch.
    roofs.push({ p: [0, 2.66, -2.05], s: [2.6, 1.1, 1.4], c: "#4A3444", r: [0, Math.PI / 4, 0] });
    trims.push({ p: [0, 2.72, -0.75], s: [5.8, 0.14, 2.8] });
    addLeafTree(-4.7, -0.9, 3.8, 11);
    addLeafTree(4.9, -1.4, 4.0, 23);
    addLeafTree(-9.4, 0.6, 3.5, 37);
    addPine(9.8, 0.0, 3.6, 41);
    leaves.push({ p: [-2.9, 0.44, -1.9], s: [0.66, 0.54, 0.6], c: "#3E6A54" });
    leaves.push({ p: [-3.6, 0.38, -2.0], s: [0.5, 0.42, 0.48], c: "#35604C" });
    leaves.push({ p: [2.9, 0.44, -1.9], s: [0.66, 0.54, 0.6], c: "#4A7C5E" });
    leaves.push({ p: [3.6, 0.4, -2.0], s: [0.52, 0.44, 0.5], c: "#3E6A54" });
    // Hero front-yard picket fence either side of the lit path (gate gap at x -1.2..1.2).
    for (const side of [-1, 1]) {
      for (let k = 0; k < 10; k++) {
        pickets.push({ p: [side * (1.45 + k * 0.52), 0.45, 1.55], s: 1 });
      }
      fenceRails.push({ p: [side * 3.75, 0.28, 1.55], s: [4.9, 0.06, 0.05] });
      fenceRails.push({ p: [side * 3.75, 0.66, 1.55], s: [4.9, 0.06, 0.05] });
      fencePosts.push({ p: [side * 1.3, 0.48, 1.55], s: [0.12, 0.96, 0.12] });
      fencePosts.push({ p: [side * 6.2, 0.48, 1.55], s: [0.12, 0.96, 0.12] });
    }
    // Low bushes along the hero path sides.
    leaves.push({ p: [-1.5, 0.34, 3.0], s: [0.5, 0.4, 0.48], c: "#35604C" });
    leaves.push({ p: [1.5, 0.36, 4.2], s: [0.54, 0.42, 0.5], c: "#3E6A54" });
    leaves.push({ p: [-1.5, 0.32, 5.4], s: [0.48, 0.38, 0.46], c: "#4A7C5E" });
    leaves.push({ p: [1.5, 0.34, 6.2], s: [0.5, 0.4, 0.48], c: "#35604C" });

    // Kerb-side lamps and their globes.
    const poles: Xf[] = TOWN.lamps.map((p) => ({ p: [p[0], 1.7, p[2]], s: 1 }));
    const globes: Xf[] = TOWN.lamps.map((p) => ({ p: [p[0], 3.42, p[2]], s: 1 }));
    TOWN.parkLamps.forEach((p) => {
      poles.push({ p: [p[0], 1.7, p[2]], s: 1 });
      globes.push({ p: [p[0], 3.42, p[2]], s: 1 });
    });

    // ---- Richness pass: jittered-grid / Poisson scatter weighted by masks
    // (keep tufts off streets, hero lot and walkway; cluster debris along
    // kerbs and house fronts). 5-10x more small props stay in the same batches.
    const rng = mulberry32(77123);
    const density = quality.instancingDensity;
    const tufts: Xf[] = [];
    const rocks: Xf[] = [];
    const bricks: Xf[] = [];
    const debris: Xf[] = [];
    const deadTrees: Xf[] = [];
    const tuftPalette = ["#4A7444", "#3E643C", "#587E48", "#33573A", "#62884A"];
    const inStreet = (x: number, z: number) => (z > 1.95 && z < 7.25) || (x > -25.8 && x < -19.2 && z < 6.2);
    const inLot = (x: number, z: number) => Math.abs(x) < 3.5 && z > -7.8 && z < 1.4;
    const inPath = (x: number, z: number) => Math.abs(x) < 1.25 && z > 0.4 && z < 7.8;
    // Grass in cracks and verges, weighted away from the street, hero lot and path.
    for (const [x, z] of jitteredGrid({
      seed: 77123,
      minX: -46,
      maxX: 46,
      minZ: -29,
      maxZ: 33,
      cell: 2.65 / Math.sqrt(Math.max(0.5, density)),
      jitter: 0.44,
      keep: (px, pz, r) => !inStreet(px, pz) && !inLot(px, pz) && !inPath(px, pz) && r() < 0.88,
    })) {
      tufts.push({
        p: [x, 0.012, z],
        r: [0, rng() * Math.PI * 2, 0],
        s: [0.8 + rng() * 0.9, 0.7 + rng() * 0.9, 0.8 + rng() * 0.9],
        c: tuftPalette[Math.floor(rng() * tuftPalette.length)],
      });
    }
    for (const [x, z] of jitteredGrid({
      seed: 88117,
      minX: -46,
      maxX: 46,
      minZ: -28,
      maxZ: 32,
      cell: 4.2 / Math.sqrt(Math.max(0.5, density)),
      jitter: 0.48,
      keep: (px, pz, r) => !inStreet(px, pz) && !inLot(px, pz) && !inPath(px, pz) && r() < 0.58,
    })) {
      const s = 0.05 + rng() * 0.18;
      rocks.push({
        p: [x, s * 0.5, z],
        r: [rng() * 3, rng() * 3, rng() * 3],
        s: [s * (0.9 + rng() * 0.7), s * (0.6 + rng() * 0.5), s * (0.9 + rng() * 0.7)],
        c: rng() > 0.5 ? "#8A8E98" : "#6E7482",
      });
    }
    // Debris clusters along kerbs and house-front strips (Poisson-disc keeps gaps).
    for (const [x, z] of poissonScatter({
      seed: 55119,
      count: Math.round(150 * density),
      minX: -45,
      maxX: 45,
      minZ: 1.2,
      maxZ: 8.1,
      minDist: 0.52,
      keep: (px, pz) => ((pz > 1.22 && pz < 1.92) || (pz > 7.28 && pz < 8.0)) && !inPath(px, pz),
    })) {
      if (rng() > 0.46) {
        bricks.push({
          p: [x, 0.055, z],
          r: [rng() * 0.35, rng() * Math.PI, rng() * 0.35],
          s: [0.2 * (0.9 + rng() * 0.25), 0.1, 0.1],
          c: rng() > 0.5 ? "#A05A44" : "#8A4A3A",
        });
      } else {
        debris.push({
          p: [x, 0.04, z],
          r: [rng() * 0.5, rng() * Math.PI, rng() * 0.5],
          s: [0.3 + rng() * 0.7, 0.05, 0.05 + rng() * 0.05],
          c: "#6A5A48",
        });
      }
    }

    // ---- Street grammar: raised kerbs (existing strips), gutter drains, recessed
    // manhole covers, sidewalk slab seams, bollards, utility poles + sagging wires.
    for (const x of [-30, -14, 1.5, 17, 31]) {
      manholes.push({ p: [x, 0.048, 4.55], s: 1, c: "#2A2D36" });
    }
    for (const z of [-24, -10, 1.5, 12]) {
      manholes.push({ p: [-22.5, 0.05, z], s: 1, c: "#2A2D36" });
    }
    for (let x = -46; x <= 46; x += 2.3) {
      for (const z of [1.86, 7.34]) {
        seams.push({ p: [x, 0.06, z], s: [0.035, 0.012, 0.94], c: "#6E7068", r: [0, 0.02 * (rng() - 0.5), 0] });
      }
    }
    for (let z = -38; z <= 14; z += 2.3) {
      for (const x of [-25.54, -19.46]) {
        seams.push({ p: [x, 0.06, z], s: [0.88, 0.012, 0.035], c: "#6E7068" });
      }
    }
    for (const side of [-1, 1]) {
      for (const z of [2.55, 3.95, 5.35, 6.75]) {
        bollards.push({ p: [side * 1.18, 0.45, z], s: [0.9 + rng() * 0.15, 1, 0.9 + rng() * 0.15], r: [0, rng() * Math.PI, (rng() - 0.5) * 0.02] });
      }
    }
    const wireSpans: Array<{ a: [number, number, number]; b: [number, number, number]; sag?: number }> = [];
    for (let x = -44; x <= 44; x += 14.75) {
      utilityPoles.push({ p: [x, 1.95, 8.55], s: [1, 1.16, 1], r: [0, 0.03 * (rng() - 0.5), 0.012 * (rng() - 0.5)], c: "#3A2E24" });
      poleArms.push({ p: [x, 3.32, 8.55], s: [1.25, 0.08, 0.1], c: "#3A2E24", r: [0, 0, 0.01 * (rng() - 0.5)] });
      if (x + 14.75 <= 44) {
        wireSpans.push({ a: [x - 0.5, 3.32, 8.55], b: [x + 14.25, 3.32, 8.55], sag: 0.72 + rng() * 0.2 });
        wireSpans.push({ a: [x + 0.5, 3.28, 8.55], b: [x + 15.25, 3.28, 8.55], sag: 0.9 + rng() * 0.25 });
      }
    }
    const catenary = buildCatenaryGeometry(wireSpans, 0);

    // Space-colonised bare trees: 4 seeded variants, scattered in the outer blocks.
    const variants = [growTree(411, 3.4, 4), growTree(523, 4.0, 4), growTree(637, 3.0, 3), growTree(749, 4.4, 5)];
    const treeSpots: Array<[number, number, number, number]> = [
      [15.5, -1.5, 0, 1.15], [-15.2, -1.8, 1, 1.0], [7.2, -10.4, 2, 0.9], [-8.6, 9.0, 3, 1.05],
      [24.8, -10.6, 1, 1.1], [-28.4, 8.6, 0, 1.0], [-31.0, -8.4, 2, 1.2], [34.6, 9.6, 3, 0.95],
      [-40.2, -1.4, 1, 1.25], [39.4, -9.8, 0, 1.05], [17.2, 9.4, 2, 1.0], [-14.8, -19.4, 3, 1.1],
      [8.6, -19.6, 0, 1.2], [30.2, 0.4, 2, 0.9],
    ];
    for (const [tx, tz, vi, ts] of treeSpots) {
      const ca = Math.cos(ts * 0.7);
      const sa = Math.sin(ts * 0.7);
      for (const sg of variants[vi]) {
        const a = sg.a.clone().multiplyScalar(ts);
        const b = sg.b.clone().multiplyScalar(ts);
        const ra = new THREE.Vector3(a.x * ca - a.z * sa, a.y, a.x * sa + a.z * ca).add(new THREE.Vector3(tx, 0, tz));
        const rb = new THREE.Vector3(b.x * ca - b.z * sa, b.y, b.x * sa + b.z * ca).add(new THREE.Vector3(tx, 0, tz));
        const dir = rb.clone().sub(ra);
        const len = dir.length();
        if (len < 0.01) continue;
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        const mid2 = ra.clone().add(rb).multiplyScalar(0.5);
        deadTrees.push({ p: [mid2.x, mid2.y, mid2.z], q, s: [sg.r, len, sg.r] });
      }
    }

    return {
      bodies, roofs, trims, chimneys, doors, panes, frames, posts,
      pickets, fenceRails, fencePosts, trunks, leaves, leafCards, pineTiers, poles, globes,
      bays, plinths, cornices, doorCasings, sills, recesses, pipes, vents,
      poleArms, utilityPoles, manholes, bollards, seams, catenary,
      tufts, rocks, bricks, debris, deadTrees,
    };
  }, [quality]);

  // ---- Glowing amber boot prints walking from the street to the porch
  const printZs = [5.9, 5.25, 4.6, 3.95, 3.3, 2.65, 2.0, 1.35, 0.75];
  const printGlow = Math.max(0, Math.min(1, (progress - 0.5) / 0.28));
  const litCount = Math.floor(printGlow * printZs.length + 0.001);

  return (
    <group>
      <color attach="background" args={["#0B1230"]} />
      <fog attach="fog" args={["#101A3A", 30, 120]} />

      {/* Sky dome + moon + stars */}
      <mesh>
        <sphereGeometry args={[150, 24, 14]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[24, 34, -70]}>
        <sphereGeometry args={[3.4, 18, 12]} />
        <meshBasicMaterial color="#EAF0FF" toneMapped={false} />
      </mesh>
      <Glow position={[24, 34, -66]} size={[26, 26]} rgb="170,190,255" opacity={0.45} />

      {/* Sky layers: three drifting cloud shells + concentric horizon ridges */}
      <CloudSky mood={MOODS.town_swoop} frame={frame} />
      {terrainMode !== "off" && (
        <HorizonRings mood={MOODS.town_swoop} y={-0.6} seed={9} radii={[[70, 108, 9, 24, MOODS.town_swoop.ridgeColor], [110, 160, 16, 36, MOODS.town_swoop.ridgeColor], [162, 228, 24, 54, MOODS.town_swoop.ridgeFar]]} />
      )}

      {/* Terrain: clipmap = camera-snapped dense inner grid + concentric coarse rings;
          skirt / off = hero ground plane only with horizon rings for depth. */}
      <group position={terrainMode === "clipmap" ? [ox, 0, oz] : [0, 0, 0]}>
        <mesh geometry={terrainGeos.near} material={terrainMat} receiveShadow />
        {terrainMode === "clipmap" && (
          <>
            <mesh geometry={terrainGeos.mid} material={terrainMat} receiveShadow />
            <mesh geometry={terrainGeos.far} material={terrainMat} receiveShadow />
          </>
        )}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 2]} receiveShadow>
        <planeGeometry args={[96, 74]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>
      <GroundMist mood={MOODS.town_swoop} y={0.06} area={170} opacity={0.78} seed={12} />

      {/* Winding cobblestone streets + continuous sidewalks and kerbs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 4.6]} receiveShadow>
        <planeGeometry args={[96, 4.2]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.55} metalness={0.05} />
      </mesh>
      {[1.85, 7.35].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, z]} receiveShadow>
          <planeGeometry args={[96, 1.0]} />
          <meshStandardMaterial map={pathTex} color="#B4B2AC" roughness={0.62} />
        </mesh>
      ))}
      {[2.42, 6.78].map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.045, z]} receiveShadow>
          <planeGeometry args={[96, 0.18]} />
          <meshStandardMaterial color="#8E92A2" roughness={0.8} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-22.5, 0.032, -12]} receiveShadow>
        <planeGeometry args={[3.8, 52]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.55} metalness={0.05} />
      </mesh>
      {[-25.1, -19.9].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, -12]} receiveShadow>
          <planeGeometry args={[0.9, 52]} />
          <meshStandardMaterial map={pathTex} color="#B4B2AC" roughness={0.62} />
        </mesh>
      ))}

      {/* Instanced town (batched by material/geometry) */}
      <Instanced geo={geos.box} mat={mats.body} items={town.bodies} />
      <Instanced geo={geos.box} mat={mats.body} items={town.bays} />
      <Instanced geo={geos.box} mat={mats.roof} items={town.roofs} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.trims} shadow={false} />
      <Instanced geo={geos.box} mat={mats.body} items={town.chimneys} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.posts} />
      <Instanced geo={geos.box} mat={mats.body} items={town.doors} shadow={false} />
      <Instanced geo={geos.pane} mat={mats.pane} items={town.panes} shadow={false} />
      <Instanced geo={geos.box} mat={mats.frame} items={town.frames} shadow={false} />
      <Instanced geo={geos.box} mat={mats.body} items={town.plinths} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.cornices} shadow={false} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.doorCasings} shadow={false} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.sills} shadow={false} />
      <Instanced geo={geos.box} mat={mats.pole} items={town.recesses} shadow={false} />
      <Instanced geo={geos.pole} mat={mats.pole} items={town.pipes} />
      <Instanced geo={geos.box} mat={mats.pole} items={town.vents} shadow={false} />
      <Instanced geo={geos.picket} mat={mats.picket} items={town.pickets} vary={{ tilt: 2.5, scale: 0.06, tint: 0.08, seed: 31 }} />
      <Instanced geo={geos.box} mat={mats.fence} items={town.fenceRails} shadow={false} />
      <Instanced geo={geos.box} mat={mats.fence} items={town.fencePosts} vary={{ tilt: 1.5, scale: 0.04, seed: 37 }} />
      <Instanced geo={geos.trunk} mat={mats.trunk} items={town.trunks} />
      <Instanced geo={geos.sphere} mat={mats.leaf} items={town.leaves} vary={{ tilt: 5, scale: 0.1, tint: 0.12, seed: 43 }} />
      <Instanced geo={geos.leafCard} mat={mats.leaf} items={town.leafCards} shadow={false} vary={{ tilt: 12, scale: 0.22, tint: 0.18, seed: 47 }} />
      <Instanced geo={geos.cone} mat={mats.pine} items={town.pineTiers} vary={{ tilt: 2, scale: 0.06, tint: 0.1, seed: 51 }} />
      <Instanced geo={geos.pole} mat={mats.pole} items={town.poles} contact={{ size: 1.5, opacity: 0.25 }} />
      <Instanced geo={geos.globe} mat={mats.globe} items={town.globes} shadow={false} />
      <Instanced geo={geos.pole} mat={mats.pole} items={town.utilityPoles} contact={{ size: 1.8, opacity: 0.28 }} />
      <Instanced geo={geos.box} mat={mats.pole} items={town.poleArms} shadow={false} />
      <Instanced geo={geos.manhole} mat={mats.pole} items={town.manholes} shadow={false} />
      <Instanced geo={geos.bollard} mat={mats.pole} items={town.bollards} contact={{ size: 2.4, opacity: 0.28 }} />
      <Instanced geo={geos.seam} mat={mats.trim} items={town.seams} shadow={false} />
      <lineSegments geometry={town.catenary} frustumCulled={false}>
        <lineBasicMaterial color="#171A24" transparent opacity={0.9} />
      </lineSegments>
      {/* Seeded detail scatter: grass tufts, stones, stray bricks, debris, bare trees */}
      <Instanced geo={geos.tuft} mat={mats.tuft} items={town.tufts} shadow={false} vary={{ tilt: 3, scale: 0.1, seed: 61 }} />
      <Instanced geo={geos.rock} mat={mats.rock} items={town.rocks} shadow={false} vary={{ yaw: false, tilt: 6, scale: 0.16, tint: 0.1, seed: 67 }} />
      <Instanced geo={geos.box} mat={mats.brick} items={town.bricks} shadow={false} vary={{ yaw: false, tilt: 5, scale: 0.12, tint: 0.12, seed: 71 }} />
      <Instanced geo={geos.box} mat={mats.debris} items={town.debris} shadow={false} vary={{ yaw: false, tilt: 6, scale: 0.12, tint: 0.1, seed: 73 }} />
      <Instanced geo={geos.trunk} mat={mats.trunk} items={town.deadTrees} shadow={false} />

      {/* Lamp halos + soft warm ground glow pools along the hero stretch (no hard spots) */}
      {HERO_LAMPS.map(([x, z], i) => (
        <React.Fragment key={i}>
          <Glow position={[x, 3.42, z]} size={[2.6, 2.6]} rgb="255,196,120" opacity={0.32} />
          <Glow position={[x, 0.045, z]} size={[5.6, 5.6]} rgb="255,190,112" opacity={0.22} rotation={[-Math.PI / 2, 0, 0]} />
          <LightShaft from={[x, 3.35, z]} to={[x, 0.05, z]} radius={1.5} color="#FFC27A" opacity={0.04} />
          <pointLight position={[x, 3.2, z]} color="#FFC27A" intensity={3.2} distance={12} decay={2} />
        </React.Fragment>
      ))}
      {TOWN.parkLamps.map((p, i) => (
        <React.Fragment key={`pl-${i}`}>
          <Glow position={[p[0], 3.42, p[2]]} size={[2.6, 2.6]} rgb="255,196,120" opacity={0.3} />
          <Glow position={[p[0], 0.045, p[2]]} size={[5.4, 5.4]} rgb="255,190,112" opacity={0.18} rotation={[-Math.PI / 2, 0, 0]} />
        </React.Fragment>
      ))}

      {/* Hero house: siding body, porch, steps, path, lantern, trees, glowing prints */}
      <mesh position={[0, 1.525, -5.0]} castShadow receiveShadow material={pbr("siding", "#5A6688", { roughness: 0.86, metalness: 0, bump: 0.06, repeat: [3, 2], seed: 21 })}>
        <boxGeometry args={[6.4, 3.05, 4.8]} />
      </mesh>
      <mesh position={[0, 1.525, -2.6]} material={pbr("paint", "#EADFC6", { roughness: 0.72, bump: 0.03, repeat: [2, 1], seed: 4 })}>
        <boxGeometry args={[6.44, 0.42, 0.06]} />
      </mesh>
      {/* Front door + lit windows */}
      <mesh position={[-0.55, 1.08, -2.585]} material={pbr("wood", "#5A3420", { roughness: 0.62, metalness: 0.02, bump: 0.05, repeat: [1, 1], seed: 31 })}>
        <boxGeometry args={[0.95, 2.0, 0.08]} />
      </mesh>
      <mesh position={[-0.55, 1.08, -2.54]}>
        <boxGeometry args={[0.07, 0.07, 0.05]} />
        <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
      </mesh>
      <WindowPane position={[-2.0, 1.75, -2.59]} width={0.95} height={1.15} />
      <WindowPane position={[0.85, 1.75, -2.59]} width={0.95} height={1.15} />
      <WindowPane position={[2.15, 1.75, -2.59]} width={0.6} height={1.15} />
      {/* Porch deck, steps, columns, roof edge */}
      <mesh position={[0, 0.1, -1.15]} castShadow receiveShadow material={pbr("wood", "#6A4A30", { roughness: 0.72, metalness: 0.02, bump: 0.055, repeat: [3, 2], seed: 41 })}>
        <boxGeometry args={[5.6, 0.2, 2.9]} />
      </mesh>
      <mesh position={[0, 0.05, 0.55]} castShadow receiveShadow material={pbr("wood", "#6A4A30", { roughness: 0.72, metalness: 0.02, bump: 0.055, repeat: [2, 1], seed: 41 })}>
        <boxGeometry args={[2.2, 0.1, 0.6]} />
      </mesh>
      {[-2.45, 2.45].map((x) => (
        <mesh key={x} position={[x, 1.35, 0.05]} castShadow material={pbr("paint", "#E8E0CE", { roughness: 0.72, bump: 0.03, repeat: [1, 2], seed: 4 })}>
          <boxGeometry args={[0.18, 2.5, 0.18]} />
        </mesh>
      ))}
      {/* porch brackets under the eave */}
      {[-2.45, 2.45].map((x) => (
        <mesh key={`br-${x}`} position={[x + (x < 0 ? 0.22 : -0.22), 2.36, 0.05]} rotation={[0, 0, x < 0 ? -0.7 : 0.7]}>
          <boxGeometry args={[0.42, 0.08, 0.1]} />
          <meshStandardMaterial color="#E8E0CE" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 2.68, -0.85]} castShadow>
        <boxGeometry args={[5.6, 0.16, 2.6]} />
        <meshStandardMaterial color="#3A2A3A" roughness={0.75} />
      </mesh>
      {/* Bracketed porch lantern */}
      <mesh position={[-0.05, 2.05, -2.36]}>
        <boxGeometry args={[0.26, 0.34, 0.26]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[-0.05, 2.05, -2.36]}>
        <boxGeometry args={[0.17, 0.24, 0.17]} />
        <meshBasicMaterial color="#FFE2A8" toneMapped={false} />
      </mesh>
      <Glow position={[-0.05, 2.05, -2.2]} size={[2.6, 2.6]} rgb="255,190,110" opacity={0.34} />
      <Glow position={[-0.05, 2.02, -2.59]} size={[2.4, 2.4]} rgb="255,186,104" opacity={0.22} />
      <Glow position={[0, 0.05, 0.3]} size={[4.6, 3.4]} rgb="255,190,112" opacity={0.2} rotation={[-Math.PI / 2, 0, 0]} />
      <pointLight position={[-0.05, 2.1, -1.55]} color="#FFC27A" intensity={3.2} distance={11} decay={2} />
      <LightShaft from={[-0.05, 2.02, -2.3]} to={[0.0, 0.22, -0.6]} radius={1.2} color="#FFC27A" opacity={0.05} />

      {/* Wet concrete path from the porch step to the street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 4.0]} receiveShadow>
        <planeGeometry args={[1.9, 7.2]} />
        <meshStandardMaterial map={pathTex} color="#B8B4AC" roughness={0.28} metalness={0.05} />
      </mesh>

      {/* Glowing warm-amber boot prints lighting up the wet path */}
      {printZs.map((z, i) => {
        const idx = printZs.length - 1 - i;
        if (idx >= litCount) return null;
        const x = i % 2 === 0 ? -0.22 : 0.22;
        const isPorch = z < 0.6;
        return (
          <BootPrint
            key={i}
            position={[x, isPorch ? 0.215 : 0.05, isPorch ? z - 0.4 : z]}
            rotationY={Math.PI + (i % 2 === 0 ? 0.06 : -0.08)}
            scale={1.18}
            side={i % 2 === 0 ? "L" : "R"}
            color="#3A1E08"
            emissive="#FF9A3C"
            emissiveIntensity={0.95}
            glow
          />
        );
      })}
      {printGlow > 0 && (
        <>
          <Glow position={[0, 0.35, 3.4]} size={[9, 7]} rgb="255,160,70" opacity={0.2 * printGlow} rotation={[-Math.PI / 2, 0, 0]} />
          <pointLight position={[0, 1.0, 3.2]} color="#FFB45C" intensity={4.6 * printGlow} distance={12} decay={2} />
        </>
      )}

      {/* Drifting autumn leaves + faint golden dust inside the lamp beams */}
      <Drift frame={frame} center={[0, 1.6, 5]} area={[40, 0, 20]} yRange={[0.3, 6]} count={Math.round(34 * quality.particleDensity)} seed={9} fall={0.35} sway={1.6} size={0.07} color="#C87A3A" opacity={0.55} additive={false} shape="leaf" />
      <Drift frame={frame} center={[0, 1.8, 2.6]} area={[18, 0, 5]} yRange={[0.3, 3.4]} count={Math.round(26 * quality.particleDensity)} seed={21} fall={0.12} sway={0.5} size={0.022} color="#FFC27A" opacity={0.3} additive />

      {/* Lighting: cool moon key + lifted indigo fill + warm practicals */}
      <hemisphereLight color="#5A72C0" groundColor="#3A2E3A" intensity={0.82} />
      <directionalLight position={[24, 34, -40]} color="#9FB6FF" intensity={1.5} />
      <directionalLight position={[-18, 12, 26]} color="#FFB878" intensity={0.55} />
      <pointLight position={[0.4, 3.0, -1.2]} color="#FFC27A" intensity={3.4} distance={12} decay={2} />
    </group>
  );
};
