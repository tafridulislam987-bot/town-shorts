import { TIMING_WORDS, TIMING_START_FRAMES } from "../timings.generated";
import { DURATION_FRAMES } from "../duration.generated";

import { getSetAnchors } from "./sets";
import {
  VANCE_POS,
  VANCE_HEAD_Y,
  JETT_BED_HEAD_POS,
  DOORKNOB_POS,
  CARPET_BOOT_PRINTS_POS,
  HALLWAY_WET_PRINTS_POS,
  THRESHOLD_STOMP_POS,
  PORCH_CENTER,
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

// Camera specs for each shot interval (from -> to push, lookFrom -> lookTo).
// Keep positions inside open space with clear line of sight to the subject.
type CamSpec = {
  from: Vec3;
  to: Vec3;
  lookFrom: Vec3;
  lookTo: Vec3;
  fov: number;
  shake: number;
  expression: Expression;
};

const CAMS: CamSpec[] = [
  // Set 1 Intro
  { from: [0.0, 4.2, 13.0], to: [0.0, 3.9, 11.5], lookFrom: [0.0, 2.6, -7.5], lookTo: [0.0, 2.6, -7.5], fov: 36, shake: 0, expression: "neutral" },
  { from: [2.6, 1.4, -3.0], to: [0.8, 1.1, -5.5], lookFrom: [0.0, 0.4, -7.0], lookTo: [0.0, 0.3, -7.2], fov: 34, shake: 0, expression: "neutral" },
  { from: [-1.8, 2.0, -6.0], to: [-0.6, 1.7, -8.0], lookFrom: [0.0, 1.4, -9.5], lookTo: [0.0, 1.4, -9.5], fov: 32, shake: 0, expression: "worried" },
  { from: [0.0, 3.6, 10.0], to: [0.0, 3.2, 8.5], lookFrom: [0.0, 2.2, -3.0], lookTo: [0.0, 2.2, -3.0], fov: 38, shake: 0, expression: "neutral" },
  { from: [3.0, 2.8, 6.0], to: [1.5, 2.4, 4.0], lookFrom: [0.0, 1.8, -2.0], lookTo: [0.0, 1.8, -2.0], fov: 36, shake: 0, expression: "neutral" },
  { from: [0.0, 3.0, 7.0], to: [0.0, 2.6, 5.5], lookFrom: [0.0, 1.6, -3.0], lookTo: [0.0, 1.6, -3.0], fov: 34, shake: 0, expression: "neutral" },
  // Set 2 Mr. Vance
  { from: [VANCE_POS[0], 2.2, VANCE_POS[2] + 6.0], to: [VANCE_POS[0], 1.8, VANCE_POS[2] + 5.0], lookFrom: [VANCE_POS[0], VANCE_POS[1] + VANCE_HEAD_Y, VANCE_POS[2]], lookTo: [VANCE_POS[0], VANCE_POS[1] + VANCE_HEAD_Y, VANCE_POS[2]], fov: 34, shake: 0, expression: "neutral" },
  { from: [0.0, 2.0, 6.0], to: [0.0, 1.6, 4.5], lookFrom: [0.0, 0.3, -4.0], lookTo: [0.0, 0.3, -4.0], fov: 36, shake: 0, expression: "neutral" },
  { from: [4.0, 3.0, -2.0], to: [2.5, 2.6, -3.5], lookFrom: [0.0, 2.0, -7.0], lookTo: [0.0, 2.0, -7.0], fov: 32, shake: 0, expression: "neutral" },
  { from: [0.0, 2.0, JETT_BED_HEAD_POS[2] + 4.8], to: [0.0, 1.6, JETT_BED_HEAD_POS[2] + 3.8], lookFrom: [JETT_BED_HEAD_POS[0], JETT_BED_HEAD_POS[1], JETT_BED_HEAD_POS[2]], lookTo: [JETT_BED_HEAD_POS[0], JETT_BED_HEAD_POS[1], JETT_BED_HEAD_POS[2]], fov: 30, shake: 0, expression: "smile" },
  // Set 3 Jett routine
  { from: [0.0, 2.0, 3.0], to: [0.0, 1.6, 2.0], lookFrom: [0.0, 1.2, -4.2], lookTo: [0.0, 1.2, -4.2], fov: 30, shake: 0, expression: "smile" },
  { from: [2.5, 2.0, -1.5], to: [1.5, 1.6, -1.5], lookFrom: [3.0, 1.2, -1.5], lookTo: [2.8, 1.0, -1.5], fov: 32, shake: 0, expression: "neutral" },
  { from: [0.0, 1.6, 2.0], to: [0.0, 1.4, 1.6], lookFrom: [0.0, 1.0, -4.0], lookTo: [0.0, 1.0, -4.0], fov: 28, shake: 0, expression: "smile" },
  { from: [DOORKNOB_POS[0], 1.4, DOORKNOB_POS[2] + 1.8], to: [DOORKNOB_POS[0], 1.2, DOORKNOB_POS[2] + 1.2], lookFrom: [DOORKNOB_POS[0], DOORKNOB_POS[1], DOORKNOB_POS[2]], lookTo: [DOORKNOB_POS[0], DOORKNOB_POS[1], DOORKNOB_POS[2]], fov: 26, shake: 0, expression: "worried" },
  // Set 4 Day Five
  { from: [CARPET_BOOT_PRINTS_POS[0], 1.6, CARPET_BOOT_PRINTS_POS[2] + 3.0], to: [CARPET_BOOT_PRINTS_POS[0], 1.2, CARPET_BOOT_PRINTS_POS[2] + 2.4], lookFrom: [CARPET_BOOT_PRINTS_POS[0], 0.0, CARPET_BOOT_PRINTS_POS[2]], lookTo: [CARPET_BOOT_PRINTS_POS[0], 0.0, CARPET_BOOT_PRINTS_POS[2]], fov: 28, shake: 0, expression: "worried" },
  { from: [0.0, 1.2, JETT_BED_HEAD_POS[2] + 2.8], to: [0.0, 1.0, JETT_BED_HEAD_POS[2] + 2.2], lookFrom: [JETT_BED_HEAD_POS[0], JETT_BED_HEAD_POS[1], JETT_BED_HEAD_POS[2]], lookTo: [JETT_BED_HEAD_POS[0], JETT_BED_HEAD_POS[1], JETT_BED_HEAD_POS[2]], fov: 26, shake: 0, expression: "shocked" },
  { from: [-0.5, 0.6, 3.0], to: [0.5, 0.4, 1.5], lookFrom: [0.0, 0.2, -2.5], lookTo: [0.0, 0.2, -3.0], fov: 24, shake: 0, expression: "worried" },
  { from: [HALLWAY_WET_PRINTS_POS[0], 1.6, HALLWAY_WET_PRINTS_POS[2] + 3.0], to: [HALLWAY_WET_PRINTS_POS[0], 1.2, HALLWAY_WET_PRINTS_POS[2] + 2.4], lookFrom: [HALLWAY_WET_PRINTS_POS[0], 0.0, HALLWAY_WET_PRINTS_POS[2]], lookTo: [HALLWAY_WET_PRINTS_POS[0], 0.0, HALLWAY_WET_PRINTS_POS[2]], fov: 28, shake: 0, expression: "shocked" },
  { from: [1.0, 1.2, 2.0], to: [0.5, 1.0, 1.5], lookFrom: [0.5, 0.3, -3.0], lookTo: [0.5, 0.3, -3.3], fov: 26, shake: 0, expression: "shocked" },
  { from: [3.0, 1.6, 1.0], to: [2.0, 1.4, 0.0], lookFrom: [4.0, 0.3, -1.5], lookTo: [3.5, 0.3, -1.5], fov: 28, shake: 0, expression: "shocked" },
  { from: [3.0, 1.4, 2.0], to: [2.0, 1.2, 1.0], lookFrom: [4.2, 0.3, -1.5], lookTo: [3.8, 0.3, -1.5], fov: 26, shake: 0, expression: "shocked" },
  // Set 5 Climax
  { from: [THRESHOLD_STOMP_POS[0], 2.0, THRESHOLD_STOMP_POS[2] + 4.5], to: [THRESHOLD_STOMP_POS[0], 1.6, THRESHOLD_STOMP_POS[2] + 3.8], lookFrom: [THRESHOLD_STOMP_POS[0], 0.0, THRESHOLD_STOMP_POS[2]], lookTo: [THRESHOLD_STOMP_POS[0], 0.0, THRESHOLD_STOMP_POS[2]], fov: 30, shake: 0.6, expression: "shocked" },
  { from: [THRESHOLD_STOMP_POS[0], 2.0, THRESHOLD_STOMP_POS[2] + 4.5], to: [THRESHOLD_STOMP_POS[0], 1.6, THRESHOLD_STOMP_POS[2] + 3.8], lookFrom: [THRESHOLD_STOMP_POS[0], 0.0, THRESHOLD_STOMP_POS[2]], lookTo: [THRESHOLD_STOMP_POS[0], 0.0, THRESHOLD_STOMP_POS[2]], fov: 26, shake: 0.6, expression: "shocked" },
  { from: [1.5, 1.6, 3.0], to: [1.0, 1.4, 2.2], lookFrom: [2.7, 0.3, -1.5], lookTo: [2.7, 0.3, -1.5], fov: 30, shake: 0.6, expression: "shocked" },
  { from: [3.5, 1.6, 1.0], to: [4.5, 1.4, -0.5], lookFrom: [4.0, 0.3, -1.5], lookTo: [5.0, 0.3, -2.0], fov: 28, shake: 0.15, expression: "worried" },
  { from: [4.0, 1.8, 0.0], to: [5.0, 1.6, -1.0], lookFrom: [4.5, 0.3, -2.0], lookTo: [5.5, 0.3, -3.0], fov: 30, shake: 0, expression: "worried" },
  // Set 6 Day Seven
  { from: [0.0, 2.0, PORCH_CENTER[2] + 6.5], to: [0.0, 2.0, PORCH_CENTER[2] + 5.2], lookFrom: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], lookTo: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], fov: 38, shake: 0, expression: "soft_smile" },
  { from: [0.0, 2.0, PORCH_CENTER[2] + 6.5], to: [0.0, 2.0, PORCH_CENTER[2] + 5.2], lookFrom: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], lookTo: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], fov: 30, shake: 0, expression: "soft_smile" },
  { from: [0.0, 2.0, PORCH_CENTER[2] + 6.5], to: [0.0, 2.0, PORCH_CENTER[2] + 5.2], lookFrom: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], lookTo: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], fov: 24, shake: 0, expression: "neutral" },
  { from: [0.0, 2.0, PORCH_CENTER[2] + 6.5], to: [0.0, 2.0, PORCH_CENTER[2] + 5.2], lookFrom: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], lookTo: [PORCH_CENTER[0], PORCH_CENTER[1], PORCH_CENTER[2]], fov: 34, shake: 0, expression: "soft_smile" },
];

