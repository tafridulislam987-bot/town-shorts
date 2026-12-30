import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { FPS } from "../styleConfig";
import { applyPose, dressActor, type ActorDef, type CharacterPose } from "./Cast";
import { makeFaceTexture, type FaceExpression } from "./textures";
import { makeFramedArtTexture } from "./roomTextures";
import { ContactShadow, type V3 } from "./world";

// Character scale: model units are ~4.8 tall; 0.36 puts a standing character
// at ~1.73 world units with shoe soles flush on y = 0 and head centre at ~1.48.
export const JETT_DEF: ActorDef = { key: "hero", prefix: "Hero", file: "models/hero.glb", face: "hero", position: [0, 0, 0], rotationY: 0, scale: 0.36, phase: 0 };
export const VANCE_DEF: ActorDef = { key: "wizard", prefix: "Wizard", file: "models/wizard.glb", face: "wizard", position: [0, 0, 0], rotationY: 0, scale: 0.37, phase: 1 };
export const RESIDENT_DEF: ActorDef = { key: "scholar", prefix: "Scholar", file: "models/scholar.glb", face: "scholar", position: [0, 0, 0], rotationY: 0, scale: 0.337, phase: 2 };
// Mom, asleep downstairs: mage model, face-up under the covers.
export const MOM_DEF: ActorDef = { key: "mage", prefix: "Mage", file: "models/mage.glb", face: "mage", position: [0, 0, 0], rotationY: 0, scale: 0.34, phase: 3 };

const faceCache = new Map<string, THREE.CanvasTexture>();
function cachedFace(kind: ActorDef["face"], expr: FaceExpression): THREE.CanvasTexture {
  const key = `${kind}|${expr}`;
  let tex = faceCache.get(key);
  if (!tex) {
    tex = makeFaceTexture(kind, expr);
    faceCache.set(key, tex);
  }
  return tex;
}

export type DressedCharacterProps = {
  def: ActorDef;
  position: V3;
  rotationY?: number;
  frame: number;
  expression?: FaceExpression;
  idle?: number;
  pose?: Partial<CharacterPose>;
  noShadow?: boolean;
  shake?: number;
  lying?: boolean;
};

