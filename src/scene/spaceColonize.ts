import * as THREE from "three";
import { mulberry32 } from "./utils";

// ---------------------------------------------------------------------------
// Reusable seeded Space Colonisation branching generator for organic shapes:
// trees, dead branches, climbing vines and exposed roots.
// Attractors fill a sphere / cone / ellipsoid. Branch radius follows a
// pipe-model rule: r = rBase * (tipsInSubtree / totalTips) ^ (1 / exponent).
// Same seed + params always produce the same branch skeleton.
// ---------------------------------------------------------------------------

export type CrownShape = "sphere" | "cone" | "ellipsoid";

export type SpaceColonisationParams = {
  seed: number;
  height: number;
  shape?: CrownShape;
  attractors?: number;
  killDistance?: number;
  influenceRadius?: number;
  stepLength?: number;
  /** Pipe-model exponent (Murray's law): 2.1-2.4 gives natural trunk taper. */
  pipeExponent?: number;
  baseRadius?: number;
  maxNodes?: number;
  crownRadius?: number;
  lean?: number;
  lightTropism?: number;
  roots?: number;
};

export type BranchSegment = {
  a: THREE.Vector3;
  b: THREE.Vector3;
  /** Radius at the child end (the thicker parent end is on the previous segment). */
  r: number;
  tip: boolean;
  depth: number;
};

export type TreeSkeleton = {
  segs: BranchSegment[];
  tips: THREE.Vector3[];
  height: number;
  seed: number;
  biome: string;
};

export function spaceColonise(params: SpaceColonisationParams): BranchSegment[] {
  const {
    seed,
    height,
    shape = "sphere",
    attractors: attractorCount = 34,
    killDistance = height * 0.11,
    influenceRadius = height * 0.4,
    stepLength = height * 0.085,
    pipeExponent = 2.25,
    baseRadius = height * 0.052,
    maxNodes = 150,
    crownRadius = height * 0.46,
    lean = 0.22,
    lightTropism = 0.12,
    roots = 2,
  } = params;
  const rng = mulberry32(seed);
  const trunkSteps = 5;
  const trunkH = height * 0.34;
  const leanDir = new THREE.Vector3((rng() - 0.5) * lean, 1, (rng() - 0.5) * lean).normalize();

  type Node = { p: THREE.Vector3; parent: number; depth: number };
  const nodes: Node[] = [];
  for (let i = 0; i <= trunkSteps; i++) {
    const t = i / trunkSteps;
    nodes.push({
      p: new THREE.Vector3(leanDir.x * trunkH * t, trunkH * t, leanDir.z * trunkH * t),
      parent: i - 1,
      depth: 0,
    });
  }

  // Attractor cloud shaped for species variety.
  const attractors: THREE.Vector3[] = [];
  for (let i = 0; i < attractorCount; i++) {
    const ang = rng() * Math.PI * 2;
    const radial = Math.pow(rng(), 0.6);
    const yy = 0.08 + 0.92 * rng();
    let x: number;
    let y: number;
    let z: number;
    if (shape === "cone") {
      const coneR = crownRadius * (1 - yy * 0.82);
      x = Math.cos(ang) * coneR * radial;
      z = Math.sin(ang) * coneR * radial;
      y = trunkH + (height * 0.66) * yy;
    } else if (shape === "ellipsoid") {
      const ell = Math.sqrt(Math.max(0.05, 1 - (yy * 2 - 1) ** 2));
      x = Math.cos(ang) * crownRadius * 1.15 * radial * ell;
      z = Math.sin(ang) * crownRadius * 0.82 * radial * ell;
      y = trunkH + (height * 0.6) * yy;
    } else {
      const lobes = 3 + Math.floor(rng() * 2);
      const lobe = Math.sin(ang * lobes + seed * 0.7) * 0.5 + 0.5;
      const rad = crownRadius * (0.35 + 0.65 * radial) * (0.6 + 0.4 * lobe);
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
      y = trunkH + (height * 0.62 - trunkH) * yy;
    }
    attractors.push(new THREE.Vector3(x, y, z));
  }

  let alive = attractors.slice();
  let guard = 0;
  while (alive.length && nodes.length < maxNodes && guard++ < 70) {
    const dirs = new Map<number, THREE.Vector3>();
    const dead = new Set<THREE.Vector3>();
    for (const a of alive) {
      let best = -1;
      let bestD = influenceRadius * influenceRadius;
      for (let i = 0; i < nodes.length; i++) {
        const d = nodes[i].p.distanceToSquared(a);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      if (best < 0) continue;
      if (bestD < killDistance * killDistance) {
        dead.add(a);
        continue;
      }
      const d = a.clone().sub(nodes[best].p).normalize();
      const acc = dirs.get(best);
      if (acc) acc.add(d);
      else dirs.set(best, d);
    }
    if (dead.size) alive = alive.filter((a) => !dead.has(a));
    if (!dirs.size) break;
    for (const [idx, dir] of dirs) {
      if (nodes.length >= maxNodes) break;
      const from = nodes[idx].p;
      const d = dir.clone().normalize();
      d.y += lightTropism;
      d.normalize();
      nodes.push({ p: from.clone().addScaledVector(d, stepLength), parent: idx, depth: Math.min(6, nodes[idx].depth + 1) });
    }
  }

  // Subtree tip counts -> pipe-model radius. The trunk (all tips) is thickest.
  const childCount = new Array<number>(nodes.length).fill(0);
  for (let i = 1; i < nodes.length; i++) childCount[nodes[i].parent]++;
  const tipCount = new Array<number>(nodes.length).fill(0);
  for (let i = nodes.length - 1; i >= 0; i--) {
    if (childCount[i] === 0) tipCount[i] = 1;
    if (nodes[i].parent >= 0) tipCount[nodes[i].parent] += tipCount[i];
  }
  const totalTips = Math.max(1, tipCount[0]);

  const hasChild = new Set<number>();
  nodes.forEach((n) => {
    if (n.parent >= 0) hasChild.add(n.parent);
  });
  const segs: BranchSegment[] = [];
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const par = nodes[n.parent];
    const taper = Math.pow(tipCount[i] / totalTips, 1 / pipeExponent);
    const r = Math.max(height * 0.005, baseRadius * taper * (1 - Math.min(0.35, n.depth * 0.045)));
    segs.push({ a: par.p, b: n.p, r, tip: !hasChild.has(i), depth: n.depth });
  }

  // Low roots / dead twigs for silhouette interest, seeded.
  for (let i = 0; i < roots; i++) {
    const ang = rng() * Math.PI * 2;
    const base = new THREE.Vector3(leanDir.x * trunkH * 0.22, trunkH * 0.2, leanDir.z * trunkH * 0.22);
    const dir = new THREE.Vector3(Math.cos(ang), 0.5 + rng() * 0.45, Math.sin(ang)).normalize();
    const end = base.clone().addScaledVector(dir, height * (0.14 + rng() * 0.14));
    segs.push({ a: base, b: end, r: height * 0.012, tip: true, depth: 1 });
  }
  return segs;
}

