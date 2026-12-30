import React, { useMemo } from "react";
import * as THREE from "three";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { staticFile } from "remotion";
import { FPS, STYLE } from "../styleConfig";
import {
  makeArmTexture,
  makeFaceTexture,
  makeLegTexture,
  makeTorsoTexture,
  type CharacterKind,
  type FaceKind,
} from "./textures";
import { clamp01, smoothstep } from "./utils";

type Vec3 = [number, number, number];

export type CharacterPose = {
  headRotX: number;
  headRotY: number;
  leftArmRotX: number;
  leftArmRotZ: number;
  rightArmRotX: number;
  rightArmRotZ: number;
  torsoRotX: number;
  torsoRotY?: number;
  breatheOffset: number;
};

export const defaultPose: CharacterPose = {
  headRotX: 0,
  headRotY: 0,
  leftArmRotX: 0,
  leftArmRotZ: 0,
  rightArmRotX: 0,
  rightArmRotZ: 0,
  torsoRotX: 0,
  breatheOffset: 0,
};

export function applyPose(parts: Parts, pose: CharacterPose): void {
  if (parts.head) {
    parts.head.rotation.x = pose.headRotX;
    parts.head.rotation.y = pose.headRotY;
  }
  if (parts.torso) {
    parts.torso.rotation.x = pose.torsoRotX;
    parts.torso.rotation.y = pose.torsoRotY ?? 0;
  }
  if (parts.armL) {
    parts.armL.rotation.x = pose.leftArmRotX;
    parts.armL.rotation.z = pose.leftArmRotZ;
  }
  if (parts.armR) {
    parts.armR.rotation.x = pose.rightArmRotX;
    parts.armR.rotation.z = pose.rightArmRotZ;
  }
  // breatheOffset applied by caller to root Y
}

export type ActorDef = {
  key: CharacterKind;
  prefix: string;
  file: string;
  face: FaceKind;
  position: Vec3;
  rotationY: number;
  scale: number;
  phase: number;
};

// Cast blocking and model paths are locked in styleConfig.ts.
const ACTORS: ActorDef[] = STYLE.cast.map((actor) => ({
  ...actor,
  position: [actor.position[0], actor.position[1], actor.position[2]],
}));

const FACE_RADIUS = STYLE.character.faceDecal.radius;
const FACE_HEIGHT = STYLE.character.faceDecal.height;
const FACE_ARC = STYLE.character.faceDecal.arc;

type Parts = {
  head: THREE.Object3D | null;
  torso: THREE.Object3D | null;
  armL: THREE.Object3D | null;
  armR: THREE.Object3D | null;
  legL: THREE.Object3D | null;
  legR: THREE.Object3D | null;
  broom: THREE.Object3D | null;
};

