// Builds up to 20 equal frame chunks for the parallel Remotion render.
// Computes total frames dynamically from out/timings.json or out/voice.wav
// (last word end / wav duration + 1.0 s tail at FPS). Falls back to 3600
// frames when neither file is available. Writes GitHub Actions outputs when
// run in CI.

import { appendFileSync, existsSync, readFileSync } from "node:fs";

const MAX_CHUNK_COUNT = 20;
const BASE_CHUNK_COUNT = 6;
const TARGET_FRAMES_PER_CHUNK = 180; // ~6s at 30 fps; scale up for longer videos.
const TAIL_SECONDS = 1.0;
const FALLBACK_FRAMES = 3600;

const styleSource = readFileSync("src/styleConfig.ts", "utf8");
const fpsMatch = styleSource.match(/export const FPS\s*=\s*(\d+)\s*;/);
if (!fpsMatch) {
  throw new Error("Could not find `export const FPS = <number>;` in src/styleConfig.ts");
}
const fps = Number(fpsMatch[1]);
if (!Number.isInteger(fps) || fps < 1) {
  throw new Error(`FPS must be a positive integer, got: ${fpsMatch[1]}`);
}

function wavDurationSeconds(path) {
  const buf = readFileSync(path);
  // Parse RIFF/WAV duration from header.
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WAVE") {
    return null;
  }
  let offset = 12;
  let sampleRate = 0;
  let byteRate = 0;
  let dataSize = 0;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString("ascii", offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === "fmt ") {
      sampleRate = buf.readUInt32LE(offset + 12);
      byteRate = buf.readUInt32LE(offset + 16);
    } else if (chunkId === "data") {
      dataSize = chunkSize;
      break;
    }
    offset += 8 + chunkSize;
    if (chunkSize % 2 === 1) offset += 1;
  }
  if (byteRate > 0 && dataSize > 0) {
    return dataSize / byteRate;
  }
  if (sampleRate > 0) {
    // fallback: assume 16-bit mono
    return dataSize / (sampleRate * 2);
  }
  return null;
}

function computeTotalSeconds() {
  const timingCandidates = [
    "out/timings.json",
    "voice/timings.json",
    "out/timings.generated.json",
  ];
  for (const p of timingCandidates) {
    if (existsSync(p)) {
      try {
        const data = JSON.parse(readFileSync(p, "utf8"));
        const words = data.words || [];
        if (words.length) {
          const lastEnd = Number(words[words.length - 1].end);
          if (Number.isFinite(lastEnd)) return lastEnd + TAIL_SECONDS;
        }
      } catch {
        // ignore
      }
    }
  }

  const wavCandidates = ["out/voice.wav", "voice/voice.wav", "out/voice_raw.wav"];
  for (const p of wavCandidates) {
    if (existsSync(p)) {
      const dur = wavDurationSeconds(p);
      if (dur && Number.isFinite(dur)) return dur + TAIL_SECONDS;
    }
  }

  return FALLBACK_FRAMES / fps;
}

const totalSeconds = computeTotalSeconds();
const totalFrames = Math.max(1, Math.ceil(totalSeconds * fps));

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