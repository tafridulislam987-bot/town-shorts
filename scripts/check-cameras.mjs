import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";

const outDir = "/tmp/check-cameras";
try { rmSync(outDir, { recursive: true, force: true }); } catch {}
mkdirSync(outDir, { recursive: true });

execSync(
  "npx tsc src/scene/shots.ts src/timings.generated.ts src/duration.generated.ts --module commonjs --target es2020 --moduleResolution node --esModuleInterop --skipLibCheck --strict --outDir " + outDir + " --noEmit false",
  { stdio: "inherit" }
);

const { SHOTS, PREVIEW_STILLS, getPreviewFrame, getShotAtFrame } = await import(outDir + "/scene/shots.js");
const { DURATION_FRAMES } = await import(outDir + "/duration.generated.js");

const toRad = (d) => (d * Math.PI) / 180;
const dist3 = (a, b) => Math.sqrt((a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2);
const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
const FPS = 30;

let bad = 0;
const fail = (msg) => { console.error("FAIL:", msg); bad++; };

console.log("idx | id | scene | start-end | dur(s) | dist | fov | charNdc(lo..hi) | flag");
const seen = new Map();

for (const s of SHOTS) {
  const mFrom = [...s.from, ...s.lookFrom].map((v) => v.toFixed(3)).join(",");
  const mTo = [...s.to, ...s.lookTo].map((v) => v.toFixed(3)).join(",");
  const key = `${s.scene}|${mFrom}|${mTo}`;
  const lookKey = `${s.scene}|${mid(s.from, s.to).map((v) => v.toFixed(2)).join(",")}|${mid(s.lookFrom, s.lookTo).map((v) => v.toFixed(2)).join(",")}`;
  let flag = "ok";
  const note = (f) => { flag = flag === "ok" ? f : flag + "+" + f; };

  if (seen.has(key)) { note("DUPLICATE"); fail(`${s.id} duplicates camera of ${seen.get(key)}`); }
  seen.set(key, s.id);
  if (seen.has("look:" + lookKey)) { note("DUP_LOOK"); fail(`${s.id} shares scene + camera midpoint + lookAt with ${seen.get("look:" + lookKey)}`); }
  seen.set("look:" + lookKey, s.id);

  const dStart = dist3(s.from, s.lookFrom);
  const dEnd = dist3(s.to, s.lookTo);
  const d = Math.min(dStart, dEnd);
  if (d < 1.5 && !s.allowClose) { note("TOO_CLOSE"); fail(`${s.id} camera distance ${d.toFixed(2)} < 1.5 (only the doorknob beat may be closer)`); }
  if (d < 1.2) { note("TOO_CLOSE_HARD"); fail(`${s.id} camera distance ${d.toFixed(2)} < 1.2`); }

  const posMove = dist3(s.from, s.to);
  const lookMove = dist3(s.lookFrom, s.lookTo);
  if (posMove + lookMove < 0.05) { note("STATIC"); fail(`${s.id} has no continuous camera motion`); }

  let ndcText = "-";
  if (typeof s.charHeadY === "number") {
    const evaluate = (pos, look) => {
      const dist = dist3(pos, look);
      const halfV = dist * Math.tan(toRad(s.fov / 2));
      return { centre: (s.charHeadY - look[1]) / halfV, top: (s.charHeadY + 0.28 - look[1]) / halfV };
    };
    const a = evaluate(s.from, s.lookFrom);
    const b = evaluate(s.to, s.lookTo);
    ndcText = `${Math.min(a.centre, b.centre).toFixed(2)}..${Math.max(a.centre, b.centre).toFixed(2)}`;
    for (const [label, v] of [["start", a], ["end", b]]) {
      if (v.centre < -0.35 || v.centre > 0.78) { note("HEAD_FRAMING"); fail(`${s.id} ${label}: head centre NDC ${v.centre.toFixed(2)} outside [-0.35, 0.78]`); }
      if (v.top > 0.98) { note("HEAD_CROPPED"); fail(`${s.id} ${label}: head top NDC ${v.top.toFixed(2)} > 0.98 (cropped)`); }
    }
  }

  const dur = s.endFrame - s.startFrame;
  console.log(`${String(s.index).padStart(2)} | ${s.id} | ${s.scene} | ${s.startFrame}-${s.endFrame} | ${(dur / FPS).toFixed(2)} | ${d.toFixed(2)} | ${s.fov} | ${ndcText} | ${flag}`);
}

// 1. Shot count and coverage.
if (SHOTS.length < 62 || SHOTS.length > 72) fail(`shot count ${SHOTS.length} not in [62,72]`);
if (SHOTS[0].startFrame !== 0) fail(`first shot starts at ${SHOTS[0].startFrame}, not 0`);
if (SHOTS[SHOTS.length - 1].endFrame !== DURATION_FRAMES) fail(`last shot ends at ${SHOTS[SHOTS.length - 1].endFrame}, expected ${DURATION_FRAMES}`);
for (let i = 1; i < SHOTS.length; i++) {
  if (SHOTS[i].startFrame !== SHOTS[i - 1].endFrame) fail(`gap/overlap between ${SHOTS[i - 1].id} and ${SHOTS[i].id}`);
}

// 2. Opening one-take aerial swoop: first shot must be the town swoop and long enough.
const opening = SHOTS[0];
if (opening.scene !== "town_swoop" || opening.beat !== "swoop") fail(`first shot is not the opening town swoop (${opening.scene}/${opening.beat})`);
const openingSec = (opening.endFrame - opening.startFrame) / FPS;
if (openingSec < 3.5) fail(`opening swoop is only ${openingSec.toFixed(2)}s`);
const heightDrop = opening.from[1] - opening.to[1];
if (heightDrop < 15) fail(`opening swoop does not plunge from the aerial town (height drop ${heightDrop.toFixed(1)})`);

// 3. Average cut length after the opening, and fastest/slowest cut sanity.
const cuts = SHOTS.slice(1).map((s) => (s.endFrame - s.startFrame) / FPS);
const avgCut = cuts.reduce((a, b) => a + b, 0) / cuts.length;
console.log(`\nshots=${SHOTS.length} opening=${openingSec.toFixed(2)}s avgCut(after opening)=${avgCut.toFixed(3)}s medianCut=${[...cuts].sort((a, b) => a - b)[Math.floor(cuts.length / 2)].toFixed(2)}s cutsPerMin=${(60 / avgCut).toFixed(1)}`);
if (avgCut > 2.2) fail(`average cut after opening ${avgCut.toFixed(3)}s > 2.2s`);
if (avgCut < 1.2) fail(`average cut after opening ${avgCut.toFixed(3)}s is too frantic (< 1.2s)`);

// 4. Every shot must have a unique narrative id and valid expression.
const ids = new Set();
const EXPR = new Set(["smile", "worried", "shocked", "neutral", "soft_smile", "angry", "scared", "sad", "dread", "eyes-closed"]);
for (const s of SHOTS) {
  if (ids.has(s.id)) fail(`duplicate shot id ${s.id}`);
  ids.add(s.id);
  if (!EXPR.has(s.expression)) fail(`${s.id} has invalid expression ${s.expression}`);
}

// 5. Preview stills: 16 unique panels, each resolved through getShotAtFrame().
if (!Array.isArray(PREVIEW_STILLS) || PREVIEW_STILLS.length !== 16) fail(`PREVIEW_STILLS length ${PREVIEW_STILLS?.length} is not 16`);
const previewKeys = new Set();
for (const entry of PREVIEW_STILLS ?? []) {
  const { shot, frame } = getPreviewFrame(entry);
  const actual = getShotAtFrame(frame);
  if (actual.id !== shot.id || actual.scene !== shot.scene) fail(`preview ${entry.shotId}: getShotAtFrame(${frame}) returned ${actual.id}/${actual.scene}`);
  const key = `${entry.shotId}@${entry.at}`;
  if (previewKeys.has(key)) fail(`duplicate preview entry ${key}`);
  previewKeys.add(key);
}

// 6. Source guards: no default noob avatar, rigging fixes present.
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const p = join(dir, name);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const srcFiles = walk("src").filter((p) => /\.(ts|tsx)$/.test(p));
for (const file of srcFiles) {
  const text = readFileSync(file, "utf8").toLowerCase();
  if (text.includes("noob")) fail(`default avatar reference "noob" found in ${file}`);
  if (/math\.random\s*\(/.test(text)) fail(`unseeded Math.random() found in ${file}`);
}
const castSrc = readFileSync("src/scene/Cast.tsx", "utf8");
if (!castSrc.includes("torsoObj.add(arm)")) fail("Cast.tsx: arm re-parenting onto the torso shoulder pivot is missing");
if (!castSrc.includes("Wizard_Broom")) fail("Cast.tsx: Vance broom is not parented to his right hand");
const storySrc = readFileSync("src/scene/setsStory.tsx", "utf8");
if (!storySrc.includes("def={VANCE_DEF}")) fail("setsStory.tsx: Mr. Vance actor is not staged with VANCE_DEF");
if (!storySrc.includes("heel toward the door")) fail("setsStory.tsx: final porch boot print must face away from the door toward the street");
if (!storySrc.includes("def={JETT_DEF} position={[-0.77, 0.02, -1.6]}")) fail("setsStory.tsx: Jett must be tucked upright behind the blanket in bed");
const townSrc = readFileSync("src/scene/town.tsx", "utf8");
if (!townSrc.includes("buildTown") || !townSrc.includes("buildTerrain")) fail("town.tsx: WFC-lite town layout or terrain is missing");

console.log(`\n${SHOTS.length} shots, ${bad} flagged.`);
if (bad > 0) process.exitCode = 1;
