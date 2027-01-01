import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { makeRadialAlphaTexture } from "./roomTextures";
import { mulberry32 } from "./utils";
import { pbr } from "./pbr";
import { spaceColonise, type Biome, type BranchSegment } from "./spaceColonize";

export type V3 = [number, number, number];

export type Xf = {
  p: V3;
  r?: V3;
  s?: V3 | number;
  q?: THREE.Quaternion;
  c?: string;
};

// ---------------------------------------------------------------------------
// InstancedMesh helper (grass tufts, pickets, cobbles, panes, lamps, trees...)
// ---------------------------------------------------------------------------
export const Instanced: React.FC<{
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  items: Xf[];
  shadow?: boolean;
  /** Per-instance yaw/tilt/scale/colour variation (never clone-looking props). */
  vary?: { yaw?: boolean; tilt?: number; scale?: number; tint?: number; seed?: number };
  /** Optional batch of soft contact-shadow decals under every instance. */
  contact?: { size?: number; opacity?: number };
}> = ({ geo, mat, items, shadow = true, vary, contact }) => {
  const built = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
    const o = new THREE.Object3D();
    const color = new THREE.Color();
    const rng = mulberry32(vary?.seed ?? 9173);
    const hasColor = items.some((it) => it.c);
    const tilt = ((vary?.tilt ?? 0) * Math.PI) / 180;
    const scl = vary?.scale ?? 0;
    const tint = vary?.tint ?? 0;
    items.forEach((it, i) => {
      o.position.set(it.p[0], it.p[1], it.p[2]);
      if (it.q) o.quaternion.copy(it.q);
      else {
        const r = it.r ?? [0, 0, 0];
        o.rotation.set(r[0] + (rng() - 0.5) * 2 * tilt, r[1] + (vary?.yaw === false ? 0 : rng() * Math.PI * 2), r[2] + (rng() - 0.5) * 2 * tilt);
      }
      const s = it.s ?? 1;
      const k = 1 + (rng() - 0.5) * 2 * scl;
      if (typeof s === "number") o.scale.setScalar(s * k);
      else o.scale.set(s[0] * k, s[1] * (1 + (rng() - 0.5) * 2 * scl), s[2] * k);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (hasColor || tint > 0) {
        if (it.c) {
          color.set(it.c);
          if (tint > 0) {
            const hsl = { h: 0, s: 0, l: 0 };
            color.getHSL(hsl);
            color.setHSL((hsl.h + (rng() - 0.5) * tint * 0.4 + 1) % 1, Math.min(1, Math.max(0, hsl.s + (rng() - 0.5) * tint)), Math.min(1, Math.max(0, hsl.l * (1 + (rng() - 0.5) * tint * 1.3))));
          }
        } else {
          const v = 1 + (rng() - 0.5) * 2 * tint;
          color.setRGB(v, v, v);
        }
        m.setColorAt(i, color);
      }
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;

    let decals: THREE.InstancedMesh | null = null;
    if (contact && items.length) {
      const tex = makeRadialAlphaTexture("0,0,0", 0.9);
      const dm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: contact.opacity ?? 0.28, depthWrite: false, toneMapped: false });
      const dg = new THREE.PlaneGeometry(1, 1);
      dg.rotateX(-Math.PI / 2);
      decals = new THREE.InstancedMesh(dg, dm, items.length);
      decals.frustumCulled = false;
      decals.renderOrder = 1;
      const ck = contact.size ?? 1.7;
      // Use the geometry's real bounds so tall cylinders (poles) sit on the ground.
      if (!geo.boundingBox) geo.computeBoundingBox();
      const bb = geo.boundingBox!;
      const gx = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z, 0.05);
      const gy = Math.max(bb.max.y - bb.min.y, 0.05);
      items.forEach((it, i) => {
        const s = it.s ?? 1;
        const sy = typeof s === "number" ? s : s[1];
        const sx = typeof s === "number" ? s : Math.max(s[0], s[2]);
        const baseY = it.p[1] - gy * sy * 0.5 + 0.012;
        o.position.set(it.p[0], baseY, it.p[2]);
        o.rotation.set(0, 0, 0);
        const ds = Math.max(0.1, gx * sx * ck * 3.0);
        o.scale.set(ds, 1, ds);
        o.updateMatrix();
        decals!.setMatrixAt(i, o.matrix);
      });
      decals.instanceMatrix.needsUpdate = true;
    }
    return { mesh: m, decals };
  }, [geo, mat, items, shadow, vary, contact]);
  return (
    <>
      <primitive object={built.mesh} dispose={null} />
      {built.decals && <primitive object={built.decals} dispose={null} />}
    </>
  );
};

