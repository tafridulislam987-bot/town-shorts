import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

export type Vec3 = [number, number, number];

export type Expression =
  | "smile"
  | "worried"
  | "shocked"
  | "neutral"
  | "soft_smile"
  | "angry"
  | "scared"
  | "sad"
  | "eyes-closed";

export type Framing = "CU" | "MS" | "WS" | "DETAIL";

export type SceneId =
  | "hallway_intro"
  | "kitchen_fridge"
  | "porch_night"
  | "hallway_resident"
  | "vance_room"
  | "vance_yard_broom"
  | "vance_window_snow"
  | "bedroom"
  | "doorknob"
  | "hallway_wet"
  | "hallway_morning"
  | "porch_morning";

export type Shot = {
  id: string;
  index: number;
  name: string;
  scene: SceneId;
  framing: Framing;
  startFrame: number;
  endFrame: number;
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

type CamSpec = {
  scene: SceneId;
  name: string;
  framing: Framing;
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

// Base camera variants per scene (measured against each scene origin (0,0,0)).
// lookAt.y targets head/chest height so no head is cropped.
const BASE_CAMS: CamSpec[] = [
  { scene: "hallway_intro", name: "Hallway intro establishing", framing: "WS", from: [0, 1.3, 7.0], to: [0, 1.2, 8.5], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -2.5], fov: 40, shake: 0, expression: "neutral" },
  { scene: "hallway_intro", name: "Hallway skimming floor", framing: "MS", from: [0, 1.2, 4.2], to: [0, 1.1, 3.0], lookFrom: [0, 1.1, -0.8], lookTo: [0, 1.1, -0.8], fov: 40, shake: 0, expression: "neutral" },
  { scene: "hallway_intro", name: "Hallway rug prints", framing: "MS", from: [0, 1.3, 5.0], to: [0, 1.2, 3.6], lookFrom: [0, 1.1, -3.5], lookTo: [0, 1.1, -4.5], fov: 40, shake: 0, expression: "neutral" },
  { scene: "hallway_intro", name: "Hallway intro close", framing: "MS", from: [0, 1.2, 4.0], to: [0, 1.1, 3.0], lookFrom: [0, 1.1, -2.0], lookTo: [0, 1.1, -2.0], fov: 40, shake: 0, expression: "neutral" },
  { scene: "kitchen_fridge", name: "Fridge swing", framing: "MS", from: [1.4, 1.4, 4.6], to: [0.9, 1.3, 3.6], lookFrom: [-0.2, 1.1, -1.2], lookTo: [-0.2, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  { scene: "kitchen_fridge", name: "Fridge interior close", framing: "CU", from: [-0.3, 1.2, 2.6], to: [-0.3, 1.15, 2.4], lookFrom: [-0.3, 1.55, -1.6], lookTo: [-0.3, 1.55, -1.6], fov: 30, shake: 0, expression: "neutral" },
  { scene: "porch_night", name: "Porch light", framing: "WS", from: [0, 1.8, 6.5], to: [0, 1.7, 8.0], lookFrom: [0, 1.2, -0.8], lookTo: [0, 1.2, -0.8], fov: 40, shake: 0, expression: "neutral" },
  { scene: "porch_night", name: "Porch window glow", framing: "MS", from: [1.2, 1.6, 4.8], to: [1.0, 1.5, 3.8], lookFrom: [0, 1.1, -1.0], lookTo: [0, 1.1, -1.0], fov: 40, shake: 0, expression: "neutral" },
  { scene: "hallway_resident", name: "Nervous resident", framing: "MS", from: [0.4, 1.4, 5.8], to: [0.2, 1.35, 5.0], lookFrom: [-0.2, 1.0, -1.6], lookTo: [-0.2, 1.0, -1.6], fov: 40, shake: 0, expression: "worried" },
  { scene: "hallway_resident", name: "Resident pressed wall", framing: "MS", from: [0.4, 1.4, 5.8], to: [0.2, 1.35, 5.0], lookFrom: [-0.2, 1.0, -1.6], lookTo: [-0.2, 1.0, -1.6], fov: 40, shake: 0, expression: "worried" },
  { scene: "vance_room", name: "Vance sweeping", framing: "MS", from: [0.2, 1.6, 7.2], to: [0.2, 1.5, 6.4], lookFrom: [0.1, 1.15, -0.3], lookTo: [0.1, 1.15, -0.3], fov: 40, shake: 0, expression: "angry" },
  { scene: "vance_room", name: "Vance broom swing", framing: "MS", from: [0.4, 1.5, 7.2], to: [0.2, 1.45, 6.4], lookFrom: [0.1, 1.15, -0.3], lookTo: [0.1, 1.15, -0.3], fov: 40, shake: 0, expression: "angry" },
  { scene: "vance_yard_broom", name: "Snapped broom morning", framing: "WS", from: [0, 2.0, 6.5], to: [0, 1.8, 8.0], lookFrom: [0, 1.1, 0], lookTo: [0, 1.1, 0], fov: 40, shake: 0, expression: "neutral" },
  { scene: "vance_yard_broom", name: "Yard snapped broom wide", framing: "WS", from: [0, 2.2, 7.5], to: [0, 2.0, 9.0], lookFrom: [0, 1.1, 0], lookTo: [0, 1.1, 0], fov: 40, shake: 0, expression: "neutral" },
  { scene: "vance_window_snow", name: "Snow window prints", framing: "MS", from: [0, 1.55, 3.6], to: [0, 1.45, 4.6], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  { scene: "vance_window_snow", name: "Snow window wide", framing: "WS", from: [0, 1.8, 5.5], to: [0, 1.6, 7.0], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  { scene: "bedroom", name: "Jett sad with photo", framing: "MS", from: [-0.55, 1.8, 3.0], to: [-0.55, 1.7, 2.6], lookFrom: [-0.55, 1.15, -1.2], lookTo: [-0.55, 1.15, -1.2], fov: 40, shake: 0, expression: "worried" },
  { scene: "bedroom", name: "Door floor gap", framing: "DETAIL", from: [1.35, 0.45, 2.2], to: [1.35, 0.4, 1.5], lookFrom: [1.35, 0.15, -2.5], lookTo: [1.35, 0.15, -2.5], fov: 30, shake: 0, expression: "neutral" },
  { scene: "bedroom", name: "Jett under blanket smile", framing: "CU", from: [-0.55, 1.7, 2.8], to: [-0.55, 1.65, 2.4], lookFrom: [-0.55, 1.15, -1.2], lookTo: [-0.55, 1.15, -1.2], fov: 30, shake: 0, expression: "smile" },
  { scene: "bedroom", name: "Door creaking open", framing: "MS", from: [0.6, 1.5, 4.0], to: [0.9, 1.45, 3.0], lookFrom: [1.35, 1.1, -1.5], lookTo: [1.35, 1.1, -1.5], fov: 40, shake: 0, expression: "worried" },
  { scene: "bedroom", name: "Carpet boot dents", framing: "MS", from: [0.6, 1.3, 4.2], to: [0.6, 0.95, 3.0], lookFrom: [0.6, 1.1, -0.8], lookTo: [0.6, 1.1, -0.8], fov: 40, shake: 0, expression: "worried" },
  { scene: "bedroom", name: "Jett shocked", framing: "CU", from: [-0.55, 1.6, 2.6], to: [-0.55, 1.55, 2.3], lookFrom: [-0.55, 1.15, -1.2], lookTo: [-0.55, 1.15, -1.2], fov: 30, shake: 0.15, expression: "shocked" },
  { scene: "bedroom", name: "Top-down boot prints", framing: "DETAIL", from: [0.58, 3.6, -0.5], to: [0.58, 2.6, -0.5], lookFrom: [0.58, 0.02, -0.7], lookTo: [0.58, 0.02, -0.7], fov: 30, shake: 0, expression: "shocked" },
  { scene: "bedroom", name: "Over shoulder gust", framing: "MS", from: [-0.85, 1.55, 2.4], to: [-0.7, 1.5, 1.8], lookFrom: [0.85, 1.1, -2.5], lookTo: [0.85, 1.1, -2.5], fov: 40, shake: 0, expression: "shocked" },
  { scene: "bedroom", name: "Bedroom wide", framing: "WS", from: [0, 1.6, 7.0], to: [0, 1.5, 5.5], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "worried" },
  { scene: "bedroom", name: "Jett close", framing: "CU", from: [-0.55, 1.6, 2.6], to: [-0.55, 1.55, 2.3], lookFrom: [-0.55, 1.15, -1.2], lookTo: [-0.55, 1.15, -1.2], fov: 30, shake: 0, expression: "worried" },
  { scene: "doorknob", name: "Brass doorknob closeup", framing: "DETAIL", from: [0, 1.05, 1.45], to: [0, 1.02, 1.15], lookFrom: [0, 1.0, 0], lookTo: [0, 1.0, 0], fov: 30, shake: 0, expression: "worried" },
  { scene: "hallway_wet", name: "Hallway wet bare prints", framing: "MS", from: [0, 1.15, 4.4], to: [0, 0.95, 3.2], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  { scene: "hallway_wet", name: "Threshold stomp dust ring", framing: "DETAIL", from: [0.25, 1.0, 3.4], to: [0.25, 0.9, 2.8], lookFrom: [0, 0.1, 0.0], lookTo: [0, 0.1, 0.0], fov: 30, shake: 0.6, expression: "shocked" },
  { scene: "hallway_wet", name: "Retreat pullback", framing: "MS", from: [0, 1.15, 2.0], to: [0, 1.35, 4.0], lookFrom: [0, 1.1, -2.0], lookTo: [0, 1.1, -2.0], fov: 40, shake: 0.15, expression: "worried" },
  { scene: "hallway_wet", name: "Wet hallway wide", framing: "WS", from: [0, 1.4, 7.0], to: [0, 1.3, 5.5], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  { scene: "hallway_wet", name: "Wet prints close", framing: "MS", from: [0, 1.0, 4.0], to: [0, 0.9, 3.0], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  { scene: "hallway_morning", name: "Golden morning empty hallway", framing: "MS", from: [0, 1.25, 4.2], to: [0, 1.2, 3.2], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "soft_smile" },
  { scene: "hallway_morning", name: "Morning hallway wide", framing: "WS", from: [0, 1.4, 7.0], to: [0, 1.3, 5.5], lookFrom: [0, 1.1, -1.7], lookTo: [0, 1.1, -1.7], fov: 40, shake: 0, expression: "soft_smile" },
  { scene: "porch_morning", name: "Porch concrete boot print", framing: "WS", from: [0, 1.65, 8.7], to: [0, 1.85, 9.7], lookFrom: [0, 1.05, 0.3], lookTo: [0, 1.05, 0.3], fov: 40, shake: 0, expression: "soft_smile" },
  { scene: "porch_morning", name: "Porch morning wide", framing: "WS", from: [0, 2.0, 9.2], to: [0, 1.9, 7.7], lookFrom: [0, 1.05, 0.0], lookTo: [0, 1.05, 0.6], fov: 40, shake: 0, expression: "soft_smile" },
  { scene: "porch_morning", name: "Jett grounded porch", framing: "MS", from: [0.8, 1.45, 4.4], to: [0.6, 1.4, 3.6], lookFrom: [0, 1.1, -0.4], lookTo: [0, 1.1, -0.4], fov: 40, shake: 0, expression: "soft_smile" },
];

// Story-ordered scene plan (repeated to cover any shot count without a single
// recycled fallback sequence).
const SCENE_PLAN: SceneId[] = [
  ...Array(6).fill("hallway_intro"),
  ...Array(4).fill("kitchen_fridge"),
  ...Array(4).fill("porch_night"),
  ...Array(4).fill("hallway_resident"),
  ...Array(6).fill("vance_room"),
  ...Array(4).fill("vance_yard_broom"),
  ...Array(4).fill("vance_window_snow"),
  ...Array(20).fill("bedroom"),
  ...Array(4).fill("doorknob"),
  ...Array(16).fill("hallway_wet"),
  ...Array(5).fill("hallway_morning"),
  ...Array(13).fill("porch_morning"),
];

// Build a large CAMS list by cycling the scene plan so we never run out.
const counters: Record<string, number> = {};
const CAMS: CamSpec[] = [];
for (let i = 0; i < 200; i++) {
  const scene = SCENE_PLAN[i % SCENE_PLAN.length];
  const vars = BASE_CAMS.filter((c) => c.scene === scene);
  const pool = vars.length ? vars : BASE_CAMS;
  const idx = counters[scene] || 0;
  counters[scene] = idx + 1;
  const base = pool[idx % pool.length];
  CAMS.push({
    scene,
    name: `${base.name} ${idx + 1}`,
    framing: base.framing,
    from: [base.from[0] + (idx % 3) * 0.03, base.from[1], base.from[2] + (idx % 2) * 0.05],
    to: [base.to[0] + (idx % 3) * 0.03, base.to[1], base.to[2] + (idx % 2) * 0.05],
    lookFrom: [...base.lookFrom],
    lookTo: [...base.lookTo],
    fov: base.fov,
    shake: base.shake,
    expression: base.expression,
  });
}

// Word-anchored cuts. Use real timings when available; otherwise evenly spaced.
const cuts: number[] = [0];
const hasTimings =
  TIMING_WORDS.length >= 20 && TIMING_START_FRAMES.length === TIMING_WORDS.length;
if (hasTimings) {
  const step = Math.max(3, Math.round(TIMING_WORDS.length / 85));
  for (let i = 0; i < TIMING_START_FRAMES.length; i += step) {
    const v = TIMING_START_FRAMES[i];
    if (typeof v === "number" && Number.isFinite(v)) cuts.push(v);
  }
} else {
  for (let i = 1; i <= 91; i++) {
    cuts.push(Math.round((i * DURATION_FRAMES) / 92));
  }
}
cuts.push(DURATION_FRAMES);

const uniq: number[] = [];
for (const c of cuts) {
  const v = Math.max(0, Math.min(DURATION_FRAMES, Math.round(c)));
  if (!uniq.length || v > uniq[uniq.length - 1]) uniq.push(v);
}
if (uniq[uniq.length - 1] < DURATION_FRAMES) uniq.push(DURATION_FRAMES);

export const SHOTS: Shot[] = [];
for (let i = 0; i < uniq.length - 1; i++) {
  const start = uniq[i];
  const end = uniq[i + 1];
  if (end <= start) continue;
  const spec = CAMS[Math.min(i, CAMS.length - 1)];
  SHOTS.push({
    id: `shot_${i + 1}`,
    index: i + 1,
    name: spec.name,
    scene: spec.scene,
    framing: spec.framing,
    startFrame: start,
    endFrame: end,
    from: spec.from,
    to: spec.to,
    lookFrom: spec.lookFrom,
    lookTo: spec.lookTo,
    fov: spec.fov,
    shake: spec.shake,
    expression: spec.expression,
  });
}

// Preview stills: key fixed shots across the story.
export const PREVIEW_SHOT_IDS: string[] = [
  "shot_1",
  "shot_11",
  "shot_13",
  "shot_17",
  "shot_20",
  "shot_23",
  "shot_27",
  "shot_28",
  "shot_30",
  "shot_33",
  "shot_34",
  "shot_35",
];

export function getShotIndex(frame: number): number {
  for (let i = 0; i < SHOTS.length; i++) {
    if (frame >= SHOTS[i].startFrame && frame < SHOTS[i].endFrame) return i;
  }
  return Math.max(0, SHOTS.length - 1);
}

export function getShot(frame: number): Shot {
  return SHOTS[getShotIndex(frame)];
}

export function getShotAtFrame(frame: number): Shot {
  return getShot(frame);
}

export function getShotProgress(frame: number): number {
  const s = getShot(frame);
  const span = Math.max(1, s.endFrame - s.startFrame);
  return Math.min(1, Math.max(0, (frame - s.startFrame) / (span - 1)));
}
