import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { FPS, STYLE } from "../styleConfig";
import {
  makeBannerTexture,
  makeFloorTexture,
  makeSparkTexture,
  makeStoneTexture,
  makeWindowTexture,
} from "./textures";
import { mulberry32, toVec3 } from "./utils";

type Vec3 = [number, number, number];

// ---------------------------------------------------------------------------
// Floor and dais
// ---------------------------------------------------------------------------

const Floor: React.FC = () => {
  const floorTex = useMemo(() => makeFloorTexture(), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -3]} receiveShadow>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial color={STYLE.colors.floorDark} roughness={0.5} metalness={0.28} />
      </mesh>

      {/* Large polished compass medallion at the heart of the hall. */}
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 8]} position={[0, 0.02, -0.75]} receiveShadow>
        <circleGeometry args={[7.15, 96]} />
        <meshStandardMaterial map={floorTex} roughness={0.3} metalness={0.45} />
      </mesh>

      {/* Raised metal rings add real highlights over the painted floor. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -0.75]}>
        <ringGeometry args={[6.72, 6.9, 128]} />
        <meshStandardMaterial color="#C99B47" metalness={0.86} roughness={0.28} emissive="#4A2D0B" emissiveIntensity={0.25} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -0.75]}>
        <ringGeometry args={[4.62, 4.73, 96]} />
        <meshStandardMaterial color="#E1B45C" metalness={0.86} roughness={0.3} emissive="#4A2D0B" emissiveIntensity={0.2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -0.75]}>
        <ringGeometry args={[1.5, 1.58, 64]} />
        <meshStandardMaterial color="#E1B45C" metalness={0.86} roughness={0.3} emissive="#4A2D0B" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
};

const Dais: React.FC = () => {
  const stone = "#28324F";
  const stoneLight = "#374363";
  const gold = "#C99B47";
  return (
    <group>
      {/* Main platform under the tree. Top surface is at Y = 0.48. */}
      <mesh position={[0, 0.21, -6.6]} castShadow receiveShadow>
        <boxGeometry args={[14.6, 0.42, 5.0]} />
        <meshStandardMaterial color={stone} roughness={0.7} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.45, -6.6]} receiveShadow>
        <boxGeometry args={[14.7, 0.06, 5.1]} />
        <meshStandardMaterial color={stoneLight} roughness={0.48} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.41, -4.06]}>
        <boxGeometry args={[14.7, 0.09, 0.09]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.28} />
      </mesh>

      {/* Two broad stone steps up to the platform. */}
      <mesh position={[0, 0.24, -3.85]} castShadow receiveShadow>
        <boxGeometry args={[8.7, 0.16, 0.55]} />
        <meshStandardMaterial color={stoneLight} roughness={0.6} metalness={0.16} />
      </mesh>
      <mesh position={[0, 0.32, -3.565]}>
        <boxGeometry args={[8.7, 0.035, 0.07]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.08, -3.3]} castShadow receiveShadow>
        <boxGeometry args={[9.7, 0.16, 0.55]} />
        <meshStandardMaterial color={stoneLight} roughness={0.6} metalness={0.16} />
      </mesh>
      <mesh position={[0, 0.16, -3.015]}>
        <boxGeometry args={[9.7, 0.035, 0.07]} />
        <meshStandardMaterial color={gold} metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Two ceremonial plinths lift the wizard and knight into the wide shot. */}
      {[-2.55, 2.55].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.73, -4.85]} castShadow receiveShadow>
            <boxGeometry args={[1.15, 0.5, 1.15]} />
            <meshStandardMaterial color="#2E3854" roughness={0.55} metalness={0.2} />
          </mesh>
          <mesh position={[x, 1.0, -4.85]}>
            <boxGeometry args={[1.27, 0.06, 1.27]} />
            <meshStandardMaterial color={gold} roughness={0.3} metalness={0.85} />
          </mesh>
          <mesh position={[x, 0.76, -4.85]}>
            <boxGeometry args={[1.18, 0.08, 1.18]} />
            <meshStandardMaterial color="#8F6D35" roughness={0.35} metalness={0.78} />
          </mesh>
        </group>
      ))}

      {/* Thin crimson runner down the middle of the steps. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.325, -3.9]} receiveShadow>
        <planeGeometry args={[1.7, 0.51]} />
        <meshStandardMaterial color="#7E1F26" roughness={0.82} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.165, -3.33]} receiveShadow>
        <planeGeometry args={[1.7, 0.5]} />
        <meshStandardMaterial color="#7E1F26" roughness={0.82} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Back wall, windows, columns, banners and bookcases
// ---------------------------------------------------------------------------

const makeArchShape = (width: number, height: number, archHeight: number): THREE.Shape => {
  const half = width / 2;
  const shoulder = height - archHeight;
  const shape = new THREE.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(-half, shoulder);
  shape.quadraticCurveTo(-half, height - archHeight * 0.22, 0, height);
  shape.quadraticCurveTo(half, height - archHeight * 0.22, half, shoulder);
  shape.lineTo(half, 0);
  shape.closePath();
  return shape;
};

const GothicWindow: React.FC<{ x: number; variant: number }> = ({ x, variant }) => {
  const width = 2.7;
  const height = 6.7;
  const arch = 1.8;

  const { glassGeometry, frameGeometry } = useMemo(() => {
    const inner = makeArchShape(width, height, arch);
    const outer = makeArchShape(width + 0.56, height + 0.42, arch + 0.1);
    return {
      glassGeometry: new THREE.ShapeGeometry(inner, 18),
      frameGeometry: new THREE.ExtrudeGeometry(outer, { depth: 0.16, bevelEnabled: false, curveSegments: 18 }),
    };
  }, []);

  const glassMaterial = useMemo(() => {
    const base = makeWindowTexture(variant);
    const tex = base.clone();
    tex.repeat.set(1 / width, 1 / height);
    tex.offset.set(0.5, 0);
    tex.needsUpdate = true;
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, fog: false });
  }, [variant]);

  const bronze = "#7E623A";
  const frameMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#5D4A2D", roughness: 0.5, metalness: 0.5 }),
    [],
  );

  return (
    <group position={[x, 4.95, -14.84]}>
      <mesh geometry={frameGeometry} position={[0, -0.17, -0.3]} material={frameMaterial} />
      <mesh geometry={glassGeometry} material={glassMaterial} position={[0, 0, 0.02]} />
      {/* Bronze mullions sit in front of the glass. */}
      <mesh position={[0, 3.35, 0.07]}>
        <boxGeometry args={[0.095, 6.15, 0.05]} />
        <meshStandardMaterial color={bronze} roughness={0.42} metalness={0.65} />
      </mesh>
      {[2.1, 4.05].map((y) => (
        <mesh key={y} position={[0, y, 0.07]}>
          <boxGeometry args={[width - 0.08, 0.085, 0.05]} />
          <meshStandardMaterial color={bronze} roughness={0.42} metalness={0.65} />
        </mesh>
      ))}
      <mesh position={[0, -0.09, 0.14]}>
        <boxGeometry args={[width + 0.75, 0.22, 0.42]} />
        <meshStandardMaterial color="#3B3F58" roughness={0.6} metalness={0.2} />
      </mesh>
    </group>
  );
};