// ---------------------------------------------------------------------------
// Fake AO / contact shadows
// ---------------------------------------------------------------------------
export const ContactShadow: React.FC<{
  position: V3;
  size?: [number, number];
  opacity?: number;
  rotationY?: number;
  horizontal?: boolean;
  /** Height above ground; the decal fades smoothly as a prop lifts off. */
  height?: number;
  maxHeight?: number;
}> = ({ position, size = [1, 1], opacity = 0.5, rotationY = 0, horizontal = true, height = 0, maxHeight = 0.9 }) => {
  const tex = useMemo(() => makeRadialAlphaTexture("0,0,0", 0.85), []);
  const fade = Math.max(0, 1 - Math.min(1, height / Math.max(0.001, maxHeight)));
  const op = opacity * fade * fade;
  if (op <= 0.002) return null;
  return (
    <mesh
      position={position}
      rotation={horizontal ? [-Math.PI / 2, 0, rotationY] : [0, rotationY, 0]}
      scale={[size[0], size[1], 1]}
      renderOrder={1}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={op} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

// Additive radial glow card (streetlamp halo, moon haze, window bloom).
export const Glow: React.FC<{
  position: V3;
  size?: number | [number, number];
  rgb?: string;
  opacity?: number;
  rotation?: V3;
}> = ({ position, size = 1, rgb = "255,190,110", opacity = 0.6, rotation = [0, 0, 0] }) => {
  const tex = useMemo(() => makeRadialAlphaTexture(rgb, 1), [rgb]);
  const s: [number, number] = typeof size === "number" ? [size, size] : size;
  return (
    <mesh position={position} rotation={rotation} scale={[s[0], s[1], 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        map={tex}
        transparent
        opacity={opacity}
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
};

// Soft additive volumetric beam from an apex (`from`) out to `to`. The shader
// feathers the cone, adds view-angle Fresnel fade, and animates subtle noise
// breakup so shafts feel organic instead of hard triangles. Peak opacity is
// capped at 0.18 so foreground silhouettes and captions stay crisp.
const shaftVert = `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vUv = uv;
    vN = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const shaftFrag = `
  varying vec2 vUv;
  varying vec3 vN;
  varying vec3 vV;
  uniform vec3 uColor;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  void main() {
    float axial = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159);
    axial = pow(max(axial, 0.0), 1.25);
    float facing = smoothstep(0.03, 0.5, abs(dot(normalize(vN), normalize(vV))));
    vec2 q = vec2(vUv.x * 5.0 + uSeed, vUv.y * 2.2 - uTime * 0.07);
    float n = 0.62 + 0.38 * noise(q) * (0.65 + 0.35 * noise(q * 2.4 + 3.1));
    float alpha = uOpacity * axial * (0.45 + 0.55 * facing) * n;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export const LightShaft: React.FC<{
  from: V3;
  to: V3;
  radius: number;
  color?: string;
  opacity?: number;
}> = ({ from, to, radius, color = "#FFD9A0", opacity = 0.06 }) => {
  const frame = useCurrentFrame();
  const { mid, quat, len, seed } = useMemo(() => {
    const f = new THREE.Vector3(...from);
    const t = new THREE.Vector3(...to);
    const dir = f.clone().sub(t);
    const length = Math.max(0.01, dir.length());
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: f.clone().add(t).multiplyScalar(0.5), quat: q, len: length, seed: Math.abs(from[0] * 7 + from[2] * 3 + to[0] * 5) % 19 };
  }, [from, to]);
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: shaftVert,
        fragmentShader: shaftFrag,
        uniforms: {
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: Math.min(0.18, Math.max(0.01, opacity)) },
          uTime: { value: frame / 30 },
          uSeed: { value: seed },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
      }),
    [color, opacity, seed, frame],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return (
    <mesh position={mid} quaternion={quat}>
      <coneGeometry args={[radius, len, 20, 1, true]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// Footprints (toe at +Z in local space, flat silhouettes lying on the floor)
// ---------------------------------------------------------------------------
// True-size work-boot sole: 0.12 m wide x 0.31 m long, toe at +Z. One connected
// rubber sole with a slight medial arch pinch and raised tread ridges.
const bootSoleShape = (): THREE.Shape => {
  const s = new THREE.Shape();
  s.moveTo(-0.034, -0.155);
  s.quadraticCurveTo(0, -0.164, 0.034, -0.155);
  s.quadraticCurveTo(0.055, -0.150, 0.057, -0.118);
  s.quadraticCurveTo(0.052, -0.070, 0.046, -0.035);
  s.quadraticCurveTo(0.060, 0.000, 0.060, 0.045);
  s.quadraticCurveTo(0.060, 0.100, 0.048, 0.128);
  s.quadraticCurveTo(0.032, 0.156, 0.000, 0.158);
  s.quadraticCurveTo(-0.032, 0.156, -0.048, 0.128);
  s.quadraticCurveTo(-0.060, 0.100, -0.060, 0.045);
  s.quadraticCurveTo(-0.044, 0.005, -0.036, -0.030);
  s.quadraticCurveTo(-0.044, -0.075, -0.050, -0.112);
  s.quadraticCurveTo(-0.050, -0.150, -0.034, -0.155);
  s.closePath();
  return s;
};
let bootSoleGeo: THREE.ShapeGeometry | null = null;
const getBootSoleGeo = () => {
  if (bootSoleGeo) return bootSoleGeo;
  const g = new THREE.ShapeGeometry(bootSoleShape(), 28);
  g.rotateX(Math.PI / 2);
  bootSoleGeo = g;
  return bootSoleGeo;
};

// Glowing work-boot print. `side` mirrors the sole for left/right footfalls.
export const BootPrint: React.FC<{
  position: V3;
  rotationY?: number;
  scale?: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  glow?: boolean;
  opacity?: number;
  side?: "L" | "R";
}> = ({ position, rotationY = 0, scale = 1, color = "#231409", emissive = "#000000", emissiveIntensity = 0, glow = false, opacity = 1, side = "R" }) => {
  const halo = useMemo(() => makeRadialAlphaTexture("255,179,71", 0.9), []);
  const geo = useMemo(() => getBootSoleGeo(), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.82,
        metalness: 0,
        emissive,
        emissiveIntensity,
        transparent: opacity < 1,
        opacity,
        side: THREE.DoubleSide,
        depthWrite: opacity >= 1,
      }),
    [color, emissive, emissiveIntensity, opacity],
  );
  const mir = side === "L" ? -1 : 1;
  const ridges: Array<[number, number]> = [
    [-0.112, 0.092],
    [-0.080, 0.086],
    [0.030, 0.104],
    [0.060, 0.112],
    [0.090, 0.108],
    [0.122, 0.094],
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale * mir, scale, scale]}>
      {glow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
          <planeGeometry args={[0.36, 0.54]} />
          <meshBasicMaterial map={halo} transparent opacity={0.2} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      <mesh geometry={geo} material={mat} position={[0, 0.002, 0]} />
      {/* tread ridges: thin raised bars across heel and forefoot */}
      {ridges.map(([z, w]) => (
        <mesh key={z} material={mat} position={[0, 0.0045, z]}>
          <boxGeometry args={[w, 0.0025, 0.008]} />
        </mesh>
      ))}
    </group>
  );
};

// True-size wet bare foot: 0.085 m wide x 0.21 m long sole, drawn for a RIGHT
// foot (medial / big-toe side is -x), with five flat organic toes.
const bareFootShape = (): THREE.Shape => {
  const s = new THREE.Shape();
  s.moveTo(-0.024, -0.103);
  s.quadraticCurveTo(0, -0.110, 0.024, -0.103);
  s.quadraticCurveTo(0.040, -0.094, 0.040, -0.070);
  s.quadraticCurveTo(0.036, -0.040, 0.032, -0.015);
  s.quadraticCurveTo(0.043, 0.010, 0.042, 0.040);
  s.quadraticCurveTo(0.042, 0.068, 0.030, 0.080);
  s.quadraticCurveTo(0.010, 0.090, -0.010, 0.085);
  s.quadraticCurveTo(-0.034, 0.078, -0.042, 0.052);
  s.quadraticCurveTo(-0.036, 0.020, -0.024, -0.005);
  s.quadraticCurveTo(-0.028, -0.035, -0.033, -0.065);
  s.quadraticCurveTo(-0.038, -0.094, -0.024, -0.103);
  s.closePath();
  return s;
};
// Dragged wet heel smear: 0.14 m trail behind the heel (-Z), tapering to a tail.
const bareSmearShape = (): THREE.Shape => {
  const s = new THREE.Shape();
  s.moveTo(-0.030, -0.098);
  s.quadraticCurveTo(-0.036, -0.150, -0.020, -0.205);
  s.quadraticCurveTo(-0.010, -0.238, 0.004, -0.245);
  s.quadraticCurveTo(0.016, -0.215, 0.022, -0.170);
  s.quadraticCurveTo(0.030, -0.130, 0.030, -0.098);
  s.closePath();
  return s;
};
let bareFootGeoCache: THREE.ShapeGeometry | null = null;
let bareSmearGeoCache: THREE.ShapeGeometry | null = null;
let bareToeGeoCache: THREE.CircleGeometry | null = null;
const getBareFootGeo = () => {
  if (bareFootGeoCache) return bareFootGeoCache;
  const g = new THREE.ShapeGeometry(bareFootShape(), 24);
  g.rotateX(Math.PI / 2);
  bareFootGeoCache = g;
  return g;
};
const getBareSmearGeo = () => {
  if (bareSmearGeoCache) return bareSmearGeoCache;
  const g = new THREE.ShapeGeometry(bareSmearShape(), 16);
  g.rotateX(Math.PI / 2);
  bareSmearGeoCache = g;
  return g;
};
const getBareToeGeo = () => {
  if (bareToeGeoCache) return bareToeGeoCache;
  const g = new THREE.CircleGeometry(1, 14);
  g.rotateX(-Math.PI / 2);
  bareToeGeoCache = g;
  return g;
};

export const BareFoot: React.FC<{
  position: V3;
  rotationY?: number;
  scale?: number;
  opacity?: number;
  side?: "L" | "R";
  smear?: boolean;
}> = ({ position, rotationY = 0, scale = 1, opacity = 0.84, side = "R", smear = true }) => {
  const geo = useMemo(() => getBareFootGeo(), []);
  const smearGeo = useMemo(() => getBareSmearGeo(), []);
  const toeGeo = useMemo(() => getBareToeGeo(), []);
  const halo = useMemo(() => makeRadialAlphaTexture("168,216,255", 0.85), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#BFDCF2",
        roughness: 0.08,
        metalness: 0.0,
        transparent: true,
        opacity,
        emissive: "#A8D8FF",
        emissiveIntensity: 0.9,
        envMapIntensity: 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [opacity],
  );
  // Flat organic toes: [x, z, rx, rz], big toe largest on the medial (-x) side.
  const toes: Array<[number, number, number, number]> = [
    [-0.027, 0.086, 0.013, 0.022],
    [-0.008, 0.092, 0.010, 0.020],
    [0.008, 0.090, 0.009, 0.018],
    [0.022, 0.084, 0.008, 0.016],
    [0.033, 0.076, 0.007, 0.013],
  ];
  const mir = side === "L" ? -1 : 1;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale * mir, scale, scale]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, -0.02]}>
        <planeGeometry args={[0.24, 0.44]} />
        <meshBasicMaterial map={halo} transparent opacity={0.2 * opacity} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      {smear && <mesh geometry={smearGeo} material={mat} position={[0, 0.0025, 0]} />}
      <mesh geometry={geo} material={mat} position={[0, 0.003, 0]} />
      {toes.map(([x, z, rx, rz], i) => (
        <mesh key={i} geometry={toeGeo} material={mat} position={[x, 0.003, z]} scale={[rx, 1, rz]} />
      ))}
      {/* soft wet sheen on the ball (kept faint so no hot specular blob) */}
      <mesh position={[-0.004, 0.005, 0.035]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.020, 14]} />
        <meshBasicMaterial color="#CFE6F5" transparent opacity={0.12 * opacity} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Deterministic space-colonisation branching trees (seeded, 3-5 variants).
