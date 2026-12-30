import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import type { SceneId } from "./shots";

export type Vec3 = [number, number, number];

export type Shot = { from: Vec3; look: Vec3; push: number; fov: number };

export type LightCfg = {
  bg: string;
  fog: [string, number, number];
  ambient: { color: string; intensity: number };
  hemisphere: { sky: string; ground: string; intensity: number };
  key: { color: string; intensity: number; position: Vec3 };
  rim: { color: string; intensity: number; position: Vec3 };
  fill: { color: string; intensity: number; position: Vec3 };
  overhead?: { color: string; intensity: number; position: Vec3; distance: number; decay: number };
  practicals: { color: string; intensity: number; position: Vec3; distance: number; decay: number }[];
  focal: Vec3;
  shots: Shot[];
};

function findWordFrame(needle: string, fallback: number): number {
  const n = needle.toLowerCase();
  for (let i = 0; i < TIMING_WORDS.length; i++) {
    if (String(TIMING_WORDS[i]).toLowerCase().includes(n)) {
      const v = TIMING_START_FRAMES[i];
      if (typeof v === "number" && Number.isFinite(v)) return v;
    }
  }
  return fallback;
}

// Default anchors assume ~3600 frames / 6 sets when no timings available.
const DEFAULT_ANCHORS = [0, 600, 1200, 1800, 2400, 3000];

export function getSetAnchors(): number[] {
  if (!TIMING_WORDS.length || !TIMING_START_FRAMES.length) {
    return DEFAULT_ANCHORS.slice();
  }
  const a0 = 0;
  const a1 = findWordFrame("Vance", DEFAULT_ANCHORS[1]);
  const a2 = findWordFrame("Jett", findWordFrame("midnight", DEFAULT_ANCHORS[2]));
  const a3 = findWordFrame("Squelch", findWordFrame("Five", DEFAULT_ANCHORS[3]));
  const a4 = findWordFrame("stomp", findWordFrame("threshold", DEFAULT_ANCHORS[4]));
  const a5 = findWordFrame("Seven", findWordFrame("porch", DEFAULT_ANCHORS[5]));
  const arr = [a0, a1, a2, a3, a4, a5];
  // ensure strictly increasing
  for (let i = 1; i < arr.length; i++) {
    if (arr[i] <= arr[i - 1]) arr[i] = arr[i - 1] + 1;
  }
  return arr;
}

export function getSetIndex(frame: number): number {
  const anchors = getSetAnchors();
  let idx = 0;
  for (let i = anchors.length - 1; i >= 0; i--) {
    if (frame >= anchors[i]) {
      idx = i;
      break;
    }
  }
  return Math.min(5, Math.max(0, idx));
}

export function getSetStart(frame: number): number {
  const anchors = getSetAnchors();
  const idx = getSetIndex(frame);
  return anchors[idx];
}

// ------------------------------------------------------------------ lighting configs
const mkShot = (from: Vec3, look: Vec3, push: number, fov: number): Shot => ({ from, look, push, fov });

