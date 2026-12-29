import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { makeRadialAlphaTexture } from "./roomTextures";
import { mulberry32 } from "./utils";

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
}> = ({ geo, mat, items, shadow = true }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
    const o = new THREE.Object3D();
    const color = new THREE.Color();
    const hasColor = items.some((it) => it.c);
    items.forEach((it, i) => {
      o.position.set(it.p[0], it.p[1], it.p[2]);
      if (it.q) o.quaternion.copy(it.q);
      else {
        const r = it.r ?? [0, 0, 0];
        o.rotation.set(r[0], r[1], r[2]);
      }
      const s = it.s ?? 1;
      if (typeof s === "number") o.scale.setScalar(s);
      else o.scale.set(s[0], s[1], s[2]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (hasColor) {
        color.set(it.c ?? "#ffffff");
        m.setColorAt(i, color);
      }
    });
    m.count = items.length;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = shadow;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [geo, mat, items, shadow]);
  return <primitive object={mesh} dispose={null} />;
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
}> = ({ position, size = [1, 1], opacity = 0.5, rotationY = 0, horizontal = true }) => {
  const tex = useMemo(() => makeRadialAlphaTexture("0,0,0", 0.85), []);
  return (
    <mesh
      position={position}
      rotation={horizontal ? [-Math.PI / 2, 0, rotationY] : [0, rotationY, 0]}
      scale={[size[0], size[1], 1]}
    >
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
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

// Feathered vertical gradient for light shafts: bright at the apex, fading softly
// to zero at the bottom so beams never read as hard-edged cones.
let beamTex: THREE.CanvasTexture | null = null;
const getBeamTexture = (): THREE.CanvasTexture => {
  if (beamTex) return beamTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.clearRect(0, 0, 64, 256);
  // canvas top = cone apex (v = 1), canvas bottom = cone mouth (v = 0)
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, "rgba(255,255,255,0.0)");
  g.addColorStop(0.07, "rgba(255,255,255,0.62)");
  g.addColorStop(0.32, "rgba(255,255,255,0.3)");
  g.addColorStop(0.7, "rgba(255,255,255,0.09)");
  g.addColorStop(1.0, "rgba(255,255,255,0.0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  beamTex = tex;
  return tex;
};

// Soft additive volumetric beam from an apex (`from`) out to `to`. The cone uses a
// feathered gradient map and stays very faint (keep opacity within 0.03-0.07).
export const LightShaft: React.FC<{
  from: V3;
  to: V3;
  radius: number;
  color?: string;
  opacity?: number;
}> = ({ from, to, radius, color = "#FFD9A0", opacity = 0.05 }) => {
  const tex = useMemo(() => getBeamTexture(), []);
  const { mid, quat, len } = useMemo(() => {
    const f = new THREE.Vector3(...from);
    const t = new THREE.Vector3(...to);
    const dir = f.clone().sub(t); // cone apex (+Y) sits at `from`
    const length = Math.max(0.01, dir.length());
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: f.clone().add(t).multiplyScalar(0.5), quat: q, len: length };
  }, [from, to]);
  return (
    <mesh position={mid} quaternion={quat}>
      <coneGeometry args={[radius, len, 20, 1, true]} />
      <meshBasicMaterial
        map={tex}
        color={color}
        transparent
        opacity={Math.min(0.07, opacity)}
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// Footprints (toe at +Z in local space, flat silhouettes lying on the floor)
// ---------------------------------------------------------------------------
const bootHeelShape = (): THREE.Shape => {
  // squared-rounded heel block, z -0.36 .. -0.145
  const s = new THREE.Shape();
  s.moveTo(-0.085, -0.335);
  s.quadraticCurveTo(0, -0.362, 0.085, -0.335);
  s.quadraticCurveTo(0.108, -0.32, 0.108, -0.25);
  s.lineTo(0.104, -0.168);
  s.quadraticCurveTo(0.09, -0.142, 0.056, -0.142);
  s.lineTo(-0.056, -0.142);
  s.quadraticCurveTo(-0.09, -0.142, -0.104, -0.168);
  s.lineTo(-0.108, -0.25);
  s.quadraticCurveTo(-0.108, -0.32, -0.085, -0.335);
  return s;
};
const bootForeShape = (): THREE.Shape => {
  // separated forefoot: narrow waist at the arch gap, wider rounded toe sole
  const s = new THREE.Shape();
  s.moveTo(-0.07, -0.025);
  s.quadraticCurveTo(-0.05, 0.05, -0.105, 0.12);
  s.quadraticCurveTo(-0.16, 0.22, -0.115, 0.31);
  s.quadraticCurveTo(0.0, 0.368, 0.115, 0.31);
  s.quadraticCurveTo(0.157, 0.22, 0.115, 0.12);
  s.quadraticCurveTo(0.07, 0.03, 0.08, -0.025);
  s.quadraticCurveTo(0.01, -0.052, -0.07, -0.025);
  return s;
};
let bootGeoCache: { heel: THREE.ShapeGeometry; fore: THREE.ShapeGeometry } | null = null;
const getBootGeos = () => {
  if (bootGeoCache) return bootGeoCache;
  const heel = new THREE.ShapeGeometry(bootHeelShape(), 16);
  heel.rotateX(Math.PI / 2);
  const fore = new THREE.ShapeGeometry(bootForeShape(), 20);
  fore.rotateX(Math.PI / 2);
  bootGeoCache = { heel, fore };
  return bootGeoCache;
};

// Work-boot print: separate heel block + empty arch gap + wider forefoot with
// faint tread lines. `side` mirrors the print for left/right footfalls.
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
  const halo = useMemo(() => makeRadialAlphaTexture("255,170,80", 0.9), []);
  const geos = useMemo(() => getBootGeos(), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.9,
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
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale * mir, scale, scale]}>
      {glow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.0]}>
          <planeGeometry args={[0.8, 1.15]} />
          <meshBasicMaterial map={halo} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      {/* heel block and forefoot silhouette (flat, 2 mm above the surface) */}
      <mesh geometry={geos.heel} material={mat} position={[0, 0.002, 0]} />
      <mesh geometry={geos.fore} material={mat} position={[0, 0.002, 0]} />
      {/* faint tread lines on the heel and forefoot */}
      {[-0.3, -0.22].map((z) => (
        <mesh key={z} material={mat} position={[0, 0.004, z]}>
          <boxGeometry args={[0.17, 0.003, 0.024]} />
        </mesh>
      ))}
      {[0.04, 0.13, 0.22].map((z, i) => (
        <mesh key={z} material={mat} position={[0, 0.004, z]}>
          <boxGeometry args={[0.17 + i * 0.035, 0.003, 0.024]} />
        </mesh>
      ))}
    </group>
  );
};

