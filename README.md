# Midnight Academy — Roblox-Style 3D Shorts

A vertical 1080 × 1920, 30 fps 3D animation pipeline for Roblox-style Shorts. The sample composition is `MainShort`: a 4-second (120-frame) "Midnight Academy" scene with six blocky Roblox-style characters, a full enchanted library set, three camera shots, and pop-in captions.

## Pipeline

1. `blender/roblox_characters.py` runs in GitHub Actions and exports six rigged `.glb` characters to `public/models/`: hero, mage, scholar, knight, wizard and noob.
2. The Remotion composition renders with Three.js and React Three Fiber. Canvas-painted faces and clothing, the full hall set, props, lights, particles, camera moves and caption pops are all deterministic from the frame number.
3. `.github/workflows/render.yml` renders `MainShort` to `out/final.mp4` and uploads it as the `rendered-short` artifact. It can also be started by hand with a custom composition or scale.

## Commands

- `npm run dev` — open Remotion Studio (run once `public/models/*.glb` exist, or let the workflow build them).
- `npm run lint` — TypeScript + ESLint.
- `npm run build` — bundle the Remotion project.
- `python3 -m py_compile blender/roblox_characters.py` — check Blender script syntax.

## Project Map

- `src/MainShort.tsx` — composition, lights, camera rig, captions, post-processing.
- `src/styleConfig.ts` / `STYLE_SPEC.md` — shared look values and the reference-derived style guide.
- `src/scene/Cast.tsx` — character loading, face decals, clothing maps, held book and per-character animation.
- `src/scene/Room.tsx` — compass floor, dais, gothic windows, columns, banners, bookcases and enchanted tree.
- `src/scene/Props.tsx` — cake, books, lanterns, spell orb, letter bubbles, floating objects, crystals and particles.
- `src/scene/textures.ts` — all painted canvas textures.
- `blender/roblox_characters.py` — Blender source for all six characters.
