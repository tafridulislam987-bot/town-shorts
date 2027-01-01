import React, { useMemo } from "react";
import * as THREE from "three";
import { bevelBoxGeometry, imperfect, type Piece } from "./geometry";
import { mulberry32 } from "./utils";
import { pbr } from "./pbr";
import { Instanced, type Xf } from "./world";

// ---------------------------------------------------------------------------
// Interior structural grammar shared by room sets:
// baseboards + door casings (existing helpers), crown/ceiling molding,
// recessed light fixtures, and a shelf with instanced varied-height clutter.
// Hero edges use a small chamfer so specular highlights catch corners.
// ---------------------------------------------------------------------------

export const RoomTrim: React.FC<{
  width: number;
  length: number;
  center?: [number, number];
  height: number;
  seed?: number;
  baseboards?: boolean;
  crown?: boolean;
  recessedLights?: boolean;
  /** Wall shelf with varied-height books / bottles / boxes. */
  shelf?: { wall: "left" | "right" | "back"; at: number; y?: number; width?: number; seed?: number };
}> = ({ width, length, center = [0, 0], height, seed = 1, baseboards = false, crown = true, recessedLights = true, shelf }) => {
  const [cx, cz] = center;
  const hw = width / 2;
  const hl = length / 2;
  const trimMat = useMemo(() => pbr("paint", "#D9CFBA", { roughness: 0.72, metalness: 0.02, bump: 0.025, repeat: [3, 1], seed: 4 + (seed % 5) }), [seed]);
  const shelfMat = useMemo(() => pbr("wood", "#6A4A30", { roughness: 0.74, metalness: 0.02, bump: 0.045, repeat: [2, 1], seed: 13 }), []);
  const canGeo = useMemo(() => new THREE.CylinderGeometry(0.11, 0.13, 0.04, 16), []);
  const ringGeo = useMemo(() => new THREE.TorusGeometry(0.135, 0.018, 6, 20), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#FFE6BC", toneMapped: false }), []);
  const metalMat = useMemo(() => pbr("metal", "#B8B4A8", { roughness: 0.38, metalness: 0.9, bump: 0.02, seed: 6 }), []);

  // Crown molding + optional baseboards along the four walls, with small seeded
  // offsets so segments do not read as a single painted band.
  const rng = useMemo(() => mulberry32(seed * 31 + 7), [seed]);
  const corners: Xf[] = [];
  const baseY = 0.07;
  const crownY = height - 0.045;
  const wallDefs: Array<{ p: [number, number, number]; s: [number, number, number] }> = [
    { p: [cx, crownY, cz - hl + 0.035], s: [width, 0.09, 0.07] },
    { p: [cx, crownY, cz + hl - 0.035], s: [width, 0.09, 0.07] },
    { p: [cx - hw + 0.035, crownY, cz], s: [0.07, 0.09, length] },
    { p: [cx + hw - 0.035, crownY, cz], s: [0.07, 0.09, length] },
  ];
  const baseDefs: typeof wallDefs = [
    { p: [cx, baseY, cz - hl + 0.04], s: [width, 0.14, 0.05] },
    { p: [cx, baseY, cz + hl - 0.04], s: [width, 0.14, 0.05] },
    { p: [cx - hw + 0.04, baseY, cz], s: [0.05, 0.14, length] },
    { p: [cx + hw - 0.04, baseY, cz], s: [0.05, 0.14, length] },
  ];
  if (crown) {
    for (const w of wallDefs) {
      const piece = imperfect({ p: w.p, s: w.s }, rng, { pos: 0.006, tiltDeg: 0.4, scale: 0.008 });
      corners.push({ p: piece.p, s: piece.s as [number, number, number], r: piece.r });
    }
  }
  if (baseboards) {
    for (const w of baseDefs) {
      const piece = imperfect({ p: w.p, s: w.s }, rng, { pos: 0.005, tiltDeg: 0.5, scale: 0.01 });
      corners.push({ p: piece.p, s: piece.s as [number, number, number], r: piece.r });
    }
  }

  // Recessed light fixtures: emissive disc + metal trim ring.
  const lights: Array<[number, number]> = [];
  if (recessedLights) {
    lights.push([cx - hw * 0.45, cz - hl * 0.45], [cx + hw * 0.45, cz + hl * 0.45]);
    if (length > 6) lights.push([cx, cz + hl * 0.05]);
  }

  // Shelf + varied-height clutter.
  const shelfItems = useMemo<{ plank: Piece | null; items: Xf[] }>(() => {
    if (!shelf) return { plank: null, items: [] };
    const r2 = mulberry32((shelf.seed ?? seed) * 53 + 11);
    const sy = shelf.y ?? 1.45;
    const sw = shelf.width ?? 1.25;
    let plank: Piece;
    const items: Xf[] = [];
    const palette = ["#7A3A2A", "#2E4A6A", "#52603A", "#8A6A3A", "#4A3148", "#2E5A5A", "#6A4A30"];
    if (shelf.wall === "left") {
      plank = imperfect({ p: [cx - hw + 0.17, sy, shelf.at], s: [0.28, 0.06, sw] }, r2, { pos: 0.008, tiltDeg: 0.8 });
      let z = shelf.at - sw * 0.43;
      while (z < shelf.at + sw * 0.43) {
        const w = 0.05 + r2() * 0.08;
        const h = 0.15 + r2() * 0.22;
        items.push({ p: [cx - hw + 0.17 + (r2() - 0.5) * 0.05, sy + 0.03 + h / 2, z + w / 2], r: [0, 0, (r2() - 0.5) * 0.12], s: [0.2 + r2() * 0.08, h, w], c: palette[Math.floor(r2() * palette.length)] });
        z += w + 0.025 + r2() * 0.04;
      }
    } else if (shelf.wall === "right") {
      plank = imperfect({ p: [cx + hw - 0.17, sy, shelf.at], s: [0.28, 0.06, sw] }, r2, { pos: 0.008, tiltDeg: 0.8 });
      let z = shelf.at - sw * 0.43;
      while (z < shelf.at + sw * 0.43) {
        const w = 0.05 + r2() * 0.08;
        const h = 0.15 + r2() * 0.22;
        items.push({ p: [cx + hw - 0.17 + (r2() - 0.5) * 0.05, sy + 0.03 + h / 2, z + w / 2], r: [0, 0, (r2() - 0.5) * 0.12], s: [0.2 + r2() * 0.08, h, w], c: palette[Math.floor(r2() * palette.length)] });
        z += w + 0.025 + r2() * 0.04;
      }
    } else {
      plank = imperfect({ p: [shelf.at, sy, cz - hl + 0.17], s: [sw, 0.06, 0.28] }, r2, { pos: 0.008, tiltDeg: 0.8 });
      let x = shelf.at - sw * 0.43;
      while (x < shelf.at + sw * 0.43) {
        const w = 0.05 + r2() * 0.08;
        const h = 0.15 + r2() * 0.22;
        items.push({ p: [x + w / 2, sy + 0.03 + h / 2, cz - hl + 0.17 + (r2() - 0.5) * 0.05], r: [0, 0, (r2() - 0.5) * 0.12], s: [w, h, 0.2 + r2() * 0.08], c: palette[Math.floor(r2() * palette.length)] });
        x += w + 0.025 + r2() * 0.04;
      }
    }
    return { plank, items };
  }, [shelf, seed, cx, cz, hw, hl]);

  const clutterGeo = useMemo(() => bevelBoxGeometry(1, 1, 1, 0.025), []);
  const clutterMat = useMemo(() => pbr("paint", "#ffffff", { roughness: 0.72, metalness: 0.02, bump: 0.03, repeat: [1, 1], seed: 22 }), []);

  return (
    <group>
      {corners.length > 0 && <Instanced geo={bevelBoxGeometry(1, 1, 1, 0.02)} mat={trimMat} items={corners} shadow={false} />}
      {lights.map(([x, z], i) => (
        <group key={i} position={[x, height - 0.025, z]}>
          <mesh geometry={canGeo} material={glowMat} />
          <mesh geometry={ringGeo} material={metalMat} rotation={[Math.PI / 2, 0, 0]} />
        </group>
      ))}
      {shelfItems.plank && (
        <mesh position={shelfItems.plank.p} rotation={shelfItems.plank.r} scale={shelfItems.plank.s as [number, number, number]} material={shelfMat} castShadow receiveShadow geometry={clutterGeo} />
      )}
      {shelfItems.items.length > 0 && (
        <Instanced geo={clutterGeo} mat={clutterMat} items={shelfItems.items} shadow={false} vary={{ tilt: 2, scale: 0.03, tint: 0.1, seed: (shelf?.seed ?? seed) + 3 }} />
      )}
    </group>
  );
};

// Small helper for a singly placed hero prop with chamfered edges.
export const BeveledBox: React.FC<{ position: [number, number, number]; size: [number, number, number]; bevel?: number; material: THREE.Material; rotation?: [number, number, number]; shadow?: boolean }> = ({ position, size, bevel = 0.02, material, rotation = [0, 0, 0], shadow = true }) => {
  const geo = useMemo(() => bevelBoxGeometry(size[0], size[1], size[2], bevel), [size, bevel]);
  return <mesh geometry={geo} material={material} position={position} rotation={rotation} castShadow={shadow} receiveShadow />;
};

export type { Piece };