export const SETS: LightCfg[] = [
  // Set 1 — Intro Night House & Hallway
  {
    bg: "#060A1A",
    fog: ["#0A1024", 18, 48],
    ambient: { color: "#3A4A8A", intensity: 0.35 },
    hemisphere: { sky: "#1A2A5A", ground: "#1A1408", intensity: 0.55 },
    key: { color: "#78A8FF", intensity: 1.6, position: [-4, 8, 6] },
    rim: { color: "#FFD9A6", intensity: 1.4, position: [6, 5, -4] },
    fill: { color: "#4A5A9A", intensity: 0.6, position: [4, 4, 8] },
    overhead: { color: "#FFB45C", intensity: 6, position: [2, 6, 3], distance: 12, decay: 2 },
    practicals: [
      { color: "#FFB45C", intensity: 10, position: [2.5, 3.2, 1.5], distance: 10, decay: 2 },
      { color: "#FFF0D0", intensity: 4, position: [-1, 4, -6], distance: 8, decay: 2 },
    ],
    focal: [0, 2.2, -3],
    shots: [
      mkShot([0.5, 3.8, 12], [0, 2.2, -3], 0.06, 38),
      mkShot([3.2, 3.4, 9], [0, 2.2, -3], 0.1, 37),
      mkShot([-2.2, 2.9, 9], [0, 2.2, -3], 0.1, 36.5),
    ],
  },
  // Set 2 — Mr. Vance Flashback (cooler slate-blue)
  {
    bg: "#0A1228",
    fog: ["#0E1830", 16, 44],
    ambient: { color: "#4A5A9A", intensity: 0.3 },
    hemisphere: { sky: "#2A3A6A", ground: "#2A1E14", intensity: 0.5 },
    key: { color: "#A8B8FF", intensity: 1.8, position: [5, 9, 7] },
    rim: { color: "#5A7AFF", intensity: 1.6, position: [-5, 6, -6] },
    fill: { color: "#6A7AB8", intensity: 0.7, position: [-6, 4, 6] },
    overhead: { color: "#D0D8FF", intensity: 5, position: [0, 6, 2], distance: 12, decay: 2 },
    practicals: [
      { color: "#FFD9A6", intensity: 6, position: [3, 3, 4], distance: 8, decay: 2 },
      { color: "#4FC6FF", intensity: 8, position: [-2, 2.5, -4], distance: 9, decay: 2 },
    ],
    focal: [0, 1.8, -3],
    shots: [
      mkShot([0.3, 3.6, 11], [0, 1.8, -3], 0.06, 38),
      mkShot([3.0, 3.2, 8.5], [0, 1.8, -3], 0.1, 37),
      mkShot([-2.0, 2.7, 8.5], [0, 1.8, -3], 0.1, 36.5),
    ],
  },
  // Set 3 — Jett's Routine Night Bedroom (warm amber)
  {
    bg: "#0A0E20",
    fog: ["#0A1024", 14, 38],
    ambient: { color: "#5F72B4", intensity: 0.32 },
    hemisphere: { sky: "#A6C4FF", ground: "#5A3B2B", intensity: 0.6 },
    key: { color: "#FFD9A6", intensity: 2.0, position: [5, 9, 8] },
    rim: { color: "#78A8FF", intensity: 2.0, position: [-5, 6, -7] },
    fill: { color: "#7E9BE8", intensity: 0.7, position: [-6, 4, 6] },
    overhead: { color: "#FFCC8A", intensity: 12, position: [0, 5, 3], distance: 10, decay: 2 },
    practicals: [
      { color: "#FFB45C", intensity: 18, position: [1.2, 2.6, -2.5], distance: 8, decay: 2 },
      { color: "#FFD9A6", intensity: 4, position: [-2, 3, -5], distance: 7, decay: 2 },
    ],
    focal: [0, 1.6, -3.2],
    shots: [
      mkShot([0.4, 3.4, 10], [0, 1.6, -3.2], 0.06, 38),
      mkShot([2.8, 3.0, 8], [0, 1.6, -3.2], 0.1, 37),
      mkShot([-1.8, 2.6, 8], [0, 1.6, -3.2], 0.1, 36.5),
    ],
  },
  // Set 4 — Day Five Horror (deeper navy/cool moonlight + warm lamp falloff)
  {
    bg: "#040818",
    fog: ["#060C1E", 12, 36],
    ambient: { color: "#2A3A7A", intensity: 0.28 },
    hemisphere: { sky: "#1A2A5A", ground: "#1A1008", intensity: 0.45 },
    key: { color: "#8E86FF", intensity: 1.8, position: [4, 9, 7] },
    rim: { color: "#4FD8FF", intensity: 1.6, position: [-5, 6, -6] },
    fill: { color: "#3A4A8A", intensity: 0.5, position: [-6, 4, 6] },
    overhead: { color: "#FFCC8A", intensity: 8, position: [0, 5, 3], distance: 10, decay: 2 },
    practicals: [
      { color: "#FFB45C", intensity: 14, position: [1.2, 2.6, -2.5], distance: 8, decay: 2 },
      { color: "#4FD8FF", intensity: 6, position: [-3, 1.5, -5], distance: 7, decay: 2 },
    ],
    focal: [0, 1.6, -3.2],
    shots: [
      mkShot([0.4, 3.4, 10], [0, 1.6, -3.2], 0.06, 38),
      mkShot([2.8, 3.0, 8], [0, 1.6, -3.2], 0.1, 37),
      mkShot([-1.8, 2.6, 8], [0, 1.6, -3.2], 0.1, 36.5),
    ],
  },
  // Set 5 — Threshold Stomp & Retreat (dramatic backlit)
  {
    bg: "#030614",
    fog: ["#04081A", 10, 34],
    ambient: { color: "#1A2A5A", intensity: 0.22 },
    hemisphere: { sky: "#0A1A3A", ground: "#0A0804", intensity: 0.35 },
    key: { color: "#4FD8FF", intensity: 2.2, position: [-3, 7, 9] },
    rim: { color: "#FFD9A6", intensity: 2.6, position: [6, 4, -8] },
    fill: { color: "#2A3A6A", intensity: 0.4, position: [4, 3, 6] },
    overhead: { color: "#FFCC8A", intensity: 10, position: [0, 5, 2], distance: 9, decay: 2 },
    practicals: [
      { color: "#FFB45C", intensity: 16, position: [0, 2.6, -2.8], distance: 8, decay: 2 },
      { color: "#4FD8FF", intensity: 10, position: [-2.5, 1.2, -5], distance: 7, decay: 2 },
    ],
    focal: [0, 1.6, -3.0],
    shots: [
      mkShot([0.2, 3.0, 9], [0, 1.6, -3.0], 0.07, 38),
      mkShot([2.4, 2.8, 7.5], [0, 1.6, -3.0], 0.11, 37),
      mkShot([-1.6, 2.4, 7.5], [0, 1.6, -3.0], 0.11, 36.5),
    ],
  },
  // Set 6 — Day Seven Golden Morning Porch (bright warm)
  {
    bg: "#F4C98A",
    fog: ["#F2D4A8", 25, 60],
    ambient: { color: "#FFE8C0", intensity: 0.7 },
    hemisphere: { sky: "#FFD9A6", ground: "#4A6A2A", intensity: 1.0 },
    key: { color: "#FFD97A", intensity: 3.2, position: [6, 10, 8] },
    rim: { color: "#FFF0D0", intensity: 1.8, position: [-4, 6, -6] },
    fill: { color: "#FFE8C0", intensity: 1.2, position: [-6, 5, 6] },
    overhead: { color: "#FFF0D0", intensity: 6, position: [0, 6, 3], distance: 14, decay: 2 },
    practicals: [
      { color: "#FFF0D0", intensity: 8, position: [0, 3, -1], distance: 10, decay: 2 },
    ],
    focal: [0, 2.0, -2.0],
    shots: [
      mkShot([0.4, 3.6, 11], [0, 2.0, -2.0], 0.06, 38),
      mkShot([3.0, 3.2, 9], [0, 2.0, -2.0], 0.1, 37),
      mkShot([-2.0, 2.8, 9], [0, 2.0, -2.0], 0.1, 36.5),
    ],
  },
];

