# Midnight Academy — Roblox-Style 3D Shorts

A vertical 1080 × 1920, 30 fps 3D animation pipeline for Roblox-style Shorts. The sample composition is `MainShort`: a 4-second (120-frame) "Midnight Academy" scene with six blocky Roblox-style characters, a full enchanted library set, three camera shots, and pop-in captions.

The look is locked and reusable. See [STYLE_SPEC.md](STYLE_SPEC.md) and [src/styleConfig.ts](src/styleConfig.ts) for the style library.

## Pipeline

1. Six rigged `.glb` characters (`hero`, `mage`, `scholar`, `knight`, `wizard`, `noob`) are committed in `public/models/` together with `blender-scripts.sha256`. The source script is `blender/roblox_characters.py`.
2. During a workflow run, the `models` job hashes `blender/*.py`. If the hash matches the committed stamp and all six models exist, it skips Blender completely and passes the committed models to the render jobs. Blender only runs when a script changes or a model is missing.
3. The `prepare` job splits `DURATION_FRAMES` (from `src/styleConfig.ts`) into six equal frame ranges with `scripts/render-plan.mjs`.
4. Six parallel matrix jobs render those frame ranges (`--frames=start-end`) of `MainShort` with Three.js and React Three Fiber. Canvas-painted faces and clothing, the full hall set, props, lights, particles, camera moves and caption pops are all deterministic from the frame number.
5. A final `stitch` job joins the six video-only H.264 chunks with FFmpeg concat using stream copy (`-c copy`, no re-encoding). It checks the frame count against `DURATION_FRAMES`, the frame rate against `FPS`, and the duration against `DURATION_FRAMES / FPS`, then uploads `out/final.mp4` as the `rendered-short` artifact. The workflow can also be started by hand with a custom composition or scale.

## Commands

- `npm run dev` — open Remotion Studio (uses the committed `public/models/*.glb` files).
- `npm run lint` — TypeScript + ESLint.
- `npm run build` — bundle the Remotion project.
- `node scripts/render-plan.mjs` — print the six frame chunks for the current `DURATION_FRAMES`.
- `python3 -m py_compile blender/roblox_characters.py` — check Blender script syntax.
- To rebuild models after editing a Blender script, push the change. The workflow rebuilds and uploads the new `character-models` artifact, which can be downloaded and committed together with its new `blender-scripts.sha256` stamp.

## Project Map

- `src/MainShort.tsx` — composition, lights, camera rig, captions, post-processing.
- `src/styleConfig.ts` / `STYLE_SPEC.md` — locked look values: lighting, camera, captions, character proportions, cast blocking and materials.
- `src/scene/Cast.tsx` — character loading, face decals, clothing maps, held book and per-character animation.
- `src/scene/Room.tsx` — compass floor, dais, gothic windows, columns, banners, bookcases and enchanted tree.
- `src/scene/Props.tsx` — cake, books, lanterns, spell orb, letter bubbles, floating objects, crystals and particles.
- `src/scene/textures.ts` — all painted canvas textures.
- `blender/roblox_characters.py` — Blender source for all six characters.
- `public/models/` — committed `.glb` characters and the Blender build stamp.
- `scripts/render-plan.mjs` — equal six-chunk frame planner.
- `.github/workflows/render.yml` — model cache check, parallel render matrix and FFmpeg concat stitch job.
