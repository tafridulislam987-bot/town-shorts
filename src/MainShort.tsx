import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { PostFX } from "./scene/postfx";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { STYLE } from "./styleConfig";
import { TIMING_WORDS, TIMING_START_FRAMES } from "./timings.generated";
import { StorySets } from "./scene/StorySets";
import { toVec3 } from "./scene/utils";
import { getLightingForScene, type LightCfg } from "./scene/sets";
import { getShotAtFrame as getShot, getShotProgress } from "./scene/shots";
import { getMood } from "./scene/lookConfig";
import { useQuality } from "./scene/useQuality";

const cameraLerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const activeCamera = useThree((state) => state.camera) as PerspectiveCamera;
  const shot = getShot(frame);
  const progress = getShotProgress(frame);
  // eased progress
  const eased = progress * progress * (3 - 2 * progress);
  const pos: [number, number, number] = [
    cameraLerp(shot.from[0], shot.to[0], eased),
    cameraLerp(shot.from[1], shot.to[1], eased),
    cameraLerp(shot.from[2], shot.to[2], eased),
  ];
  const look: [number, number, number] = [
    cameraLerp(shot.lookFrom[0], shot.lookTo[0], eased),
    cameraLerp(shot.lookFrom[1], shot.lookTo[1], eased),
    cameraLerp(shot.lookFrom[2], shot.lookTo[2], eased),
  ];
  // 3-frame impact shake on stomp beats: +-0.018 m X, +-0.035 m Y, decaying to zero.
  if (shot.shake > 0) {
    const span = shot.endFrame - shot.startFrame;
    const hit = shot.startFrame + Math.floor(span * (shot.beat === "stomp" ? 0.4 : 0.2));
    const d = frame - hit;
    if (d >= 0 && d <= 3) {
      const k = shot.shake * (1 - d / 4);
      pos[0] += (d % 2 === 0 ? 1 : -1) * 0.018 * k;
      pos[1] += (d % 2 === 0 ? -1 : 1) * 0.035 * k;
      look[1] += (d % 2 === 0 ? -1 : 1) * 0.02 * k;
    }
  }
  activeCamera.position.set(pos[0], pos[1], pos[2]);
  activeCamera.fov = shot.fov;
  activeCamera.updateProjectionMatrix();
  activeCamera.lookAt(look[0], look[1], look[2]);
  return null;
};

// Procedural image-based lighting: a small emissive environment (sky, ground,
// key + rim lobes, warm practical strip) is baked to a PMREM cube per scene.
const EnvIBL: React.FC<{ set: LightCfg }> = ({ set }) => {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = new THREE.Scene();
    const disposables: Array<{ dispose: () => void }> = [];
    const add = (mesh: THREE.Mesh) => {
      env.add(mesh);
      disposables.push(mesh.geometry as THREE.BufferGeometry);
      disposables.push(mesh.material as THREE.Material);
    };
    const lobe = (color: string, pos: [number, number, number], r: number) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color }));
      const v = new THREE.Vector3(pos[0], pos[1], pos[2]).normalize().multiplyScalar(12);
      m.position.copy(v);
      add(m);
    };
    add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 10), new THREE.MeshBasicMaterial({ color: set.hemisphere.sky, side: THREE.BackSide })));
    const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 16), new THREE.MeshBasicMaterial({ color: set.hemisphere.ground }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2.5;
    add(ground);
    lobe(set.key.color, set.key.position, 4);
    lobe(set.rim.color, set.rim.position, 3);
    lobe(set.fill.color, set.fill.position, 3.5);
    lobe("#FFB45C", [0, 1.5, -8], 2.5);
    const rt = pmrem.fromScene(env, 0.04);
    const prevTex = scene.environment;
    const prevInt = scene.environmentIntensity;
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.26;
    return () => {
      scene.environment = prevTex;
      scene.environmentIntensity = prevInt;
      rt.dispose();
      pmrem.dispose();
      disposables.forEach((d) => d.dispose());
    };
  }, [gl, scene, set]);
  return null;
};