// Attractor points fill a crown volume; the trunk and branches grow toward the
// nearest attractors, then the attractor is consumed. No hand-placed branches.
// ---------------------------------------------------------------------------
type Seg = BranchSegment;

// Reusable space-colonisation skeleton. `depth` scales the attractor count;
// deeper crowns get a cone / ellipsoid silhouette for species variety.
export function growTree(seed: number, height = 3, depth = 4): Seg[] {
  return spaceColonise({
    seed,
    height,
    shape: depth >= 5 ? "cone" : depth <= 3 ? "ellipsoid" : "sphere",
    attractors: 30 + depth * 5,
    killDistance: height * 0.12,
    influenceRadius: height * 0.4,
    stepLength: height * 0.085,
    pipeExponent: 2.2 + (depth % 3) * 0.05,
    baseRadius: height * 0.052,
    maxNodes: 150,
    roots: 2 + Math.floor(depth / 2),
  });
}

export const BranchTree: React.FC<{
  position: V3;
  height?: number;
  seed?: number;
  color?: string;
  depth?: number;
  snow?: boolean;
  shadow?: boolean;
  biome?: Biome;
  foliage?: boolean;
  foliageColor?: string;
}> = ({ position, height = 3.2, seed = 7, color = "#4A3322", depth = 4, snow = false, shadow = true, biome, foliage = false, foliageColor = "#4E7C44" }) => {
  const geo = useMemo(() => new THREE.CylinderGeometry(0.72, 1, 1, 6), []);
  const mat = useMemo(() => pbr("bark", color, { roughness: 0.92, metalness: 0, bump: 0.06, repeat: [1, 2], seed: seed + 3 }), [color, seed]);
  const snowGeo = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const snowMat = useMemo(() => pbr("snow", "#E6F0FF", { roughness: 0.82, metalness: 0, bump: 0.03, repeat: [1, 1] }), []);
  const leafGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const leafMat = useMemo(() => pbr("foliage", foliageColor, { roughness: 0.95, metalness: 0, bump: 0.05, repeat: [1, 1], seed: seed + 11, side: THREE.DoubleSide }), [foliageColor, seed]);
  const { segs, items, tips, leaves } = useMemo(() => {
    const shape = biome === "pine" || biome === "snow" ? "cone" : biome === "dead" ? "ellipsoid" : "sphere";
    const s = biome
      ? spaceColonise({ seed, height, shape, attractors: 30 + depth * 5, pipeExponent: 2.25, baseRadius: height * 0.05, maxNodes: 150 })
      : growTree(seed, height, depth);
    const up = new THREE.Vector3(0, 1, 0);
    const list: Xf[] = s.map((sg) => {
      const dir = sg.b.clone().sub(sg.a);
      const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      const mid = sg.a.clone().add(sg.b).multiplyScalar(0.5);
      return { p: [mid.x, mid.y, mid.z], q, s: [sg.r, len, sg.r] };
    });
    const tipSegs = s.filter((sg) => sg.tip);
    const tipList: Xf[] = tipSegs.map((sg) => ({
      p: [sg.b.x, sg.b.y + 0.05, sg.b.z],
      s: [sg.r * 2.2, sg.r * 1.2, sg.r * 2.2],
    }));
    // Leaf cards strictly at terminal branch tips, varied yaw/tilt/scale.
    const rng = mulberry32(seed * 17 + 5);
    const leafList: Xf[] = tipSegs.map((sg) => {
      const sz = height * (0.09 + rng() * 0.06);
      return {
        p: [sg.b.x, sg.b.y + 0.05, sg.b.z],
        r: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
        s: [sz * 1.5, sz, 1],
        c: rng() > 0.5 ? foliageColor : undefined,
      };
    });
    return { segs: s, items: list, tips: tipList, leaves: leafList };
  }, [height, seed, depth, biome, foliageColor]);
  if (!segs.length) return null;
  return (
    <group position={position}>
      <Instanced geo={geo} mat={mat} items={items} shadow={shadow} />
      {snow && <Instanced geo={snowGeo} mat={snowMat} items={tips} shadow={false} />}
      {foliage && <Instanced geo={leafGeo} mat={leafMat} items={leaves} shadow={false} vary={{ tilt: 12, scale: 0.18, tint: 0.16, seed: seed + 41 }} />}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Drifting particles (snow, dust, petals, leaves). CPU-cheap InstancedMesh of
// tiny soft circular radial-gradient sprites (never squares).
// ---------------------------------------------------------------------------
let moteTex: THREE.CanvasTexture | null = null;
const getMoteTexture = (): THREE.CanvasTexture => {
  if (moteTex) return moteTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 31);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.4, "rgba(255,255,255,0.62)");
  g.addColorStop(0.75, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  moteTex = tex;
  return tex;
};

export const Drift: React.FC<{
  frame: number;
  center: V3;
  area: V3;
  yRange: [number, number];
  count: number;
  seed?: number;
  fall?: number;
  sway?: number;
  size?: number;
  color?: string;
  opacity?: number;
  additive?: boolean;
  shape?: "plane" | "sphere" | "streak" | "leaf" | "pollen" | "smoke";
}> = ({ frame, center, area, yRange, count, seed = 3, fall = 1, sway = 0.3, size = 0.05, color = "#FFFFFF", opacity = 0.8, additive = true, shape = "plane" }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const mat = useMemo(() => {
    const tex = getMoteTexture();
    const op = Math.min(0.35, Math.max(0.15, opacity));
    return new THREE.MeshBasicMaterial({
      map: tex,
      color,
      transparent: true,
      opacity: op,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
  }, [color, opacity, additive]);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.frustumCulled = false;
    return m;
  }, [geo, mat, count]);
  useEffect(() => {
    const rng = mulberry32(seed);
    const o = new THREE.Object3D();
    const t = frame / 30;
    // Sprites stay tiny (0.02-0.05 units) so they read as motes, flakes and dust.
    const base = Math.min(0.05, Math.max(0.02, size));
    const sphereK = shape === "sphere" ? 1.0 : 0.92;
    for (let i = 0; i < count; i++) {
      const bx = (rng() - 0.5) * area[0];
      const bz = (rng() - 0.5) * area[2];
      const phase = rng();
      const sp = 0.55 + rng() * 0.9;
      const ph = rng() * Math.PI * 2;
      const depth = 0.65 + rng() * 0.7; // near / far perspective variation
      const span = yRange[1] - yRange[0];
      const yy = yRange[0] + ((((phase + (t * fall * sp) / Math.max(0.5, span)) % 1) + 1) % 1) * span;
      const xx = center[0] + bx + Math.sin(t * 1.5 + ph) * sway * sp;
      const zz = center[2] + bz + Math.cos(t * 1.1 + ph * 1.3) * sway * 0.6;
      o.position.set(xx, yy, zz);
      if (shape === "streak") {
        // fast rain / snow streak: thin vertical sliver, tilted by the wind
        o.rotation.set(0, ph, 0.28 + ph * 0.18);
        const s = base * 1.8 * depth;
        o.scale.set(s, s * 6.5, 1);
      } else if (shape === "smoke") {
        // slow rising vent / chimney wisp, soft and wide
        o.rotation.set(0, ph, ph * 0.4);
        const s = base * 2.6 * depth * (0.75 + 0.5 * Math.sin(ph + t * 0.6));
        o.scale.set(s, s * 1.5, 1);
      } else if (shape === "leaf") {
        // tumbling leaf: fluttering quad with per-instance tilt
        o.rotation.set(ph * 2.1 + t * 0.7, ph * 3.3 + t * 0.9 * (i % 2 ? 1 : -1), ph + t * 1.3 * (i % 2 ? 1 : -1));
        const s = base * 0.85 * depth;
        o.scale.set(s * 1.6, s, 1);
      } else {
        o.rotation.set(0, 0, ph + t * 0.25 * (i % 2 ? 1 : -1));
        o.scale.setScalar(base * sphereK * depth);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, mesh, center, area, yRange, count, seed, fall, sway, size, shape]);
  return <primitive object={mesh} dispose={null} />;
};

// ---------------------------------------------------------------------------
// Layered evergreen pine silhouette (tiered cones) with optional snow caps.
// ---------------------------------------------------------------------------
export const Pine: React.FC<{
  position: V3;
  height?: number;
  radius?: number;
  color?: string;
  snow?: boolean;
  shadow?: boolean;
}> = ({ position, height = 4.2, radius = 1.0, color = "#1E3A34", snow = false, shadow = true }) => {
  const mat = useMemo(() => pbr("foliage", color, { roughness: 0.95, metalness: 0, bump: 0.05, repeat: [2, 3], seed: 11 }), [color]);
  const snowMat = useMemo(() => pbr("snow", "#E4EEFC", { roughness: 0.88, metalness: 0, bump: 0.03 }), []);
  const trunkMat = useMemo(() => pbr("bark", "#3A2A20", { roughness: 0.92, metalness: 0, bump: 0.06, repeat: [1, 2], seed: 5 }), []);
  const tiers = [0, 1, 2, 3];
  const parts = tiers.map((i) => {
    const k = i / (tiers.length - 1);
    const r = radius * (1 - k * 0.58);
    const h = height * 0.42;
    const y = height * (0.16 + k * 0.56) + h / 2;
    return { r, h, y };
  });
  return (
    <group position={position}>
      <mesh position={[0, height * 0.12, 0]} material={trunkMat} castShadow={shadow}>
        <cylinderGeometry args={[radius * 0.09, radius * 0.13, height * 0.24, 7]} />
      </mesh>
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          <mesh position={[0, p.y, 0]} material={mat} castShadow={shadow} receiveShadow>
            <coneGeometry args={[p.r, p.h, 9]} />
          </mesh>
          {snow && (
            <mesh position={[0, p.y + p.h * 0.28, 0]} material={snowMat}>
              <coneGeometry args={[p.r * 0.82, p.h * 0.42, 9]} />
            </mesh>
          )}
        </React.Fragment>
      ))}
    </group>
  );
};

