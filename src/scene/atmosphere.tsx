import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mulberry32 } from "./utils";
import { MOODS, getMood, type Mood } from "./lookConfig";
import { useQuality } from "./useQuality";

export { MOODS, getMood, type Mood };

// ---------------------------------------------------------------------------
// Mood grade + sky/cloud/horizon atmosphere helpers. All fast, real-time
// substitutes for heavy volumetric passes: drifting FBM cloud shells with
// painted sun-side rim light, an optional low-step raymarched cloud layer for
// the high preset, ground mist planes and concentric ridge rings for depth.
// ---------------------------------------------------------------------------

// Tileable value-noise FBM cloud layer texture. Painted once and shared.
let cloudTex: THREE.CanvasTexture | null = null;
let mistTex: THREE.CanvasTexture | null = null;

const makePeriodicNoise = (seed: number, grid: number) => {
  const rng = mulberry32(seed);
  const g = new Float32Array(grid * grid);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (u: number, v: number): number => {
    const x = (((u % 1) + 1) % 1) * grid;
    const y = (((v % 1) + 1) % 1) * grid;
    const x0 = Math.floor(x) % grid;
    const y0 = Math.floor(y) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = g[y0 * grid + x0];
    const b = g[y0 * grid + x1];
    const c = g[y1 * grid + x0];
    const d = g[y1 * grid + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
};

const getCloudTexture = (): THREE.CanvasTexture => {
  if (cloudTex) return cloudTex;
  const W = 512;
  const H = 128;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, W, H);
  const img = ctx.createImageData(W, H);
  const n1 = makePeriodicNoise(8842, 4);
  const n2 = makePeriodicNoise(8843, 8);
  const n3 = makePeriodicNoise(8844, 16);
  const n4 = makePeriodicNoise(8845, 32);
  const fbm = (u: number, v: number) => n1(u, 2 * v) * 0.44 + n2(u, 4 * v) * 0.28 + n3(u, 8 * v) * 0.18 + n4(u, 16 * v) * 0.1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const v = y / H;
      const band = 0.5 + 0.2 * Math.sin(v * Math.PI * 2);
      const n = fbm(u, v);
      const f = Math.max(0, Math.min(1, (n - (0.56 - band * 0.14)) / 0.24));
      const env = Math.sin(Math.min(1, Math.max(0, v)) * Math.PI) ** 0.55;
      const a = Math.min(1, Math.max(0, f * env));
      if (a <= 0.01) continue;
      // Sun-side silver lining: where density falls quickly toward the top.
      const above = fbm(u, v - 0.06);
      const rim = Math.min(1, Math.max(0, (n - above) * 5.5 + 0.2));
      const warm = 255;
      const gr = Math.round(226 + rim * 22);
      const gb = Math.round(204 + rim * 38);
      const under = [Math.round(150), Math.round(168), Math.round(198)];
      const top = [warm, gr, gb];
      const k = Math.min(1, 0.32 + rim * 0.85);
      const i = (y * W + x) * 4;
      img.data[i] = Math.round(under[0] + (top[0] - under[0]) * k);
      img.data[i + 1] = Math.round(under[1] + (top[1] - under[1]) * k);
      img.data[i + 2] = Math.round(under[2] + (top[2] - under[2]) * k);
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cloudTex = tex;
  return tex;
};

const getMistTexture = (): THREE.CanvasTexture => {
  if (mistTex) return mistTex;
  const N = 128;
  const c = document.createElement("canvas");
  c.width = N;
  c.height = N;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(N, N);
  const n1 = makePeriodicNoise(3311, 4);
  const n2 = makePeriodicNoise(3312, 8);
  const n3 = makePeriodicNoise(3313, 16);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const u = x / N;
      const v = y / N;
      const f = n1(u, v) * 0.5 + n2(u, v) * 0.32 + n3(u, v) * 0.18;
      const edge = Math.sin(u * Math.PI) * Math.sin(v * Math.PI);
      const a = Math.max(0, Math.min(1, (f - 0.38) * 1.7)) * Math.pow(edge, 0.6);
      const i = (y * N + x) * 4;
      img.data[i] = 255;
      img.data[i + 1] = 255;
      img.data[i + 2] = 255;
      img.data[i + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  mistTex = tex;
  return tex;
};

/** High-preset optional low-step raymarched cloud dome. */
const RayMarchedClouds: React.FC<{ mood: Mood; frame: number }> = ({ mood, frame }) => {
  const mat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      fog: false,
      uniforms: {
        uTime: { value: frame / 30 },
        uColor: { value: new THREE.Color(mood.cloudColor) },
        uRim: { value: new THREE.Color("#FFE6C4") },
        uOpacity: { value: Math.min(0.6, mood.cloudOpacity) },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uColor;
        uniform vec3 uRim;
        uniform float uOpacity;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p); vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0; float a = 0.5;
          for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
          return v;
        }
        void main() {
          float h = max(0.04, vDir.y);
          vec2 uv = vDir.xz / (h + 0.42) * 1.7 + vec2(uTime * 0.012, 0.0);
          float d = 0.0;
          float rim = 0.0;
          for (int i = 0; i < 8; i++) {
            float fi = float(i);
            vec2 q = uv + vec2(fi * 0.061, fi * 0.043);
            float n = fbm(q);
            d += smoothstep(0.46, 0.78, n);
            rim += smoothstep(0.58, 0.86, n) * (1.0 - fi / 8.0);
          }
          d /= 8.0;
          rim /= 8.0;
          float alpha = smoothstep(0.08, 0.62, d) * smoothstep(0.0, 0.26, vDir.y) * uOpacity;
          vec3 col = mix(uColor, uRim, clamp(rim * 2.2, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
  }, [mood.cloudColor, mood.cloudOpacity, frame]);
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh renderOrder={-3}>
      <sphereGeometry args={[148, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

/** Drifting cloud shells (parallax layers) for outdoor sets. */
export const CloudSky: React.FC<{ mood: Mood; frame: number; opacity?: number; horizon?: number; scale?: number }> = ({ mood, frame, opacity = 1, horizon = -6, scale = 1 }) => {
  const tex = useMemo(() => getCloudTexture(), []);
  const quality = useQuality();
  const layers = useMemo(
    () =>
      [
        { r: 122, y: horizon + 4, rep: 2.0, op: 0.9, speed: 0.00022, rot: 0.0 },
        { r: 132, y: horizon + 2, rep: 1.4, op: 0.65, speed: 0.00014, rot: 1.9 },
        { r: 142, y: horizon + 1, rep: 1.05, op: 0.42, speed: 0.00009, rot: 3.6 },
      ].slice(0, quality.cloudLayers),
    [horizon, quality.cloudLayers],
  );
  const t = frame / 30;
  return (
    <group scale={scale}>
      {quality.rayMarchedClouds && <RayMarchedClouds mood={mood} frame={frame} />}
      {layers.map((l, i) => {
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
// Height-based ground mist: a few huge low-alpha FBM planes near y = 0 so the
// foreground, midground and background separate without hiding the subject.
// ---------------------------------------------------------------------------
export const GroundMist: React.FC<{
  mood: Mood;
  y?: number;
  area?: number;
  opacity?: number;
  layers?: number;
  seed?: number;
}> = ({ mood, y = 0.05, area = 90, opacity = 1, layers = 2, seed = 7 }) => {
  const tex = useMemo(() => getMistTexture(), []);
  const quality = useQuality();
  const count = quality.level === "draft" ? Math.max(1, layers - 1) : layers;
  return (
    <group>
      {Array.from({ length: count }, (_, i) => {
        const m = tex.clone();
        m.needsUpdate = true;
        m.wrapS = THREE.RepeatWrapping;
        m.wrapT = THREE.RepeatWrapping;
        m.repeat.set(2 + i * 0.8, 2 + i * 0.8);
        m.offset.set((seed + i * 13) * 0.13, (seed + i * 7) * 0.09);
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, y + i * 0.28, 0]} renderOrder={1}>
            <planeGeometry args={[area * (1 + i * 0.3), area * (1 + i * 0.3)]} />
            <meshBasicMaterial
              map={m}
              color={mood.mistColor}
              transparent
              opacity={Math.min(0.3, mood.mistDensity * opacity * (1 - i * 0.28))}
              depthWrite={false}
              toneMapped={false}
              fog={false}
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
  const quality = useQuality();
  const rings = useMemo(() => {
    const defs: Array<[number, number, number, number, string]> = (radii ?? [
      [58, 82, 5, 12, mood.ridgeColor],
      [84, 116, 10, 20, mood.ridgeColor],
      [118, 165, 16, 30, mood.ridgeFar],
    ]).slice(0, quality.terrainRings);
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
  }, [mood, y, seed, radii, quality.terrainRings]);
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
