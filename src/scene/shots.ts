import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

import { getSetAnchors } from "./sets";
import {
  VANCE_POS,
  VANCE_HEAD_Y,
  SNOW_WINDOW_POS,
  JETT_BED_HEAD_POS,
  DOORKNOB_POS,
  DOOR_GAP_POS,
  THRESHOLD_STOMP_POS,
} from "./layout";

export type Vec3 = [number, number, number];

export type Expression = "smile" | "worried" | "shocked" | "neutral" | "soft_smile";

export type Shot = {
  id: string;
  name: string;
  setIndex: number;
  start: number;
  end: number;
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
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

// 22 camera specs, one per storyboard shot.
const CAMS: CamSpec[] = [
  // 1 Hallway intro skimming floor
  { from: [0.0, 0.45, 2.0], to: [0.0, 0.35, 0.5], lookFrom: [0.0, 0.12, -9.0], lookTo: [0.0, 0.12, -9.5], fov: 34, shake: 0, expression: "neutral" },
  // 2 Fridge swing
  { from: [0.0, 1.4, -7.2], to: [0.0, 1.3, -7.6], lookFrom: [0.0, 1.0, -8.6], lookTo: [0.0, 1.0, -8.6], fov: 30, shake: 0, expression: "neutral" },
  // 3 Porch light
  { from: [0.0, 2.5, -2.5], to: [0.0, 2.3, -3.2], lookFrom: [0.0, 2.6, -7.8], lookTo: [0.0, 2.6, -7.8], fov: 34, shake: 0, expression: "neutral" },
  // 4 Hallway rug prints
  { from: [0.0, 1.6, 2.0], to: [0.0, 1.4, 0.8], lookFrom: [0.0, 0.1, -6.0], lookTo: [0.0, 0.1, -6.5], fov: 30, shake: 0, expression: "neutral" },
  // 5 Nervous resident
  { from: [3.0, 2.0, -4.0], to: [2.5, 1.9, -4.5], lookFrom: [-1.6, 1.3, -7.0], lookTo: [-1.6, 1.3, -7.0], fov: 32, shake: 0, expression: "worried" },
  // 6 Vance sweeping
  { from: [VANCE_POS[0], 2.2, VANCE_POS[2] + 6.0], to: [VANCE_POS[0], 1.8, VANCE_POS[2] + 5.0], lookFrom: [VANCE_POS[0], VANCE_POS[1] + VANCE_HEAD_Y, VANCE_POS[2]], lookTo: [VANCE_POS[0], VANCE_POS[1] + VANCE_HEAD_Y, VANCE_POS[2]], fov: 34, shake: 0, expression: "neutral" },
  // 7 Snapped broom morning
  { from: [0.0, 1.6, 0.0], to: [0.0, 1.4, -1.0], lookFrom: [0.0, 0.1, -14.0], lookTo: [0.0, 0.1, -14.0], fov: 34, shake: 0, expression: "neutral" },
  // 8 Snow window prints
  { from: [SNOW_WINDOW_POS[0], 1.6, SNOW_WINDOW_POS[2] + 1.5], to: [SNOW_WINDOW_POS[0] - 0.2, 1.5, SNOW_WINDOW_POS[2] + 1.0], lookFrom: [SNOW_WINDOW_POS[0], 1.0, SNOW_WINDOW_POS[2] - 2.0], lookTo: [SNOW_WINDOW_POS[0], 1.0, SNOW_WINDOW_POS[2] - 2.0], fov: 30, shake: 0, expression: "neutral" },
  // 9 Jett sad with photo
  { from: [0.0, 1.6, -0.5], to: [0.0, 1.4, 0.0], lookFrom: [JETT_BED_HEAD_POS[0], 1.0, JETT_BED_HEAD_POS[2]], lookTo: [JETT_BED_HEAD_POS[0], 1.0, JETT_BED_HEAD_POS[2]], fov: 30, shake: 0, expression: "worried" },
  // 10 Door gap low
  { from: [DOOR_GAP_POS[0], 0.35, -0.5], to: [DOOR_GAP_POS[0] - 0.2, 0.28, -0.8], lookFrom: [DOOR_GAP_POS[0], 0.05, DOOR_GAP_POS[2]], lookTo: [DOOR_GAP_POS[0], 0.05, DOOR_GAP_POS[2]], fov: 28, shake: 0, expression: "neutral" },
  // 11 Jett under blanket smile
  { from: [0.0, 1.0, -1.5], to: [0.0, 0.9, -1.8], lookFrom: [0.0, 0.9, -4.0], lookTo: [0.0, 0.9, -4.0], fov: 26, shake: 0, expression: "smile" },
  // 12 Doorknob closeup
  { from: [DOORKNOB_POS[0], DOORKNOB_POS[1], DOORKNOB_POS[2] + 1.8], to: [DOORKNOB_POS[0], DOORKNOB_POS[1] - 0.1, DOORKNOB_POS[2] + 1.2], lookFrom: [DOORKNOB_POS[0], DOORKNOB_POS[1], DOORKNOB_POS[2]], lookTo: [DOORKNOB_POS[0], DOORKNOB_POS[1], DOORKNOB_POS[2]], fov: 26, shake: 0, expression: "worried" },
  // 13 Door swings open
  { from: [0.0, 1.6, 2.0], to: [0.0, 1.4, 1.5], lookFrom: [0.0, 1.4, -4.0], lookTo: [0.0, 1.4, -4.0], fov: 34, shake: 0, expression: "worried" },
  // 14 Floor prints toward bed
  { from: [1.5, 0.45, 0.0], to: [1.0, 0.38, -0.5], lookFrom: [0.5, 0.05, -2.5], lookTo: [0.0, 0.05, -3.0], fov: 28, shake: 0, expression: "worried" },
  // 15 Jett shocked
  { from: [0.0, 1.0, -1.0], to: [0.0, 0.9, -1.3], lookFrom: [0.0, 0.95, -4.0], lookTo: [0.0, 0.95, -4.0], fov: 26, shake: 0, expression: "shocked" },
  // 16 Top-down boot prints
  { from: [0.0, 4.5, -2.5], to: [0.0, 4.0, -2.5], lookFrom: [0.0, 0.02, -2.5], lookTo: [0.0, 0.02, -2.5], fov: 30, shake: 0, expression: "shocked" },
  // 17 Hallway wet bare prints
  { from: [4.5, 0.45, -1.0], to: [4.0, 0.38, -1.2], lookFrom: [3.0, 0.05, -2.6], lookTo: [2.8, 0.05, -3.0], fov: 28, shake: 0, expression: "shocked" },
  // 18 Over shoulder gust
  { from: [0.0, 1.2, -2.0], to: [0.0, 1.1, -2.3], lookFrom: [3.0, 0.3, -1.5], lookTo: [3.0, 0.3, -1.5], fov: 30, shake: 0, expression: "shocked" },
  // 19 Threshold stomp
  { from: [THRESHOLD_STOMP_POS[0], 0.45, THRESHOLD_STOMP_POS[2] + 1.0], to: [THRESHOLD_STOMP_POS[0] - 0.2, 0.38, THRESHOLD_STOMP_POS[2] + 0.7], lookFrom: [THRESHOLD_STOMP_POS[0], 0.05, THRESHOLD_STOMP_POS[2]], lookTo: [THRESHOLD_STOMP_POS[0], 0.05, THRESHOLD_STOMP_POS[2]], fov: 26, shake: 0.6, expression: "shocked" },
  // 20 Pullback retreat
  { from: [4.0, 0.5, -1.0], to: [5.5, 0.6, -0.5], lookFrom: [4.5, 0.05, -2.0], lookTo: [5.0, 0.05, -2.5], fov: 30, shake: 0.15, expression: "worried" },
  // 21 Golden morning empty hallway
  { from: [0.0, 1.6, 2.0], to: [0.0, 1.4, 1.0], lookFrom: [0.0, 0.1, -9.0], lookTo: [0.0, 0.1, -9.5], fov: 34, shake: 0, expression: "soft_smile" },
  // 22 Porch concrete boot print
  { from: [0.0, 1.6, -1.0], to: [0.0, 1.4, -1.5], lookFrom: [0.0, 0.1, -1.0], lookTo: [0.0, 0.02, -1.0], fov: 30, shake: 0, expression: "soft_smile" },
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
  { k: "stopped", fb: 3620 },
  { k: "Seven", fb: 3720 },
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

const anchors = getSetAnchors();

function setIndexForFrame(f: number): number {
  let idx = 0;
  for (let i = anchors.length - 1; i >= 0; i--) {
    if (f >= anchors[i]) { idx = i; break; }
  }
  return Math.min(5, Math.max(0, idx));
}

export const SHOTS: Shot[] = [];
for (let i = 0; i < uniq.length - 1; i++) {
  const start = uniq[i];
  const end = uniq[i + 1];
  if (end <= start) continue;
  const spec = CAMS[Math.min(i, CAMS.length - 1)];
  SHOTS.push({
    id: `shot_${i + 1}`,
    name: `Shot ${i + 1}`,
    setIndex: setIndexForFrame(start),
    start,
    end,
    from: spec.from,
    to: spec.to,
    lookFrom: spec.lookFrom,
    lookTo: spec.lookTo,
    fov: spec.fov,
    shake: spec.shake,
    expression: spec.expression,
  });
}

export function getShotIndex(frame: number): number {
  for (let i = 0; i < SHOTS.length; i++) {
    if (frame >= SHOTS[i].start && frame < SHOTS[i].end) return i;
  }
  return Math.max(0, SHOTS.length - 1);
}

export function getShot(frame: number): Shot {
  return SHOTS[getShotIndex(frame)];
}

export function getShotProgress(frame: number): number {
  const s = getShot(frame);
  const span = Math.max(1, s.end - s.start);
  return Math.min(1, Math.max(0, (frame - s.start) / (span - 1)));
}