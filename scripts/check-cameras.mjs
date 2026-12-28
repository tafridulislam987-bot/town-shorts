import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

const outDir = "/tmp/check-cameras";
try { rmSync(outDir, { recursive: true, force: true }); } catch {}
mkdirSync(outDir, { recursive: true });

execSync(
  "npx tsc src/scene/shots.ts src/scene/layout.ts src/scene/sets.ts src/timings.generated.ts src/duration.generated.ts src/styleConfig.ts --module commonjs --target es2020 --moduleResolution node --esModuleInterop --skipLibCheck --strict --outDir " + outDir + " --noEmit false",
  { stdio: "inherit" }
);

const { SHOTS, PREVIEW_SHOT_IDS } = await import(outDir + "/scene/shots.js");

const toRad = (d) => (d * Math.PI) / 180;
const dist3 = (a, b) => Math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2);
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);

let bad = 0;
const fail = (msg) => { console.error("FAIL:", msg); bad++; };

console.log("shot | start-end | dur | pos(mid) | lookAt(mid) | dist | fov | flag");
for (const s of SHOTS) {
  const pos = mid(s.from, s.to);
  const look = mid(s.lookFrom, s.lookTo);
  const d = dist3(pos, look);
  const move = dist3(s.from, s.to);
  let flag = "ok";
  if (s.fov >= 32) {
    if (d <= 3.2) {
      // CU
      if (d < 2.4 || d > 3.2) flag = "CU_DIST";
      if (look[1] < 1.5 || look[1] > 1.6) flag = flag === "ok" ? "CU_LOOKY" : flag;
    } else if (d <= 5.6) {
      // MS
      if (d < 4.0 || d > 5.6) flag = "MS_DIST";
      if (look[1] < 1.05 || look[1] > 1.20) flag = flag === "ok" ? "MS_LOOKY" : flag;
    } else {
      // WS
      if (d < 7.0 || d > 17.0) flag = "WS_DIST";
    }
  }
  const dur = s.endFrame - s.startFrame;
  if (dur >= 105 && move < 1e-6 && dist3(s.lookFrom, s.lookTo) < 1e-6) {
    flag = flag === "ok" ? "STATIC_LONG" : flag;
    fail(`${s.id} is a zero-length move on a >=3.5s shot`);
  }
  if (flag !== "ok") { bad++; }
  console.log(`${s.id} | ${s.startFrame}-${s.endFrame} | ${dur} | [${pos.map((v) => v.toFixed(2)).join(",")}] | [${look.map((v) => v.toFixed(2)).join(",")}] | ${d.toFixed(2)} | ${s.fov} | ${flag}`);
}

// Shot count
if (SHOTS.length < 34 || SHOTS.length > 40) fail(`shot count ${SHOTS.length} not in [34,40]`);

// Durations
const durs = SHOTS.map((s) => s.endFrame - s.startFrame);
const sorted = [...durs].sort((a, b) => a - b);
const median = sorted.length % 2 === 0
  ? (sorted[sorted.length/2 - 1] + sorted[sorted.length/2]) / 2
  : sorted[Math.floor(sorted.length/2)];
const mean = durs.reduce((a, b) => a + b, 0) / durs.length;
console.log(`\nshots=${SHOTS.length} median=${median.toFixed(1)}f (${(median/30).toFixed(2)}s) mean=${mean.toFixed(1)}f (${(mean/30).toFixed(2)}s)`);
if (median < 66 || median > 84) fail(`median duration ${median}f not in [66,84]`);
if (mean < 96 || mean > 102) fail(`mean duration ${mean}f not in [96,102]`);

// Distribution
const quick = durs.filter((d) => d < 30).length;
const mid1 = durs.filter((d) => d >= 30 && d < 60).length;
const mid2 = durs.filter((d) => d >= 60 && d < 105).length;
const long = durs.filter((d) => d >= 105).length;
const n = durs.length;
const pct = (x) => (x / n * 100).toFixed(1);
console.log(`dist: <1s=${quick} (${pct(quick)}%) 1-2s=${mid1} (${pct(mid1)}%) 2-3.5s=${mid2} (${pct(mid2)}%) >=3.5s=${long} (${pct(long)}%)`);
if (quick / n < 0.08 || quick / n > 0.11) fail(`quick pct ${pct(quick)} not in [8,11]`);
if (mid1 / n < 0.20 || mid1 / n > 0.28) fail(`1-2s pct ${pct(mid1)} not in [20,28]`);
if (mid2 / n < 0.29 || mid2 / n > 0.35) fail(`2-3.5s pct ${pct(mid2)} not in [29,35]`);
if (long / n < 0.32 || long / n > 0.40) fail(`>=3.5s pct ${pct(long)} not in [32,40]`);

// Push/pull ratio
let push = 0, pull = 0;
for (const s of SHOTS) {
  const ds = dist3(s.from, s.lookFrom);
  const de = dist3(s.to, s.lookTo);
  if (de < ds - 0.05) push++;
  else if (de > ds + 0.05) pull++;
}
const ratio = pull > 0 ? push / pull : Infinity;
console.log(`push=${push} pull=${pull} ratio=${ratio.toFixed(2)}`);
if (ratio < 2.5 || ratio > 4.6) fail(`push/pull ratio ${ratio.toFixed(2)} not in [2.5,4.6]`);

// PREVIEW_SHOT_IDS
if (!Array.isArray(PREVIEW_SHOT_IDS) || PREVIEW_SHOT_IDS.length !== 12) fail(`PREVIEW_SHOT_IDS length ${PREVIEW_SHOT_IDS?.length} not 12`);

console.log(`\n${SHOTS.length} shots, ${bad} flagged.`);
if (bad > 0) process.exitCode = 1;