export const dressActor = (root: THREE.Object3D, def: ActorDef): Parts => {
  const prefix = def.prefix;

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    // Story costumes: hide costume parts the character must not wear.
    // Vance is a regular neighbor in a sweater (no wizard hat); Jett sleeps in
    // pajamas (no scarf).
    if (obj.name && (obj.name.startsWith(prefix + "_Hat") || obj.name.startsWith(prefix + "_Scarf"))) {
      obj.visible = false;
    }
  });

  const clothOption =
    def.key === "knight"
      ? STYLE.character.materials.knightArmor
      : STYLE.character.materials.cloth;

  const setPartMap = (partName: string, texture: THREE.Texture, options: { roughness: number; metalness: number }) => {
    const mesh = root.getObjectByName(partName) as THREE.Mesh | undefined;
    if (!mesh) return;
    mesh.material = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: options.roughness,
      metalness: options.metalness,
      color: "#ffffff",
    });
  };

  setPartMap(prefix + "_Torso", makeTorsoTexture(def.key), clothOption);
  setPartMap(prefix + "_Arm_L", makeArmTexture(def.key), clothOption);
  setPartMap(prefix + "_Arm_R", makeArmTexture(def.key), clothOption);
  setPartMap(prefix + "_Leg_L", makeLegTexture(def.key), clothOption);
  setPartMap(prefix + "_Leg_R", makeLegTexture(def.key), clothOption);

  const head = root.getObjectByName(prefix + "_Head");
  if (head) {
    const decalGeo = new THREE.CylinderGeometry(
      FACE_RADIUS,
      FACE_RADIUS,
      FACE_HEIGHT,
      28,
      1,
      true,
      -FACE_ARC / 2,
      FACE_ARC,
    );
    const decalMat = new THREE.MeshBasicMaterial({
      map: makeFaceTexture(def.face),
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    const decal = new THREE.Mesh(decalGeo, decalMat);
    decal.name = prefix + "_Face";
    decal.position.y = STYLE.character.faceDecal.offsetY;
    decal.renderOrder = 4;
    head.add(decal);
  }

  // Re-parent arms onto the torso shoulder pivot so they follow torso motion
  // (fixes detached/floating arms, e.g. Mr. Vance's left arm).
  const torsoObj = root.getObjectByName(prefix + "_Torso");
  const armLObj = root.getObjectByName(prefix + "_Arm_L");
  const armRObj = root.getObjectByName(prefix + "_Arm_R");
  if (torsoObj) {
    for (const arm of [armLObj, armRObj]) {
      if (arm && arm.parent !== torsoObj) {
        const offset = arm.position.clone().sub(torsoObj.position);
        torsoObj.add(arm);
        arm.position.copy(offset);
      }
    }
  }

  // Mr. Vance's wooden broom: parented directly to the right-hand pivot, so it
  // can never float beside him. Both arms grip it and it sweeps the floor.
  let broom: THREE.Object3D | null = null;
  const armRnow = root.getObjectByName(prefix + "_Arm_R");
  if (def.key === "wizard" && armRnow) {
    broom = makeBroom();
    broom.position.set(0.08, -1.55, 0.4);
    armRnow.add(broom);
  }

  return {
    head: head ?? null,
    torso: root.getObjectByName(prefix + "_Torso") ?? null,
    armL: root.getObjectByName(prefix + "_Arm_L") ?? null,
    armR: root.getObjectByName(prefix + "_Arm_R") ?? null,
    legL: root.getObjectByName(prefix + "_Leg_L") ?? null,
    legR: root.getObjectByName(prefix + "_Leg_R") ?? null,
    broom,
  };
};

// Broom built in model units (hand at the origin) as ONE connected group:
// the handle runs into the binding collar, and the collar runs into the straw
// head, so there is never a gap or a floating piece.
const makeBroom = (): THREE.Group => {
  const g = new THREE.Group();
  g.name = "Wizard_Broom";
  const wood = new THREE.MeshStandardMaterial({ color: "#7A4A2C", roughness: 0.78 });
  const straw = new THREE.MeshStandardMaterial({ color: "#D8B25C", roughness: 0.92 });
  const rope = new THREE.MeshStandardMaterial({ color: "#3A2A1A", roughness: 0.85 });
  const iron = new THREE.MeshStandardMaterial({ color: "#5A5E66", roughness: 0.5, metalness: 0.5 });
  // Handle: -1.28 .. +1.48 (overlaps the collar below and the hand at y = 0).
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.76, 10), wood);
  handle.position.y = 0.1;
  handle.castShadow = true;
  g.add(handle);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), wood);
  cap.position.y = 1.48;
  g.add(cap);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.28, 10), iron);
  grip.position.y = 0.0;
  g.add(grip);
  // Binding collar: -1.5 .. -1.18 (wraps the handle bottom).
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.23, 0.34, 12), rope);
  collar.position.y = -1.34;
  collar.castShadow = true;
  g.add(collar);
  // Straw head: -2.06 .. -1.36 (top sits inside the collar).
  const bristles = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.54, 0.7, 14), straw);
  bristles.position.y = -1.71;
  bristles.castShadow = true;
  g.add(bristles);
  // Second rope tie at the head keeps the bundle reading as one solid broom.
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.26, 0.12, 12), rope);
  tie.position.y = -1.58;
  g.add(tie);
  return g;
};