export const DressedCharacter: React.FC<DressedCharacterProps> = ({
  def,
  position,
  rotationY = 0,
  frame,
  expression = "neutral",
  idle = 1,
  pose: poseOverride,
  noShadow = false,
  lying = false,
}) => {
  const gltf = useLoader(GLTFLoader, staticFile(def.file));
  const { root, parts } = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const rig = dressActor(cloned, def);
    cloned.scale.setScalar(def.scale);
    return { root: cloned, parts: rig };
  }, [gltf, def]);

  const faceMesh = useMemo(() => root.getObjectByName(def.prefix + "_Face") as THREE.Mesh | null, [root, def]);
  const broom = useMemo(() => root.getObjectByName(def.prefix + "_Broom"), [root, def]);

  const t = frame / FPS + def.phase * 0.05;
  const blink = frame % 105 < 3 && expression !== "eyes-closed";

  const pose: CharacterPose = useMemo(() => {
    const base: CharacterPose = {
      headRotX: 0,
      headRotY: 0,
      leftArmRotX: 0,
      leftArmRotZ: 0,
      rightArmRotX: 0,
      rightArmRotZ: 0,
      torsoRotX: 0,
      torsoRotY: 0,
      breatheOffset: 0.008 * Math.sin(t * 1.9) * idle,
    };
    if (def.key === "wizard") {
      // Mr. Vance: bent over, both hands gripping the wooden broom, driving a
      // wide side-to-side sweep at 2.2 Hz across the stubborn glowing prints.
      const sweep = Math.sin(t * 2 * Math.PI * 2.2);
      base.torsoRotX = 0.34;
      base.torsoRotY = sweep * 0.22;
      base.headRotX = 0.16;
      base.headRotY = -sweep * 0.16;
      base.rightArmRotX = -0.58;
      base.rightArmRotZ = -0.34 + sweep * 0.28;
      base.leftArmRotX = -0.86;
      base.leftArmRotZ = 0.52 - sweep * 0.22;
    } else if (def.key === "scholar") {
      // Regular neighbor pressed to the wall: empty hands at the sides, nervous sway.
      const sway = Math.sin(t * 1.7);
      base.headRotX = -0.04;
      base.headRotY = 0.14 + sway * 0.06;
      base.torsoRotX = 0.0;
      base.leftArmRotX = -0.04 + sway * 0.03;
      base.leftArmRotZ = -0.07;
      base.rightArmRotX = -0.04 - sway * 0.03;
      base.rightArmRotZ = 0.07;
    } else {
      // Jett: gentle breathing / head sway; beat-specific arm poses come from props.
      base.headRotY = Math.sin(t * 1.2) * 0.05 * idle;
      base.headRotX = 0.02 + Math.sin(t * 0.9) * 0.015 * idle;
      base.leftArmRotX = -0.06 + Math.sin(t * 1.7) * 0.04 * idle;
      base.leftArmRotZ = -0.05;
      base.rightArmRotX = -0.06 + Math.sin(t * 1.7 + 1) * 0.04 * idle;
      base.rightArmRotZ = 0.05;
      if (expression === "shocked" || expression === "scared") {
        base.headRotX = -0.1;
        base.leftArmRotX = -0.5;
        base.leftArmRotZ = 0.08;
        base.rightArmRotX = -0.5;
        base.rightArmRotZ = -0.08;
      } else if (expression === "sad" || expression === "dread") {
        base.headRotX = 0.12;
        base.leftArmRotX = -0.52;
        base.leftArmRotZ = 0.06;
        base.rightArmRotX = -0.52;
        base.rightArmRotZ = -0.06;
      } else if (expression === "smile" || expression === "soft_smile") {
        base.headRotX = -0.03;
        base.headRotY = Math.sin(t * 1.3) * 0.09;
      } else if (expression === "worried") {
        base.headRotX = 0.05;
        base.headRotY = 0.14 + Math.sin(t * 1.4) * 0.06;
      }
    }
    return { ...base, ...(poseOverride ?? {}) };
  }, [def.key, t, idle, expression, poseOverride]);

  applyPose(parts, pose);
  // Vance's broom leans forward with the bristles on the floor and swings
  // +-38 degrees side to side at 2.2 Hz, in step with both hands.
  if (broom && parts.armR) {
    const sweep = Math.sin(t * 2 * Math.PI * 2.2);
    broom.rotation.x = -(parts.armR.rotation.x + (parts.torso?.rotation.x ?? 0)) - 0.28;
    broom.rotation.z = -(parts.armR.rotation.z + (parts.torso?.rotation.y ?? 0) * 0.6) + sweep * 0.66;
  }

  root.position.set(position[0], position[1] + (lying ? 0 : pose.breatheOffset), position[2]);
  root.rotation.set(lying ? -Math.PI / 2 : 0, rotationY + Math.sin(t * 1.1) * 0.015 * idle, 0);

  if (faceMesh) {
    faceMesh.scale.y = blink ? 0.15 : 1;
    const mat = faceMesh.material as THREE.MeshBasicMaterial;
    const tex = cachedFace(def.face, expression);
    if (mat.map !== tex) {
      mat.map = tex;
      mat.needsUpdate = true;
    }
  }

  return (
    <group>
      <primitive object={root} />
      {!noShadow && <ContactShadow position={[position[0], position[1] + 0.003, position[2]]} size={[1.15, 1.15]} opacity={0.5} />}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Framed doors, art, switches, baseboards
// ---------------------------------------------------------------------------
export const DoorFrame: React.FC<{
  position: V3;
  rotationY?: number;
  width?: number;
  height?: number;
  doorColor?: string;
  casing?: string;
  open?: number;
  withKnob?: boolean;
}> = ({ position, rotationY = 0, width = 1.0, height = 2.15, doorColor = "#3A2418", casing = "#D9CFBA", open = 0, withKnob = true }) => {
  const leafH = height - 0.04;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* casing */}
      <mesh position={[-width / 2 - 0.055, height / 2 + 0.02, 0.02]} castShadow>
        <boxGeometry args={[0.11, height + 0.1, 0.14]} />
        <meshStandardMaterial color={casing} roughness={0.7} />
      </mesh>
      <mesh position={[width / 2 + 0.055, height / 2 + 0.02, 0.02]} castShadow>
        <boxGeometry args={[0.11, height + 0.1, 0.14]} />
        <meshStandardMaterial color={casing} roughness={0.7} />
      </mesh>
      <mesh position={[0, height + 0.055, 0.02]} castShadow>
        <boxGeometry args={[width + 0.24, 0.11, 0.14]} />
        <meshStandardMaterial color={casing} roughness={0.7} />
      </mesh>
      {/* threshold */}
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[width + 0.08, 0.04, 0.16]} />
        <meshStandardMaterial color="#4A3020" roughness={0.7} />
      </mesh>
      {/* hinged leaf: open 0..1 swings 0..75 degrees */}
      <group position={[-width / 2, 0, 0]} rotation={[0, -open * 1.31, 0]}>
        <mesh position={[width / 2, leafH / 2 + 0.045, 0]} castShadow receiveShadow>
          <boxGeometry args={[width, leafH, 0.07]} />
          <meshStandardMaterial color={doorColor} roughness={0.62} />
        </mesh>
        {[0.68, 0.28].map((f) => (
          <React.Fragment key={f}>
            <mesh position={[width / 2, leafH * f, 0.04]}>
              <boxGeometry args={[width * 0.66, leafH * 0.28, 0.02]} />
              <meshStandardMaterial color="#2A1A12" roughness={0.7} />
            </mesh>
            <mesh position={[width / 2, leafH * f, -0.04]}>
              <boxGeometry args={[width * 0.66, leafH * 0.28, 0.02]} />
              <meshStandardMaterial color="#2A1A12" roughness={0.7} />
            </mesh>
          </React.Fragment>
        ))}
        {[0.3, 1.08, 1.86].map((y) => (
          <mesh key={y} position={[0.015, y, 0.045]}>
            <boxGeometry args={[0.05, 0.13, 0.025]} />
            <meshStandardMaterial color="#8A7440" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
        {withKnob && (
          <>
            <mesh position={[width - 0.14, 1.0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.02, 14]} />
              <meshStandardMaterial color="#D8AB4E" metalness={0.82} roughness={0.3} emissive="#2A1E08" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[width - 0.14, 1.0, 0.085]}>
              <sphereGeometry args={[0.055, 16, 12]} />
              <meshStandardMaterial color="#D8AB4E" metalness={0.82} roughness={0.3} emissive="#2A1E08" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[width - 0.14, 1.0, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.02, 14]} />
              <meshStandardMaterial color="#D8AB4E" metalness={0.82} roughness={0.3} emissive="#2A1E08" emissiveIntensity={0.25} />
            </mesh>
            <mesh position={[width - 0.14, 1.0, -0.085]}>
              <sphereGeometry args={[0.055, 16, 12]} />
              <meshStandardMaterial color="#D8AB4E" metalness={0.82} roughness={0.3} emissive="#2A1E08" emissiveIntensity={0.25} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
};

export const FramedArt: React.FC<{ position: V3; rotationY?: number; width?: number; height?: number; kind?: number }> = ({ position, rotationY = 0, width = 0.62, height = 0.78, kind = 0 }) => {
  const tex = useMemo(() => makeFramedArtTexture(kind), [kind]);
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.1, height + 0.1, 0.05]} />
        <meshStandardMaterial color="#3A2818" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
    </group>
  );
};

export const SwitchPlate: React.FC<{ position: V3; rotationY?: number }> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh>
      <boxGeometry args={[0.09, 0.14, 0.02]} />
      <meshStandardMaterial color="#E6DFD0" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0, 0.015]}>
      <boxGeometry args={[0.035, 0.06, 0.02]} />
      <meshStandardMaterial color="#CFC5B2" roughness={0.5} />
    </mesh>
  </group>
);

export const Baseboard: React.FC<{ position: V3; length: number; rotationY?: number; color?: string }> = ({ position, length, rotationY = 0, color = "#D4C8B2" }) => (
  <mesh position={position} rotation={[0, rotationY, 0]} castShadow>
    <boxGeometry args={[length, 0.13, 0.035]} />
    <meshStandardMaterial color={color} roughness={0.7} />
  </mesh>
);
