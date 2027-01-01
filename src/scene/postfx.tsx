import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import {
  Bloom,
  ChromaticAberration,
  DepthOfField,
  EffectComposer,
  N8AO,
  Noise,
  ToneMapping,
  Vignette,
  wrapEffect,
} from "@react-three/postprocessing";
import { BlendFunction, Effect, ToneMappingMode } from "postprocessing";
import { getMood, type Mood } from "./lookConfig";
import { useQuality } from "./useQuality";
import { getShotAtFrame as getShot } from "./shots";
import { STYLE } from "../styleConfig";

// ---------------------------------------------------------------------------
// One finishing stack, in the required order:
//   AO (lighting) -> ACES Tonemap -> Mood Colour Grade -> Bloom ->
//   Subtle DoF (close-ups) -> Vignette -> Chromatic Aberration + Film Grain.
// The renderer uses NoToneMapping so ACES runs exactly once, before grading.
// ---------------------------------------------------------------------------

const gradeFragment = `
uniform vec3 uLift;
uniform vec3 uGamma;
uniform vec3 uGain;
uniform float uSaturation;
uniform float uContrast;
uniform float uExposure;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = max(inputColor.rgb, vec3(0.0)) * uExposure;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float shadowW = 1.0 - smoothstep(0.0, 0.42, l);
  c *= uGain;
  c += uLift * shadowW;
  c = pow(max(c, vec3(0.0)), uGamma);
  float l2 = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l2), c, uSaturation);
  c = (c - 0.5) * uContrast + 0.5;
  outputColor = vec4(max(c, vec3(0.0)), inputColor.a);
}
`;

class GradeEffectImpl extends Effect {
  constructor(args?: Record<string, unknown>) {
    void args;
    super("GradeEffect", gradeFragment, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ["uLift", new THREE.Uniform(new THREE.Vector3(0, 0, 0))],
        ["uGamma", new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ["uGain", new THREE.Uniform(new THREE.Vector3(1, 1, 1))],
        ["uSaturation", new THREE.Uniform(1)],
        ["uContrast", new THREE.Uniform(1)],
        ["uExposure", new THREE.Uniform(0.95)],
      ]),
    });
  }
  apply(mood: Mood, exposure = 0.95) {
    this.uniforms.get("uExposure")!.value = exposure;
    (this.uniforms.get("uLift")!.value as THREE.Vector3).set(mood.lift[0], mood.lift[1], mood.lift[2]);
    (this.uniforms.get("uGamma")!.value as THREE.Vector3).set(mood.gamma[0], mood.gamma[1], mood.gamma[2]);
    (this.uniforms.get("uGain")!.value as THREE.Vector3).set(mood.gain[0], mood.gain[1], mood.gain[2]);
    this.uniforms.get("uSaturation")!.value = mood.saturation;
    this.uniforms.get("uContrast")!.value = mood.contrast;
  }
}

const Grade = wrapEffect(GradeEffectImpl);

const GradeLive: React.FC<{ mood: Mood; exposure: number }> = ({ mood, exposure }) => {
  const ref = useRef<GradeEffectImpl | null>(null);
  useEffect(() => {
    ref.current?.apply(mood, exposure);
  }, [mood, exposure]);
  return <Grade ref={ref} />;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const PostFX: React.FC = () => {
  const frame = useCurrentFrame();
  const quality = useQuality();
  const shot = getShot(frame);
  const mood = getMood(shot.scene);
  const exposure = STYLE.cinematic.gradeExposure;
  const camera = useThree((s) => s.camera);

  // Close-ups get a shallow depth of field focused on the subject. Wide framing
  // stays sharp; draft disables DoF for speed.
  const closeUp = shot.framing === "CU" && quality.dof;
  let focusDist = 2.5;
  if (closeUp) {
    const span = Math.max(1, shot.endFrame - shot.startFrame);
    const p = Math.min(1, Math.max(0, (frame - shot.startFrame) / span));
    const eased = p * p * (3 - 2 * p);
    const look: [number, number, number] = [
      lerp(shot.lookFrom[0], shot.lookTo[0], eased),
      lerp(shot.lookFrom[1], shot.lookTo[1], eased),
      lerp(shot.lookFrom[2], shot.lookTo[2], eased),
    ];
    const cp = camera.position;
    focusDist = Math.max(0.6, Math.hypot(cp.x - look[0], cp.y - look[1], cp.z - look[2]));
  }

  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {quality.ao.enabled && (
        <N8AO
          halfRes={quality.ao.halfRes}
          quality={quality.ao.quality}
          aoRadius={0.62}
          distanceFalloff={1.0}
          intensity={quality.ao.intensity}
          aoSamples={quality.ao.aoSamples}
          denoiseSamples={4}
          denoiseRadius={8}
          color="#060A14"
        />
      )}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <GradeLive mood={mood} exposure={exposure} />
      <Bloom
        mipmapBlur
        resolutionScale={quality.bloomResolutionScale}
        luminanceThreshold={mood.bloomThreshold}
        luminanceSmoothing={0.25}
        intensity={mood.bloomIntensity}
        radius={mood.bloomRadius}
      />
      {closeUp && <DepthOfField focusDistance={focusDist} focusRange={Math.max(1.4, focusDist * 0.9)} bokehScale={1.5} resolutionScale={0.5} />}
      <Vignette eskil={false} offset={0.26} darkness={mood.vignette} />
      {quality.chromaticAberration && (
        <ChromaticAberration offset={new THREE.Vector2(mood.chromaticAberration, mood.chromaticAberration * 0.72)} radialModulation modulationOffset={0.55} />
      )}
      {quality.grain && <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={mood.grain} />}
    </EffectComposer>
  );
};
