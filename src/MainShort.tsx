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
import { TIMING_WORDS, TIMING_START_FRAMES } from "./timings.generated";
import { StorySets } from "./scene/StorySets";
import { toVec3 } from "./scene/utils";
import { getSetIndex, SETS } from "./scene/sets";
import { getShotAtFrame as getShot, getShotProgress } from "./scene/shots";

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
  // micro shake on stomp/impact shots
  if (shot.shake > 0) {
    const s = shot.shake;
    pos[0] += Math.sin(frame * 1.7) * s * 0.04;
    pos[1] += Math.cos(frame * 2.1) * s * 0.03;
    look[0] += Math.sin(frame * 1.9) * s * 0.02;
  }
  activeCamera.position.set(pos[0], pos[1], pos[2]);
  activeCamera.fov = shot.fov;
  activeCamera.updateProjectionMatrix();
  activeCamera.lookAt(look[0], look[1], look[2]);
  return null;
};

const Lighting: React.FC = () => {
  const frame = useCurrentFrame();
  const set = SETS[getSetIndex(frame)];
  const shadows = STYLE.lighting.key.shadows;

  return (
    <>
      <color attach="background" args={[set.bg]} />
      <fog attach="fog" args={[set.fog[0], set.fog[1], set.fog[2]]} />

      <ambientLight intensity={set.ambient.intensity} color={set.ambient.color} />
      <hemisphereLight color={set.hemisphere.sky} groundColor={set.hemisphere.ground} intensity={set.hemisphere.intensity} />

      <directionalLight
        position={toVec3(set.key.position)}
        color={set.key.color}
        intensity={set.key.intensity}
        castShadow
        shadow-mapSize-width={shadows.mapSize}
        shadow-mapSize-height={shadows.mapSize}
        shadow-camera-left={shadows.left}
        shadow-camera-right={shadows.right}
        shadow-camera-top={shadows.top}
        shadow-camera-bottom={shadows.bottom}
        shadow-camera-near={shadows.near}
        shadow-camera-far={shadows.far}
        shadow-bias={shadows.bias}
        shadow-normalBias={shadows.normalBias}
      />

      <directionalLight position={toVec3(set.rim.position)} color={set.rim.color} intensity={set.rim.intensity} />
      <directionalLight position={toVec3(set.fill.position)} color={set.fill.color} intensity={set.fill.intensity} />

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
  const opacity = interpolate(localFrame, [0, captions.pop.fadeInFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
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
        shadows
        gl={{
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: cinematic.exposure,
          antialias: true,
        }}
        camera={{
          fov: firstShot.fov,
          near: 0.1,
          far: 140,
          position: toVec3(firstShot.from),
        }}
      >
        <Lighting />
        <CameraRig />
        <StorySets />

        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            resolutionScale={cinematic.bloomResolutionScale}
            luminanceThreshold={cinematic.bloomThreshold}
            luminanceSmoothing={cinematic.bloomSmoothing}
            intensity={cinematic.bloomIntensity}
            radius={cinematic.bloomRadius}
          />
          <Vignette eskil={false} offset={cinematic.vignetteOffset} darkness={cinematic.vignetteDarkness} />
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
