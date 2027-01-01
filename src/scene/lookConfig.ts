import type { SceneId } from "./shots";

// ---------------------------------------------------------------------------
// One shared look + quality configuration for every scene, set and post pass.
// Mood controls colour grade, haze/mist, sky, god-ray and particle defaults.
// Quality controls render cost without changing the composition or shot plan.
// ---------------------------------------------------------------------------

export type QualityLevel = "draft" | "standard" | "high";
export type MoodId = "night" | "night_deep" | "golden" | "day";
export type TerrainMode = "clipmap" | "skirt" | "off";
export type ParticleKind = "dust" | "pollen" | "leaves" | "snow" | "rain" | "none";

export type Mood = {
  id: MoodId;
  // Lift / gamma / gain colour grade (applied after ACES, before bloom).
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
  saturation: number;
  contrast: number;
  // Post look intensities.
  bloomThreshold: number;
  bloomIntensity: number;
  bloomRadius: number;
  grain: number;
  vignette: number;
  chromaticAberration: number;
  // Sky / cloud mood (only the outdoor sets show it).
  cloudColor: string;
  cloudOpacity: number;
  ridgeColor: string;
  ridgeFar: string;
  // Aerial perspective + ground mist.
  hazeColor: string;
  mistColor: string;
  mistDensity: number;
  // God rays.
  rayColor: string;
  rayOpacity: number;
  // Particle default for the reusable emitter.
  particles: ParticleKind;
  // Directional key-to-fill ratio target (ambient + hemisphere complete the fill).
  keyFillRatio: number;
};

export const MOOD_PRESETS: Record<MoodId, Mood> = {
  night: {
    id: "night",
    lift: [-0.004, 0.004, 0.022],
    gamma: [1.02, 1.0, 0.96],
    gain: [1.02, 0.98, 0.94],
    saturation: 1.04,
    contrast: 1.04,
    bloomThreshold: 1.02,
    bloomIntensity: 0.22,
    bloomRadius: 0.62,
    grain: 0.024,
    vignette: 0.2,
    chromaticAberration: 0.0008,
    cloudColor: "#5A6A9E",
    cloudOpacity: 0.34,
    ridgeColor: "#16223E",
    ridgeFar: "#1E2C52",
    hazeColor: "#0A1024",
    mistColor: "#1A2444",
    mistDensity: 0.11,
    rayColor: "#FFC27A",
    rayOpacity: 0.12,
    particles: "snow",
    keyFillRatio: 6,
  },
  night_deep: {
    id: "night_deep",
    lift: [-0.006, 0.006, 0.028],
    gamma: [1.02, 1.0, 0.97],
    gain: [1.01, 0.97, 0.95],
    saturation: 1.06,
    contrast: 1.05,
    bloomThreshold: 1.0,
    bloomIntensity: 0.26,
    bloomRadius: 0.64,
    grain: 0.026,
    vignette: 0.22,
    chromaticAberration: 0.0009,
    cloudColor: "#6E7FB8",
    cloudOpacity: 0.4,
    ridgeColor: "#16223E",
    ridgeFar: "#1E2C52",
    hazeColor: "#101A3A",
    mistColor: "#18223F",
    mistDensity: 0.15,
    rayColor: "#FFC27A",
    rayOpacity: 0.12,
    particles: "snow",
    keyFillRatio: 6,
  },
  golden: {
    id: "golden",
    lift: [-0.008, 0.01, 0.02],
    gamma: [0.98, 1.0, 1.04],
    gain: [1.08, 1.0, 0.92],
    saturation: 1.06,
    contrast: 1.03,
    bloomThreshold: 1.1,
    bloomIntensity: 0.18,
    bloomRadius: 0.66,
    grain: 0.02,
    vignette: 0.18,
    chromaticAberration: 0.0008,
    cloudColor: "#FFD9B0",
    cloudOpacity: 0.55,
    ridgeColor: "#7A8A9E",
    ridgeFar: "#C6B8A8",
    hazeColor: "#F2D4A8",
    mistColor: "#F4D9B4",
    mistDensity: 0.1,
    rayColor: "#FFE2A8",
    rayOpacity: 0.16,
    particles: "pollen",
    keyFillRatio: 5,
  },
  day: {
    id: "day",
    lift: [0.0, 0.004, 0.012],
    gamma: [1.0, 1.0, 1.0],
    gain: [1.02, 1.0, 0.98],
    saturation: 1.06,
    contrast: 1.02,
    bloomThreshold: 1.12,
    bloomIntensity: 0.16,
    bloomRadius: 0.66,
    grain: 0.018,
    vignette: 0.16,
    chromaticAberration: 0.0008,
    cloudColor: "#FFFFFF",
    cloudOpacity: 0.7,
    ridgeColor: "#6A8894",
    ridgeFar: "#A8BEC6",
    hazeColor: "#DCEAF2",
    mistColor: "#E8F2F4",
    mistDensity: 0.08,
    rayColor: "#FFF0CC",
    rayOpacity: 0.14,
    particles: "pollen",
    keyFillRatio: 3,
  },
};

// Scene -> lighting state. Every set reads this instead of hard-coding a grade.
export const SCENE_MOOD: Record<SceneId, MoodId> = {
  town_swoop: "night_deep",
  hallway_intro: "night",
  kitchen_fridge: "night",
  porch_night: "night",
  hallway_resident: "night",
  vance_room: "night",
  vance_yard_broom: "day",
  vance_window_snow: "night_deep",
  bedroom: "night",
  mom_room: "night",
  doorknob: "night",
  hallway_wet: "night_deep",
  hallway_morning: "golden",
  porch_morning: "golden",
};

