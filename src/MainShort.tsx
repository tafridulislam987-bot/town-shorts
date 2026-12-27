import React from "react";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import { ACESFilmicToneMapping } from "three";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { STYLE } from "./styleConfig";
import { Cast } from "./scene/Cast";
import { SceneProps } from "./scene/Props";
import { Room } from "./scene/Room";

const SHOT_FRAMES = 40;

const cameraLerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const CameraRig: React.FC = () => {
  const frame = useCurrentFrame();
  const activeCamera = useThree((state) => state.camera) as PerspectiveCamera;
  const shots = STYLE.camera.shots;
  const shotIndex = Math.min(shots.length - 1, Math.floor(frame / SHOT_FRAMES));
  const localFrame = frame - shotIndex * SHOT_FRAMES;
  const progress = Math.min(1, localFrame / (SHOT_FRAMES - 1));
  const shot = shots[shotIndex];
  const push = progress * shot.push;

  activeCamera.position.set(
    cameraLerp(shot.from[0], shot.look[0], push),
    cameraLerp(shot.from[1], shot.look[1], push),
    cameraLerp(shot.from[2], shot.look[2], push),
  );
  activeCamera.fov = shot.fov;
  activeCamera.updateProjectionMatrix();
  activeCamera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
  return null;
};

const Lighting: React.FC = () => {
  const c = STYLE.cinematic;
  return (
    <>
      <color attach="background" args={[c.fogColor]} />
      <fog attach="fog" args={[c.fogColor, c.fogNear, c.fogFar]} />

      {/* Cool ambient base so shadow sides stay readable. */}
      <ambientLight intensity={0.42} color="#5F72B4" />
      <hemisphereLight color="#A6C4FF" groundColor="#5A3B2B" intensity={0.72} />

      {/* Warm key from the upper right front. */}
      <directionalLight
        position={[5.5, 10, 9]}
        color={STYLE.colors.warmKey}
        intensity={2.35}
        castShadow
        shadow-mapSize-width={c.shadowMap}
        shadow-mapSize-height={c.shadowMap}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-bias={-0.0004}
        shadow-normalBias={0.035}
      />

      {/* Cool rim from behind-left and violet moonlight from the windows. */}
      <directionalLight position={[-5, 7, -8]} color={STYLE.colors.coolRim} intensity={2.4} />
      <directionalLight position={[0, 10, -12]} color={STYLE.colors.moonFill} intensity={1.0} />
      <directionalLight position={[-7, 5, 7]} color="#7E9BE8" intensity={0.7} />

      {/* Soft overhead fill for faces. */}
      <pointLight position={[0, 7.5, 4.5]} color="#FFCC8A" intensity={28} distance={14} decay={2} />
    </>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = STYLE.captions.words;
  const starts = STYLE.captions.wordStartFrames;

  let wordIndex = 0;
  for (let i = 0; i < words.length; i++) {
    if (frame >= starts[i]) wordIndex = i;
    else break;
  }

  const localFrame = frame - starts[wordIndex];
  const pop = spring({
    frame: localFrame,
    fps,
    config: { damping: 14, stiffness: 210, mass: 0.55 },
  });
  const opacity = interpolate(localFrame, [0, 2], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale = Math.min(1.045, 0.86 + 0.16 * pop);

  return (
    <div
      style={{
        position: "absolute",
        top: `${STYLE.captions.positionTopPercent}%`,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          color: "#FFFFFF",
          fontSize: STYLE.captions.fontSize,
          fontWeight: 900,
          fontFamily: STYLE.captions.font,
          letterSpacing: "-0.015em",
          lineHeight: 1,
          WebkitTextStroke: `${STYLE.captions.strokePx}px #000000`,
          paintOrder: "stroke fill",
          textShadow: "0 7px 0 rgba(0,0,0,0.55), 0 12px 26px rgba(0,0,0,0.5)",
          opacity,
          transform: `scale(${scale.toFixed(4)})`,
          transformOrigin: "center center",
          textAlign: "center",
          maxWidth: `${STYLE.captions.maxWidthPercent}%`,
          whiteSpace: "nowrap",
        }}
      >
        {words[wordIndex]}
      </div>
    </div>
  );
};

export const MainShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const firstShot = STYLE.camera.shots[0];

  return (
    <AbsoluteFill style={{ backgroundColor: STYLE.cinematic.fogColor }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@900&display=swap');`}</style>

      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: STYLE.cinematic.exposure,
          antialias: true,
        }}
        camera={{
          fov: firstShot.fov,
          near: 0.1,
          far: 140,
          position: [firstShot.from[0], firstShot.from[1], firstShot.from[2]],
        }}
      >
        <Lighting />
        <CameraRig />
        <Room />
        <Cast frame={frame} />
        <SceneProps frame={frame} />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={STYLE.cinematic.bloomThreshold}
            luminanceSmoothing={0.28}
            intensity={STYLE.cinematic.bloomIntensity}
            radius={STYLE.cinematic.bloomRadius}
          />
          <Vignette eskil={false} offset={0.28} darkness={STYLE.cinematic.vignetteDarkness} />
        </EffectComposer>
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

