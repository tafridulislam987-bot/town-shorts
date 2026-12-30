import React, { useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "./utils";
import type { SceneId } from "./shots";

// ---------------------------------------------------------------------------
// Mood grade + sky/cloud/horizon atmosphere helpers. All fast, real-time
// substitutes for heavy volumetric passes: drifting cloud shells with painted
// rim light and concentric low-poly ridge rings for deep parallax distance.
// ---------------------------------------------------------------------------

export type Mood = {
  // Lift / gamma / gain colour grade (applied in HDR before ACES tone mapping).
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
  saturation: number;
  contrast: number;
  // Post look intensities.
  bloomThreshold: number;
  bloomIntensity: number;
  bloomRadius: number;
  grain: number;
  vignette: number;
  // Sky / cloud mood (only the outdoor sets show it).
  cloudColor: string;
  cloudOpacity: number;
  ridgeColor: string;
  ridgeFar: string;
};

const NIGHT: Pick<Mood, "lift" | "gamma" | "gain" | "saturation" | "contrast" | "bloomThreshold" | "bloomIntensity" | "bloomRadius" | "grain" | "vignette" | "cloudColor" | "cloudOpacity" | "ridgeColor" | "ridgeFar"> = {
  // cool indigo shadows + warm practical highlights
  lift: [-0.004, 0.004, 0.022],
  gamma: [1.02, 1.0, 0.96],
  gain: [1.04, 0.98, 0.94],
  saturation: 1.08,
  contrast: 1.06,
  bloomThreshold: 0.82,
  bloomIntensity: 0.42,
  bloomRadius: 0.68,
  grain: 0.055,
  vignette: 0.62,
  cloudColor: "#5A6A9E",
  cloudOpacity: 0.34,
  ridgeColor: "#16223E",
  ridgeFar: "#1E2C52",
};

const NIGHT_DEEP: typeof NIGHT = {
  ...NIGHT,
  lift: [-0.006, 0.006, 0.028],
  gain: [1.02, 0.97, 0.96],
  saturation: 1.1,
  bloomThreshold: 0.78,
  bloomIntensity: 0.5,
  vignette: 0.68,
};

const GOLDEN: typeof NIGHT = {
  // teal-leaning shadows + warm golden highlights for golden hour
  lift: [-0.008, 0.01, 0.02],
  gamma: [0.98, 1.0, 1.04],
  gain: [1.1, 1.0, 0.9],
  saturation: 1.08,
  contrast: 1.04,
  bloomThreshold: 0.9,
  bloomIntensity: 0.3,
  bloomRadius: 0.72,
  grain: 0.05,
  vignette: 0.5,
  cloudColor: "#FFD9B0",
  cloudOpacity: 0.55,
  ridgeColor: "#7A8A9E",
  ridgeFar: "#C6B8A8",
};

const DAY: typeof NIGHT = {
  // clean, balanced cool-warm daylight with natural (not neon) greens
  lift: [0.0, 0.004, 0.012],
  gamma: [1.0, 1.0, 1.0],
  gain: [1.02, 1.0, 0.97],
  saturation: 0.95,
  contrast: 1.03,
  bloomThreshold: 0.95,
  bloomIntensity: 0.22,
  bloomRadius: 0.7,
  grain: 0.04,
  vignette: 0.42,
  cloudColor: "#FFFFFF",
  cloudOpacity: 0.7,
  ridgeColor: "#6A8894",
  ridgeFar: "#A8BEC6",
};

export const MOODS: Record<SceneId, Mood> = {
  town_swoop: { ...NIGHT_DEEP, cloudColor: "#6E7FB8", cloudOpacity: 0.4 },
  hallway_intro: { ...NIGHT },
  kitchen_fridge: { ...NIGHT, bloomIntensity: 0.46 },
  porch_night: { ...NIGHT, cloudColor: "#4E5E96", cloudOpacity: 0.42 },
  hallway_resident: { ...NIGHT },
  vance_room: { ...NIGHT, gain: [1.05, 0.99, 0.94] },
  vance_yard_broom: { ...DAY },
  vance_window_snow: { ...NIGHT_DEEP, cloudColor: "#46578E", cloudOpacity: 0.36 },
  bedroom: { ...NIGHT, lift: [-0.006, 0.004, 0.024], saturation: 1.02 },
  mom_room: { ...NIGHT, lift: [-0.006, 0.004, 0.026], gain: [1.03, 0.98, 0.95] },
  doorknob: { ...NIGHT, bloomIntensity: 0.4 },
  hallway_wet: { ...NIGHT_DEEP, cloudColor: "#3E4E86" },
  hallway_morning: { ...GOLDEN },
  porch_morning: { ...GOLDEN, cloudOpacity: 0.62 },
};

// ---------------------------------------------------------------------------
// Cloud texture: soft painted puffs with a warm sun-side rim. One shared canvas.
// ---------------------------------------------------------------------------
let cloudTex: THREE.CanvasTexture | null = null;
const getCloudTexture = (): THREE.CanvasTexture => {
  if (cloudTex) return cloudTex;
  const W = 1024;
  const H = 256;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);
  const rng = mulberry32(8842);
  const puff = (x: number, y: number, r: number, warm: number, a: number) => {
    const g = ctx.createRadialGradient(x, y - r * 0.25, r * 0.08, x, y, r);
    // sun-side rim (warm) on top, cool shadow underneath
    g.addColorStop(0, `rgba(${255},${Math.round(235 - warm * 30)},${Math.round(210 - warm * 70)},${a})`);
    g.addColorStop(0.45, `rgba(${Math.round(250 - warm * 20)},${Math.round(240 - warm * 30)},${Math.round(235 - warm * 55)},${a * 0.72})`);
    g.addColorStop(0.8, `rgba(${Math.round(170 - warm * 15)},${Math.round(185 - warm * 15)},${Math.round(205)},${a * 0.28})`);
    g.addColorStop(1, "rgba(150,165,195,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  // Two horizontal cloud bands (wrapped so the tile repeats cleanly around the dome).
  for (let band = 0; band < 2; band++) {
    const by = band === 0 ? H * 0.38 : H * 0.62;
    for (let i = 0; i < 13; i++) {
      const cx = ((i + rng() * 0.7) / 13) * W;
      const cy = by + (rng() - 0.5) * H * 0.14;
      const r = 16 + rng() * 22;
      const warm = rng();
      for (let k = 0; k < 5; k++) {
        const ox = (rng() - 0.5) * r * 3.4;
        const oy = (rng() - 0.5) * r * 0.7;
        const rr = r * (0.55 + rng() * 0.6);
        for (const wrap of [-W, 0, W]) puff(cx + ox + wrap, cy + oy, rr, warm, 0.5 + rng() * 0.3);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cloudTex = tex;
  return tex;
};

/** Three drifting cloud shells (parallax layers) for outdoor sets. */
export const CloudSky: React.FC<{ mood: Mood; frame: number; opacity?: number; horizon?: number; scale?: number }> = ({ mood, frame, opacity = 1, horizon = -6, scale = 1 }) => {
  const tex = useMemo(() => getCloudTexture(), []);
  const layers = useMemo(
    () => [
      { r: 122, y: horizon + 4, rep: 2.0, op: 0.9, speed: 0.00022, rot: 0.0 },
      { r: 132, y: horizon + 2, rep: 1.4, op: 0.65, speed: 0.00014, rot: 1.9 },
      { r: 142, y: horizon + 1, rep: 1.05, op: 0.42, speed: 0.00009, rot: 3.6 },
    ],
    [horizon],
  );
  const t = frame / 30;
  return (
    <group scale={scale}>
      {layers.map((l, i) => {
        // Each layer is a quarter-dome shell: only the upper band above the horizon.
        const geo = new THREE.SphereGeometry(l.r, 40, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
        const m = tex.clone();
        m.needsUpdate = true;
        m.wrapS = THREE.RepeatWrapping;
        m.wrapT = THREE.ClampToEdgeWrapping;
        m.repeat.set(l.rep, 1);
        m.offset.set(l.speed * frame + i * 0.17, 0);
        return (
          <mesh key={i} position={[0, l.y, 0]} rotation={[0, l.rot + t * 0.004 * (i % 2 ? -1 : 1), 0]} renderOrder={-2}>
            <primitive object={geo} attach="geometry" />
            <meshBasicMaterial
              map={m}
              color={mood.cloudColor}
              transparent
              opacity={Math.min(0.85, mood.cloudOpacity * l.op * opacity)}
              depthWrite={false}
              fog={false}
              toneMapped={false}
              side={THREE.BackSide}
              blending={THREE.NormalBlending}
            />
          </mesh>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Concentric low-poly horizon rings: deep parallax distance for open sets
// without heavy terrain chunks.
// ---------------------------------------------------------------------------
export const HorizonRings: React.FC<{
  mood: Mood;
  y?: number;
  seed?: number;
  radii?: Array<[number, number, number, number, string]>;
}> = ({ mood, y = -0.5, seed = 5, radii }) => {
  const rings = useMemo(() => {
    const defs: Array<[number, number, number, number, string]> = radii ?? [
      [58, 82, 5, 12, mood.ridgeColor],
      [84, 116, 10, 20, mood.ridgeColor],
      [118, 165, 16, 30, mood.ridgeFar],
    ];
    return defs.map(([rIn, rOut, hBase, hAmp, color], ri) => {
      const seg = 72;
      const rng = mulberry32(seed * 31 + ri * 17 + 3);
      const p1 = rng() * Math.PI * 2;
      const p2 = rng() * Math.PI * 2;
      const p3 = rng() * Math.PI * 2;
      const k1 = 2 + Math.floor(rng() * 3);
      const k2 = 5 + Math.floor(rng() * 4);
      const k3 = 11 + Math.floor(rng() * 6);
      const hAt = (a: number) =>
        hBase + hAmp * (0.42 + 0.3 * Math.sin(a * k1 + p1) + 0.17 * Math.sin(a * k2 + p2) + 0.11 * Math.sin(a * k3 + p3));
      const pos: number[] = [];
      const col: number[] = [];
      const idx: number[] = [];
      const top = new THREE.Color(color);
      const base = top.clone().multiplyScalar(0.45);
      const rMid = (rIn + rOut) * 0.5;
      for (let i = 0; i <= seg; i++) {
        const a = (i / seg) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const h = hAt(a);
        // 3 vertices per column: bottom inner, crest, bottom outer
        pos.push(ca * rIn, y - 4, sa * rIn);
        pos.push(ca * (rMid + (rOut - rIn) * 0.14), y + h, sa * (rMid + (rOut - rIn) * 0.14));
        pos.push(ca * rOut, y - 4, sa * rOut);
        for (const c of [base, top, base]) col.push(c.r, c.g, c.b);
      }
      for (let i = 0; i < seg; i++) {
        const a = i * 3;
        const b = (i + 1) * 3;
        idx.push(a, a + 1, b + 1, a, b + 1, b);
        idx.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    });
  }, [mood, y, seed, radii]);
  return (
    <group>
      {rings.map((g, i) => (
        <mesh key={i} geometry={g} renderOrder={-1}>
          <meshBasicMaterial vertexColors fog />
        </mesh>
      ))}
    </group>
  );
};
