import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

export type Vec3 = [number, number, number];

export type Expression = "smile" | "worried" | "shocked" | "neutral" | "soft_smile";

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

const findWordFrame = (needle: string, fallback: number): number => {
  const n = needle.toLowerCase();
  for (let i = 0; i < TIMING_WORDS.length; i++) {
    if (String(TIMING_WORDS[i]).toLowerCase().includes(n)) {
      const v = TIMING_START_FRAMES[i];
      if (typeof v === "number" && Number.isFinite(v)) return v;
    }
  }
  return fallback;
};

type CamSpec = {
  scene: SceneId;
  name: string;
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

// 22 camera specs, one per storyboard shot, measured against each scene origin (0,0,0).
const CAMS: CamSpec[] = [
  // 1 Hallway intro skimming floor
  { scene: "hallway_intro", name: "Hallway intro skimming floor", from: [0, 0.9, 4.6], to: [0, 0.75, 2.8], lookFrom: [0, 0.15, -1.5], lookTo: [0, 0.15, -2.5], fov: 40, shake: 0, expression: "neutral" },
  // 2 Fridge swing
  { scene: "kitchen_fridge", name: "Fridge swing", from: [1.4, 1.4, 4.2], to: [0.9, 1.3, 3.4], lookFrom: [-0.2, 0.85, -1.2], lookTo: [-0.2, 0.6, -1.2], fov: 40, shake: 0, expression: "neutral" },
  // 3 Porch light
  { scene: "porch_night", name: "Porch light", from: [0, 1.7, 6.2], to: [0, 1.6, 5.2], lookFrom: [0, 1.2, -0.8], lookTo: [0, 1.2, -0.8], fov: 40, shake: 0, expression: "neutral" },
  // 4 Hallway rug prints
  { scene: "hallway_intro", name: "Hallway rug prints", from: [0, 1.3, 4.8], to: [0, 1.2, 3.2], lookFrom: [0, 0.4, -3.5], lookTo: [0, 0.6, -4.5], fov: 40, shake: 0, expression: "neutral" },
  // 5 Nervous resident
  { scene: "hallway_resident", name: "Nervous resident", from: [0.6, 1.5, 4.8], to: [0.4, 1.45, 3.8], lookFrom: [-0.5, 1.0, -1.2], lookTo: [-0.5, 1.0, -1.5], fov: 40, shake: 0, expression: "worried" },
  // 6 Vance sweeping
  { scene: "vance_room", name: "Vance sweeping", from: [0.2, 1.6, 6.2], to: [0.2, 1.5, 5.4], lookFrom: [0.1, 1.05, -0.3], lookTo: [0.1, 1.0, -0.3], fov: 40, shake: 0, expression: "neutral" },
  // 7 Snapped broom morning
  { scene: "vance_yard_broom", name: "Snapped broom morning", from: [0, 2.0, 3.6], to: [0, 1.6, 2.8], lookFrom: [0, 0.05, 0], lookTo: [0, 0.05, 0], fov: 40, shake: 0, expression: "neutral" },
  // 8 Snow window prints
  { scene: "vance_window_snow", name: "Snow window prints", from: [0, 1.55, 4.4], to: [0, 1.45, 3.7], lookFrom: [0, 0.2, -1.2], lookTo: [0, 0.2, -1.2], fov: 40, shake: 0, expression: "neutral" },
  // 9 Jett sad with photo
  { scene: "bedroom", name: "Jett sad with photo", from: [-0.55, 1.35, 3.6], to: [-0.55, 1.25, 3.0], lookFrom: [-0.55, 0.9, -1.1], lookTo: [-0.55, 0.9, -1.1], fov: 40, shake: 0, expression: "worried" },
  // 10 Door floor gap
  { scene: "bedroom", name: "Door floor gap", from: [1.35, 0.45, 2.2], to: [1.35, 0.4, 1.5], lookFrom: [1.35, 0.15, -2.5], lookTo: [1.35, 0.15, -2.5], fov: 30, shake: 0, expression: "neutral" },
  // 11 Jett under blanket smile
  { scene: "bedroom", name: "Jett under blanket smile", from: [-0.55, 1.25, 1.8], to: [-0.55, 1.2, 1.3], lookFrom: [-0.55, 0.98, -1.25], lookTo: [-0.55, 0.98, -1.25], fov: 30, shake: 0, expression: "smile" },
  // 12 Doorknob closeup
  { scene: "doorknob", name: "Brass doorknob closeup", from: [0, 1.05, 1.45], to: [0, 1.02, 1.15], lookFrom: [0, 1.0, 0], lookTo: [0, 1.0, 0], fov: 30, shake: 0, expression: "worried" },
  // 13 Door creaking open
  { scene: "bedroom", name: "Door creaking open", from: [0.6, 1.5, 3.8], to: [0.9, 1.45, 2.9], lookFrom: [1.35, 1.0, -2.5], lookTo: [1.35, 1.0, -2.5], fov: 40, shake: 0, expression: "worried" },
  // 14 Carpet boot dents
  { scene: "bedroom", name: "Carpet boot dents", from: [0.6, 1.3, 3.2], to: [0.6, 0.95, 2.2], lookFrom: [0.6, 0.05, -0.8], lookTo: [0.6, 0.05, -0.8], fov: 40, shake: 0, expression: "worried" },
  // 15 Jett shocked
  { scene: "bedroom", name: "Jett shocked", from: [-0.55, 1.22, 1.75], to: [-0.55, 1.18, 1.25], lookFrom: [-0.55, 0.98, -1.25], lookTo: [-0.55, 0.98, -1.25], fov: 30, shake: 0.15, expression: "shocked" },
  // 16 Top-down boot prints
  { scene: "bedroom", name: "Top-down boot prints", from: [0.58, 3.6, -0.5], to: [0.58, 2.6, -0.5], lookFrom: [0.58, 0.02, -0.7], lookTo: [0.58, 0.02, -0.7], fov: 30, shake: 0, expression: "shocked" },
  // 17 Hallway wet bare prints
  { scene: "hallway_wet", name: "Hallway wet bare prints", from: [0, 1.15, 4.4], to: [0, 0.95, 3.2], lookFrom: [0, 0.1, -1.5], lookTo: [0, 0.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  // 18 Over shoulder gust
  { scene: "bedroom", name: "Over shoulder gust", from: [-0.85, 1.55, 1.9], to: [-0.7, 1.5, 1.4], lookFrom: [0.85, 0.75, -2.5], lookTo: [0.85, 0.75, -2.5], fov: 40, shake: 0, expression: "shocked" },
  // 19 Threshold stomp
  { scene: "hallway_wet", name: "Threshold stomp dust ring", from: [0.25, 1.0, 3.4], to: [0.25, 0.9, 2.8], lookFrom: [0, 0.1, 0.0], lookTo: [0, 0.1, 0.0], fov: 30, shake: 0.6, expression: "shocked" },
  // 20 Retreat pullback
  { scene: "hallway_wet", name: "Retreat pullback", from: [0, 1.15, 2.8], to: [0, 1.35, 5.2], lookFrom: [0, 0.1, -2.0], lookTo: [0, 0.1, -2.0], fov: 40, shake: 0.15, expression: "worried" },
  // 21 Golden morning empty hallway
  { scene: "hallway_morning", name: "Golden morning empty hallway", from: [0, 1.25, 4.8], to: [0, 1.2, 3.8], lookFrom: [0, 0.4, -2.0], lookTo: [0, 0.4, -2.0], fov: 40, shake: 0, expression: "soft_smile" },
  // 22 Porch concrete boot print
  { scene: "porch_morning", name: "Porch concrete boot print", from: [0, 1.65, 5.6], to: [0, 1.85, 6.8], lookFrom: [0, 0.9, 0.0], lookTo: [0, 0.6, 0.6], fov: 40, shake: 0, expression: "soft_smile" },
];

const cutWords = [
  { k: "You", fb: 120 },
  { k: "Opening", fb: 260 },
  { k: "Checking", fb: 380 },
  { k: "Walking", fb: 520 },
  { k: "rule", fb: 680 },
  { k: "Vance", fb: 900 },
  { k: "morning", fb: 1120 },
  { k: "window", fb: 1320 },
  { k: "Jett", fb: 1500 },
  { k: "midnight", fb: 1720 },
  { k: "smiled", fb: 1920 },
  { k: "Five", fb: 2100 },
  { k: "knob", fb: 2280 },
  { k: "creaked", fb: 2440 },
  { k: "indentations", fb: 2620 },
  { k: "heart", fb: 2800 },
  { k: "heels", fb: 2980 },
  { k: "Squelch", fb: 3160 },
  { k: "doorway", fb: 3320 },
  { k: "stomp", fb: 3480 },
  { k: "stopped", fb: 3600 },
  { k: "Seven", fb: 3620 },
];

const cuts: number[] = [0];
for (const c of cutWords) {
  cuts.push(findWordFrame(c.k, c.fb));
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

export const PREVIEW_SHOT_IDS: string[] = [
  "shot_1", // hallway_intro
  "shot_2", // kitchen_fridge
  "shot_3", // porch_night
  "shot_5", // hallway_resident
  "shot_6", // vance_room
  "shot_7", // vance_yard_broom
  "shot_8", // vance_window_snow
  "shot_9", // bedroom
  "shot_12", // doorknob
  "shot_17", // hallway_wet
  "shot_21", // hallway_morning
  "shot_22", // porch_morning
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

export function getShotProgress(frame: number): number {
  const s = getShot(frame);
  const span = Math.max(1, s.endFrame - s.startFrame);
  return Math.min(1, Math.max(0, (frame - s.startFrame) / (span - 1)));
}