// Shared visual style values for all "In This Town" Shorts.
// Derived from the reference Style Spec. Keep in sync with STYLE_SPEC.md.

export const STYLE = {
  colors: {
    skin: "#EAE6E1",
    skinAlt: "#E6BA96",
    hairDarkBrown: "#2E241E",
    hairCharcoal: "#3A414A",
    scarfCrimson: "#B82924",
    scarfMaroon: "#5C1414",
    jacketCobalt: "#2B6BB0",
    jacketLapel: "#4A8AD4",
    teeWhite: "#EDEAE4",
    pantsDark: "#2C2E35",
    gold: "#D8A438",
    ink: "#111111",
    eyeWhite: "#FFFFFF",
    windowGlow: "#FFC875",
    keyLight: "#FFE0B2",
    fillLight: "#6A90C8",
    skyDayTop: "#6A90C8",
    skyHorizon: "#FFE0B2",
    skyTwilightTop: "#0C1832",
    skyTwilightHorizon: "#C98550",
    cobble: "#7a7a7a",
    groundGrass: "#6fa36b",
  },
  roughness: {
    skin: 0.55,
    clothMin: 0.5,
    clothMax: 0.65,
    metalMin: 0.18,
    metalMax: 0.28,
  },
  metalness: {
    cloth: 0.0,
    metal: 0.88,
  },
  character: {
    head: { width: 1.0, height: 1.08 },
    torso: { w: 1.4, h: 1.45, d: 0.72, bevel: 0.04 },
    arm: { w: 0.62, h: 1.45, d: 0.62 },
    leg: { w: 0.64, h: 1.45, d: 0.68 },
    bevel: 0.04,
  },
  lighting: {
    keyColor: "#FFE0B2",
    keyIntensity: 1.2,
    shadowMap: 1024,
    fillColor: "#6A90C8",
    fillIntensity: 0.9,
    rimIntensity: 1.4,
    hemisphereIntensity: 0.75,
    frontFillIntensity: 0.85,
    toneMappingExposure: 1.05,
    fogNear: 8,
    fogFar: 40,
  },
  sky: {
    starCount: 220,
  },
  camera: {
    fov: 45,
    // Three shots, 40 frames each. Push-in moves a fraction `push` of the way toward `look`.
    shots: [
      // 1. Wide establishing front
      { from: [0, 3.35, 13.4], look: [0, 2.45, 0], push: 0.085 },
      // 2. Closer 3/4 medium from the right
      { from: [2.6, 3.1, 9.9], look: [0, 2.55, 0], push: 0.11 },
      // 3. Slightly lower hero shot from the left
      { from: [-1.6, 1.85, 11.2], look: [0, 2.6, 0], push: 0.1 },
    ],
  },
  captions: {
    words: ["In", "this", "town", "everyone", "smiles", "always"],
    wordStartFrames: [0, 20, 40, 60, 80, 100],
    font: "Poppins, Fredoka, Nunito, sans-serif",
    fontSize: 100,
    strokePx: 20,
    positionTopPercent: 62,
  },
} as const;