// One cohesive curved wet bare foot: narrow rounded heel -> pinched inner arch ->
// wider ball of the foot, with 5 graduated oval toes curving across the front
// (big toe largest on the inner side).
const bareFootShape = (): THREE.Shape => {
  // drawn for a RIGHT foot: medial / big-toe side is -x, lateral side is +x
  const s = new THREE.Shape();
  s.moveTo(-0.085, -0.22); // heel, medial
  s.quadraticCurveTo(-0.1, -0.29, -0.02, -0.3); // heel back, inner
  s.quadraticCurveTo(0.055, -0.29, 0.062, -0.21); // heel back, outer
  s.quadraticCurveTo(0.075, -0.1, 0.085, -0.02); // lateral midfoot
  s.quadraticCurveTo(0.13, 0.06, 0.09, 0.13); // outer ball
  s.quadraticCurveTo(0.0, 0.18, -0.085, 0.12); // front of the ball
  s.quadraticCurveTo(-0.075, 0.04, -0.04, -0.04); // medial ball -> pinched arch
  s.quadraticCurveTo(-0.03, -0.12, -0.065, -0.18); // arch back to the heel
  s.closePath();
  return s;
};
let bareFootGeoCache: THREE.ShapeGeometry | null = null;
const getBareFootGeo = () => {
  if (bareFootGeoCache) return bareFootGeoCache;
  const g = new THREE.ShapeGeometry(bareFootShape(), 24);
  g.rotateX(Math.PI / 2);
  bareFootGeoCache = g;
  return g;
};

export const BareFoot: React.FC<{
  position: V3;
  rotationY?: number;
  scale?: number;
  opacity?: number;
  side?: "L" | "R";
}> = ({ position, rotationY = 0, scale = 1, opacity = 0.82, side = "R" }) => {
  const geo = useMemo(() => getBareFootGeo(), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#CFE4F4",
        roughness: 0.24,
        metalness: 0.03,
        transparent: opacity < 1,
        opacity,
        emissive: "#16364A",
        emissiveIntensity: 0.3,
        envMapIntensity: 0.7,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    [opacity],
  );
  // RIGHT-foot layout: [x, z, radius]; big toe (largest) on the medial (-x) side.
  // Toes sit just off the ball of the foot so the gap reads as a toe line, not loose dots.
  const toes: Array<[number, number, number]> = [
    [-0.104, 0.152, 0.034],
    [-0.064, 0.176, 0.028],
    [-0.025, 0.19, 0.023],
    [0.013, 0.186, 0.02],
    [0.047, 0.168, 0.016],
  ];
  const mir = side === "L" ? -1 : 1;
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale * mir, scale, scale]}>
      <mesh geometry={geo} material={mat} position={[0, 0.003, 0]} />
      {toes.map(([x, z, r], i) => (
        <mesh key={i} material={mat} position={[x, 0.004, z]} scale={[r, 0.008, r * 1.3]}>
          <sphereGeometry args={[1, 14, 8]} />
        </mesh>
      ))}
      {/* soft wet sheen (kept faint so no hot specular blob) */}
      <mesh position={[-0.02, 0.016, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.055, 16]} />
        <meshBasicMaterial color="#CFE6F5" transparent opacity={0.14} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Deterministic space-colonization-lite branching trees