// ------------------------------------------------------------------ per-scene lighting
// Each shot picks its lighting from its scene (not from wall-clock time), so
// day beats stay golden and night beats stay moonlit no matter where cuts land.
const mkLight = (c: Partial<LightCfg> & Pick<LightCfg, "bg" | "fog" | "ambient" | "hemisphere" | "key" | "rim" | "fill">): LightCfg => ({
  practicals: [],
  focal: [0, 1.4, -1.5],
  shots: [],
  ...c,
});

export const SCENE_LIGHTING: Record<SceneId, LightCfg> = {
  // Dusk / night town aerial: indigo moon key + warm windows and glowing prints.
  town_swoop: mkLight({
    bg: "#0B1230",
    fog: ["#101A3A", 30, 120],
    ambient: { color: "#3E4E96", intensity: 0.58 },
    hemisphere: { sky: "#5A72C0", ground: "#3A2E3A", intensity: 0.82 },
    key: { color: "#9FB6FF", intensity: 1.5, position: [24, 34, -40] },
    rim: { color: "#FFB878", intensity: 0.6, position: [-18, 12, 26] },
    fill: { color: "#6F82C8", intensity: 0.5, position: [10, 8, 20] },
  }),
  hallway_intro: mkLight({
    bg: "#080D1E",
    fog: ["#0A1024", 10, 26],
    ambient: { color: "#3E4F92", intensity: 0.48 },
    hemisphere: { sky: "#4E62B0", ground: "#241E30", intensity: 0.66 },
    key: { color: "#FFC27A", intensity: 1.05, position: [-2, 3, -1] },
    rim: { color: "#6F8FE8", intensity: 1.0, position: [2, 2.4, 2] },
    fill: { color: "#7F97E0", intensity: 0.62, position: [0, 1.5, 3] },
  }),
  kitchen_fridge: mkLight({
    bg: "#0A1022",
    fog: ["#0B1226", 9, 24],
    ambient: { color: "#42518E", intensity: 0.5 },
    hemisphere: { sky: "#5E74C0", ground: "#2E2A34", intensity: 0.68 },
    key: { color: "#FFD9A0", intensity: 1.2, position: [-1, 3, 1] },
    rim: { color: "#7FA0FF", intensity: 0.9, position: [2, 2.2, 3] },
    fill: { color: "#8FA0E0", intensity: 0.66, position: [2, 1.6, 3.5] },
  }),
  porch_night: mkLight({
    bg: "#0A1024",
    fog: ["#0D1630", 16, 46],
    ambient: { color: "#42549A", intensity: 0.55 },
    hemisphere: { sky: "#4E68B8", ground: "#2A2434", intensity: 0.78 },
    key: { color: "#9FB6FF", intensity: 1.3, position: [8, 14, -18] },
    rim: { color: "#FFB878", intensity: 0.4, position: [-8, 5, 12] },
    fill: { color: "#7F8FE0", intensity: 0.75, position: [6, 3, 10] },
  }),
  hallway_resident: mkLight({
    bg: "#080D1E",
    fog: ["#0A1024", 10, 26],
    ambient: { color: "#3E4F92", intensity: 0.48 },
    hemisphere: { sky: "#4E62B0", ground: "#241E30", intensity: 0.66 },
    key: { color: "#FFC27A", intensity: 1.08, position: [0, 3, -3] },
    rim: { color: "#6F8FE8", intensity: 1.0, position: [2, 2.4, 1.5] },
    fill: { color: "#7F97E0", intensity: 0.66, position: [1, 1.6, 3] },
  }),
  vance_room: mkLight({
    bg: "#101A30",
    fog: ["#121C34", 10, 26],
    ambient: { color: "#4A5C9A", intensity: 0.5 },
    hemisphere: { sky: "#6A82C8", ground: "#3A2E2A", intensity: 0.68 },
    key: { color: "#FFD9A0", intensity: 1.2, position: [4, 8, 7] },
    rim: { color: "#A8B8FF", intensity: 0.9, position: [4, 2, 7] },
    fill: { color: "#8FA0E0", intensity: 0.56, position: [-5, 5, 3] },
  }),
  vance_yard_broom: mkLight({
    bg: "#CDE6FF",
    fog: ["#DCEAF2", 22, 58],
    ambient: { color: "#FFE9C8", intensity: 0.48 },
    hemisphere: { sky: "#FFF4DC", ground: "#5A7A38", intensity: 0.75 },
    key: { color: "#FFF0CC", intensity: 1.8, position: [6, 10, 7] },
    rim: { color: "#BFD8FF", intensity: 0.45, position: [-6, 6, -4] },
    fill: { color: "#FFE9C8", intensity: 0.5, position: [1, 2, 2] },
  }),
  vance_window_snow: mkLight({
    bg: "#0A1024",
    fog: ["#0C142C", 10, 30],
    ambient: { color: "#35478A", intensity: 0.56 },
    hemisphere: { sky: "#3E5290", ground: "#0E162C", intensity: 0.66 },
    key: { color: "#9FBFFF", intensity: 1.6, position: [3, 5, -12] },
    rim: { color: "#FFB45C", intensity: 0.9, position: [-1.3, 1.5, 1.6] },
    fill: { color: "#7F98E0", intensity: 0.64, position: [1, 1.8, 2] },
  }),
  bedroom: mkLight({
    bg: "#080F1C",
    fog: ["#080F1C", 11, 28],
    ambient: { color: "#41529A", intensity: 0.5 },
    hemisphere: { sky: "#7E98DC", ground: "#3A2E3E", intensity: 0.64 },
    key: { color: "#6E8AB0", intensity: 1.15, position: [-4, 4.5, -5] },
    rim: { color: "#C8D8FF", intensity: 0.8, position: [2.4, 2.6, 1.6] },
    fill: { color: "#7F9AE0", intensity: 0.56, position: [0.9, 1.8, 1.4] },
  }),
  // Downstairs bedroom: dim blue moonlight, warm lamp falloff, Mom asleep.
  mom_room: mkLight({
    bg: "#070B1A",
    fog: ["#080F1C", 10, 26],
    ambient: { color: "#4C5EA6", intensity: 0.62 },
    hemisphere: { sky: "#5E74BC", ground: "#241E2E", intensity: 0.82 },
    key: { color: "#8EA6D0", intensity: 1.6, position: [-3, 4.5, 3] },
    rim: { color: "#FFC98A", intensity: 0.9, position: [0.05, 1.7, -1.0] },
    fill: { color: "#9FB4F2", intensity: 0.9, position: [0.6, 1.6, 1.6] },
  }),
  doorknob: mkLight({
    bg: "#0A1022",
    fog: ["#0B1228", 8, 20],
    ambient: { color: "#3E4F90", intensity: 0.5 },
    hemisphere: { sky: "#5A72C0", ground: "#2A2234", intensity: 0.64 },
    key: { color: "#FFD9A6", intensity: 1.35, position: [0.55, 1.55, 1.5] },
    rim: { color: "#8FB0FF", intensity: 1.05, position: [-2.2, 2.6, 1.2] },
    fill: { color: "#FFC27A", intensity: 0.5, position: [1.8, 1.6, 0.6] },
  }),
  hallway_wet: mkLight({
    bg: "#070B1A",
    fog: ["#0A1226", 10, 26],
    ambient: { color: "#374886", intensity: 0.52 },
    hemisphere: { sky: "#4E68B8", ground: "#251F30", intensity: 0.64 },
    key: { color: "#9FB6FF", intensity: 0.95, position: [0.5, 3, -16] },
    rim: { color: "#FFC27A", intensity: 0.55, position: [1.2, 1.6, -3.7] },
    fill: { color: "#8FA8E8", intensity: 0.6, position: [0, 1.8, 0.8] },
  }),
  hallway_morning: mkLight({
    bg: "#FFE2B0",
    fog: ["#F2D8A8", 18, 40],
    ambient: { color: "#FFE6C0", intensity: 0.55 },
    hemisphere: { sky: "#9EC2E6", ground: "#8A6A4A", intensity: 0.78 },
    key: { color: "#FFE4B5", intensity: 2.5, position: [7, 7, -0.5] },
    rim: { color: "#FFF0D0", intensity: 0.45, position: [-4, 4, 6] },
    fill: { color: "#FFE9C8", intensity: 0.5, position: [0.6, 1.9, -1.6] },
  }),
  porch_morning: mkLight({
    bg: "#FFDCA8",
    fog: ["#F2DDB4", 24, 72],
    ambient: { color: "#FFEED2", intensity: 0.5 },
    hemisphere: { sky: "#9EC2E6", ground: "#8A7A4A", intensity: 0.72 },
    key: { color: "#FFE4B5", intensity: 2.5, position: [7, 10, 7] },
    rim: { color: "#BFD8FF", intensity: 0.45, position: [-6, 6, -5] },
    fill: { color: "#FFD9A0", intensity: 0.45, position: [2, 4, -6] },
  }),
};

export function getLightingForScene(scene: SceneId, frame: number): LightCfg {
  return SCENE_LIGHTING[scene] ?? SETS[getSetIndex(frame)];
}