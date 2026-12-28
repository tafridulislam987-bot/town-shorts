import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

export type Vec3 = [number, number, number];

export type Expression = "smile" | "worried" | "shocked" | "neutral" | "soft_smile";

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
  framing: Framing;
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

// 36 camera specs (one per storyboard shot), measured against each scene origin (0,0,0).
const CAMS: CamSpec[] = [
  // 1 hallway intro establishing (WS)
  { scene: "hallway_intro", name: "Hallway intro establishing", framing: "WS", from: [0,1.3,7.0], to: [0,1.2,8.5], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -2.5], fov: 40, shake: 0, expression: "neutral" },
  // 2 skimming floor push-in (MS)
  { scene: "hallway_intro", name: "Hallway skimming floor", framing: "MS", from: [0, 1.2, 4.2], to: [0, 1.1, 3.0], lookFrom: [0, 1.1, -0.8], lookTo: [0, 1.1, -0.8], fov: 40, shake: 0, expression: "neutral" },
  // 3 kitchen fridge (MS)
  { scene: "kitchen_fridge", name: "Fridge swing", framing: "MS", from: [1.4, 1.4, 4.6], to: [0.9, 1.3, 3.6], lookFrom: [-0.2, 1.1, -1.2], lookTo: [-0.2, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  // 4 porch night establishing (WS)
  { scene: "porch_night", name: "Porch light", framing: "WS", from: [0,1.8,6.5], to: [0,1.7,8.0], lookFrom: [0, 1.2, -0.8], lookTo: [0, 1.2, -0.8], fov: 40, shake: 0, expression: "neutral" },
  // 5 hallway rug prints (MS)
  { scene: "hallway_intro", name: "Hallway rug prints", framing: "MS", from: [0, 1.3, 5.0], to: [0, 1.2, 3.6], lookFrom: [0, 1.1, -3.5], lookTo: [0, 1.1, -4.5], fov: 40, shake: 0, expression: "neutral" },
  // 6 nervous resident (MS)
  { scene: "hallway_resident", name: "Nervous resident", framing: "MS", from: [0.4, 1.4, 4.0], to: [0.2, 1.35, 3.0], lookFrom: [-0.5, 1.1, -1.2], lookTo: [-0.5, 1.1, -1.5], fov: 40, shake: 0, expression: "worried" },
  // 7 Vance sweeping (MS)
  { scene: "vance_room", name: "Vance sweeping", framing: "MS", from: [0.2, 1.6, 7.0], to: [0.2, 1.5, 7.0], lookFrom: [0.1, 1.25, -0.3], lookTo: [0.1, 1.25, -0.3], fov: 40, shake: 0, expression: "neutral" },
  // 8 snapped broom morning (WS)
  { scene: "vance_yard_broom", name: "Snapped broom morning", framing: "WS", from: [0,2.0,6.5], to: [0,1.8,8.0], lookFrom: [0, 1.1, 0], lookTo: [0, 1.1, 0], fov: 40, shake: 0, expression: "neutral" },
  // 9 snow window prints (MS)
  { scene: "vance_window_snow", name: "Snow window prints", framing: "MS", from: [0,1.55,3.6], to: [0,1.45,4.6], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  // 10 Jett sad with photo (CU-ish MS)
  { scene: "bedroom", name: "Jett sad with photo", framing: "MS", from: [-0.55, 1.35, 4.4], to: [-0.55, 1.25, 3.4], lookFrom: [-0.55, 1.1, -1.1], lookTo: [-0.55, 1.1, -1.1], fov: 40, shake: 0, expression: "worried" },
  // 11 door floor gap (DETAIL)
  { scene: "bedroom", name: "Door floor gap", framing: "DETAIL", from: [1.35, 0.45, 2.2], to: [1.35, 0.4, 1.5], lookFrom: [1.35, 0.15, -2.5], lookTo: [1.35, 0.15, -2.5], fov: 30, shake: 0, expression: "neutral" },
  // 12 Jett under blanket smile (CU)
  { scene: "bedroom", name: "Jett under blanket smile", framing: "CU", from: [-0.55, 1.25, 3.2], to: [-0.55, 1.2, 2.8], lookFrom: [-0.55, 1.55, -1.25], lookTo: [-0.55, 1.55, -1.25], fov: 30, shake: 0, expression: "smile" },
  // 13 doorknob closeup (DETAIL)
  { scene: "doorknob", name: "Brass doorknob closeup", framing: "DETAIL", from: [0, 1.05, 1.45], to: [0, 1.02, 1.15], lookFrom: [0, 1.0, 0], lookTo: [0, 1.0, 0], fov: 30, shake: 0, expression: "worried" },
  // 14 door creaking open (MS)
  { scene: "bedroom", name: "Door creaking open", framing: "MS", from: [0.6, 1.5, 4.0], to: [0.9, 1.45, 3.0], lookFrom: [1.35, 1.1, -1.5], lookTo: [1.35, 1.1, -1.5], fov: 40, shake: 0, expression: "worried" },
  // 15 carpet boot dents (MS)
  { scene: "bedroom", name: "Carpet boot dents", framing: "MS", from: [0.6, 1.3, 4.2], to: [0.6, 0.95, 3.0], lookFrom: [0.6, 1.1, -0.8], lookTo: [0.6, 1.1, -0.8], fov: 40, shake: 0, expression: "worried" },
  // 16 Jett shocked (CU)
  { scene: "bedroom", name: "Jett shocked", framing: "CU", from: [-0.55, 1.22, 3.0], to: [-0.55, 1.18, 2.8], lookFrom: [-0.55, 1.55, -1.25], lookTo: [-0.55, 1.55, -1.25], fov: 30, shake: 0.15, expression: "shocked" },
  // 17 top-down boot prints (DETAIL)
  { scene: "bedroom", name: "Top-down boot prints", framing: "DETAIL", from: [0.58, 3.6, -0.5], to: [0.58, 2.6, -0.5], lookFrom: [0.58, 0.02, -0.7], lookTo: [0.58, 0.02, -0.7], fov: 30, shake: 0, expression: "shocked" },
  // 18 hallway wet bare prints (MS)
  { scene: "hallway_wet", name: "Hallway wet bare prints", framing: "MS", from: [0, 1.15, 4.6], to: [0, 0.95, 3.4], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  // 19 over shoulder gust (MS)
  { scene: "bedroom", name: "Over shoulder gust", framing: "MS", from: [-0.85, 1.55, 2.4], to: [-0.7, 1.5, 1.8], lookFrom: [0.85, 1.1, -2.5], lookTo: [0.85, 1.1, -2.5], fov: 40, shake: 0, expression: "shocked" },
  // 20 threshold stomp (DETAIL)
  { scene: "hallway_wet", name: "Threshold stomp dust ring", framing: "DETAIL", from: [0.25, 1.0, 3.4], to: [0.25, 0.9, 2.8], lookFrom: [0, 0.1, 0.0], lookTo: [0, 0.1, 0.0], fov: 30, shake: 0.6, expression: "shocked" },
  // 21 retreat pullback (MS pull-out)
  { scene: "hallway_wet", name: "Retreat pullback", framing: "MS", from: [0, 1.15, 2.0], to: [0, 1.35, 4.0], lookFrom: [0, 1.1, -2.0], lookTo: [0, 1.1, -2.0], fov: 40, shake: 0.15, expression: "worried" },
  // 22 golden morning empty hallway (MS)
  { scene: "hallway_morning", name: "Golden morning empty hallway", framing: "MS", from: [0, 1.25, 4.2], to: [0, 1.2, 3.2], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "soft_smile" },
  // 23 porch concrete boot print (WS)
  { scene: "porch_morning", name: "Porch concrete boot print", framing: "WS", from: [0, 1.65, 8.7], to: [0, 1.85, 9.7], lookFrom: [0, 1.05, 0.3], lookTo: [0, 1.05, 0.3], fov: 40, shake: 0, expression: "soft_smile" },
  // 24 hallway intro close (MS)
  { scene: "hallway_intro", name: "Hallway intro close", framing: "MS", from: [0, 1.2, 4.0], to: [0, 1.1, 3.0], lookFrom: [0, 1.1, -2.0], lookTo: [0, 1.1, -2.0], fov: 40, shake: 0, expression: "neutral" },
  // 25 kitchen fridge close (CU)
  { scene: "kitchen_fridge", name: "Fridge interior close", framing: "CU", from: [-0.3, 1.2, 2.6], to: [-0.3, 1.15, 2.4], lookFrom: [-0.3, 1.55, -1.6], lookTo: [-0.3, 1.55, -1.6], fov: 30, shake: 0, expression: "neutral" },
  // 26 porch night window (MS)
  { scene: "porch_night", name: "Porch window glow", framing: "MS", from: [1.2, 1.6, 4.8], to: [1.0, 1.5, 3.8], lookFrom: [0, 1.1, -1.0], lookTo: [0, 1.1, -1.0], fov: 40, shake: 0, expression: "neutral" },
  // 27 hallway resident push (MS)
  { scene: "hallway_resident", name: "Resident pressed wall", framing: "MS", from: [0.4, 1.4, 4.4], to: [0.2, 1.35, 3.4], lookFrom: [-1.5, 1.1, -1.0], lookTo: [-1.5, 1.1, -1.0], fov: 40, shake: 0, expression: "worried" },
  // 28 vance room broom (MS)
  { scene: "vance_room", name: "Vance broom swing", framing: "MS", from: [0.4, 1.5, 7.0], to: [0.2, 1.45, 7.0], lookFrom: [0.1, 1.25, -0.3], lookTo: [0.1, 1.25, -0.3], fov: 40, shake: 0, expression: "neutral" },
  // 29 vance yard wide (WS)
  { scene: "vance_yard_broom", name: "Yard snapped broom wide", framing: "WS", from: [0,2.2,7.5], to: [0,2.0,9.0], lookFrom: [0, 1.1, 0], lookTo: [0, 1.1, 0], fov: 40, shake: 0, expression: "neutral" },
  // 30 vance window snow wide (WS)
  { scene: "vance_window_snow", name: "Snow window wide", framing: "WS", from: [0,1.8,5.5], to: [0,1.6,7.0], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "neutral" },
  // 31 bedroom wide (WS)
  { scene: "bedroom", name: "Bedroom wide", framing: "WS", from: [0, 1.6, 7.0], to: [0, 1.5, 5.5], lookFrom: [0, 1.1, -1.2], lookTo: [0, 1.1, -1.2], fov: 40, shake: 0, expression: "worried" },
  // 32 hallway wet wide (WS)
  { scene: "hallway_wet", name: "Wet hallway wide", framing: "WS", from: [0, 1.4, 7.0], to: [0, 1.3, 5.5], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
  // 33 hallway morning wide (WS)
  { scene: "hallway_morning", name: "Morning hallway wide", framing: "WS", from: [0, 1.4, 7.0], to: [0, 1.3, 5.5], lookFrom: [0, 1.1, -2.0], lookTo: [0, 1.1, -2.0], fov: 40, shake: 0, expression: "soft_smile" },
  // 34 porch morning wide (WS)
  { scene: "porch_morning", name: "Porch morning wide", framing: "WS", from: [0, 2.0, 9.2], to: [0, 1.9, 7.7], lookFrom: [0, 1.05, 0.0], lookTo: [0, 1.05, 0.6], fov: 40, shake: 0, expression: "soft_smile" },
  // 35 bedroom close Jett (CU)
  { scene: "bedroom", name: "Jett close", framing: "CU", from: [-0.55, 1.2, 3.0], to: [-0.55, 1.18, 2.8], lookFrom: [-0.55, 1.55, -1.25], lookTo: [-0.55, 1.55, -1.25], fov: 30, shake: 0, expression: "worried" },
  // 36 hallway wet close prints (MS)
  { scene: "hallway_wet", name: "Wet prints close", framing: "MS", from: [0, 1.0, 4.0], to: [0, 0.9, 3.0], lookFrom: [0, 1.1, -1.5], lookTo: [0, 1.1, -1.5], fov: 40, shake: 0, expression: "shocked" },
];

const cutWords = [
  { k: "stay", fb: 24 },
  { k: "You", fb: 51 },
  { k: "moving", fb: 75 },
  { k: "Opening", fb: 105 },
  { k: "Checking", fb: 150 },
  { k: "Walking", fb: 200 },
  { k: "rule", fb: 242 },
  { k: "Vance", fb: 290 },
  { k: "morning", fb: 345 },
  { k: "broom", fb: 385 },
  { k: "Jett", fb: 437 },
  { k: "nights", fb: 483 },
  { k: "thump", fb: 533 },
  { k: "smiled", fb: 608 },
  { k: "Five", fb: 688 },
  { k: "knob", fb: 778 },
  { k: "creaked", fb: 848 },
  { k: "indentations", fb: 933 },
  { k: "heart", fb: 1028 },
  { k: "stared", fb: 1106 },
  { k: "stopped", fb: 1188 },
  { k: "heels", fb: 1276 },
  { k: "Squelch", fb: 1348 },
  { k: "bare", fb: 1440 },
  { k: "Nobody", fb: 1560 },
  { k: "linen", fb: 1710 },
  { k: "gust", fb: 1890 },
  { k: "between", fb: 2100 },
  { k: "stomp", fb: 2265 },
  { k: "dead", fb: 2460 },
  { k: "Slowly", fb: 2685 },
  { k: "Seven", fb: 2820 },
  { k: "again", fb: 3060 },
  { k: "concrete", fb: 3260 },
  { k: "Even", fb: 3440 },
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

export const PREVIEW_SHOT_IDS: string[] = [
  "shot_1",
  "shot_3",
  "shot_4",
  "shot_6",
  "shot_7",
  "shot_8",
  "shot_9",
  "shot_12",
  "shot_18",
  "shot_22",
  "shot_23",
  "shot_33",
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