const RobloxActor: React.FC<{ def: ActorDef; gltf: { scene: THREE.Group }; frame: number }> = ({
  def,
  gltf,
  frame,
}) => {
  const { root, parts } = useMemo(() => {
    const cloned = gltf.scene.clone(true) as THREE.Group;
    const rig = dressActor(cloned, def);
    cloned.scale.setScalar(def.scale);
    return { root: cloned, parts: rig };
  }, [gltf, def]);

  const t = frame / FPS;
  const wake = smoothstep(86, 100, frame);
  const hop = Math.sin(clamp01((frame - 99) / 14) * Math.PI);
  const { head, torso, armL, armR, legL, legR } = parts;

  if (def.key === "hero") {
    const raise = smoothstep(66, 99, frame);
    root.position.set(def.position[0], def.position[1] + 0.028 + 0.022 * Math.sin(t * 2.2) + hop * 0.16, def.position[2]);
    root.rotation.set(0, def.rotationY + Math.sin(t * 1.25) * 0.022, 0);

    head?.rotation.set(Math.sin(t * 1.4) * 0.022 - raise * 0.05, 0.15 + Math.sin(t * 1.7) * 0.06 + raise * 0.08, Math.sin(t * 1.05) * 0.025);
    torso?.rotation.set(0, Math.sin(t * 1.5) * 0.03, Math.sin(t * 1.25) * 0.018);
    armL?.rotation.set(-0.08 + Math.sin(t * 1.7) * 0.075 - wake * 0.28, 0, -0.06 - wake * 0.42 - Math.sin(t * 1.4) * 0.02);
    armR?.rotation.set(-0.08 - raise * 2.07, 0, 0.06 + raise * 0.05);
    legL?.rotation.set(Math.sin(t * 2.2) * 0.02 - hop * 0.2, 0, 0);
    legR?.rotation.set(-Math.sin(t * 2.2) * 0.02 + hop * 0.12, 0, 0);
  } else if (def.key === "mage") {
    const cheer = smoothstep(86, 98, frame);
    const clapBeat = Math.abs(Math.sin((t - 2.8) * 9.5));
    const inward = 0.1 + 0.3 * (1 - clapBeat);
    root.position.set(def.position[0], def.position[1] + 0.022 * Math.sin(t * 2.05 + def.phase) + hop * 0.12, def.position[2]);
    root.rotation.set(0, def.rotationY + Math.sin(t * 1.3) * 0.035, 0);

    head?.rotation.set(Math.sin(t * 1.2) * 0.025, 0.16 * Math.sin(t * 1.25 + 0.5) - cheer * 0.06, Math.sin(t * 1.6) * 0.06);
    torso?.rotation.set(0, Math.sin(t * 1.6) * 0.04, 0);
    armL?.rotation.set(-0.07 - cheer * 0.78, 0, -0.06 + cheer * inward);
    armR?.rotation.set(-0.07 - cheer * 0.78, 0, 0.06 - cheer * inward);
    legL?.rotation.set(0.015 * Math.sin(t * 2.2), 0, 0);
    legR?.rotation.set(-0.015 * Math.sin(t * 2.2), 0, 0);
  } else if (def.key === "scholar") {
    const cheer = smoothstep(86, 98, frame);
    root.position.set(def.position[0], def.position[1] + 0.02 * Math.sin(t * 1.9 + def.phase) + hop * 0.1, def.position[2]);
    root.rotation.set(0, def.rotationY - cheer * 0.06, 0);

    head?.rotation.set(-0.1 + Math.sin(t * 1.6) * 0.04 - cheer * 0.1, 0.08 * Math.sin(t * 1.2), -0.04 + cheer * 0.07 * Math.sin(t * 5.5));
    torso?.rotation.set(0, Math.sin(t * 1.4) * 0.025, 0);
    // Empty hands, relaxed at the sides (no book, no chest props).
    armL?.rotation.set(-0.05, 0, -0.06);
    armR?.rotation.set(-0.05, 0, 0.06);
    legL?.rotation.set(0.012 * Math.sin(t * 2.1), 0, 0);
    legR?.rotation.set(-0.012 * Math.sin(t * 2.1), 0, 0);
  } else if (def.key === "knight") {
    const cheer = smoothstep(88, 100, frame);
    root.position.set(def.position[0], def.position[1] + 0.014 * Math.sin(t * 1.7 + def.phase) + hop * 0.09, def.position[2]);
    root.rotation.set(0, def.rotationY + Math.sin(t * 1.05) * 0.018, 0);

    head?.rotation.set(-0.04 - cheer * 0.06, 0.07 + 0.04 * Math.sin(t * 1.1), 0);
    torso?.rotation.set(0, Math.sin(t * 1.15) * 0.022, 0);
    armL?.rotation.set(-0.05 - cheer * 0.25, 0, -0.27 - cheer * 0.55 - 0.025 * Math.sin(t * 1.3));
    armR?.rotation.set(-0.05 - cheer * 0.25, 0, 0.27 + cheer * 0.55 + 0.025 * Math.sin(t * 1.3));
    legL?.rotation.set(0.01 * Math.sin(t * 1.9), 0, 0);
    legR?.rotation.set(-0.01 * Math.sin(t * 1.9), 0, 0);
  } else if (def.key === "wizard") {
    const cheer = smoothstep(86, 100, frame);
    root.position.set(def.position[0], def.position[1] + 0.015 * Math.sin(t * 1.8 + def.phase) + hop * 0.08, def.position[2]);
    root.rotation.set(0, def.rotationY + Math.sin(t * 1.1) * 0.02, 0);

    head?.rotation.set(-0.03 - cheer * 0.1, 0.12 * Math.sin(t * 1.05), 0.025 * Math.sin(t * 1.4));
    torso?.rotation.set(0, Math.sin(t * 1.3) * 0.025, 0);
    armR?.rotation.set(-0.08 - cheer * 1.92, 0, 0.07 + cheer * 0.08);
    armL?.rotation.set(-0.05 - cheer * 0.55, 0, -0.07 - cheer * 0.22);
    legL?.rotation.set(0.01 * Math.sin(t * 1.8), 0, 0);
    legR?.rotation.set(-0.01 * Math.sin(t * 1.8), 0, 0);
  } else {
    // Generic relaxed idle for any other cast key.
    root.position.set(def.position[0], def.position[1] + 0.014 * Math.sin(t * 2.0 + def.phase), def.position[2]);
    root.rotation.set(0, def.rotationY + Math.sin(t * 1.4) * 0.03, 0);
    head?.rotation.set(-0.02, 0.08 * Math.sin(t * 1.6), 0);
    armR?.rotation.set(-0.06, 0, 0.05);
    armL?.rotation.set(-0.06, 0, -0.05);
  }

  return <primitive object={root} />;
};

export const Cast: React.FC<{ frame: number }> = ({ frame }) => {
  const gltfs = useLoader(
    GLTFLoader,
    ACTORS.map((actor) => staticFile(actor.file)),
  );

  return (
    <group>
      {ACTORS.map((def, index) => (
        <RobloxActor key={def.key} def={def} gltf={gltfs[index]} frame={frame} />
      ))}
    </group>
  );
};
