#!/usr/bin/env node
// One command to render 1 low-res still per set/mood and stitch one contact
// sheet: `npm run preview:sheet` or `node scripts/preview-sheet.mjs`.
// Options: --quality=draft|standard|high  --scale=0.4  --out=out/preview_sheet.png
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);
const quality = args.quality ?? process.env.QUALITY ?? "standard";
const scale = args.scale ?? "0.4";
const outPath = args.out ?? "out/preview_sheet.png";
const stillDir = join(dirname(outPath), "preview_stills");
const shotsDir = "/tmp/preview-shots";
const composition = args.composition ?? process.env.COMPOSITION ?? "MainShort";

rmSync(shotsDir, { recursive: true, force: true });
mkdirSync(shotsDir, { recursive: true });
mkdirSync(stillDir, { recursive: true });

execFileSync(
  "npx",
  [
    "tsc",
    "src/scene/shots.ts",
    "src/timings.generated.ts",
    "src/duration.generated.ts",
    "--module", "commonjs",
    "--target", "es2020",
    "--moduleResolution", "node",
    "--esModuleInterop",
    "--skipLibCheck",
    "--strict",
    "--outDir", shotsDir,
    "--noEmit", "false",
  ],
  { stdio: "inherit" },
);

const shots = await import(join(shotsDir, "scene/shots.js"));
const frames = [];
const labels = [];
shots.PREVIEW_STILLS.forEach((entry, i) => {
  const { shot, frame } = shots.getPreviewFrame(entry);
  const actual = shots.getShotAtFrame(frame);
  if (!actual || actual.scene !== shot.scene || actual.id !== shot.id) {
    throw new Error(`preview frame/scene mismatch for ${entry.shotId} at frame ${frame}`);
  }
  frames.push(frame);
  labels.push(`${i + 1}. ${shot.scene} - ${shot.name}`);
});

console.log(`Rendering ${frames.length} stills at scale ${scale}, quality ${quality}`);
writeFileSync(join(stillDir, "..", "preview_labels.txt"), labels.join("\n"));

frames.forEach((frame, i) => {
  const file = join(stillDir, `still_${String(i).padStart(2, "0")}.png`);
  const props = JSON.stringify({ quality });
  console.log(`[${i + 1}/${frames.length}] frame ${frame} -> ${file}`);
  const res = spawnSync(
    "npx",
    [
      "remotion", "still", composition, file,
      `--frame=${frame}`,
      `--scale=${scale}`,
      "--gl=swangle",
      `--props=${props}`,
    ],
    { stdio: "inherit", env: { ...process.env, REMOTION_QUALITY: quality } },
  );
  if (res.status !== 0) {
    console.error(`Still render failed at frame ${frame}`);
    process.exit(res.status ?? 1);
  }
});

// Stitch with Pillow (labels + order), fall back to ffmpeg tile if needed.
const py = `
import glob, os, sys
from PIL import Image, ImageDraw, ImageFont
still_dir, out_path, labels_path = sys.argv[1], sys.argv[2], sys.argv[3]
files = sorted(glob.glob(os.path.join(still_dir, 'still_*.png')))
if not files:
    raise SystemExit('no stills rendered')
imgs = [Image.open(f).convert('RGB') for f in files]
w, h = imgs[0].size
cols, rows = 4, 4
sheet = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
font = None
for candidate in ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']:
    if os.path.exists(candidate):
        try:
            font = ImageFont.truetype(candidate, max(14, w // 42))
            break
        except Exception:
            pass
if font is None:
    font = ImageFont.load_default()
labels = [ln.rstrip('\\n') for ln in open(labels_path, encoding='utf-8') if ln.strip()] if os.path.exists(labels_path) else []
for i, im in enumerate(imgs):
    x = (i % cols) * w
    y = (i // cols) * h
    sheet.paste(im, (x, y))
    draw = ImageDraw.Draw(sheet)
    label = labels[i] if i < len(labels) else 'Set %d' % (i + 1)
    draw.text((x + 20, y + 16), label, font=font, fill=(0, 0, 0))
    draw.text((x + 18, y + 14), label, font=font, fill=(255, 255, 255))
sheet.save(out_path)
print('wrote', out_path)
`;
const stitch = spawnSync("python3", ["-c", py, stillDir, outPath, join(stillDir, "..", "preview_labels.txt")], { stdio: "inherit" });
if (stitch.status !== 0) {
  console.warn("Pillow stitch failed; trying ffmpeg tile fallback (no labels).");
  const fallback = spawnSync(
    "ffmpeg",
    ["-y", "-pattern_type", "glob", "-i", join(stillDir, "still_*.png"), "-filter_complex", "tile=4x4", outPath],
    { stdio: "inherit" },
  );
  if (fallback.status !== 0) {
    console.error("Could not stitch preview sheet. Install Pillow: python3 -m pip install pillow");
    process.exit(1);
  }
}
if (!existsSync(outPath)) {
  console.error("Preview sheet was not created");
  process.exit(1);
}
console.log(`Preview sheet ready: ${outPath}`);