const Lighting: React.FC = () => {
  const frame = useCurrentFrame();
  const quality = useQuality();
  const shot = getShot(frame);
  const set = getLightingForScene(shot.scene, frame);
  const mood = getMood(shot.scene);
  const shadows = STYLE.lighting.key.shadows;
  const target = useMemo(() => new THREE.Object3D(), []);
  const span = Math.max(1, shot.endFrame - shot.startFrame);
  const p = Math.min(1, Math.max(0, (frame - shot.startFrame) / span));
  const mid = (a: readonly number[], b: readonly number[]) => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];
  const centre = mid(shot.lookFrom, shot.lookTo);
  const cam = mid(shot.from, shot.to);
  const centre3: [number, number, number] = [
    (centre[0] + cam[0] * 0.35) / 1.35,
    (centre[1] + cam[1] * 0.35) / 1.35,
    (centre[2] + cam[2] * 0.35) / 1.35,
  ];
  // Tight shadow frustum fitted to the active shot so the shadow map spends its
  // resolution on the subject instead of the whole town.
  const radius = shot.framing === "CU" ? 2.4 : shot.framing === "DETAIL" ? 3.0 : shot.framing === "MS" ? 4.8 : shot.framing === "WS" ? 8.0 : 34;
  target.position.set(centre3[0], centre3[1], centre3[2]);
  const keyDir = new THREE.Vector3(set.key.position[0], set.key.position[1], set.key.position[2]).normalize();
  const keyDist = Math.max(18, radius * 2.6);
  const keyPos: [number, number, number] = [centre3[0] + keyDir.x * keyDist, centre3[1] + keyDir.y * keyDist, centre3[2] + keyDir.z * keyDist];
  // Push the directional fill gently toward the mood key-to-fill ratio without
  // starving faces; ambient + hemisphere complete the fill.
  const fillScale = Math.min(1, Math.max(0.78, set.key.intensity / (mood.keyFillRatio * 0.72) / Math.max(0.15, set.fill.intensity)));
  const mapSize = quality.shadowMapSize;

  return (
    <>
      <color attach="background" args={[set.bg]} />
      <fog attach="fog" args={[set.fog[0], set.fog[1], set.fog[2]]} />
      <EnvIBL set={set} />

      <primitive object={target} />
      <ambientLight intensity={set.ambient.intensity} color={set.ambient.color} />
      <hemisphereLight color={set.hemisphere.sky} groundColor={set.hemisphere.ground} intensity={set.hemisphere.intensity} />

      <directionalLight
        position={toVec3(keyPos)}
        target={target}
        color={set.key.color}
        intensity={set.key.intensity}
        castShadow
        shadow-mapSize-width={mapSize}
        shadow-mapSize-height={mapSize}
        shadow-camera-left={-radius}
        shadow-camera-right={radius}
        shadow-camera-top={radius}
        shadow-camera-bottom={-radius}
        shadow-camera-near={1}
        shadow-camera-far={Math.max(60, radius * 4 + 34)}
        shadow-bias={shadows.bias}
        shadow-normalBias={shadows.normalBias}
        shadow-radius={quality.shadowRadius}
      />

      <directionalLight position={toVec3(set.rim.position)} color={set.rim.color} intensity={set.rim.intensity} />
      <directionalLight position={toVec3(set.fill.position)} color={set.fill.color} intensity={set.fill.intensity * fillScale} />

      {set.overhead && (
        <pointLight
          position={toVec3(set.overhead.position)}
          color={set.overhead.color}
          intensity={set.overhead.intensity}
          distance={set.overhead.distance}
          decay={set.overhead.decay}
        />
      )}

      {set.practicals.map((p, i) => (
        <pointLight
          key={i}
          position={toVec3(p.position)}
          color={p.color}
          intensity={p.intensity}
          distance={p.distance}
          decay={p.decay}
        />
      ))}
    </>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const captions = STYLE.captions;
  const useTimings = TIMING_WORDS.length > 0 && TIMING_START_FRAMES.length === TIMING_WORDS.length;
  const isFallback = useTimings && TIMING_WORDS.length < 50;
  const words = useTimings ? TIMING_WORDS : captions.words;
  const starts = useTimings ? TIMING_START_FRAMES : captions.wordStartFrames;

  let wordIndex = 0;
  for (let i = 0; i < words.length; i++) {
    if (frame >= starts[i]) wordIndex = i;
    else break;
  }
  // In preview fallback (committed snippet), avoid sticking on the last word.
  const blankCaption =
    isFallback &&
    words.length > 0 &&
    frame > starts[words.length - 1] + 30;

  const localFrame = frame - starts[wordIndex];
  const pop = spring({
    frame: localFrame,
    fps,
    config: captions.pop.spring,
  });
  // Snap every word to full opacity on frame 0 (no translucent mid-fade).
  const opacity = 1;
  const scale = Math.min(
    captions.pop.maxScale,
    captions.pop.fromScale + captions.pop.overshoot * pop,
  );

  return (
    <div
      style={{
        position: "absolute",
        top: `${captions.positionTopPercent}%`,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          color: captions.color,
          fontSize: captions.fontSize,
          fontWeight: captions.fontWeight,
          fontFamily: captions.font,
          letterSpacing: captions.letterSpacing,
          lineHeight: captions.lineHeight,
          WebkitTextStroke: `${captions.strokePx}px ${captions.strokeColor}`,
          paintOrder: "stroke fill",
          textShadow: captions.textShadow,
          opacity,
          transform: `scale(${scale.toFixed(4)})`,
          transformOrigin: "center center",
          textAlign: "center",
          maxWidth: `${captions.maxWidthPercent}%`,
          whiteSpace: "nowrap",
        }}
      >
        {blankCaption ? "" : words[wordIndex]}
      </div>
    </div>
  );
};

export const MainShort: React.FC = () => {
  const { width, height } = useVideoConfig();
  const cinematic = STYLE.cinematic;
  const firstShot = STYLE.camera.shots[0];

  return (
    <AbsoluteFill style={{ backgroundColor: cinematic.fogColor }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@900&display=swap');`}</style>

      <ThreeCanvas
        width={width}
        height={height}
        shadows="soft"
        gl={{
          // Tone mapping is applied by the post stack (ACES filmic) after the mood grade.
          toneMapping: THREE.NoToneMapping,
          antialias: true,
        }}
        camera={{
          fov: firstShot.fov,
          near: 0.1,
          far: 320,
          position: toVec3(firstShot.from),
        }}
      >
        <Lighting />
        <CameraRig />
        <StorySets />

        <PostFX />
      </ThreeCanvas>

      {/* Gentle bottom weight for the caption area. */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: "linear-gradient(to bottom, rgba(4,7,16,0) 76%, rgba(4,7,16,0.4) 100%)",
        }}
      />

      <Captions />
    </AbsoluteFill>
  );
};
