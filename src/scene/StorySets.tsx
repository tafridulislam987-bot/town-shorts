import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { useCurrentFrame } from "remotion";
import { FPS } from "../styleConfig";
import { getSetIndex } from "./sets";
import {
  PORCH_BOOT_PRINT,
  PORCH_JETT_POS,
  VANCE_POS,
  VANCE_BROOM_POS,
  JETT_BED_HEAD_POS,
  BEDROOM_DOOR_POS,
} from "./layout";
import { getShot } from "./shots";
import { makeFaceTexture } from "./textures";
import { applyPose, CharacterPose } from "./Cast";
import { ActorDef, dressActor } from "./Cast";
import {
  makeWoodPlankTexture,
  makePlasterTexture,
  makeWallpaperTexture,
  makeCarpetTexture,
  makeConcreteTexture,
  makeGrassTexture,
  makeSkyTexture,
  makeMoonGlowTexture,
} from "./roomTextures";

// ---------------------------------------------------------------------------
// Footprints: sculpted boot indent (sole + heel) and pale wet bare foot.
// ---------------------------------------------------------------------------

const BootPrintIndent: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  color?: string;
}> = ({ position, rotationY = 0, scale = 1, color = "#0A0C14" }) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
    {/* heel indent */}
    <mesh position={[0, 0.004, -0.26]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.2, 0.16]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
    {/* sole indent */}
    <mesh position={[0, 0.004, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.24, 0.38]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
    {/* arch notch */}
    <mesh position={[0, 0.004, -0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.12, 0.1]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
    {/* tread grooves */}
    {[-0.1, 0, 0.1].map((x, i) => (
      <mesh key={i} position={[x, 0.005, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.03, 0.18]} />
        <meshStandardMaterial color="#05060A" roughness={1} />
      </mesh>
    ))}
  </group>
);

const BareFootprint: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  color?: string;
}> = ({ position, rotationY = 0, scale = 1, color = "#B8F0FF" }) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
    {/* heel pad */}
    <mesh position={[0, 0.004, -0.16]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.16, 0.14]} />
      <meshStandardMaterial color={color} transparent opacity={0.55} roughness={0.4} />
    </mesh>
    {/* forefoot pad */}
    <mesh position={[0, 0.004, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.2, 0.22]} />
      <meshStandardMaterial color={color} transparent opacity={0.55} roughness={0.4} />
    </mesh>
    {/* toes */}
    {[-0.1, -0.05, 0, 0.05, 0.1].map((x, i) => (
      <mesh key={i} position={[x, 0.004, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025 + (i === 2 ? 0.005 : 0), 12]} />
        <meshStandardMaterial color={color} transparent opacity={0.5} roughness={0.4} />
      </mesh>
    ))}
  </group>
);


// ---------------------------------------------------------------------------
// Helpers: door frame, window, room shell
// ---------------------------------------------------------------------------

