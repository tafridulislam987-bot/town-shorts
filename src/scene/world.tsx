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

// Soft additive volumetric beam from an apex (`from`) out to `to`.
export const LightShaft: React.FC<{
  from: V3;
  to: V3;
  radius: number;
  color?: string;
  opacity?: number;
}> = ({ from, to, radius, color = "#FFD9A0", opacity = 0.14 }) => {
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
      <coneGeometry args={[radius, len, 18, 1, true]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
};

// ---------------------------------------------------------------------------
// Footprints (toe at +Z in local space)
// ---------------------------------------------------------------------------
export const BootPrint: React.FC<{
  position: V3;
  rotationY?: number;
  scale?: number;
  color?: string;
  emissive?: string;
  emissiveIntensity?: number;
  glow?: boolean;
  opacity?: number;
}> = ({ position, rotationY = 0, scale = 1, color = "#231409", emissive = "#000000", emissiveIntensity = 0, glow = false, opacity = 1 }) => {
  const halo = useMemo(() => makeRadialAlphaTexture("255,170,80", 0.9), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.92,
        metalness: 0,
        emissive,
        emissiveIntensity,
        transparent: opacity < 1,
        opacity,
      }),
    [color, emissive, emissiveIntensity, opacity],
  );
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {glow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0.02]}>
          <planeGeometry args={[0.95, 1.25]} />
          <meshBasicMaterial map={halo} transparent opacity={0.75} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      )}
      {/* heel, waist, ball, toe cap, tread bars */}
      <mesh material={mat} position={[0, 0.006, -0.26]} scale={[0.115, 0.02, 0.1]}>
        <sphereGeometry args={[1, 14, 8]} />
      </mesh>
      <mesh material={mat} position={[0, 0.006, -0.07]} scale={[0.085, 0.018, 0.13]}>
        <sphereGeometry args={[1, 14, 8]} />
      </mesh>
      <mesh material={mat} position={[-0.015, 0.007, 0.1]} scale={[0.14, 0.022, 0.13]}>
        <sphereGeometry args={[1, 14, 8]} />
      </mesh>
      <mesh material={mat} position={[0, 0.008, 0.24]} scale={[0.125, 0.024, 0.1]}>
        <sphereGeometry args={[1, 14, 8]} />
      </mesh>
      {[-0.3, -0.2, 0.04, 0.16].map((z) => (
        <mesh key={z} material={mat} position={[0, 0.012, z]}>
          <boxGeometry args={[0.19, 0.012, 0.035]} />
        </mesh>
      ))}
    </group>
  );
};

// Sculpted glossy pale wet bare footprint: heel + arch + forefoot + 5 curved toes.
export const BareFoot: React.FC<{
  position: V3;
  rotationY?: number;
  scale?: number;
  opacity?: number;
  side?: "L" | "R";
}> = ({ position, rotationY = 0, scale = 1, opacity = 0.82, side = "R" }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#D6EEFF",
        roughness: 0.07,
        metalness: 0.05,
        transparent: opacity < 1,
        opacity,
        emissive: "#16364A",
        emissiveIntensity: 0.55,
        envMapIntensity: 1.8,
      }),
    [opacity],
  );
  const mir = side === "L" ? -1 : 1;
  const toes: Array<[number, number, number, number]> = [
    [-0.088 * mir, 0.03, 0.185, 0.034],
    [-0.045 * mir, 0.021, 0.172, 0.027],
    [-0.008 * mir, 0.017, 0.176, 0.024],
    [0.028 * mir, 0.014, 0.16, 0.021],
    [0.06 * mir, 0.011, 0.165, 0.019],
  ];
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh material={mat} position={[0.012 * mir, 0.008, -0.225]} scale={[0.082, 0.012, 0.1]}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <mesh material={mat} position={[0.006 * mir, 0.006, -0.1]} scale={[0.06, 0.009, 0.115]}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <mesh material={mat} position={[-0.012 * mir, 0.009, 0.05]} scale={[0.115, 0.014, 0.095]}>
        <sphereGeometry args={[1, 18, 10]} />
      </mesh>
      {toes.map(([x, , z, sz], i) => (
        <mesh key={i} material={mat} position={[x, 0.008, z]} scale={[sz, 0.011, sz * 1.25]}>
          <sphereGeometry args={[1, 12, 8]} />
        </mesh>
      ))}
      {/* wet specular glint */}
      <mesh position={[-0.03 * mir, 0.022, 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.035, 12]} />
        <meshBasicMaterial color="#F2FBFF" transparent opacity={0.55} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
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
// Drifting particles (snow, dust, petals, leaves). CPU-cheap InstancedMesh.
// ---------------------------------------------------------------------------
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
}> = ({ frame, center, area, yRange, count, seed = 3, fall = 1, sway = 0.3, size = 0.05, color = "#FFFFFF", opacity = 0.8, additive = false, shape = "plane" }) => {
  const geo = useMemo(
    () => (shape === "sphere" ? new THREE.SphereGeometry(0.5, 6, 5) : new THREE.PlaneGeometry(1, 1)),
    [shape],
  );
  const mat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    [color, opacity, additive],
  );
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, count);
    m.frustumCulled = false;
    return m;
  }, [geo, mat, count]);
  useEffect(() => {
    const rng = mulberry32(seed);
    const o = new THREE.Object3D();
    const t = frame / 30;
    for (let i = 0; i < count; i++) {
      const bx = (rng() - 0.5) * area[0];
      const bz = (rng() - 0.5) * area[2];
      const phase = rng();
      const sp = 0.55 + rng() * 0.9;
      const ph = rng() * Math.PI * 2;
      const span = yRange[1] - yRange[0];
      const yy = yRange[0] + ((((phase + (t * fall * sp) / Math.max(0.5, span)) % 1) + 1) % 1) * span;
      const xx = center[0] + bx + Math.sin(t * 1.5 + ph) * sway * sp;
      const zz = center[2] + bz + Math.cos(t * 1.1 + ph * 1.3) * sway * 0.6;
      o.position.set(xx, yy, zz);
      o.rotation.set(t * (0.6 + sp) + ph, t * 0.8 * sp + ph * 0.5, ph);
      o.scale.setScalar(size * (0.7 + (i % 5) * 0.12));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [frame, mesh, center, area, yRange, count, seed, fall, sway, size]);
  return <primitive object={mesh} dispose={null} />;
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
        emissiveIntensity={lit ? 1.6 : 0}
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
    {lit && <Glow position={[0, 0, 0.06]} size={[width * 2.6, height * 2.2]} rgb="255,180,95" opacity={0.35} />}
  </group>
);