// ---------------------------------------------------------------------------
type Seg = { a: THREE.Vector3; b: THREE.Vector3; r: number; tip: boolean };

export function growTree(seed: number, height = 3, depth = 4): Seg[] {
  const rng = mulberry32(seed);
  const segs: Seg[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const grow = (from: THREE.Vector3, dir: THREE.Vector3, len: number, radius: number, d: number) => {
    const to = from.clone().add(dir.clone().multiplyScalar(len));
    segs.push({ a: from, b: to, r: radius, tip: d <= 0 });
    if (d <= 0 || radius < 0.03) return;
    const kids = d >= 3 ? 2 : rng() > 0.4 ? 3 : 2;
    for (let i = 0; i < kids; i++) {
      const ang = (i - (kids - 1) / 2) * (0.62 + rng() * 0.3) + (rng() - 0.5) * 0.3;
      const tilt = 0.32 + rng() * 0.4;
      const d2 = dir.clone().applyAxisAngle(up, ang);
      const side = new THREE.Vector3(-d2.z, 0, d2.x).normalize();
      d2.applyAxisAngle(side, tilt);
      d2.y = Math.max(0.25, d2.y);
      d2.normalize();
      grow(to, d2, len * (0.6 + rng() * 0.2), radius * (0.58 + rng() * 0.12), d - 1);
    }
  };
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3((rng() - 0.5) * 0.2, 1, (rng() - 0.5) * 0.2).normalize(), height * 0.42, height * 0.047, depth);
  return segs;
}

export const BranchTree: React.FC<{
  position: V3;
  height?: number;
  seed?: number;
  color?: string;
  depth?: number;
  snow?: boolean;
  shadow?: boolean;
}> = ({ position, height = 3.2, seed = 7, color = "#4A3322", depth = 4, snow = false, shadow = true }) => {
  const geo = useMemo(() => new THREE.CylinderGeometry(0.72, 1, 1, 6), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), [color]);
  const snowGeo = useMemo(() => new THREE.SphereGeometry(1, 7, 5), []);
  const snowMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#E6F0FF", roughness: 0.85 }), []);
  const { segs, items, tips } = useMemo(() => {
    const s = growTree(seed, height, depth);
    const up = new THREE.Vector3(0, 1, 0);
    const list: Xf[] = s.map((sg) => {
      const dir = sg.b.clone().sub(sg.a);
      const len = dir.length();
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
      const mid = sg.a.clone().add(sg.b).multiplyScalar(0.5);
      return { p: [mid.x, mid.y, mid.z], q, s: [sg.r, len, sg.r] };
    });
    const tipList: Xf[] = s.filter((sg) => sg.tip).map((sg) => ({
      p: [sg.b.x, sg.b.y + 0.05, sg.b.z],
      s: [sg.r * 2.2, sg.r * 1.2, sg.r * 2.2],
    }));
    return { segs: s, items: list, tips: tipList };
  }, [height, seed, depth]);
  if (!segs.length) return null;
  return (
    <group position={position}>
      <Instanced geo={geo} mat={mat} items={items} shadow={shadow} />
      {snow && <Instanced geo={snowGeo} mat={snowMat} items={tips} shadow={false} />}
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
  shape?: "plane" | "sphere";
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
      o.rotation.set(0, 0, ph + t * 0.25 * (i % 2 ? 1 : -1));
      o.scale.setScalar(base * sphereK * depth);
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
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.95 }), [color]);
  const snowMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#E4EEFC", roughness: 0.9 }), []);
  const trunkMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3A2A20", roughness: 0.9 }), []);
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
}> = ({ position, width = 0.7, height = 1.0, rotationY = 0, lit = true, warm = "#FFC776", dark = "#0E1526" }) => (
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
    {/* cream trim, thin mullions */}
    <mesh position={[0, height / 2 + 0.035, 0.01]}>
      <boxGeometry args={[width + 0.14, 0.07, 0.05]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    <mesh position={[0, -height / 2 - 0.035, 0.01]}>
      <boxGeometry args={[width + 0.14, 0.07, 0.05]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    <mesh position={[-width / 2 - 0.035, 0, 0.01]}>
      <boxGeometry args={[0.07, height, 0.05]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    <mesh position={[width / 2 + 0.035, 0, 0.01]}>
      <boxGeometry args={[0.07, height, 0.05]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0, 0.02]}>
      <boxGeometry args={[0.025, height, 0.03]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0, 0.02]}>
      <boxGeometry args={[width, 0.025, 0.03]} />
      <meshStandardMaterial color="#EADFC6" roughness={0.7} />
    </mesh>
    {lit && <Glow position={[0, 0, 0.06]} size={[width * 2.6, height * 2.2]} rgb="255,180,95" opacity={0.22} />}
  </group>
);
