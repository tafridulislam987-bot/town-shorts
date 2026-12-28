import React, { useMemo } from "react";
import * as THREE from "three";
import { getShotProgress } from "./shots";
import { mulberry32 } from "./utils";
import { BranchTree, Drift, Glow, Instanced, LightShaft, BootPrint, WindowPane, type V3, type Xf } from "./world";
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
  const grassTex = useMemo(() => makeSplatGrassTexture("night"), []);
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
      tuft: new THREE.ConeGeometry(0.07, 0.26, 5),
      blossom: new THREE.SphereGeometry(0.16, 7, 5),
    }),
    [],
  );
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.82, metalness: 0 }),
      roof: new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.78, metalness: 0 }),
      pane: new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false, side: THREE.DoubleSide }),
      pole: new THREE.MeshStandardMaterial({ color: "#14161F", roughness: 0.6, metalness: 0.3 }),
      globe: new THREE.MeshBasicMaterial({ color: "#FFD28A", toneMapped: false }),
      picket: new THREE.MeshStandardMaterial({ color: "#D8D2C4", roughness: 0.85 }),
      tuft: new THREE.MeshStandardMaterial({ color: "#2E5A44", roughness: 0.95 }),
      blossom: new THREE.MeshStandardMaterial({ color: "#3E6A54", roughness: 0.95 }),
    }),
    [],
  );

  // ---- Instanced town geometry (bodies, roofs, chimneys, lit panes, lamps, fences, tufts)
  const town = useMemo(() => {
    const bodies: Xf[] = [];
    const roofs: Xf[] = [];
    const chimneys: Xf[] = [];
    const doors: Xf[] = [];
    const panes: Xf[] = [];
    const pickets: Xf[] = [];
    const tufts: Xf[] = [];
    const blossoms: Xf[] = [];

    const addHouse = (lot: Lot) => {
      const roofH = 1.5 + (lot.w % 1) * 1.4;
      bodies.push({ p: [lot.x, lot.h / 2, lot.z], s: [lot.w, lot.h, lot.d], c: lot.color, r: [0, lot.rot, 0] });
      roofs.push({ p: [lot.x, lot.h + roofH / 2 - 0.03, lot.z], s: [lot.w * 0.8, roofH, lot.d * 0.8], c: lot.roof, r: [0, Math.PI / 4, 0] });
      chimneys.push({ p: [lot.x + lot.w * 0.26, lot.h + roofH * 0.72, lot.z - lot.d * 0.14], s: [0.5, roofH * 0.85, 0.5], c: "#3A3242" });
      const fz = lot.z + (lot.rot === 0 ? lot.d / 2 : -lot.d / 2);
      const nz = lot.rot === 0 ? 1 : -1;
      doors.push({ p: [lot.x - lot.w * 0.18, 1.0, fz + nz * 0.03], s: [0.85, 1.9, 0.08], c: lot.door });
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
          if (on && Math.abs(lot.x) < 30) blossoms.push({ p: [cx, litRow[r] - 0.95, fz + nz * 0.9], s: 0 });
        }
      }
      // Picket fence in front of each lot along the yard line.
      if (Math.abs(lot.x) < 40) {
        const fenceZ = fz + nz * 3.1;
        for (let k = -3; k <= 3; k++) {
          if (k === 0) continue;
          pickets.push({ p: [lot.x + k * 0.62, 0.45, fenceZ], s: [1, 1, 1] });
        }
      }
      // A front-yard tree on every other lot.
      if (Math.abs(lot.x) < 40 && Math.floor(Math.abs(lot.x) / 9) % 2 === 1) {
        tufts.push({ p: [lot.x + (lot.rot === 0 ? 2.6 : -2.6), 0.13, fz + nz * 2.2], s: [1.6, 1.2, 1.6] });
      }
    };
    TOWN.lots.forEach(addHouse);

    // Hero house (siding mesh is drawn separately; roof/chimney/panes instanced here).
    const heroRoofH = 1.9;
    roofs.push({ p: [0, 3.05 + heroRoofH / 2 - 0.03, -5.0], s: [6.4 * 0.82, heroRoofH, 4.8 * 0.82], c: "#3A2A3A", r: [0, Math.PI / 4, 0] });
    chimneys.push({ p: [1.9, 4.1, -5.9], s: [0.55, 1.7, 0.55], c: "#4A3A4A" });
    // Asymmetric front gable accent over the porch.
    roofs.push({ p: [0, 2.6, -2.05], s: [2.6, 1.1, 1.4], c: "#4A3444", r: [0, Math.PI / 4, 0] });

    // Kerb-side lamps and their ground pools.
    const poles: Xf[] = TOWN.lamps.map((p) => ({ p: [p[0], 1.7, p[2]], s: 1 }));
    const globes: Xf[] = TOWN.lamps.map((p) => ({ p: [p[0], 3.42, p[2]], s: 1 }));
    TOWN.parkLamps.forEach((p) => {
      poles.push({ p: [p[0], 1.7, p[2]], s: 1 });
      globes.push({ p: [p[0], 3.42, p[2]], s: 1 });
    });

    // Grass tufts scattered over front yards near the hero street.
    const rng = mulberry32(5150);
    for (let i = 0; i < 90; i++) {
      const x = (rng() - 0.5) * 46;
      const z = 0.8 + rng() * 1.8 + (rng() > 0.5 ? 5.4 : 0);
      if (Math.abs(x) < 3.6 && z < 6.4) continue;
      tufts.push({ p: [x, 0.12, z], s: [1 + rng(), 0.7 + rng(), 1 + rng()] });
    }
    // Park shrub rows.
    TOWN.parkTrees.forEach((t, i) => {
      if (i % 2 === 0) blossoms.push({ p: [t.p[0] + 0.9, 0.32, t.p[2] - 0.6], s: 1.1 });
    });
    return {
      bodies, roofs, chimneys, doors, panes, pickets, tufts,
      blossoms: blossoms.filter((b) => !b.s || (b.s as number) > 0).map((b) => ({ p: b.p, s: (b.s as number) > 0 ? 1 : [1, 1, 1] as V3 })),
      poles, globes,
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

      {/* Winding cobblestone streets + kerbs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 4.6]} receiveShadow>
        <planeGeometry args={[96, 4.2]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.8, 0.028, 4.6]} receiveShadow>
        <planeGeometry args={[96, 0.5]} />
        <meshStandardMaterial color="#5A5F72" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.4, 0.028, 4.6]} receiveShadow>
        <planeGeometry args={[96, 0.5]} />
        <meshStandardMaterial color="#5A5F72" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-22.5, 0.032, -12]} receiveShadow>
        <planeGeometry args={[3.8, 52]} />
        <meshStandardMaterial map={cobbleTex} roughness={0.55} metalness={0.05} />
      </mesh>

      {/* Instanced town */}
      <Instanced geo={geos.box} mat={mats.body} items={town.bodies} />
      <Instanced geo={geos.roof} mat={mats.roof} items={town.roofs} />
      <Instanced geo={geos.box} mat={mats.body} items={town.chimneys} />
      <Instanced geo={geos.box} mat={mats.body} items={town.doors} shadow={false} />
      <Instanced geo={geos.pane} mat={mats.pane} items={town.panes} shadow={false} />
      <Instanced geo={geos.picket} mat={mats.picket} items={town.pickets} />
      <Instanced geo={geos.pole} mat={mats.pole} items={town.poles} />
      <Instanced geo={geos.globe} mat={mats.globe} items={town.globes} shadow={false} />
      <Instanced geo={geos.tuft} mat={mats.tuft} items={town.tufts} shadow={false} />
      <Instanced geo={geos.blossom} mat={mats.blossom} items={town.blossoms} shadow={false} />

      {/* Lamp halos along the hero stretch of street */}
      {[[1.5, 2.3], [-7.5, 2.3], [-2.2, 6.9], [6.8, 6.9], [10.5, 2.3], [-11.2, 6.9]].map(([x, z], i) => (
        <React.Fragment key={i}>
          <Glow position={[x, 3.42, z]} size={[3.4, 3.4]} rgb="255,196,120" opacity={0.5} />
          <LightShaft from={[x, 3.35, z]} to={[x, 0.05, z]} radius={1.5} color="#FFC27A" opacity={0.05} />
          <pointLight position={[x, 3.3, z]} color="#FFC27A" intensity={5} distance={9} decay={2} />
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
      <Glow position={[-0.05, 2.05, -2.2]} size={[2.6, 2.6]} rgb="255,190,110" opacity={0.5} />
      <pointLight position={[-0.05, 2.05, -2.1]} color="#FFC27A" intensity={5} distance={8} decay={2} />
      <LightShaft from={[-0.05, 2.02, -2.3]} to={[0.0, 0.22, -0.6]} radius={1.2} color="#FFC27A" opacity={0.055} />

      {/* Wet concrete path from the porch step to the street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 3.5]} receiveShadow>
        <planeGeometry args={[1.9, 6.2]} />
        <meshStandardMaterial map={pathTex} color="#B8B4AC" roughness={0.28} metalness={0.05} />
      </mesh>

      {/* Yard trees + park trees + distant silhouette trees */}
      <BranchTree position={[-4.5, 0, -0.9]} height={3.6} seed={11} color="#3A2E2A" />
      <BranchTree position={[4.7, 0, -1.4]} height={3.9} seed={23} color="#3A2E2A" />
      <BranchTree position={[-9.2, 0, 0.6]} height={3.4} seed={37} color="#332A2E" />
      <BranchTree position={[9.6, 0, 0.2]} height={3.2} seed={41} color="#332A2E" />
      {TOWN.parkTrees.map((t, i) => (
        <BranchTree key={i} position={t.p} height={t.h} seed={t.seed} color="#2E2A32" depth={3} shadow={false} />
      ))}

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
          <pointLight position={[0, 1.0, 3.2]} color="#FFB45C" intensity={7 * printGlow} distance={10} decay={2} />
        </>
      )}

      {/* Drifting autumn leaves + faint golden dust */}
      <Drift frame={frame} center={[0, 0, 6]} area={[44, 0, 22]} yRange={[0.4, 9]} count={28} seed={9} fall={0.22} sway={1.4} size={0.13} color="#E8A24A" opacity={0.85} />
      <Drift frame={frame} center={[0, 0, 4]} area={[16, 0, 10]} yRange={[0.2, 4]} count={16} seed={21} fall={0.1} sway={0.5} size={0.07} color="#FFB45C" opacity={0.6} additive />

      {/* Lighting: cool moon key + indigo fill + warm practicals */}
      <hemisphereLight color="#5A72C0" groundColor="#3A2E3A" intensity={0.75} />
      <directionalLight position={[24, 34, -40]} color="#9FB6FF" intensity={1.5} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={110} />
      <directionalLight position={[-18, 12, 26]} color="#FFB878" intensity={0.55} />
      <pointLight position={[0.5, 3.2, -1.6]} color="#FFC27A" intensity={6} distance={9} decay={2} />
    </group>
  );
};
