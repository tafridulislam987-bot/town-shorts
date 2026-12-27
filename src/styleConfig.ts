// Shared look for "Midnight Academy" Roblox-style shorts.
// Values come from the supplied Roblox reference images. Keep in sync with STYLE_SPEC.md.

export const FPS = 30;
export const DURATION_FRAMES = 120;

export const STYLE = {
  title: "Midnight Academy",
  colors: {
    ink: "#17110F",
    gold: "#D9A84A",
    goldBright: "#FFD47A",
    goldDim: "#9A7332",
    warmKey: "#FFD9A6",
    coolRim: "#78A8FF",
    moonFill: "#8E86FF",
    neonCyan: "#4FD8FF",
    neonBlue: "#2E7CFF",
    amber: "#FFB45C",
    floorDark: "#0B1020",
    wallNavy: "#17223C",
    stone: "#2A3450",
    woodDark: "#3A2418",
    vignette: "#05070F",
  },
  cinematic: {
    exposure: 1.12,
    bloomThreshold: 0.7,
    bloomIntensity: 0.58,
    bloomRadius: 0.72,
    vignetteDarkness: 0.68,
    fogColor: "#0A1024",
    fogNear: 20,
    fogFar: 52,
    shadowMap: 1024,
  },
  camera: {
    // Three 40-frame shots. `push` is the fraction of the distance to `look` that the camera travels.
    shots: [
      {
        name: "wide-establishing",
        from: [0.35, 3.6, 14.9] as [number, number, number],
        look: [0, 3.3, -1.0] as [number, number, number],
        push: 0.055,
        fov: 38,
      },
      {
        name: "medium-three-quarter",
        from: [3.25, 3.35, 9.7] as [number, number, number],
        look: [-0.1, 3.2, 0.55] as [number, number, number],
        push: 0.11,
        fov: 37,
      },
      {
        name: "low-hero",
        from: [-1.95, 2.72, 10.05] as [number, number, number],
        look: [0.12, 3.08, 0.75] as [number, number, number],
        push: 0.105,
        fov: 36,
      },
    ],
  },
  captions: {
    words: ["Every", "midnight", "the", "academy", "comes", "alive"],
    wordStartFrames: [0, 20, 40, 60, 80, 100],
    font: "Poppins, 'Arial Black', sans-serif",
    fontSize: 104,
    strokePx: 18,
    positionTopPercent: 63.5,
    maxWidthPercent: 88,
  },
} as const;
