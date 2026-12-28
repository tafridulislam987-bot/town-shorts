// Builds up to 20 equal frame chunks for the parallel Remotion render.
// Reads DURATION_FRAMES from src/styleConfig.ts so every Short, from 4 s to 60 s,
// gets a complete, gap-free plan. Writes GitHub Actions outputs when run in CI.

import { appendFileSync, readFileSync } from "node:fs";

const MAX_CHUNK_COUNT = 20;
const BASE_CHUNK_COUNT = 6;
const TARGET_FRAMES_PER_CHUNK = 180; // ~6s at 30 fps; scale up for longer videos.
const source = readFileSync("src/styleConfig.ts", "utf8");
const match = source.match(/export const DURATION_FRAMES\s*=\s*(\d+)\s*;/);
const fpsMatch = source.match(/export const FPS\s*=\s*(\d+)\s*;/);

if (!match) {
  throw new Error("Could not find `export const DURATION_FRAMES = <number>;` in src/styleConfig.ts");
}
if (!fpsMatch) {
  throw new Error("Could not find `export const FPS = <number>;` in src/styleConfig.ts");
}

const totalFrames = Number(match[1]);
const fps = Number(fpsMatch[1]);
if (!Number.isInteger(totalFrames) || totalFrames < 1) {
  throw new Error(`DURATION_FRAMES must be a positive integer, got: ${match[1]}`);
}
if (!Number.isInteger(fps) || fps < 1) {
  throw new Error(`FPS must be a positive integer, got: ${fpsMatch[1]}`);
}

const scaledCount = Math.max(BASE_CHUNK_COUNT, Math.round(totalFrames / TARGET_FRAMES_PER_CHUNK));
const chunkCount = Math.min(MAX_CHUNK_COUNT, Math.min(scaledCount, totalFrames));
const baseSize = Math.floor(totalFrames / chunkCount);
const remainder = totalFrames % chunkCount;

const chunks = [];
let start = 0;
for (let index = 0; index < chunkCount; index++) {
  const size = baseSize + (index < remainder ? 1 : 0);
  const end = start + size - 1;
  chunks.push({
    index,
    start,
    end,
    size,
    frames: `${start}-${end}`,
  });
  start = end + 1;
}

if (start !== totalFrames) {
  throw new Error(`Chunk plan covers ${start} frames instead of ${totalFrames}`);
}

const outputs = [
  `chunks=${JSON.stringify(chunks)}`,
  `totalFrames=${totalFrames}`,
  `chunkCount=${chunks.length}`,
  `fps=${fps}`,
].join("\n");

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `${outputs}\n`);
}

console.log(`Render plan: ${totalFrames} frames at ${fps} fps in ${chunks.length} parallel chunks.`);
for (const chunk of chunks) {
  console.log(`  chunk_${chunk.index}: frames ${chunk.frames} (${chunk.size} frames)`);
}
