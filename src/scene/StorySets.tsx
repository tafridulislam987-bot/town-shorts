import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { useCurrentFrame } from "remotion";
import { FPS } from "../styleConfig";
import { getShotAtFrame as getShot, getShotProgress } from "./shots";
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
} from "./roomTextures";

// ---------------------------------------------------------------------------
// Footprints
// ---------------------------------------------------------------------------

const BootPrintIndent: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  color?: string;
}> = ({ position, rotationY = 0, scale = 1, color = "#0A0C14" }) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
    <mesh position={[0, 0.004, -0.26]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.2, 0.16]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
    <mesh position={[0, 0.004, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.24, 0.38]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
    <mesh position={[0, 0.004, -0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.12, 0.1]} />
      <meshStandardMaterial color={color} roughness={1} metalness={0} />
    </mesh>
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
  opacity?: number;
}> = ({ position, rotationY = 0, scale = 1, color = "#B8F0FF", opacity = 0.55 }) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
    <mesh position={[0, 0.004, -0.16]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.16, 0.14]} />
      <meshStandardMaterial color={color} transparent opacity={opacity} roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.004, 0.06]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.2, 0.22]} />
      <meshStandardMaterial color={color} transparent opacity={opacity} roughness={0.4} />
    </mesh>
    {[-0.1, -0.05, 0, 0.05, 0.1].map((x, i) => (
      <mesh key={i} position={[x, 0.004, 0.22]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.025 + (i === 2 ? 0.005 : 0), 12]} />
        <meshStandardMaterial color={color} transparent opacity={opacity * 0.9} roughness={0.4} />
      </mesh>
    ))}
  </group>
);

// ---------------------------------------------------------------------------
// Door frame
// ---------------------------------------------------------------------------