const Column: React.FC<{ x: number; z: number; torch?: boolean }> = ({ x, z, torch = false }) => {
  const stone = "#28334F";
  const stoneDark = "#1A233A";
  const gold = "#C99B47";
  return (
    <group>
      <mesh position={[x, 0.25, z]} castShadow receiveShadow>
        <boxGeometry args={[1.45, 0.5, 1.45]} />
        <meshStandardMaterial color={stoneDark} roughness={0.72} metalness={0.12} />
      </mesh>
      <mesh position={[x, 0.72, z]} castShadow>
        <boxGeometry args={[1.12, 0.46, 1.12]} />
        <meshStandardMaterial color={stone} roughness={0.68} metalness={0.14} />
      </mesh>
      <mesh position={[x, 6.3, z]} castShadow receiveShadow>
        <cylinderGeometry args={[0.43, 0.5, 11.2, 20]} />
        <meshStandardMaterial color={stone} roughness={0.7} metalness={0.14} />
      </mesh>
      {/* Fluting strips catch the rim light. */}
      {[-0.3, 0, 0.3].map((offset) => (
        <mesh key={offset} position={[x + offset, 6.3, z + 0.44]}>
          <boxGeometry args={[0.07, 10.8, 0.07]} />
          <meshStandardMaterial color="#3B486A" roughness={0.62} metalness={0.22} />
        </mesh>
      ))}
      <mesh position={[x, 11.95, z]} castShadow>
        <boxGeometry args={[1.35, 0.52, 1.35]} />
        <meshStandardMaterial color={stoneDark} roughness={0.68} metalness={0.14} />
      </mesh>
      <mesh position={[x, 12.5, z]}>
        <boxGeometry args={[1.65, 0.32, 1.65]} />
        <meshStandardMaterial color={gold} roughness={0.4} metalness={0.75} />
      </mesh>
      {[0.98, 11.62].map((y) => (
        <mesh key={y} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.5, 0.06, 10, 36]} />
          <meshStandardMaterial color={gold} roughness={0.3} metalness={0.85} />
        </mesh>
      ))}

      {torch ? (
        <group>
          <mesh position={[x, 6.22, z + 0.55]}>
            <boxGeometry args={[0.14, 0.5, 0.5]} />
            <meshStandardMaterial color="#5A452C" roughness={0.45} metalness={0.65} />
          </mesh>
          <mesh position={[x, 6.5, z + 0.82]}>
            <cylinderGeometry args={[0.19, 0.11, 0.3, 14]} />
            <meshStandardMaterial color="#8C6A38" roughness={0.35} metalness={0.75} />
          </mesh>
          <mesh position={[x, 6.82, z + 0.86]} scale={[0.8, 1.5, 0.8]}>
            <sphereGeometry args={[0.2, 16, 12]} />
            <meshBasicMaterial color="#FFB449" toneMapped={false} />
          </mesh>
          <mesh position={[x, 6.75, z + 0.9]} scale={[0.42, 0.85, 0.42]}>
            <sphereGeometry args={[0.2, 14, 10]} />
            <meshBasicMaterial color="#FFF0B5" toneMapped={false} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

const Banner: React.FC<{ x: number; primary: string; secondary: string; accent: string; flip?: boolean }> = ({
  x,
  primary,
  secondary,
  accent,
  flip = false,
}) => {
  const tex = useMemo(() => makeBannerTexture(primary, secondary, accent), [primary, secondary, accent]);
  return (
    <mesh position={[x, 8.2, -14.3]} rotation={[0, flip ? -0.06 : 0.06, 0]}>
      <planeGeometry args={[1.42, 4.65]} />
      <meshStandardMaterial map={tex} transparent alphaTest={0.35} side={THREE.DoubleSide} roughness={0.86} metalness={0} />
    </mesh>
  );
};

const Bookcase: React.FC<{ x: number }> = ({ x }) => {
  const books = useMemo(() => {
    const rng = mulberry32(x < 0 ? 5501 : 7703);
    const rowsY = [0.55, 1.45, 2.35, 3.25, 4.15, 5.05];
    const palette = ["#8E2B2B", "#1D4C63", "#2A6B4F", "#D0A043", "#D9C7A3", "#5A2C64", "#27407E", "#A14A24", "#3B6E8F", "#7A1F36"];
    const count = rowsY.length * 10;
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.74, metalness: 0.02 });
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let index = 0;
    for (const rowY of rowsY) {
      for (let col = 0; col < 10; col++) {
        const h = 0.48 + rng() * 0.24;
        const w = 0.12 + rng() * 0.055;
        const d = 0.28 + rng() * 0.06;
        const bx = x - 0.86 + col * 0.18 + (rng() - 0.5) * 0.03;
        dummy.position.set(bx, rowY + 0.035 + h / 2, -12.21 + (rng() - 0.5) * 0.03);
        dummy.rotation.set(0, 0, col === 9 && rng() > 0.55 ? -0.12 : 0);
        dummy.scale.set(w, h, d);
        dummy.updateMatrix();
        mesh.setMatrixAt(index, dummy.matrix);
        color.set(palette[Math.floor(rng() * palette.length)]);
        mesh.setColorAt(index, color);
        index++;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    return mesh;
  }, [x]);

  const wood = "#3A2317";
  const woodDark = "#25160F";
  return (
    <group>
      {/* Back panel and sides. */}
      <mesh position={[x, 3.05, -12.66]}>
        <boxGeometry args={[2.1, 5.8, 0.16]} />
        <meshStandardMaterial color={woodDark} roughness={0.8} />
      </mesh>
      {[-1.06, 1.06].map((offset) => (
        <mesh key={offset} position={[x + offset, 3.05, -12.42]} castShadow>
          <boxGeometry args={[0.16, 5.96, 0.62]} />
          <meshStandardMaterial color={wood} roughness={0.72} />
        </mesh>
      ))}
      <mesh position={[x, 6.06, -12.42]} castShadow>
        <boxGeometry args={[2.42, 0.22, 0.72]} />
        <meshStandardMaterial color={wood} roughness={0.7} />
      </mesh>
      <mesh position={[x, 6.2, -12.4]}>
        <boxGeometry args={[2.5, 0.07, 0.76]} />
        <meshStandardMaterial color="#C99B47" roughness={0.35} metalness={0.75} />
      </mesh>
      {[0.52, 1.42, 2.32, 3.22, 4.12, 5.02, 5.92].map((y) => (
        <mesh key={y} position={[x, y, -12.36]}>
          <boxGeometry args={[2.1, 0.075, 0.56]} />
          <meshStandardMaterial color={wood} roughness={0.74} />
        </mesh>
      ))}
      <primitive object={books} />
    </group>
  );
};

const Backdrop: React.FC = () => {
  const stoneTex = useMemo(() => {
    const tex = makeStoneTexture();
    tex.repeat.set(7, 3.2);
    return tex;
  }, []);

  return (
    <group>
      {/* Tall navy stone wall. Top is near the top of the opening frame. */}
      <mesh position={[0, 8.5, -15.25]} receiveShadow>
        <boxGeometry args={[36, 17, 0.6]} />
        <meshStandardMaterial map={stoneTex} roughness={0.9} metalness={0.05} color="#A8B2D0" />
      </mesh>
      {/* Cornice beam. */}
      <mesh position={[0, 12.9, -14.95]}>
        <boxGeometry args={[34, 0.65, 0.8]} />
        <meshStandardMaterial color="#1B2238" roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, 12.5, -14.78]}>
        <boxGeometry args={[34, 0.1, 0.12]} />
        <meshStandardMaterial color="#B78C43" roughness={0.4} metalness={0.76} />
      </mesh>

      <GothicWindow x={-5.5} variant={0} />
      <GothicWindow x={0} variant={1} />
      <GothicWindow x={5.5} variant={2} />

      <Column x={-8.1} z={-13.9} />
      <Column x={-2.75} z={-13.9} torch />
      <Column x={2.75} z={-13.9} torch />
      <Column x={8.1} z={-13.9} />

      <Banner x={-4.05} primary="#6E1418" secondary="#3E0C11" accent="#F0C66E" flip />
      <Banner x={4.05} primary="#123F4A" secondary="#0B2733" accent="#F0C66E" />

      <Bookcase x={-4.2} />
      <Bookcase x={4.2} />

      {/* Dark side walls wrap the hall and keep the vertical frame enclosed. */}
      <mesh position={[-11.2, 7, -2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[28, 15]} />
        <meshStandardMaterial color="#0D1528" roughness={0.92} />
      </mesh>
      <mesh position={[11.2, 7, -2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[28, 15]} />
        <meshStandardMaterial color="#0D1528" roughness={0.92} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Enchanted autumn tree
// ---------------------------------------------------------------------------

type BranchProps = {
  a: Vec3;
  b: Vec3;
  r0: number;
  r1: number;
  material: THREE.Material;
};

const Branch: React.FC<BranchProps> = ({ a, b, r0, r1, material }) => {
  const { mid, quat, len } = useMemo(() => {
    const start = new THREE.Vector3(...a);
    const end = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(end, start);
    const length = dir.length();
    const midpoint = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { mid: midpoint, quat: quaternion, len: length };
  }, [a, b]);

  return (
    <mesh position={mid} quaternion={quat} material={material} castShadow receiveShadow>
      <cylinderGeometry args={[r1, r0, len, 12, 1]} />
    </mesh>
  );
};

const makeLeafGeometry = (): THREE.ShapeGeometry => {
  const s = new THREE.Shape();
  s.moveTo(0, 0.56);
  s.lineTo(0.16, 0.22);
  s.lineTo(0.56, 0.3);
  s.lineTo(0.33, 0.02);
  s.lineTo(0.54, -0.27);
  s.lineTo(0.16, -0.16);
  s.lineTo(0.13, -0.52);
  s.lineTo(0, -0.33);
  s.lineTo(-0.13, -0.52);
  s.lineTo(-0.16, -0.16);
  s.lineTo(-0.54, -0.27);
  s.lineTo(-0.33, 0.02);
  s.lineTo(-0.56, 0.3);
  s.lineTo(-0.16, 0.22);
  s.closePath();
  const geometry = new THREE.ShapeGeometry(s, 1);
  geometry.center();
  return geometry;
};

const LEAF_CLUSTERS: Array<{ center: Vec3; radius: Vec3 }> = [
  { center: [-4.4, 7.3, -6.9], radius: [2.1, 1.8, 1.6] },
  { center: [-2.2, 8.6, -6.8], radius: [2.0, 1.6, 1.6] },
  { center: [0.0, 9.2, -6.7], radius: [2.2, 1.7, 1.6] },
  { center: [2.2, 8.6, -6.8], radius: [2.0, 1.6, 1.6] },
  { center: [4.4, 7.3, -6.9], radius: [2.1, 1.8, 1.6] },
  { center: [-3.4, 6.2, -5.9], radius: [1.5, 1.0, 1.2] },
  { center: [3.5, 6.2, -5.9], radius: [1.5, 1.0, 1.2] },
  { center: [0.4, 7.2, -5.5], radius: [2.0, 1.1, 1.2] },
  { center: [-1.7, 7.0, -5.5], radius: [1.5, 1.0, 1.2] },
];

const LEAF_PALETTE = [
  "#6E0E10",
  "#7E1112",
  "#951713",
  "#A71C15",
  "#B92317",
  "#C92B19",
  "#D83A1D",
  "#E44A20",
  "#EE6225",
  "#F37D2A",
  "#F79A38",
  "#FFC05C",
];

const makeCanopy = (): THREE.InstancedMesh => {
      const rng = mulberry32(20261227);
    const geometry = makeLeafGeometry();
    const material = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.6,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: "#5A1208",
    emissiveIntensity: 0.15,
  });
  const count = 500;
  const mesh = new THREE.InstancedMesh(geometry, material, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const cluster = LEAF_CLUSTERS[Math.floor(rng() * LEAF_CLUSTERS.length)];
    // Uniform random point inside an ellipsoid.
    const u = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const radius = Math.cbrt(rng());
    const ring = Math.sqrt(Math.max(0, 1 - u * u));
    dummy.position.set(
      cluster.center[0] + cluster.radius[0] * radius * ring * Math.cos(phi),
      cluster.center[1] + cluster.radius[1] * radius * u,
      cluster.center[2] + cluster.radius[2] * radius * ring * Math.sin(phi),
    );
    dummy.rotation.set(rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2);
    dummy.scale.setScalar(0.46 + rng() * 0.44);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.set(LEAF_PALETTE[Math.floor(rng() * LEAF_PALETTE.length)]);
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return mesh;
};

const FallingLeaves: React.FC<{ frame: number; geometry: THREE.ShapeGeometry }> = ({ frame, geometry }) => {
  const t = frame / FPS;
  const leaves = useMemo(() => {
    const rng = mulberry32(8888);
    const colors = ["#C32819", "#E65220", "#F1872E", "#FFB543", "#9A1713"];
    return Array.from({ length: 12 }, (_, i) => ({
      id: i,
      x: (rng() * 2 - 1) * 4.1,
      z: -5.9 + rng() * 3.3,
      offset: rng(),
      speed: 0.055 + rng() * 0.04,
      amp: 0.25 + rng() * 0.45,
      phase: rng() * Math.PI * 2,
      rot: 0.6 + rng() * 1.1,
      scale: 0.26 + rng() * 0.22,
      color: colors[Math.floor(rng() * colors.length)],
    }));
  }, []);

  return (
    <group>
      {leaves.map((leaf) => {
        const cycle = (t * leaf.speed + leaf.offset) % 1;
        const y = 9.4 - cycle * 5.1;
        const x = leaf.x + Math.sin(t * 1.3 + leaf.phase) * leaf.amp;
        const z = leaf.z + Math.cos(t * 0.9 + leaf.phase) * 0.25;
        return (
          <mesh
            key={leaf.id}
            geometry={geometry}
            position={[x, y, z]}
            rotation={[t * leaf.rot + leaf.phase, t * 0.7 + leaf.phase * 0.5, t * 0.9 + leaf.phase]}
            scale={leaf.scale}
          >
            <meshStandardMaterial
              color={leaf.color}
              roughness={0.6}
              metalness={0.02}
              side={THREE.DoubleSide}
              emissive="#5A1208"
              emissiveIntensity={0.24}
            />
          </mesh>
        );
      })}
    </group>
  );
};

const EnchantedTree: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const canopy = useMemo(() => makeCanopy(), []);
  const leafGeometry = useMemo(() => makeLeafGeometry(), []);
  const sparkTexture = useMemo(() => makeSparkTexture(), []);
  const barkMaterial = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3B2418", roughness: 0.84, metalness: 0.02 }), []);
  const barkDark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2A1810", roughness: 0.86, metalness: 0.02 }), []);
  const stone = "#28324F";
  const gold = "#C99B47";

  const fairyLights = useMemo(() => {
    const rng = mulberry32(31337);
    const count = 64;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const cluster = LEAF_CLUSTERS[Math.floor(rng() * LEAF_CLUSTERS.length)];
      const u = rng() * 2 - 1;
      const phi = rng() * Math.PI * 2;
      const radius = Math.cbrt(rng()) * 0.95;
      const ring = Math.sqrt(Math.max(0, 1 - u * u));
      positions[i * 3] = cluster.center[0] + cluster.radius[0] * radius * ring * Math.cos(phi);
      positions[i * 3 + 1] = cluster.center[1] + cluster.radius[1] * radius * u;
      positions[i * 3 + 2] = cluster.center[2] + cluster.radius[2] * radius * ring * Math.sin(phi) + 0.35;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geometry;
  }, []);

  const trunkPieces: Array<{ a: Vec3; b: Vec3; r0: number; r1: number; dark?: boolean }> = [
    { a: [0, 1.05, -6.6], b: [-0.15, 2.6, -6.55], r0: 0.82, r1: 0.64, dark: true },
    { a: [-0.15, 2.6, -6.55], b: [0.28, 4.3, -6.5], r0: 0.64, r1: 0.54 },
    { a: [0.28, 4.3, -6.5], b: [-0.08, 6.0, -6.45], r0: 0.54, r1: 0.43 },
    { a: [-0.08, 6.0, -6.45], b: [0.06, 7.5, -6.4], r0: 0.43, r1: 0.28 },
    // Branches.
    { a: [0.05, 4.8, -6.5], b: [-2.9, 6.7, -6.55], r0: 0.35, r1: 0.15 },
    { a: [0.2, 5.25, -6.5], b: [3.0, 6.8, -6.5], r0: 0.36, r1: 0.15 },
    { a: [-0.02, 5.75, -6.45], b: [-1.35, 8.55, -6.5], r0: 0.3, r1: 0.11 },
    { a: [0.08, 6.0, -6.45], b: [1.5, 8.65, -6.4], r0: 0.3, r1: 0.11 },
    { a: [-2.0, 5.9, -6.5], b: [-4.6, 7.05, -6.5], r0: 0.2, r1: 0.08 },
    { a: [2.2, 6.1, -6.5], b: [4.65, 7.1, -6.4], r0: 0.2, r1: 0.08 },
    { a: [0.06, 7.3, -6.45], b: [-0.5, 9.25, -6.25], r0: 0.25, r1: 0.08 },
    // Roots.
    { a: [0, 1.35, -6.6], b: [-1.75, 1.22, -6.35], r0: 0.42, r1: 0.14 },
    { a: [0, 1.35, -6.6], b: [1.7, 1.22, -6.4], r0: 0.42, r1: 0.14 },
    { a: [0, 1.3, -6.62], b: [0.2, 1.22, -5.1], r0: 0.38, r1: 0.13 },
  ];

  return (
    <group>
      {/* Round stone planter. */}
      <mesh position={[0, 0.8, -6.6]} castShadow receiveShadow>
        <cylinderGeometry args={[2.05, 2.2, 0.66, 40]} />
        <meshStandardMaterial color={stone} roughness={0.68} metalness={0.14} />
      </mesh>
      <mesh position={[0, 1.15, -6.6]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.05, 0.1, 12, 48]} />
        <meshStandardMaterial color={gold} roughness={0.32} metalness={0.82} />
      </mesh>
      <mesh position={[0, 1.14, -6.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.92, 40]} />
        <meshStandardMaterial color="#2B1B14" roughness={0.95} />
      </mesh>

      {trunkPieces.map((piece, index) => (
        <Branch key={index} a={piece.a} b={piece.b} r0={piece.r0} r1={piece.r1} material={piece.dark ? barkDark : barkMaterial} />
      ))}

      <primitive object={canopy} />
      <FallingLeaves frame={frame} geometry={leafGeometry} />

      {/* Warm fairy lights hidden inside the canopy. */}
      <points geometry={fairyLights}>
        <pointsMaterial
          map={sparkTexture}
          color="#FFD27A"
          size={0.24}
          sizeAttenuation
          transparent
          opacity={0.72 + Math.sin(t * 2.6) * 0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

      {/* Warm glow coming up through the leaves. */}
      <pointLight
        position={toVec3(STYLE.lighting.practicals.treeCanopy.position)}
        color={STYLE.lighting.practicals.treeCanopy.color}
        intensity={STYLE.lighting.practicals.treeCanopy.intensity}
        distance={STYLE.lighting.practicals.treeCanopy.distance}
        decay={STYLE.lighting.practicals.treeCanopy.decay}
      />
    </group>
  );
};

export const Room: React.FC = () => {
  return (
    <group>
      <Floor />
      <Dais />
      <Backdrop />
      <EnchantedTree />
    </group>
  );
};