const DoorFrame: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  doorColor?: string;
  open?: number; // 0 closed, 1 open
  withKnob?: boolean;
}> = ({ position, rotationY = 0, width = 1.2, height = 2.6, doorColor = "#3A2418", open = 0, withKnob = true }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* frame verticals */}
    <mesh position={[-width / 2 - 0.06, height / 2, 0]} castShadow>
      <boxGeometry args={[0.12, height + 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    <mesh position={[width / 2 + 0.06, height / 2, 0]} castShadow>
      <boxGeometry args={[0.12, height + 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    {/* lintel */}
    <mesh position={[0, height + 0.06, 0]} castShadow>
      <boxGeometry args={[width + 0.24, 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    {/* door panel (hinged) */}
    <group position={[-width / 2, 0.0, 0]} rotation={[0, open * 1.35, 0]}>
      <mesh position={[width / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.6} />
      </mesh>
      {/* panels */}
      <mesh position={[width / 2, height * 0.72, 0.045]}>
        <boxGeometry args={[width * 0.7, height * 0.32, 0.02]} />
        <meshStandardMaterial color="#2E1A10" roughness={0.7} />
      </mesh>
      <mesh position={[width / 2, height * 0.3, 0.045]}>
        <boxGeometry args={[width * 0.7, height * 0.32, 0.02]} />
        <meshStandardMaterial color="#2E1A10" roughness={0.7} />
      </mesh>
      {withKnob && (
        <mesh position={[width - 0.15, height * 0.45, 0.06]}>
          <sphereGeometry args={[0.06, 16, 12]} />
          <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
        </mesh>
      )}
    </group>
  </group>
);

const WindowSet: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  skyColor?: string;
}> = ({ position, rotationY = 0, width = 1.6, height = 2.2, skyColor = "#05081D" }) => {
  const skyTex = useMemo(() => makeSkyTexture(skyColor, "#111746", "#35266F"), [skyColor]);
  const moonTex = useMemo(() => makeMoonGlowTexture(), []);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* frame */}
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[width + 0.16, height + 0.16, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.7} />
      </mesh>
      {/* mullions */}
      <mesh position={[0, height / 2, 0.06]}>
        <boxGeometry args={[0.06, height, 0.04]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.7} />
      </mesh>
      <mesh position={[0, height / 2, 0.06]}>
        <boxGeometry args={[width, 0.06, 0.04]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.7} />
      </mesh>
      {/* glass with sky behind */}
      <mesh position={[0, height / 2, -0.02]}>
        <planeGeometry args={[width - 0.1, height - 0.1]} />
        <meshBasicMaterial map={skyTex} toneMapped={false} />
      </mesh>
      {/* moon glow */}
      <mesh position={[width * 0.2, height * 0.7, -0.04]}>
        <planeGeometry args={[1.4, 1.4]} />
        <meshBasicMaterial map={moonTex} transparent opacity={0.7} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Character loader
// ---------------------------------------------------------------------------

const JETT_DEF: ActorDef = {
  key: "hero",
  prefix: "Hero",
  file: "models/hero.glb",
  face: "hero",
  position: [0, 0, 0],
  rotationY: 0,
  scale: 0.88,
  phase: 0,
};

const VANCE_DEF: ActorDef = {
  key: "wizard",
  prefix: "Wizard",
  file: "models/wizard.glb",
  face: "wizard",
  position: [0, 0, 0],
  rotationY: 0,
  scale: 0.9,
  phase: 1,
};

const DressedCharacter: React.FC<{
  def: ActorDef;
  position: [number, number, number];
  rotationY?: number;
  frame: number;
  idle?: number;
}> = ({ def, position, rotationY = 0, frame, idle = 1 }) => {
  const gltf = useLoader(GLTFLoader, staticFile(def.file));
  const root = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    dressActor(cloned, def);
    cloned.scale.setScalar(def.scale);
    return cloned;
  }, [gltf, def]);

  const parts = useMemo(() => {
    // re-derive parts by walking named nodes (dressActor already ran; redo lightweight lookup)
    const prefix = def.prefix;
    return {
      head: root.getObjectByName(prefix + "_Head") ?? null,
      torso: root.getObjectByName(prefix + "_Torso") ?? null,
      armL: root.getObjectByName(prefix + "_Arm_L") ?? null,
      armR: root.getObjectByName(prefix + "_Arm_R") ?? null,
      legL: root.getObjectByName(prefix + "_Leg_L") ?? null,
      legR: root.getObjectByName(prefix + "_Leg_R") ?? null,
      heldBook: null,
      heldPage: null,
    };
  }, [root, def]);

  const shot = getShot(frame);
  const expr = shot.expression as "smile" | "worried" | "shocked" | "neutral" | "soft_smile";
  const blink = frame % 105 < 3;
  const t = frame / FPS;
  const isPorch = shot.setIndex === 5;
  const isShocked = expr === "shocked";

  // face texture swap + blink scale
  const faceMesh = root.getObjectByName(def.prefix + "_Face") as THREE.Mesh | null;
  if (faceMesh && faceMesh.material) {
    // face texture updated below
  }

  // Apply pose
  const pose: CharacterPose = {
    headRotX: 0,
    headRotY: 0,
    leftArmRotX: 0,
    leftArmRotZ: 0,
    rightArmRotX: 0,
    rightArmRotZ: 0,
    torsoRotX: 0,
    breatheOffset: 0,
  };

  if (def.key === "hero") {
    const breathe = 0.02 * Math.sin(t * 1.8 + def.phase) * idle;
    pose.breatheOffset = breathe;
    if (isShocked) {
      pose.headRotX = -0.25;
      pose.leftArmRotX = -1.3;
      pose.leftArmRotZ = -0.35;
      pose.rightArmRotX = -1.3;
      pose.rightArmRotZ = 0.35;
      pose.torsoRotX = -0.08;
    } else if (isPorch) {
      pose.headRotX = 0.55;
      pose.torsoRotX = 0.18;
      pose.leftArmRotX = -0.2;
      pose.rightArmRotX = -0.2;
    } else if (expr === "worried") {
      pose.headRotX = -0.08;
      pose.headRotY = Math.sin(t * 1.4) * 0.06;
      pose.leftArmRotX = -0.15;
      pose.rightArmRotX = -0.15;
    } else {
      pose.headRotY = Math.sin(t * 1.4) * 0.06;
      pose.leftArmRotX = -0.08 + Math.sin(t * 1.7) * 0.05;
      pose.rightArmRotX = -0.08 + Math.sin(t * 1.7 + 1) * 0.05;
    }
  } else if (def.key === "wizard") {
    // Mr. Vance sweeping
    const sweep = Math.sin(t * 2.5);
    pose.torsoRotX = 0.25;
    pose.headRotX = 0.1;
    pose.leftArmRotX = -0.6 - sweep * 0.4;
    pose.leftArmRotZ = -0.2;
    pose.rightArmRotX = -0.9 + sweep * 0.6;
    pose.rightArmRotZ = 0.25;
    pose.breatheOffset = 0.015 * Math.sin(t * 1.8 + def.phase);
  }

  applyPose(parts, pose);

  // root transform
  const breathe = pose.breatheOffset;
  root.position.set(position[0], position[1] + breathe, position[2]);
  root.rotation.set(0, rotationY + Math.sin(t * 1.2) * 0.02 * idle, 0);

  // blink scale on face mesh
  if (faceMesh) {
    faceMesh.scale.y = blink ? 0.15 : 1;
  }

  // update face texture properly
  if (faceMesh && faceMesh.material) {
    const mat = faceMesh.material as THREE.MeshBasicMaterial;
    // create texture lazily
    const tex = makeFaceTexture(def.face, expr);
    mat.map = tex;
    mat.needsUpdate = true;
  }

  return <primitive object={root} />;
};

// ---------------------------------------------------------------------------
// Set geometry components
// ---------------------------------------------------------------------------

const EnclosedRoom: React.FC<{
  w: number;
  d: number;
  h: number;
  floorTex: THREE.CanvasTexture;
  wallTex: THREE.CanvasTexture;
  ceilingColor?: string;
  baseboardColor?: string;
  position?: [number, number, number];
}> = ({ w, d, h, floorTex, wallTex, ceilingColor = "#1A1F33", baseboardColor = "#2A1B12", position = [0, 0, 0] }) => (
  <group position={position}>
    {/* floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={floorTex} roughness={0.7} metalness={0.1} />
    </mesh>
    {/* ceiling */}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, h, 0]} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial color={ceilingColor} roughness={0.9} />
    </mesh>
    {/* back wall */}
    <mesh position={[0, h / 2, -d / 2]} receiveShadow castShadow>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* left wall */}
    <mesh position={[-w / 2, h / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
      <planeGeometry args={[d, h]} />
      <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* right wall */}
    <mesh position={[w / 2, h / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
      <planeGeometry args={[d, h]} />
      <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* baseboard trim */}
    {[
      [0, 0.06, -d / 2 + 0.02, w, 0.12, 0.04],
      [-w / 2 + 0.02, 0.06, 0, 0.04, 0.12, d],
      [w / 2 - 0.02, 0.06, 0, 0.04, 0.12, d],
    ].map((b, i) => (
      <mesh key={i} position={[b[0], b[1], b[2]]}>
        <boxGeometry args={[b[3], b[4], b[5]]} />
        <meshStandardMaterial color={baseboardColor} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

// ---------------------------------------------------------------------------
// Set 1: Intro Night House & Hallway
// ---------------------------------------------------------------------------
const Set1: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const floorTex = useMemo(() => makeGrassTexture(), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2238", "#222C48"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  return (
    <group>
      {/* Ground yard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={floorTex} roughness={0.9} />
      </mesh>
      {/* House facade */}
      <mesh position={[0, 2.5, -8]} receiveShadow castShadow>
        <boxGeometry args={[9, 5, 0.4]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 5.4, -8]} rotation={[0, 0, 0]} castShadow>
        <boxGeometry args={[9.6, 0.6, 4.6]} />
        <meshStandardMaterial color="#1A1F2E" roughness={0.7} />
      </mesh>
      {/* Porch */}
      <mesh position={[0, 0.15, -5.5]} receiveShadow castShadow>
        <boxGeometry args={[5, 0.3, 3]} />
        <meshStandardMaterial map={woodTex} roughness={0.7} />
      </mesh>
      {/* Porch pillars */}
      {[-2, 2].map((x) => (
        <mesh key={x} position={[x, 1.4, -4.2]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 2.8, 16]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.6} />
        </mesh>
      ))}
      {/* Porch railing */}
      <mesh position={[0, 1.0, -4.0]}>
        <boxGeometry args={[4.4, 0.1, 0.1]} />
        <meshStandardMaterial color="#E8DCC8" roughness={0.6} />
      </mesh>
      {/* Front door */}
      <DoorFrame position={[0, 0, -7.8]} doorColor="#2A1B12" open={0.15 + Math.sin(t * 0.5) * 0.05} />
      {/* Glowing windows with dark mullions */}
      {[-3, 3].map((x) => (
        <group key={x} position={[x, 3.2, -7.78]}>
          <mesh>
            <planeGeometry args={[1.4, 1.6]} />
            <meshBasicMaterial color="#FFB45C" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[0.06, 1.6]} />
            <meshBasicMaterial color="#1A1208" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, 0.01]}>
            <planeGeometry args={[1.4, 0.06]} />
            <meshBasicMaterial color="#1A1208" toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* Trees/bushes */}
      {[-6, 6].map((x, i) => (
        <group key={i} position={[x, 0, -4]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <sphereGeometry args={[1.4, 16, 12]} />
            <meshStandardMaterial color="#1F4A2A" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.15, 0.2, 0.8, 8]} />
            <meshStandardMaterial color="#3A2418" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* Interior hallway glimpse past fridge */}
      <group position={[0, 0, -9.5]}>
        <mesh position={[0, 1.5, 0]}>
          <boxGeometry args={[2.4, 3, 2]} />
          <meshStandardMaterial color="#1A1F33" roughness={0.9} />
        </mesh>
        {/* fridge */}
        <mesh position={[0.9, 1.0, 0.9]}>
          <boxGeometry args={[0.7, 2.0, 0.7]} />
          <meshStandardMaterial color="#D8DCE8" roughness={0.4} metalness={0.3} />
        </mesh>
        {/* warm hallway light */}
        <pointLight position={[0, 2.6, 0]} color="#FFB45C" intensity={8} distance={6} decay={2} />
      </group>
      {/* Moon */}
      <mesh position={[-6, 9, -12]}>
        <sphereGeometry args={[1.2, 24, 16]} />
        <meshBasicMaterial color="#FFE9BD" toneMapped={false} />
      </mesh>
      {/* Moon glow halo */}
      <mesh position={[-6, 9, -12]}>
        <sphereGeometry args={[2.4, 16, 12]} />
        <meshBasicMaterial color="#FFE9BD" transparent opacity={0.12} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Set 2: Mr. Vance Flashback
// ---------------------------------------------------------------------------
const Set2: React.FC<{ frame: number }> = ({ frame }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#4A3020", "#2A1A10", "#6A4A30"), []);
  const wallTex = useMemo(() => makePlasterTexture("#2A3450", "#344060"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#2A2018", "#3A2A20"), []);
  return (
    <group>
      {/* Enclosed room */}
      <EnclosedRoom w={10} d={10} h={3.4} floorTex={floorTex} wallTex={wallTex} />
      {/* Carpet rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} receiveShadow>
        <planeGeometry args={[5, 4]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>
      {/* Mr. Vance character with broom */}
      <DressedCharacter def={VANCE_DEF} position={VANCE_POS} rotationY={0.3} frame={frame} />
      {/* Broom (handle to hands, bristles to floor) */}
      <group position={VANCE_BROOM_POS} rotation={[1.05, 0.4, 0.2]}>
        <mesh castShadow position={[0, 0, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 2.2, 8]} />
          <meshStandardMaterial color="#6B3D27" roughness={0.8} />
        </mesh>
        <mesh position={[0, -1.05, 0]}>
          <boxGeometry args={[0.6, 0.12, 0.12]} />
          <meshStandardMaterial color="#8B5A3A" roughness={0.9} />
        </mesh>
      </group>
      {/* Dark boot prints */}
      {[-0.5, 0, 0.5, 1.0].map((z, i) => (
        <BootPrintIndent key={i} position={[0.5, 0, -2 + z * 0.6]} rotationY={0.1} />
      ))}
      {/* Window to yard with boot prints pacing outside */}
      <WindowSet position={[3.5, 0, -4.9]} width={2.0} height={2.0} skyColor="#05081D" />
      {/* Yard outside (visible through window) */}
      <group position={[3.5, 0, -7]}>
        {/* ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
          <planeGeometry args={[8, 6]} />
          <meshStandardMaterial color="#1A2A14" roughness={0.9} />
        </mesh>
        {/* snapped broom */}
        <mesh position={[1, 0.05, 1]} rotation={[0.2, 0.5, 0.3]}>
          <cylinderGeometry args={[0.03, 0.03, 1.1, 8]} />
          <meshStandardMaterial color="#6B3D27" roughness={0.8} />
        </mesh>
        <mesh position={[-0.5, 0.05, 1.5]} rotation={[0.4, 1.0, 0.1]}>
          <cylinderGeometry args={[0.03, 0.03, 0.9, 8]} />
          <meshStandardMaterial color="#6B3D27" roughness={0.8} />
        </mesh>
        {/* boot prints pacing outside */}
        {[0, 1, 2, 3].map((i) => (
          <BootPrintIndent key={"o" + i} position={[-1.5 + i * 0.7, 0.01, 0]} rotationY={0.2} scale={0.9} />
        ))}
      </group>
      {/* Lit bedroom window glow */}
      <pointLight position={[3.5, 2.5, -6]} color="#FFD9A6" intensity={6} distance={6} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Set 3: Jett's Routine Night Bedroom
// ---------------------------------------------------------------------------
const Set3: React.FC<{ frame: number }> = ({ frame }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#1B2238", "#2A3352"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#2A1E14", "#3A2820"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A2E18", "#2A1810", "#6A4A2E"), []);
  return (
    <group>
      <EnclosedRoom w={9} d={9} h={3.2} floorTex={floorTex} wallTex={wallTex} />
      {/* Carpet rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>
      {/* Bed */}
      <group position={[0, 0, -3.5]}>
        {/* frame */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.3, 3.4]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
        {/* headboard */}
        <mesh position={[0, 1.1, -1.6]} castShadow>
          <boxGeometry args={[2.6, 1.8, 0.15]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
        {/* mattress */}
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.35, 3.2]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.8} />
        </mesh>
        {/* blanket */}
        <mesh position={[0, 0.82, 0.3]} castShadow>
          <boxGeometry args={[2.3, 0.12, 2.6]} />
          <meshStandardMaterial color="#3A5A8A" roughness={0.9} />
        </mesh>
        {/* pillow */}
        <mesh position={[0, 0.88, -1.2]} castShadow>
          <boxGeometry args={[1.6, 0.18, 0.7]} />
          <meshStandardMaterial color="#F0E8D8" roughness={0.85} />
        </mesh>
      </group>
      {/* Jett tucked under blanket (reclined, not standing on mattress) */}
      <group position={[JETT_BED_HEAD_POS[0], 0.8, JETT_BED_HEAD_POS[2]]} rotation={[-0.9, 0, 0]}>
        <DressedCharacter def={JETT_DEF} position={[0, 0, 0]} rotationY={0} frame={frame} idle={0.3} />
      </group>
      {/* blanket over lower torso/legs */}
      <mesh position={[0, 0.95, -3.2]} castShadow>
        <boxGeometry args={[2.3, 0.18, 2.0]} />
        <meshStandardMaterial color="#3A5A8A" roughness={0.9} />
      </mesh>
      {/* Nightstand */}
      <mesh position={[2.2, 0.35, -2.5]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      {/* Lamp */}
      <mesh position={[2.2, 0.75, -2.5]}>
        <cylinderGeometry args={[0.08, 0.1, 0.15, 12]} />
        <meshStandardMaterial color="#E8DCC8" roughness={0.5} />
      </mesh>
      <mesh position={[2.2, 1.05, -2.5]}>
        <coneGeometry args={[0.22, 0.4, 16]} />
        <meshStandardMaterial color="#FFD9A6" emissive="#FFB45C" emissiveIntensity={2} toneMapped={false} />
      </mesh>
      <pointLight position={[2.2, 1.1, -2.5]} color="#FFB45C" intensity={18} distance={8} decay={2} />
      {/* Framed door */}
      <DoorFrame position={BEDROOM_DOOR_POS} rotationY={-Math.PI / 2} doorColor="#2A1B12" open={0} />
      {/* Boot prints pausing outside door */}
      <BootPrintIndent position={[3.0, 0, -1.5]} rotationY={Math.PI / 2} />
      <BootPrintIndent position={[2.6, 0, -1.5]} rotationY={Math.PI / 2} />
      {/* Framed picture on wall */}
      <mesh position={[-4.3, 2.0, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.2, 1.6]} />
        <meshStandardMaterial color="#3A3020" roughness={0.7} />
      </mesh>
      <mesh position={[-4.28, 2.0, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.0, 1.4]} />
        <meshStandardMaterial color="#8A6A3A" roughness={0.6} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Set 4: Day Five Horror
// ---------------------------------------------------------------------------
const Set4: React.FC<{ frame: number }> = ({ frame }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#17223C", "#222C48"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#241A10", "#342418"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A2E18", "#2A1810", "#6A4A2E"), []);
  return (
    <group>
      <EnclosedRoom w={9} d={9} h={3.2} floorTex={floorTex} wallTex={wallTex} />
      {/* Carpet rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>
      {/* Bed */}
      <group position={[0, 0, -3.5]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.3, 3.4]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.1, -1.6]} castShadow>
          <boxGeometry args={[2.6, 1.8, 0.15]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.4, 0.35, 3.2]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.82, 0.3]} castShadow>
          <boxGeometry args={[2.3, 0.12, 2.6]} />
          <meshStandardMaterial color="#3A5A8A" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.88, -1.2]} castShadow>
          <boxGeometry args={[1.6, 0.18, 0.7]} />
          <meshStandardMaterial color="#F0E8D8" roughness={0.85} />
        </mesh>
      </group>
      {/* Jett shocked under blanket (reclined) */}
      <group position={[JETT_BED_HEAD_POS[0], 0.85, JETT_BED_HEAD_POS[2] - 0.2]} rotation={[-0.9, 0, 0]}>
        <DressedCharacter def={JETT_DEF} position={[0, 0, 0]} rotationY={0} frame={frame} idle={0.15} />
      </group>
      {/* Door swung open on hinges showing dark hallway */}
      <DoorFrame position={BEDROOM_DOOR_POS} rotationY={-Math.PI / 2} doorColor="#2A1B12" open={1} />
      {/* Dark wood hallway beyond door */}
      <group position={[5.5, 0, -1.5]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
          <planeGeometry args={[4, 4]} />
          <meshStandardMaterial map={woodTex} roughness={0.7} />
        </mesh>
        {/* hallway walls */}
        <mesh position={[0, 1.6, -2]}>
          <boxGeometry args={[4, 3.2, 0.1]} />
          <meshStandardMaterial color="#1A1F33" roughness={0.9} />
        </mesh>
        <mesh position={[-2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[4, 3.2, 0.1]} />
          <meshStandardMaterial color="#1A1F33" roughness={0.9} />
        </mesh>
        {/* linen closet */}
        <mesh position={[1.5, 1.0, -1.8]}>
          <boxGeometry args={[1.2, 2.0, 0.6]} />
          <meshStandardMaterial color="#2A2418" roughness={0.8} />
        </mesh>
        <mesh position={[1.5, 1.0, -1.5]}>
          <boxGeometry args={[1.0, 1.8, 0.05]} />
          <meshStandardMaterial color="#3A2E20" roughness={0.7} />
        </mesh>
      </group>
      {/* Crisp boot-print indentations crossing carpet toward bed facing away */}
      {[
        [2.8, -1.5], [2.0, -1.8], [1.2, -2.2], [0.4, -2.6], [-0.4, -3.0], [-1.2, -3.3],
      ].map((p, i) => (
        <BootPrintIndent key={i} position={[p[0], 0, p[1]]} rotationY={Math.PI + 0.2} />
      ))}
      {/* Wet pale-cyan bare footprints trailing down hallway toward threshold */}
      {[
        [4.5, -1.0], [4.0, -1.2], [3.6, -1.5], [3.3, -2.0], [3.0, -2.6],
      ].map((p, i) => (
        <BareFootprint key={"w" + i} position={[p[0], 0, p[1]]} rotationY={Math.PI * 0.9} scale={0.85} />
      ))}
      {/* Nightstand lamp */}
      <mesh position={[2.2, 0.35, -2.5]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[2.2, 1.05, -2.5]}>
        <coneGeometry args={[0.22, 0.4, 16]} />
        <meshStandardMaterial color="#FFD9A6" emissive="#FFB45C" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      <pointLight position={[2.2, 1.1, -2.5]} color="#FFB45C" intensity={14} distance={8} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Set 5: Threshold Stomp & Retreat
// ---------------------------------------------------------------------------
const Set5: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#17223C", "#222C48"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#241A10", "#342418"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A2E18", "#2A1810", "#6A4A2E"), []);
  // wind streak particles
  const streaks = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    x: -4 + (i % 6) * 1.4,
    y: 1.5 + (i % 4) * 0.6,
    z: -4 + Math.floor(i / 6) * 1.5,
    phase: i * 0.7,
  })), []);
  return (
    <group>
      <EnclosedRoom w={9} d={9} h={3.2} floorTex={floorTex} wallTex={wallTex} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>
      {/* Bed (background) */}
      <group position={[0, 0, -3.5]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.3, 3.4]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.1, -1.6]} castShadow>
          <boxGeometry args={[2.6, 1.8, 0.15]} />
          <meshStandardMaterial map={woodTex} roughness={0.6} />
        </mesh>
      </group>
      {/* Doorframe foreground */}
      <group position={[3.6, 0, -1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 1.3, 0]}>
          <boxGeometry args={[0.16, 2.6, 0.16]} />
          <meshStandardMaterial color="#2A1B12" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.3, 1.2]}>
          <boxGeometry args={[0.16, 2.6, 0.16]} />
          <meshStandardMaterial color="#2A1B12" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.6, 0.6]}>
          <boxGeometry args={[0.16, 0.16, 1.36]} />
          <meshStandardMaterial color="#2A1B12" roughness={0.7} />
        </mesh>
      </group>
      {/* Bedpost foreground occlusion */}
      <mesh position={[1.2, 1.2, -2.0]}>
        <cylinderGeometry args={[0.08, 0.1, 2.4, 12]} />
        <meshStandardMaterial color="#3A2418" roughness={0.6} />
      </mesh>
      {/* Boot prints shifted into doorway */}
      <BootPrintIndent position={[3.0, 0, -1.5]} rotationY={Math.PI / 2} scale={1.1} />
      <BootPrintIndent position={[2.4, 0, -1.5]} rotationY={Math.PI / 2} />
      {/* Shockwave ring on floorboards */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.7, 0.006, -1.5]}>
        <ringGeometry args={[0.6, 0.9, 48]} />
        <meshBasicMaterial color="#FFD9A6" transparent opacity={0.35 + 0.15 * Math.sin(t * 6)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.7, 0.006, -1.5]}>
        <ringGeometry args={[1.0, 1.25, 48]} />
        <meshBasicMaterial color="#4FD8FF" transparent opacity={0.2 + 0.1 * Math.sin(t * 4)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Wet bare footprints retreating down hallway toward stairs */}
      {[
        [4.0, -1.2], [4.4, -1.6], [4.8, -2.2], [5.2, -3.0], [5.6, -3.8],
      ].map((p, i) => (
        <BareFootprint key={"r" + i} position={[p[0], 0, p[1]]} rotationY={Math.PI * 1.1} scale={0.8} />
      ))}
      {/* Cold wind streak particles */}
      {streaks.map((s, i) => (
        <mesh key={i} position={[s.x + Math.sin(t * 2 + s.phase) * 0.3, s.y, s.z + Math.cos(t * 1.5 + s.phase) * 0.2]}>
          <planeGeometry args={[0.6, 0.02]} />
          <meshBasicMaterial color="#A8D8FF" transparent opacity={0.35} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      {/* Backlit doorway glow */}
      <pointLight position={[6, 2, -1.5]} color="#4FD8FF" intensity={12} distance={8} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Set 6: Day Seven Golden Morning Porch
// ---------------------------------------------------------------------------
const Set6: React.FC<{ frame: number }> = ({ frame }) => {
  const woodTex = useMemo(() => makeWoodPlankTexture("#8A6A3A", "#5A4020", "#AA8A5A"), []);
  const concreteTex = useMemo(() => makeConcreteTexture("#6A6A6A"), []);
  const grassTex = useMemo(() => makeGrassTexture(), []);
  const sidingTex = useMemo(() => makePlasterTexture("#D8C8A8", "#E8D8B8"), []);
  return (
    <group>
      {/* Bright sky dome */}
      <mesh>
        <sphereGeometry args={[60, 32, 16]} />
        <meshBasicMaterial color="#F4C98A" side={THREE.BackSide} toneMapped={false} />
      </mesh>
      {/* Sun */}
      <mesh position={[8, 12, -15]}>
        <sphereGeometry args={[2.5, 24, 16]} />
        <meshBasicMaterial color="#FFF0D0" toneMapped={false} />
      </mesh>
      <mesh position={[8, 12, -15]}>
        <sphereGeometry args={[5, 16, 12]} />
        <meshBasicMaterial color="#FFD97A" transparent opacity={0.18} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Ground / yard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial map={grassTex} roughness={0.9} />
      </mesh>
      {/* Driveway / street in distance */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, -12]} receiveShadow>
        <planeGeometry args={[6, 40]} />
        <meshStandardMaterial color="#5A5A5A" roughness={0.8} />
      </mesh>
      {/* House siding */}
      <mesh position={[0, 2.5, -6]} receiveShadow castShadow>
        <boxGeometry args={[10, 5, 0.3]} />
        <meshStandardMaterial map={sidingTex} roughness={0.8} />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 5.3, -6]} castShadow>
        <boxGeometry args={[10.6, 0.6, 4]} />
        <meshStandardMaterial color="#6A4020" roughness={0.7} />
      </mesh>
      {/* Porch */}
      <mesh position={[0, 0.15, -3.5]} receiveShadow castShadow>
        <boxGeometry args={[6, 0.3, 3]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      {/* Porch pillars */}
      {[-2.5, 2.5].map((x) => (
        <mesh key={x} position={[x, 1.6, -2.2]} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 3.2, 16]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.5} />
        </mesh>
      ))}
      {/* Side railings (outside center camera corridor) */}
      {[-2.4, 2.4].map((x) => (
        <mesh key={x} position={[x, 1.1, -2.0]}>
          <boxGeometry args={[0.12, 0.12, 4.6]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.5} />
        </mesh>
      ))}
      {[-2.4, 2.4].map((x) => (
        <mesh key={"top" + x} position={[x, 1.1, -2.0]}>
          <boxGeometry args={[0.12, 0.12, 4.6]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.5} />
        </mesh>
      ))}
      {/* Door (unlocked/open) */}
      <DoorFrame position={[0, 0, -5.85]} doorColor="#6A4020" open={0.6} withKnob={true} />
      {/* Concrete steps */}
      <mesh position={[0, 0.08, -2.0]} receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.16, 1.2]} />
        <meshStandardMaterial map={concreteTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.08, -0.6]} receiveShadow castShadow>
        <boxGeometry args={[3.0, 0.16, 1.2]} />
        <meshStandardMaterial map={concreteTex} roughness={0.85} />
      </mesh>
      {/* Jett grounded on porch deck */}
      <DressedCharacter def={JETT_DEF} position={PORCH_JETT_POS} rotationY={0} frame={frame} idle={0.4} />
      {/* Last boot print in wet concrete facing away toward street */}
      <BootPrintIndent position={PORCH_BOOT_PRINT} rotationY={Math.PI} scale={1.05} color="#1A1A1A" />
      {/* Wet concrete puddle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1.0]}>
        <circleGeometry args={[0.9, 32]} />
        <meshStandardMaterial color="#8A9AAA" transparent opacity={0.35} roughness={0.3} metalness={0.1} />
      </mesh>
      {/* Bushes */}
      {[-4, 4].map((x) => (
        <group key={x} position={[x, 0, -3]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <sphereGeometry args={[1.0, 16, 12]} />
            <meshStandardMaterial color="#2A6A3A" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export const StorySets: React.FC = () => {
  const frame = useCurrentFrame();
  const setIndex = getSetIndex(frame);

  return (
    <group>
      {setIndex === 0 && <Set1 frame={frame} />}
      {setIndex === 1 && <Set2 frame={frame} />}
      {setIndex === 2 && <Set3 frame={frame} />}
      {setIndex === 3 && <Set4 frame={frame} />}
      {setIndex === 4 && <Set5 frame={frame} />}
      {setIndex === 5 && <Set6 frame={frame} />}
    </group>
  );
};