// Deliver 3-5 distinct pre-generated variants per biome/mood. Cached once, so
// scattering trees never pays per-instance generation cost.
export type Biome = "temperate" | "pine" | "dead" | "snow" | "golden";

const variantCache = new Map<string, TreeSkeleton[]>();

export function getTreeVariants(biome: Biome, count = 4, seedBase = 400, height = 3.6): TreeSkeleton[] {
  const key = `${biome}|${count}|${seedBase}|${height}`;
  const hit = variantCache.get(key);
  if (hit) return hit;
  const shape: Record<Biome, CrownShape> = {
    temperate: "sphere",
    pine: "cone",
    dead: "ellipsoid",
    snow: "cone",
    golden: "sphere",
  };
  const cfg: Record<Biome, Partial<SpaceColonisationParams>> = {
    temperate: { attractors: 38, pipeExponent: 2.2 },
    pine: { attractors: 32, pipeExponent: 2.3, lightTropism: 0.25, crownRadius: height * 0.36 },
    dead: { attractors: 24, pipeExponent: 2.35, roots: 3 },
    snow: { attractors: 30, pipeExponent: 2.25, lightTropism: 0.2 },
    golden: { attractors: 42, pipeExponent: 2.18 },
  };
  const list: TreeSkeleton[] = [];
  for (let i = 0; i < count; i++) {
    const seed = seedBase + i * 113 + biome.length * 17;
    const segs = spaceColonise({
      seed,
      height: height * (0.85 + (i % 3) * 0.09),
      shape: shape[biome],
      ...cfg[biome],
    });
    list.push({
      segs,
      tips: segs.filter((s) => s.tip).map((s) => s.b.clone()),
      height,
      seed,
      biome,
    });
  }
  variantCache.set(key, list);
  return list;
}

/** Matrix for one branch cylinder unit: from `a` to `b` with radius `r`. */
export function branchMatrix(a: THREE.Vector3, b: THREE.Vector3, r: number, out: THREE.Matrix4, up = new THREE.Vector3(0, 1, 0)): THREE.Matrix4 {
  const dir = b.clone().sub(a);
  const len = Math.max(0.001, dir.length());
  const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  out.compose(mid, q, new THREE.Vector3(r, len, r));
  return out;
}