const sceneMoodCache = new Map<SceneId, Mood>();
export function getMood(scene: SceneId): Mood {
  const hit = sceneMoodCache.get(scene);
  if (hit) return hit;
  const base = MOOD_PRESETS[SCENE_MOOD[scene] ?? "night"];
  // Small per-scene overrides keep the colour grade tied to the lighting state.
  let mood = base;
  if (scene === "town_swoop") mood = { ...base, cloudColor: "#6E7FB8", cloudOpacity: 0.4 };
  else if (scene === "kitchen_fridge") mood = { ...base, bloomIntensity: 0.24 };
  else if (scene === "porch_night") mood = { ...base, cloudColor: "#4E5E96", cloudOpacity: 0.42 };
  else if (scene === "vance_room") mood = { ...base, gain: [1.04, 0.98, 0.94] };
  else if (scene === "vance_window_snow") mood = { ...base, cloudColor: "#46578E", cloudOpacity: 0.36 };
  else if (scene === "bedroom") mood = { ...base, lift: [-0.006, 0.004, 0.024], saturation: 1.0 };
  else if (scene === "mom_room") mood = { ...base, lift: [-0.006, 0.004, 0.026], gain: [1.03, 0.98, 0.95] };
  else if (scene === "doorknob") mood = { ...base, bloomIntensity: 0.21 };
  else if (scene === "hallway_wet") mood = { ...base, cloudColor: "#3E4E86" };
  else if (scene === "porch_morning") mood = { ...base, cloudOpacity: 0.62 };
  sceneMoodCache.set(scene, mood);
  return mood;
}

export const MOODS: Record<SceneId, Mood> = Object.fromEntries(
  (Object.keys(SCENE_MOOD) as SceneId[]).map((id) => [id, getMood(id)]),
) as Record<SceneId, Mood>;

// ---------------------------------------------------------------------------
// Quality presets: draft = cheap preview, standard = all 13 features with
// real-time approximations, high = larger shadow/AO + denser scatter + optional
// ray-marched cloud layer where the software renderer can afford it.
// ---------------------------------------------------------------------------
export type QualityPreset = {
  level: QualityLevel;
  shadowMapSize: number;
  shadowRadius: number;
  ao: { enabled: boolean; halfRes: boolean; quality: "performance" | "medium" | "high"; aoSamples: number; intensity: number };
  bloomResolutionScale: number;
  dof: boolean;
  instancingDensity: number;
  particleDensity: number;
  cloudLayers: number;
  rayMarchedClouds: boolean;
  terrainRings: number;
  grain: boolean;
  chromaticAberration: boolean;
};

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  draft: {
    level: "draft",
    shadowMapSize: 1024,
    shadowRadius: 2,
    ao: { enabled: true, halfRes: true, quality: "performance", aoSamples: 4, intensity: 1.2 },
    bloomResolutionScale: 0.4,
    dof: false,
    instancingDensity: 0.55,
    particleDensity: 0.55,
    cloudLayers: 2,
    rayMarchedClouds: false,
    terrainRings: 2,
    grain: true,
    chromaticAberration: false,
  },
  standard: {
    level: "standard",
    shadowMapSize: 2048,
    shadowRadius: 4,
    ao: { enabled: true, halfRes: true, quality: "performance", aoSamples: 8, intensity: 1.5 },
    bloomResolutionScale: 0.5,
    dof: true,
    instancingDensity: 1,
    particleDensity: 1,
    cloudLayers: 3,
    rayMarchedClouds: false,
    terrainRings: 3,
    grain: true,
    chromaticAberration: true,
  },
  high: {
    level: "high",
    shadowMapSize: 4096,
    shadowRadius: 6,
    ao: { enabled: true, halfRes: false, quality: "medium", aoSamples: 16, intensity: 1.6 },
    bloomResolutionScale: 0.6,
    dof: true,
    instancingDensity: 1.5,
    particleDensity: 1.4,
    cloudLayers: 3,
    rayMarchedClouds: true,
    terrainRings: 3,
    grain: true,
    chromaticAberration: true,
  },
};

export function resolveQuality(value?: unknown): QualityPreset {
  const raw = typeof value === "string" ? value : typeof value === "object" && value && "quality" in value ? String((value as { quality?: unknown }).quality) : "";
  const level = raw.toLowerCase();
  if (level === "draft" || level === "low") return QUALITY_PRESETS.draft;
  if (level === "high" || level === "ultra") return QUALITY_PRESETS.high;
  return QUALITY_PRESETS.standard;
}

// Terrain budget per set: the aerial flyover uses the clipmap, outdoor porches
// and yards use a light skirt (ground + horizon rings), interiors need no terrain.
export const SCENE_TERRAIN: Record<SceneId, TerrainMode> = {
  town_swoop: "clipmap",
  hallway_intro: "off",
  kitchen_fridge: "off",
  porch_night: "skirt",
  hallway_resident: "off",
  vance_room: "off",
  vance_yard_broom: "skirt",
  vance_window_snow: "skirt",
  bedroom: "off",
  mom_room: "off",
  doorknob: "off",
  hallway_wet: "off",
  hallway_morning: "off",
  porch_morning: "skirt",
};

export function getTerrainMode(scene: SceneId, quality: QualityPreset = QUALITY_PRESETS.standard): TerrainMode {
  if (quality.level === "draft") return SCENE_TERRAIN[scene] === "clipmap" ? "skirt" : SCENE_TERRAIN[scene];
  return SCENE_TERRAIN[scene] ?? "off";
}
