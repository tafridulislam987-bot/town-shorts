// Converts out/timings.json (faster-whisper word timestamps) into a TS module
// consumed by src/MainShort.tsx captions. Run in CI after the voice job.
import { readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2];
const output = process.argv[3];
if (!input || !output) {
  console.error("Usage: node scripts/timings-to-ts.mjs <timings.json> <out.ts>");
  process.exit(1);
}

const styleSource = readFileSync("src/styleConfig.ts", "utf8");
const fpsMatch = styleSource.match(/export const FPS\s*=\s*(\d+)\s*;/);
const fps = fpsMatch ? Number(fpsMatch[1]) : 30;

const data = JSON.parse(readFileSync(input, "utf8"));
const wordEntries = data.words || [];
const words = wordEntries.map((w) => String(w.word).trim()).filter(Boolean);
const starts = wordEntries
  .filter((w) => String(w.word).trim() !== "")
  .map((w) => Math.round(Number(w.start) * fps));

const content = `// Auto-generated from out/timings.json by scripts/timings-to-ts.mjs. Do not edit by hand.\nexport const TIMING_WORDS: string[] = ${JSON.stringify(words)};\nexport const TIMING_START_FRAMES: number[] = ${JSON.stringify(starts)};\n`;

writeFileSync(output, content);
console.log(`Wrote ${output}: ${words.length} timed words at ${fps} fps.`);

// Also write the dynamic duration module used by src/Root.tsx.
const lastEnd = wordEntries.length ? Number(wordEntries[wordEntries.length - 1].end) : 0;
const durationFrames = Math.max(1, Math.ceil((lastEnd + 1.0) * fps));
const durationContent = `// Auto-generated from out/timings.json by scripts/timings-to-ts.mjs. Do not edit by hand.\nexport const DURATION_FRAMES = ${durationFrames};\n`;
writeFileSync("src/duration.generated.ts", durationContent);
console.log(`Wrote src/duration.generated.ts: ${durationFrames} frames (${(durationFrames / fps).toFixed(2)}s).`);