const DoorFrame: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  width?: number;
  height?: number;
  doorColor?: string;
  open?: number;
  withKnob?: boolean;
}> = ({ position, rotationY = 0, width = 1.2, height = 2.6, doorColor = "#3A2418", open = 0, withKnob = true }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[-width / 2 - 0.06, height / 2, 0]} castShadow>
      <boxGeometry args={[0.12, height + 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    <mesh position={[width / 2 + 0.06, height / 2, 0]} castShadow>
      <boxGeometry args={[0.12, height + 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    <mesh position={[0, height + 0.06, 0]} castShadow>
      <boxGeometry args={[width + 0.24, 0.12, 0.16]} />
      <meshStandardMaterial color="#2A1B12" roughness={0.7} />
    </mesh>
    <group position={[-width / 2, 0.0, 0]} rotation={[0, open * 1.35, 0]}>
      <mesh position={[width / 2, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.08]} />
        <meshStandardMaterial color={doorColor} roughness={0.6} />
      </mesh>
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

const RESIDENT_DEF: ActorDef = {
  key: "scholar",
  prefix: "Scholar",
  file: "models/scholar.glb",
  face: "scholar",
  position: [0, 0, 0],
  rotationY: 0,
  scale: 0.765,
  phase: 2,
};

const DressedCharacter: React.FC<{
  def: ActorDef;
  position: [number, number, number];
  rotationY?: number;
  frame: number;
  idle?: number;
  rotation?: [number, number, number];
}> = ({ def, position, rotationY = 0, frame, idle = 1, rotation }) => {
  const gltf = useLoader(GLTFLoader, staticFile(def.file));
  const root = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    dressActor(cloned, def);
    cloned.scale.setScalar(def.scale);
    return cloned;
  }, [gltf, def]);

  const parts = useMemo(() => {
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
  const expr = shot.expression as "smile" | "worried" | "shocked" | "neutral" | "soft_smile" | "angry" | "scared" | "sad" | "eyes-closed";
  const blink = frame % 105 < 3;
  const t = frame / FPS;
  const isPorch = shot.scene === "porch_morning" || shot.scene === "porch_night";
  const isShocked = expr === "shocked";

  const faceMesh = root.getObjectByName(def.prefix + "_Face") as THREE.Mesh | null;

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
    } else if (expr === "smile" || expr === "soft_smile") {
      pose.headRotY = Math.sin(t * 1.4) * 0.06;
      pose.leftArmRotX = -0.08 + Math.sin(t * 1.7) * 0.05;
      pose.rightArmRotX = -0.08 + Math.sin(t * 1.7 + 1) * 0.05;
    } else {
      pose.headRotY = Math.sin(t * 1.4) * 0.06;
      pose.leftArmRotX = -0.08 + Math.sin(t * 1.7) * 0.05;
      pose.rightArmRotX = -0.08 + Math.sin(t * 1.7 + 1) * 0.05;
    }
  } else if (def.key === "wizard") {
    const sweep = Math.sin(t * 2.5);
    pose.torsoRotX = 0.25;
    pose.headRotX = 0.1;
    pose.leftArmRotX = -0.6 - sweep * 0.4;
    pose.leftArmRotZ = -0.2;
    pose.rightArmRotX = -0.9 + sweep * 0.6;
    pose.rightArmRotZ = 0.25;
    pose.breatheOffset = 0.015 * Math.sin(t * 1.8 + def.phase);
  } else {
    // resident (noob): worried, arms tucked
    pose.headRotX = -0.1;
    pose.leftArmRotX = -0.3;
    pose.rightArmRotX = -0.3;
    pose.leftArmRotZ = 0.2;
    pose.rightArmRotZ = -0.2;
    pose.breatheOffset = 0.012 * Math.sin(t * 1.8 + def.phase);
  }

  applyPose(parts, pose);

  const breathe = pose.breatheOffset;
  root.position.set(position[0], position[1] + breathe, position[2]);
  root.rotation.set(rotation ? rotation[0] : 0, rotationY + Math.sin(t * 1.2) * 0.02 * idle, rotation ? rotation[1] : 0);
  if (rotation) root.rotation.z = rotation[2];

  if (faceMesh) {
    faceMesh.scale.y = blink ? 0.15 : 1;
  }
  if (faceMesh && faceMesh.material) {
    const mat = faceMesh.material as THREE.MeshBasicMaterial;
    const tex = makeFaceTexture(def.face, expr);
    mat.map = tex;
    mat.needsUpdate = true;
  }

  return <primitive object={root} />;
};

// ---------------------------------------------------------------------------
// Scene: hallway_intro
// ---------------------------------------------------------------------------

const HallwayIntro: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2238", "#222C48"), []);
  return (
    <group>
      <color attach="background" args={["#0c1428"]} />
      <hemisphereLight color="#3b5180" groundColor="#111522" intensity={0.9} />
      <directionalLight color="#9cb8f0" intensity={1.4} position={[2, 5, 3]} castShadow />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, -5]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* framed closed bedroom door */}
      <DoorFrame position={[0, 0, -4.92]} doorColor="#3A2418" open={0} />
      {/* left/right plaster walls */}
      <mesh position={[-2.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* baseboards */}
      <mesh position={[0, 0.06, -4.98]}>
        <boxGeometry args={[6, 0.12, 0.04]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      {/* runner rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[1.3, 7]} />
        <meshStandardMaterial color="#5A1A1A" roughness={0.9} />
      </mesh>
      {/* boot prints marching */}
      {Array.from({ length: 6 }).map((_, i) => {
        const z = -3.8 + (i * 5.6) / 5;
        const visible = progress > i / 6;
        if (!visible) return null;
        return (
          <group key={i}>
            <BootPrintIndent position={[-0.22, 0, z]} rotationY={0} />
            <BootPrintIndent position={[0.22, 0, z]} rotationY={0} />
          </group>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: kitchen_fridge
// ---------------------------------------------------------------------------

const KitchenFridge: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const doorAngle = progress * (Math.PI / 180) * 75;
  const floorTex = useMemo(() => makeWoodPlankTexture("#4A3020", "#2A1A10", "#6A4A30"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2238", "#222C48"), []);
  return (
    <group>
      <color attach="background" args={["#0c1428"]} />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 5]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, -2.5]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* left/right walls */}
      <mesh position={[-3, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[3, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* fridge body */}
      <mesh position={[-0.3, 1.1, -1.8]} castShadow receiveShadow>
        <boxGeometry args={[1.2, 2.2, 0.9]} />
        <meshStandardMaterial color="#D8DCE8" roughness={0.4} metalness={0.3} />
      </mesh>
      {/* hinged door */}
      <group position={[-0.9, 0, -1.35]} rotation={[0, -doorAngle, 0]}>
        <mesh position={[0.6, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 2.2, 0.08]} />
          <meshStandardMaterial color="#E8ECF4" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[1.1, 1.1, 0.06]}>
          <sphereGeometry args={[0.05, 12, 8]} />
          <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      {/* interior warm light */}
      <pointLight position={[-0.3, 1.2, -1.7]} color="#ffd28a" intensity={4.0} distance={6} decay={2} />
      {/* boot prints */}
      <BootPrintIndent position={[-0.25, 0.02, -0.75]} rotationY={Math.PI} />
      <BootPrintIndent position={[0.2, 0.02, -0.75]} rotationY={Math.PI} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: porch_night
// ---------------------------------------------------------------------------

const PorchNight: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const lampOn = progress > 0.5;
  return (
    <group>
      <color attach="background" args={["#0c1428"]} />
      {/* ground grass */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.25, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#1A2A14" roughness={0.9} />
      </mesh>
      {/* porch deck */}
      <mesh position={[0, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[5.2, 0.12, 2.4]} />
        <meshStandardMaterial color="#4A3020" roughness={0.7} />
      </mesh>
      {/* house facade back wall */}
      <mesh position={[0, 1.6, -1.2]} receiveShadow castShadow>
        <boxGeometry args={[6, 3.2, 0.2]} />
        <meshStandardMaterial color="#1A1F2E" roughness={0.85} />
      </mesh>
      {/* front door */}
      <DoorFrame position={[0, 0, -1.14]} doorColor="#2A1B12" open={0} />
      {/* doormat */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, -0.45]} receiveShadow>
        <planeGeometry args={[1.2, 0.7]} />
        <meshStandardMaterial color="#3A2418" roughness={0.9} />
      </mesh>
      {/* mullioned windows */}
      {[-1.65, 1.65].map((x) => (
        <group key={x} position={[x, 1.45, -1.12]}>
          <mesh>
            <boxGeometry args={[1.0, 1.4, 0.1]} />
            <meshStandardMaterial color="#FFBC66" emissive="#FFBC66" emissiveIntensity={1.2} toneMapped={false} />
          </mesh>
          {/* 4 mullions */}
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[0.06, 1.4, 0.04]} />
            <meshStandardMaterial color="#1A1208" />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[1.0, 0.06, 0.04]} />
            <meshStandardMaterial color="#1A1208" />
          </mesh>
          <mesh position={[-0.25, 0, 0.06]}>
            <boxGeometry args={[0.04, 1.4, 0.04]} />
            <meshStandardMaterial color="#1A1208" />
          </mesh>
          <mesh position={[0.25, 0, 0.06]}>
            <boxGeometry args={[0.04, 1.4, 0.04]} />
            <meshStandardMaterial color="#1A1208" />
          </mesh>
        </group>
      ))}
      {/* porch lamp: bracket + housing + glowing glass */}
      <mesh position={[0, 2.6, -0.95]} castShadow>
        <boxGeometry args={[0.06, 0.35, 0.06]} />
        <meshStandardMaterial color="#1A1208" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.35, -0.95]} castShadow>
        <boxGeometry args={[0.22, 0.28, 0.22]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.35, -0.95]}>
        <boxGeometry args={[0.16, 0.22, 0.16]} />
        <meshStandardMaterial color="#FFE8B0" emissive="#FFCB77" emissiveIntensity={lampOn ? 2.4 : 0.2} toneMapped={false} />
      </mesh>
      {lampOn && <pointLight position={[0, 2.35, -0.95]} color="#ffcb77" intensity={4.5} distance={8} decay={2} />}
      {/* side railings */}
      {[-2.4, 2.4].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]}>
          <boxGeometry args={[0.1, 1.0, 2.4]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: hallway_resident
// ---------------------------------------------------------------------------

const HallwayResident: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2238", "#222C48"), []);
  return (
    <group>
      <color attach="background" args={["#0c1428"]} />
      <hemisphereLight color="#3b5180" groundColor="#111522" intensity={0.9} />
      <directionalLight color="#9cb8f0" intensity={1.4} position={[2, 5, 3]} castShadow />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* back wall with open doorway */}
      <mesh position={[0, 1.6, -5]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-2.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <DoorFrame position={[0, 0, -4.92]} doorColor="#3A2418" open={1} />
      {/* runner rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[1.3, 7]} />
        <meshStandardMaterial color="#5A1A1A" roughness={0.9} />
      </mesh>
      {/* resident pressed against left wall */}
      <DressedCharacter def={RESIDENT_DEF} position={[-1.55, 0, -1.0]} rotationY={Math.PI / 2} frame={frame} idle={0.2} />
      {/* boot prints down center fading out */}
      {progress < 0.9 && (
        <group>
          {[-3.8, -4.2, -4.6, -4.9].map((z, i) => (
            <group key={i}>
              <BootPrintIndent position={[-0.1, 0, z]} rotationY={0} />
              <BootPrintIndent position={[0.1, 0, z]} rotationY={0} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: vance_room
// ---------------------------------------------------------------------------

const VanceRoom: React.FC<{ frame: number }> = ({ frame }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#4A3020", "#2A1A10", "#6A4A30"), []);
  const wallTex = useMemo(() => makePlasterTexture("#2A3450", "#344060"), []);
  return (
    <group>
      <color attach="background" args={["#1a2840"]} />
      <hemisphereLight color="#2A3A6A" groundColor="#2A1E14" intensity={0.5} />
      <directionalLight color="#A8B8FF" intensity={1.8} position={[5, 9, 7]} castShadow />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, -2.8]} receiveShadow castShadow>
        <planeGeometry args={[8, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-4, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[4, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* Vance */}
      <DressedCharacter def={VANCE_DEF} position={[-0.3, 0, -0.5]} rotationY={0.3} frame={frame} idle={0.6} />
      {/* broom attached to right hand pivot, bristles touching floor */}
      <group position={[1.0, 1.6, -0.15]} rotation={[0.35, 0.3, 0.1]}>
        <mesh castShadow position={[0, -0.55, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 1.1, 8]} />
          <meshStandardMaterial color="#6B3D27" roughness={0.8} />
        </mesh>
        <mesh castShadow position={[0, -1.12, 0]}>
          <boxGeometry args={[0.7, 0.12, 0.18]} />
          <meshStandardMaterial color="#D2A65A" roughness={0.9} />
        </mesh>
      </group>
      {/* dusty boot prints */}
      {[0.4, 0.6, 0.9, 1.2].map((x, i) => (
        <BootPrintIndent key={i} position={[x, 0, -0.2 + i * 0.2]} rotationY={0.1} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: vance_yard_broom
// ---------------------------------------------------------------------------

const VanceYardBroom: React.FC<{ frame: number }> = () => {
  const grassTex = useMemo(() => makeGrassTexture(), []);
  return (
    <group>
      <color attach="background" args={["#cde6ff"]} />
      <hemisphereLight color="#FFF2D1" groundColor="#4A6A2A" intensity={1.0} />
      <directionalLight color="#fff2d1" intensity={2.4} position={[4, 8, 6]} castShadow />
      {/* grass ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial map={grassTex} roughness={0.9} />
      </mesh>
      {/* grass tufts */}
      {Array.from({ length: 18 }).map((_, i) => {
        const x = (i % 6 - 2.5) * 1.2 + (i % 2) * 0.4;
        const z = Math.floor(i / 6) * 1.6 - 2.0;
        return (
          <mesh key={i} position={[x, 0.05, z]}>
            <coneGeometry args={[0.06, 0.18, 6]} />
            <meshStandardMaterial color="#3A7A3A" roughness={0.9} />
          </mesh>
        );
      })}
      {/* wooden fence along -Z */}
      <mesh position={[0, 0.6, -6]} receiveShadow castShadow>
        <boxGeometry args={[12, 1.2, 0.15]} />
        <meshStandardMaterial color="#6A4020" roughness={0.7} />
      </mesh>
      {/* fence posts */}
      {[-4, -2, 0, 2, 4].map((x) => (
        <mesh key={x} position={[x, 1.0, -6]} castShadow>
          <boxGeometry args={[0.12, 2.0, 0.18]} />
          <meshStandardMaterial color="#4A2E18" roughness={0.7} />
        </mesh>
      ))}
      {/* broken broom half A (thicker, laid flat) */}
      <mesh position={[-0.5, 0.04, 0.1]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.2, 8]} />
        <meshStandardMaterial color="#6B3D27" roughness={0.8} />
      </mesh>
      {/* broken broom half B + wide bristle head (laid flat) */}
      <mesh position={[0.55, 0.04, -0.1]} rotation={[Math.PI / 2, 0, -0.5]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 1.0, 8]} />
        <meshStandardMaterial color="#6B3D27" roughness={0.8} />
      </mesh>
      <mesh position={[1.0, 0.04, -0.25]} rotation={[Math.PI / 2, 0, -0.5]} castShadow>
        <boxGeometry args={[0.8, 0.14, 0.22]} />
        <meshStandardMaterial color="#D2A65A" roughness={0.9} />
      </mesh>
      {/* jagged splintered break gap */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.16, 0.1, 0.16]} />
        <meshStandardMaterial color="#2A1A10" roughness={0.9} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: vance_window_snow
// ---------------------------------------------------------------------------

const VanceWindowSnow: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const skyTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return null;
    const g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#132447');
    g.addColorStop(1, '#091124');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);
  return (
    <group>
      <color attach="background" args={["#132447"]} />
      {skyTex && (
        <mesh position={[0, 4, -8]}>
          <planeGeometry args={[30, 20]} />
          <meshBasicMaterial map={skyTex} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      <hemisphereLight color="#3b5180" groundColor="#0a1226" intensity={0.6} />
      <directionalLight color="#9cb8f0" intensity={1.2} position={[2, 5, 3]} castShadow />
      {/* crescent moon */}
      <mesh position={[4, 6, -7]}>
        <sphereGeometry args={[0.6, 16, 12]} />
        <meshBasicMaterial color="#E8F0FF" toneMapped={false} />
      </mesh>
      <mesh position={[4.25, 6.05, -6.9]}>
        <sphereGeometry args={[0.5, 16, 12]} />
        <meshBasicMaterial color="#132447" toneMapped={false} />
      </mesh>
      {/* dark fence/pine silhouettes at z=-3.5 */}
      <mesh position={[0, 0.6, -3.5]}>
        <boxGeometry args={[12, 1.2, 0.1]} />
        <meshBasicMaterial color="#05080F" />
      </mesh>
      {[-3, -1, 1.5, 3.5].map((x, i) => (
        <mesh key={i} position={[x, 1.6, -3.5]}>
          <coneGeometry args={[0.7, 3.2, 6]} />
          <meshBasicMaterial color="#05080F" />
        </mesh>
      ))}
      {/* snow ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 6]} />
        <meshStandardMaterial color="#c8d8ee" roughness={0.9} />
      </mesh>
      {/* dark indented boot prints circling */}
      {[
        [-1.6, -0.5], [-0.8, -0.8], [0, -1.2], [0.8, -1.0], [1.6, -0.5],
      ].map((p, i) => (
        <BootPrintIndent key={i} position={[p[0], 0.01, p[1]]} rotationY={0} color="#1A2A3A" />
      ))}
      {/* falling snow particles */}
      {Array.from({ length: 70 }).map((_, i) => {
        const x = ((i * 37) % 20) - 10;
        const z = ((i * 53) % 12) - 6;
        const y = (t * 2 + i * 0.37) % 6;
        return (
          <mesh key={i} position={[x * 0.4, 6 - y, z * 0.4]}>
            <sphereGeometry args={[0.03, 6, 6]} />
            <meshBasicMaterial color="#FFFFFF" transparent opacity={0.7} toneMapped={false} />
          </mesh>
        );
      })}
      {/* window frame foreground overlay at z=2.6 */}
      <group position={[0, 0, 2.6]}>
        <mesh position={[-1.2, 1.2, 0]}>
          <boxGeometry args={[0.04, 2.4, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
        <mesh position={[1.2, 1.2, 0]}>
          <boxGeometry args={[0.04, 2.4, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
        <mesh position={[0, 2.4, 0]}>
          <boxGeometry args={[2.4, 0.04, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.4, 0.04, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
        {/* mullion cross (thin) */}
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[0.04, 2.4, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[2.4, 0.04, 0.04]} />
          <meshStandardMaterial color="#1A1208" />
        </mesh>
      </group>
      <pointLight position={[0, 2, -1]} color="#9cb8f0" intensity={1.5} distance={6} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: bedroom
// ---------------------------------------------------------------------------

const Bedroom: React.FC<{ frame: number }> = ({ frame }) => {
  const shot = getShot(frame);
  const progress = getShotProgress(frame);
  const t = frame / FPS;
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#1B2238", "#2A3352"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#2A1E14", "#3A2820"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A2E18", "#2A1810", "#6A4A2E"), []);

  const doorOpen = shot.id === "shot_13" ? progress : (parseInt(shot.id.split("_")[1] || "0") >= 13 ? 1 : 0);
  const curtainAmp = shot.id === "shot_18" ? 0.4 : 0.1;

  return (
    <group>
      <color attach="background" args={["#0A0E20"]} />
      <hemisphereLight color="#A6C4FF" groundColor="#5A3B2B" intensity={0.6} />
      <directionalLight color="#FFD9A6" intensity={2.0} position={[5, 9, 8]} castShadow />
      <pointLight position={[2.2, 1.1, -2.5]} color="#FFB45C" intensity={18} distance={8} decay={2} />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[5, 5]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[4, 4]} />
        <meshStandardMaterial map={carpetTex} roughness={0.95} />
      </mesh>
      {/* back wall */}
      <mesh position={[0, 1.6, -2.5]} receiveShadow castShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* left/right walls */}
      <mesh position={[-2.5, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.5, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[5, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* bed */}
      <mesh position={[-0.55, 0.16, -0.7]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.32, 3.4]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[-0.55, 0.9, -1.75]} castShadow>
        <boxGeometry args={[2.6, 1.8, 0.15]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[-0.55, 0.435, -0.7]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.23, 3.2]} />
        <meshStandardMaterial color="#E8DCC8" roughness={0.8} />
      </mesh>
      <mesh position={[-0.55, 0.62, -1.45]} castShadow>
        <boxGeometry args={[1.6, 0.18, 0.7]} />
        <meshStandardMaterial color="#F0E8D8" roughness={0.85} />
      </mesh>
      {/* raised folded blue blanket covering chest/shoulders down to feet */}
      <mesh position={[-0.55, 0.67, -0.05]} castShadow>
        <boxGeometry args={[2.3, 0.22, 2.2]} />
        <meshStandardMaterial color="#3A5A8A" roughness={0.9} />
      </mesh>
      {/* Jett reclined (head & shoulders at pillow, not feet) */}
      <group position={[-0.55, 0.6, 0.6]} rotation={[-1.1, 0, 0]}>
        <DressedCharacter def={JETT_DEF} position={[0, 0, 0]} rotationY={0} frame={frame} idle={0.3} />
      </group>
      {/* photo prop for sad shot */}
      {shot.id === "shot_9" && (
        <mesh position={[-0.55, 0.95, -1.0]} castShadow>
          <boxGeometry args={[0.4, 0.5, 0.05]} />
          <meshStandardMaterial color="#8A6A3A" roughness={0.6} />
        </mesh>
      )}
      {/* window with curtains */}
      <group position={[-1.35, 1.5, -2.52]}>
        <mesh>
          <boxGeometry args={[1.4, 1.6, 0.1]} />
          <meshStandardMaterial color="#05081D" />
        </mesh>
        <mesh position={[-0.35, 0, 0.06]} rotation={[0, 0, Math.sin(t * 4) * curtainAmp]}>
          <planeGeometry args={[0.6, 1.6]} />
          <meshStandardMaterial color="#D8DCC8" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0.35, 0, 0.06]} rotation={[0, 0, -Math.sin(t * 4 + 1) * curtainAmp]}>
          <planeGeometry args={[0.6, 1.6]} />
          <meshStandardMaterial color="#D8DCC8" transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* door hinged */}
      <DoorFrame position={[0.9, 0, -2.54]} rotationY={0} width={0.9} height={2.6} doorColor="#2A1B12" open={doorOpen} />
      {/* bedside floor boot prints (shots 14 & 16) */}
      <BootPrintIndent position={[0.42, 0.02, -0.7]} rotationY={-Math.PI / 2} />
      <BootPrintIndent position={[0.74, 0.02, -0.7]} rotationY={-Math.PI / 2} />
      {/* nightstand */}
      <mesh position={[2.2, 0.35, -2.5]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.7, 0.7]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      {/* lamp base, stem, shade resting on nightstand */}
      <mesh position={[2.2, 0.74, -2.5]} castShadow>
        <cylinderGeometry args={[0.12, 0.16, 0.08, 16]} />
        <meshStandardMaterial color="#3A2418" roughness={0.6} />
      </mesh>
      <mesh position={[2.2, 1.0, -2.5]} castShadow>
        <cylinderGeometry args={[0.05, 0.05, 0.5, 12]} />
        <meshStandardMaterial color="#8A6A3A" roughness={0.5} />
      </mesh>
      <mesh position={[2.2, 1.32, -2.5]}>
        <coneGeometry args={[0.26, 0.3, 16]} />
        <meshStandardMaterial color="#FFD9A6" emissive="#FFB45C" emissiveIntensity={2} toneMapped={false} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: doorknob
// ---------------------------------------------------------------------------

const Doorknob: React.FC<{ frame: number }> = ({ frame }) => {
  const progress = getShotProgress(frame);
  const angle = -progress * Math.PI * 2;
  return (
    <group>
      <color attach="background" args={["#0A0E20"]} />
      <pointLight position={[0, 1, 2]} color="#FFD9A6" intensity={8} distance={6} decay={2} />
      {/* framed door panel with hinges */}
      <mesh position={[-0.7, 1.3, -0.05]} castShadow>
        <boxGeometry args={[0.08, 2.6, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[0.7, 1.3, -0.05]} castShadow>
        <boxGeometry args={[0.08, 2.6, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.65, -0.05]} castShadow>
        <boxGeometry args={[1.48, 0.12, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.02, -0.05]} castShadow>
        <boxGeometry args={[1.48, 0.06, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      {/* rosette */}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.04, 32]} />
        <meshStandardMaterial color="#B8893A" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* turning knob */}
      <group position={[0, 1.0, 0]} rotation={[0, angle, 0]}>
        <mesh>
          <sphereGeometry args={[0.18, 24, 16]} />
          <meshStandardMaterial color="#C99B47" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.12]}>
          <boxGeometry args={[0.06, 0.04, 0.12]} />
          <meshStandardMaterial color="#C99B47" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      {/* keyplate */}
      <mesh position={[0, 0.7, 0.02]}>
        <boxGeometry args={[0.12, 0.25, 0.02]} />
        <meshStandardMaterial color="#C99B47" metalness={0.9} roughness={0.2} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: hallway_wet
// ---------------------------------------------------------------------------

const HallwayWet: React.FC<{ frame: number }> = ({ frame }) => {
  const shot = getShot(frame);
  const progress = getShotProgress(frame);
  const t = frame / FPS;
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makePlasterTexture("#17223C", "#222C48"), []);

  return (
    <group>
      <color attach="background" args={["#0c1428"]} />
      <hemisphereLight color="#3b5180" groundColor="#111522" intensity={0.9} />
      <directionalLight color="#9cb8f0" intensity={1.4} position={[2, 5, 3]} castShadow />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* walls */}
      <mesh position={[0, 1.6, -5]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-2.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* linen closet recessed on left wall */}
      <mesh position={[-1.6, 1.0, -1.2]} castShadow>
        <boxGeometry args={[0.8, 2.0, 0.6]} />
        <meshStandardMaterial color="#2A2418" roughness={0.8} />
      </mesh>
      {/* stairs at end of hall */}
      <mesh position={[2.6, 0.4, -4.0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.8, 2.0]} />
        <meshStandardMaterial color="#3A2418" roughness={0.7} />
      </mesh>
      <mesh position={[-1.6, 1.0, -0.9]} castShadow>
        <boxGeometry args={[0.7, 1.8, 0.05]} />
        <meshStandardMaterial color="#3A2E20" roughness={0.7} />
      </mesh>
      {/* pale wet bare footprints down center */}
      {Array.from({ length: 8 }).map((_, i) => {
        const z = -3.8 + (i * 5.0) / 7;
        if (shot.id === "shot_20") {
          // retreat: shift backward
          return <BareFootprint key={i} position={[i % 2 === 0 ? -0.16 : 0.16, 0.02, z - progress * 2.0]} rotationY={Math.PI} scale={0.85} />;
        }
        return <BareFootprint key={i} position={[i % 2 === 0 ? -0.16 : 0.16, 0.02, z]} rotationY={0} scale={0.85} />;
      })}
      {/* shot 19: boot prints on threshold + dust ring */}
      {shot.id === "shot_19" && (
        <group>
          <BootPrintIndent position={[-0.1, 0, 0.2]} rotationY={Math.PI} scale={1.1} />
          <BootPrintIndent position={[0.1, 0, 0.2]} rotationY={Math.PI} scale={1.1} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.2]} scale={1 + progress * 0.8}>
            <ringGeometry args={[0.4, 0.7, 48]} />
            <meshBasicMaterial color="#FFD9A6" transparent opacity={0.4 * (1 - progress * 0.5)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0.2]} scale={1 + progress * 1.2}>
            <ringGeometry args={[0.8, 1.1, 48]} />
            <meshBasicMaterial color="#4FD8FF" transparent opacity={0.25 * (1 - progress * 0.5)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      )}
      {/* shot 17: squelch creep handled by progress-based count already (all shown) */}
      {/* mist for retreat */}
      {shot.id === "shot_20" && (
        <mesh position={[0, 0.5, -4.5]}>
          <planeGeometry args={[6, 2]} />
          <meshBasicMaterial color="#A8D8FF" transparent opacity={0.15 + 0.1 * Math.sin(t * 3)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: hallway_morning
// ---------------------------------------------------------------------------

const HallwayMorning: React.FC = () => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#1F130C", "#5A3A26"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2238", "#222C48"), []);
  return (
    <group>
      <color attach="background" args={["#ffe8be"]} />
      <hemisphereLight color="#FFD9A6" groundColor="#4A6A2A" intensity={1.0} />
      <directionalLight color="#ffd794" intensity={2.6} position={[4, 6, 3]} castShadow />
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 10]} />
        <meshStandardMaterial map={floorTex} roughness={0.7} />
      </mesh>
      {/* walls */}
      <mesh position={[0, 1.6, -5]} receiveShadow castShadow>
        <planeGeometry args={[6, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-2.2, 1.6, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[2.2, 1.6, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow castShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <DoorFrame position={[0, 0, -4.92]} doorColor="#3A2418" open={0} />
      {/* runner rug (spotless) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -1]} receiveShadow>
        <planeGeometry args={[1.3, 7]} />
        <meshStandardMaterial color="#5A1A1A" roughness={0.9} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Scene: porch_morning
// ---------------------------------------------------------------------------

const PorchMorning: React.FC<{ frame: number }> = ({ frame }) => {
  const woodTex = useMemo(() => makeWoodPlankTexture("#8A6A3A", "#5A4020", "#AA8A5A"), []);
  const concreteTex = useMemo(() => makeConcreteTexture("#6A6A6A"), []);
  const grassTex = useMemo(() => makeGrassTexture(), []);
  const sidingTex = useMemo(() => makePlasterTexture("#D8C8A8", "#E8D8B8"), []);
  return (
    <group>
      <color attach="background" args={["#ffdca8"]} />
      {/* sky dome */}
      <mesh>
        <sphereGeometry args={[60, 32, 16]} />
        <meshBasicMaterial color="#F4C98A" side={THREE.BackSide} toneMapped={false} />
      </mesh>
      <hemisphereLight color="#FFD9A6" groundColor="#4A6A2A" intensity={1.0} />
      <directionalLight color="#ffe6b5" intensity={2.6} position={[6, 10, 8]} castShadow />
      {/* grass ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.24, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial map={grassTex} roughness={0.9} />
      </mesh>
      {/* house siding */}
      <mesh position={[0, 2.5, -6]} receiveShadow castShadow>
        <boxGeometry args={[10, 5, 0.3]} />
        <meshStandardMaterial map={sidingTex} roughness={0.8} />
      </mesh>
      {/* roof */}
      <mesh position={[0, 5.3, -6]} castShadow>
        <boxGeometry args={[10.6, 0.6, 4]} />
        <meshStandardMaterial color="#6A4020" roughness={0.7} />
      </mesh>
      {/* porch deck */}
      <mesh position={[0, 0, -3.5]} receiveShadow castShadow>
        <boxGeometry args={[6, 0.3, 3]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      {/* door open */}
      <DoorFrame position={[0, 0, -1.2]} doorColor="#6A4020" open={0.6} withKnob={true} />
      {/* concrete step slab */}
      <mesh position={[0, -0.18, 2.1]} receiveShadow castShadow>
        <boxGeometry args={[3.0, 0.16, 1.4]} />
        <meshStandardMaterial map={concreteTex} roughness={0.85} />
      </mesh>
      {/* side railings only */}
      {[-2.4, 2.4].map((x) => (
        <mesh key={x} position={[x, 0.55, -2.0]}>
          <boxGeometry args={[0.12, 1.1, 4.6]} />
          <meshStandardMaterial color="#E8DCC8" roughness={0.5} />
        </mesh>
      ))}
      {/* Jett standing */}
      <DressedCharacter def={JETT_DEF} position={[0, -0.15, -0.35]} rotationY={0} frame={frame} idle={0.4} />
      {/* muddy boot print on concrete */}
      <BootPrintIndent position={[0, -0.16, 2.0]} rotationY={Math.PI} scale={1.05} color="#1A1A1A" />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

export const StorySets: React.FC = () => {
  const frame = useCurrentFrame();
  const shot = getShot(frame);
  switch (shot.scene) {
    case "hallway_intro":
      return <HallwayIntro frame={frame} />;
    case "kitchen_fridge":
      return <KitchenFridge frame={frame} />;
    case "porch_night":
      return <PorchNight frame={frame} />;
    case "hallway_resident":
      return <HallwayResident frame={frame} />;
    case "vance_room":
      return <VanceRoom frame={frame} />;
    case "vance_yard_broom":
      return <VanceYardBroom frame={frame} />;
    case "vance_window_snow":
      return <VanceWindowSnow frame={frame} />;
    case "bedroom":
      return <Bedroom frame={frame} />;
    case "doorknob":
      return <Doorknob frame={frame} />;
    case "hallway_wet":
      return <HallwayWet frame={frame} />;
    case "hallway_morning":
      return <HallwayMorning />;
    case "porch_morning":
      return <PorchMorning frame={frame} />;
    default:
      return null;
  }
};