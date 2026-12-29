import React, { useMemo } from "react";
import * as THREE from "three";
import { getShotProgress } from "./shots";
import { mulberry32 } from "./utils";
import { BootPrint, Drift, Glow, Instanced, LightShaft, WindowPane, type V3, type Xf } from "./world";
import {
  makeConcreteTexture,
  makeSkyTexture,
  makeSplatGrassTexture,
} from "./roomTextures";

const HOUSE_COLORS = ["#3B4A6E", "#4C3E62", "#3E5248", "#5C4A3E", "#2F3F60", "#4A4256"];
const ROOF_COLORS = ["#3A2E3E", "#2E3448", "#4A3830", "#333A44"];
const WARM = "#FFC776";
const DIM = "#19233C";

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

// Streetlamps that the swoop passes over; these get soft ground glow pools.
const HERO_LAMPS: Array<[number, number]> = [[1.5, 2.3], [-7.5, 2.3], [-2.2, 6.9], [6.8, 6.9], [10.5, 2.3], [-11.2, 6.9]];

// Deterministic terrain "clipmap-lite": flat town disc, then ridged moonlit hills.
function buildTerrain(): THREE.BufferGeometry {
  const size = 240;
  const seg = 44;
  const geo = new THREE.PlaneGeometry(size, size, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cLow = new THREE.Color("#16243A");
  const cMid = new THREE.Color("#1F3A44");
  const cHigh = new THREE.Color("#3A4E66");
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    const edge = Math.max(0, Math.min(1, (r - 44) / 34));
    const ramp = edge * edge * (3 - 2 * edge);
    // Ridge + valley erosion-style shaping.
    const ridge = Math.abs(Math.sin(x * 0.055 + 1.3) * Math.cos(z * 0.047 - 0.6));
    const valley = 0.5 + 0.5 * Math.sin(x * 0.033 - z * 0.041 + 2.1);
    const h = ramp * (2.5 + ridge * 7.5 + valley * 3.0 + Math.sin(r * 0.12) * 0.9);
    pos.setY(i, h - 0.08);
    const t = Math.min(1, h / 12);
    tmp.copy(cLow).lerp(cMid, Math.min(1, t * 2)).lerp(cHigh, Math.max(0, t * 1.4 - 0.4));
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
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

  const terrainGeo = useMemo(() => buildTerrain(), []);
  const terrainMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, flatShading: false }), []);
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
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0 }),
      roof: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78, metalness: 0 }),
      pane: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, side: THREE.DoubleSide }),
      trim: new THREE.MeshStandardMaterial({ color: "#EADFC6", roughness: 0.72 }),
      frame: new THREE.MeshStandardMaterial({ color: "#F2E6C8", roughness: 0.66 }),
      pole: new THREE.MeshStandardMaterial({ color: "#14161F", roughness: 0.6, metalness: 0.3 }),
      globe: new THREE.MeshBasicMaterial({ color: "#FFD28A", toneMapped: false }),
      picket: new THREE.MeshStandardMaterial({ color: "#D8D2C4", roughness: 0.85 }),
      fence: new THREE.MeshStandardMaterial({ color: "#C8C0AE", roughness: 0.85 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95 }),
      pine: new THREE.MeshStandardMaterial({ color: "#27483C", roughness: 0.95 }),
      trunk: new THREE.MeshStandardMaterial({ color: "#3A2E2A", roughness: 0.9 }),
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
    const pineTiers: Xf[] = [];

    const leafPalette = ["#3E6A54", "#4A7C5E", "#35604C", "#568A68"];
    const addLeafTree = (x: number, z: number, h: number, seed: number) => {
      trunks.push({ p: [x, h * 0.28, z], s: [0.14, h * 0.56, 0.14] });
      const r2 = mulberry32(seed);
      for (let k = 0; k < 5; k++) {
        const cr = h * (0.19 + r2() * 0.1);
        leaves.push({
          p: [x + (r2() - 0.5) * h * 0.36, h * 0.68 + (r2() - 0.35) * h * 0.2, z + (r2() - 0.5) * h * 0.36],
          s: [cr * (0.9 + r2() * 0.3), cr * (0.8 + r2() * 0.3), cr * (0.9 + r2() * 0.3)],
          c: leafPalette[k % leafPalette.length],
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
      bodies.push({ p: [lot.x, lot.h / 2, lot.z], s: [lot.w, lot.h, lot.d], c: lot.color, r: [0, lot.rot, 0] });
      roofs.push({ p: [lot.x, lot.h + roofH / 2 - 0.03, lot.z], s: [lot.w * 0.8, roofH, lot.d * 0.8], c: lot.roof, r: [0, Math.PI / 4, 0] });
      // pitched-roof overhang / eave trim
      trims.push({ p: [lot.x, lot.h + 0.05, lot.z], s: [lot.w * 1.1, 0.13, lot.d * 1.1] });
      chimneys.push({ p: [lot.x + lot.w * 0.26, lot.h + roofH * 0.8, lot.z - lot.d * 0.14], s: [0.5, roofH * 0.95, 0.5], c: "#3A3242" });
      const fz = lot.z + (lot.rot === 0 ? lot.d / 2 : -lot.d / 2);
      const nz = lot.rot === 0 ? 1 : -1;
      // door casing + leaf
      trims.push({ p: [lot.x - lot.w * 0.18, 1.03, fz + nz * 0.015], s: [1.04, 2.06, 0.06] });
      doors.push({ p: [lot.x - lot.w * 0.18, 1.0, fz + nz * 0.05], s: [0.86, 1.92, 0.08], c: lot.door });
      // porch posts + small porch roof overhang
      posts.push({ p: [lot.x - lot.w * 0.34, 0.78, fz + nz * 0.92], s: [0.13, 1.56, 0.13] });
      posts.push({ p: [lot.x + lot.w * 0.05, 0.78, fz + nz * 0.92], s: [0.13, 1.56, 0.13] });
      trims.push({ p: [lot.x - lot.w * 0.15, 1.62, fz + nz * 0.58], s: [lot.w * 0.52, 0.12, 1.12] });
      // windows: warm lit panes with cream frames and cross mullions
      const litRow = [1.55, 0.95];
      const cols = [-0.3, 0.22, 0.36];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          if (c === 0 && r === 0) continue;
          const cx = lot.x + lot.w * (cols[c] - 0.02);
          const on = ((c * 7 + r * 3 + Math.floor(lot.lit * 100)) % 10) < 7;
          panes.push({
            p: [cx, litRow[r], fz + nz * 0.04],
            r: [0, nz === 1 ? 0 : Math.PI, 0],
            s: [1, 1, 1],
            c: on ? WARM : DIM,
          });
          frames.push({ p: [cx, litRow[r] + 0.48, fz + nz * 0.075], s: [0.78, 0.06, 0.05] });
          frames.push({ p: [cx, litRow[r] - 0.48, fz + nz * 0.075], s: [0.78, 0.06, 0.05] });
          frames.push({ p: [cx - 0.36, litRow[r], fz + nz * 0.075], s: [0.06, 0.96, 0.05] });
          frames.push({ p: [cx + 0.36, litRow[r], fz + nz * 0.075], s: [0.06, 0.96, 0.05] });
          frames.push({ p: [cx, litRow[r], fz + nz * 0.08], s: [0.035, 0.9, 0.045] });
          frames.push({ p: [cx, litRow[r], fz + nz * 0.08], s: [0.62, 0.035, 0.045] });
        }
      }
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

    return {
      bodies, roofs, trims, chimneys, doors, panes, frames, posts,
      pickets, fenceRails, fencePosts, trunks, leaves, pineTiers, poles, globes,
    };
  }, []);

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

      {/* Terrain: flat town disc + ridged clipmap-style hills */}
      <mesh geometry={terrainGeo} material={terrainMat} receiveShadow />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 2]} receiveShadow>
        <planeGeometry args={[96, 74]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>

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

      {/* Instanced town */}
      <Instanced geo={geos.box} mat={mats.body} items={town.bodies} />
      <Instanced geo={geos.roof} mat={mats.roof} items={town.roofs} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.trims} shadow={false} />
      <Instanced geo={geos.box} mat={mats.body} items={town.chimneys} />
      <Instanced geo={geos.box} mat={mats.trim} items={town.posts} />
      <Instanced geo={geos.box} mat={mats.body} items={town.doors} shadow={false} />
      <Instanced geo={geos.pane} mat={mats.pane} items={town.panes} shadow={false} />
      <Instanced geo={geos.box} mat={mats.frame} items={town.frames} shadow={false} />
      <Instanced geo={geos.picket} mat={mats.picket} items={town.pickets} />
      <Instanced geo={geos.box} mat={mats.fence} items={town.fenceRails} shadow={false} />
      <Instanced geo={geos.box} mat={mats.fence} items={town.fencePosts} />
      <Instanced geo={geos.trunk} mat={mats.trunk} items={town.trunks} />
      <Instanced geo={geos.sphere} mat={mats.leaf} items={town.leaves} />
      <Instanced geo={geos.cone} mat={mats.pine} items={town.pineTiers} />
      <Instanced geo={geos.pole} mat={mats.pole} items={town.poles} />
      <Instanced geo={geos.globe} mat={mats.globe} items={town.globes} shadow={false} />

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
      <mesh position={[0, 1.525, -5.0]} castShadow receiveShadow>
        <boxGeometry args={[6.4, 3.05, 4.8]} />
        <meshStandardMaterial color="#5A6688" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.525, -2.6]}>
        <boxGeometry args={[6.44, 0.42, 0.06]} />
        <meshStandardMaterial color="#EADFC6" roughness={0.7} />
      </mesh>
      {/* Front door + lit windows */}
      <mesh position={[-0.55, 1.08, -2.585]}>
        <boxGeometry args={[0.95, 2.0, 0.08]} />
        <meshStandardMaterial color="#5A3420" roughness={0.6} />
      </mesh>
      <mesh position={[-0.55, 1.08, -2.54]}>
        <boxGeometry args={[0.07, 0.07, 0.05]} />
        <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
      </mesh>
      <WindowPane position={[-2.0, 1.75, -2.59]} width={0.95} height={1.15} />
      <WindowPane position={[0.85, 1.75, -2.59]} width={0.95} height={1.15} />
      <WindowPane position={[2.15, 1.75, -2.59]} width={0.6} height={1.15} />
      {/* Porch deck, steps, columns, roof edge */}
      <mesh position={[0, 0.1, -1.15]} castShadow receiveShadow>
        <boxGeometry args={[5.6, 0.2, 2.9]} />
        <meshStandardMaterial color="#6A4A30" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.05, 0.55]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.1, 0.6]} />
        <meshStandardMaterial color="#6A4A30" roughness={0.7} />
      </mesh>
      {[-2.45, 2.45].map((x) => (
        <mesh key={x} position={[x, 1.35, 0.05]} castShadow>
          <boxGeometry args={[0.18, 2.5, 0.18]} />
          <meshStandardMaterial color="#E8E0CE" roughness={0.7} />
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

      {/* Drifting autumn motes + faint golden dust (soft circular sprites) */}
      <Drift frame={frame} center={[0, 0, 6]} area={[44, 0, 22]} yRange={[0.4, 9]} count={28} seed={9} fall={0.22} sway={1.4} size={0.05} color="#E8A24A" opacity={0.3} />
      <Drift frame={frame} center={[0, 0, 4]} area={[16, 0, 10]} yRange={[0.2, 4]} count={16} seed={21} fall={0.1} sway={0.5} size={0.038} color="#FFB45C" opacity={0.26} additive />

      {/* Lighting: cool moon key + lifted indigo fill + warm practicals */}
      <hemisphereLight color="#5A72C0" groundColor="#3A2E3A" intensity={0.82} />
      <directionalLight position={[24, 34, -40]} color="#9FB6FF" intensity={1.5} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={110} />
      <directionalLight position={[-18, 12, 26]} color="#FFB878" intensity={0.55} />
      <pointLight position={[0.4, 3.0, -1.2]} color="#FFC27A" intensity={3.4} distance={12} decay={2} />
    </group>
  );
};