// Build cut frames from word anchors + fallbacks.
const cutWords = [
  { k: "You", fb: 120 },
  { k: "hear", fb: 240 },
  { k: "Opening", fb: 360 },
  { k: "rule", fb: 480 },
  { k: "fade", fb: 560 },
  { k: "Vance", fb: 600 },
  { k: "morning", fb: 820 },
  { k: "window", fb: 980 },
  { k: "Jett", fb: 1200 },
  { k: "midnight", fb: 1380 },
  { k: "smiled", fb: 1560 },
  { k: "Five", fb: 1800 },
  { k: "knob", fb: 1920 },
  { k: "creaked", fb: 2040 },
  { k: "indentations", fb: 2160 },
  { k: "heart", fb: 2280 },
  { k: "heels", fb: 2400 },
  { k: "Squelch", fb: 2520 },
  { k: "bare", fb: 2640 },
  { k: "doorway", fb: 2760 },
  { k: "shifted", fb: 2880 },
  { k: "stomp", fb: 3000 },
  { k: "stopped", fb: 3120 },
  { k: "backed", fb: 3240 },
  { k: "Seven", fb: 3360 },
  { k: "unlock", fb: 3480 },
  { k: "concrete", fb: 3560 },
];

const cuts: number[] = [0];
for (const c of cutWords) {
  cuts.push(findWordFrame(c.k, c.fb));
}
cuts.push(DURATION_FRAMES);

// Unique + monotonic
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

// Build shots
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