// Crisp procedural grass clump: a fan of thin tapered blades (one merged geometry).
export const makeGrassClumpGeometry = (blades = 9, height = 0.32, spread = 0.2): THREE.BufferGeometry => {
  const rng = mulberry32(7717);
  const pos: number[] = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * Math.PI * 2 + rng() * 0.5;
    const lean = spread * (0.35 + rng() * 0.85);
    const h = height * (0.65 + rng() * 0.45);
    const bw = 0.018 + rng() * 0.01;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const px = -dz;
    const pz = dx;
    const bx = dx * 0.02;
    const bz = dz * 0.02;
    const tx = dx * lean;
    const tz = dz * lean;
    const bl = [bx + px * bw, 0, bz + pz * bw];
    const br = [bx - px * bw, 0, bz - pz * bw];
    const tl = [tx - px * bw * 0.15, h, tz - pz * bw * 0.15];
    const tr = [tx + px * bw * 0.15, h, tz + pz * bw * 0.15];
    pos.push(...bl, ...br, ...tr, ...bl, ...tr, ...tl);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

// Warm window pane (emissive with soft halo) shared by town/porch props.
export const WindowPane: React.FC<{
  position: V3;
  width?: number;
  height?: number;
  rotationY?: number;
  lit?: boolean;
  warm?: string;
  dark?: string;
}> = ({ position, width = 0.7, height = 1.0, rotationY = 0, lit = true, warm = "#FFC776", dark = "#0E1526" }) => {
  const trimMat = pbr("paint", "#EADFC6", { roughness: 0.7, metalness: 0.02, bump: 0.025, repeat: [1, 1], seed: 4 });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color={lit ? warm : dark}
          emissive={lit ? warm : "#000000"}
          emissiveIntensity={lit ? 1.0 : 0}
          roughness={0.4}
          toneMapped={false}
        />
      </mesh>
      {/* painted wood trim, thin mullions */}
      <mesh position={[0, height / 2 + 0.035, 0.01]} material={trimMat}>
        <boxGeometry args={[width + 0.14, 0.07, 0.05]} />
      </mesh>
      <mesh position={[0, -height / 2 - 0.035, 0.01]} material={trimMat}>
        <boxGeometry args={[width + 0.14, 0.07, 0.05]} />
      </mesh>
      <mesh position={[-width / 2 - 0.035, 0, 0.01]} material={trimMat}>
        <boxGeometry args={[0.07, height, 0.05]} />
      </mesh>
      <mesh position={[width / 2 + 0.035, 0, 0.01]} material={trimMat}>
        <boxGeometry args={[0.07, height, 0.05]} />
      </mesh>
      <mesh position={[0, 0, 0.02]} material={trimMat}>
        <boxGeometry args={[0.025, height, 0.03]} />
      </mesh>
      <mesh position={[0, 0, 0.02]} material={trimMat}>
        <boxGeometry args={[width, 0.025, 0.03]} />
      </mesh>
      {lit && <Glow position={[0, 0, 0.06]} size={[width * 2.6, height * 2.2]} rgb="255,180,95" opacity={0.22} />}
    </group>
  );
};
