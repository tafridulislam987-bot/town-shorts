import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

const outDir = "/tmp/check-cameras";
try { rmSync(outDir, { recursive: true, force: true }); } catch {}
mkdirSync(outDir, { recursive: true });

execSync(
  "npx tsc src/scene/shots.ts src/scene/layout.ts src/scene/sets.ts src/timings.generated.ts src/duration.generated.ts src/styleConfig.ts --module commonjs --target es2020 --moduleResolution node --esModuleInterop --skipLibCheck --strict --outDir " + outDir + " --noEmit false",
  { stdio: "inherit" }
);

const { SHOTS } = await import(outDir + "/scene/shots.js");

const toRad = (d) => (d * Math.PI) / 180;
let bad = 0;
console.log("shot | start-end | pos(mid) | lookAt(mid) | dist | fov | flag");
for (const s of SHOTS) {
  const mid = (a, b) => a.map((v, i) => (v + b[i]) / 2);
  const pos = mid(s.from, s.to);
  const look = mid(s.lookFrom, s.lookTo);
  const dx = pos[0] - look[0];
  const dy = pos[1] - look[1];
  const dz = pos[2] - look[2];
  const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
  let cropped = "ok";
  if (s.fov >= 32) {
    const subjectH = 1.8;
    const minDist = (subjectH / 2) / Math.tan(toRad(s.fov) / 2) * 1.35;
    if (dist < minDist) cropped = "CROPPED";
  }
  if (cropped === "CROPPED") bad++;
  console.log(`${s.id} | ${s.startFrame}-${s.endFrame} | [${pos.map((v) => v.toFixed(2)).join(",")}] | [${look.map((v) => v.toFixed(2)).join(",")}] | ${dist.toFixed(2)} | ${s.fov} | ${cropped}`);
}
console.log(`\n${SHOTS.length} shots, ${bad} flagged.`);
if (bad > 0) process.exitCode = 1;