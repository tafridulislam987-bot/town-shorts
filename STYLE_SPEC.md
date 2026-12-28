# Roblox-Style 3D Shorts — Visual Style Spec

Locked after the approved 4-second Midnight Academy sample. Derived from the supplied Roblox reference images. All future Shorts reuse these values.

`src/styleConfig.ts` is the code source of truth: lighting, camera, captions, cast blocking and character proportions are read from it at render time. `blender/roblox_characters.py` is the source of truth for the mesh rig. Keep this file and both sources in sync when the library changes on purpose.

## 1. What the References Show

- **Character language:** chunky R6-style blocky bodies. Rectangular torso, arms and legs with tight bevels; one-piece block limbs with no elbows or knees; rounded cylinder heads. Faces are bold flat line art: large white eyes, thick black outlines, tiny pupils, simple brows and a small mouth.
- **Casting:** a mixed cast with clear silhouettes and colors: blue-jacket hero with red scarf, green apron mage with hair buns and glasses, red plaid scholar, gold-armored knight, purple wizard, and the classic yellow/blue/green noob. Every outfit has one strong color identity.
- **Set density:** a full fantasy diorama, not an empty stage. Warm windows, huge set-piece (autumn tree), practical lanterns and candles, oversized props in the foreground (cake, books, crystals, letter bubbles), plus layered depth from foreground to far wall.
- **Lighting:** warm amber key against cool blue/moon rim, strong practical glows with soft bloom, glossy floor reflections, dark corners. Faces stay readable.
- **Motion:** subtle constant idle motion, then a clear shared beat where the whole cast reacts and the central magic effect pulses. Camera has slow push-ins and 40-frame hard cuts.
- **Captions:** pure white, very bold rounded sans, thick black outline, centered in the lower-middle safe zone, one word at a time.

## 2. Character Proportions & Rig

Defined in `blender/roblox_characters.py` (units: 1 = one stud-style block step). The same numbers are mirrored in `STYLE.character.proportions` for reuse in Three.js and future scenes.

Exported models are committed in `public/models/` (`hero.glb`, `mage.glb`, `scholar.glb`, `knight.glb`, `wizard.glb`, `noob.glb`) next to `blender-scripts.sha256`. The render workflow reuses them and runs Blender only when that hash changes or a model is missing.

- Legs: 0.92 × 1.02 × 1.80, two blocks side by side at x = ±0.50, hip pivot at y = 1.80.
- Torso: 2.00 × 1.00 × 1.70, from y = 1.80 to 3.50.
- Arms: 0.86 × 0.92 × 1.65, at x = ±1.43, shoulder pivot at y = 3.42. They hang 0.03 below the torso bottom, like R6 blocks.
- Head: cylinder radius 0.69, height 1.20, centered at y = 4.10, with a 0.16 multi-segment bevel for rounded rims.
- Bevels: 0.07 on blocks, 2 segments, weighted normals. Not soft toy shapes. Edges stay crisp.
- Rig names: `<Name>_Head`, `<Name>_Torso`, `<Name>_Arm_L`, `<Name>_Arm_R`, `<Name>_Leg_L`, `<Name>_Leg_R`. Limb origins sit at the joint. Hair, hats, crowns, capes and scarves are parented to the right part.
- Front is Blender -Y, which becomes +Z after the +Y-up GLB export.
- Every block gets a full-canvas planar UV projection per dominant face (`apply_full_face_uv`), with V flipped. This is required: Blender's default cube UV atlas crops the painted canvas, and the glTF/WebGL path samples V from the top, so V must be inverted in Blender for clothing to read upright.

## 3. Faces & Clothing

- Face decal: open `CylinderGeometry` arc patch, radius 0.702 (head radius + 0.012), height 0.80, arc 1.12 rad centered on +Z, offsetY 0.02. 512 × 512 transparent canvas. Values live in `STYLE.character.faceDecal`. `transparent: true`, `depthWrite: false`, `FrontSide`, `toneMapped: false`. Bold ink `#17110F`, stroke widths 13–20 px, round caps.
- Each character has a different face: confident hero, round-glasses mage with blush, excited scholar, stern knight, gold half-moon-spectacled wizard, classic happy noob.
- Clothing is painted on 512 × 512 canvases in `src/scene/textures.ts`: cobalt jacket + white tee + gold buttons, cream blouse + green apron, red plaid, gold plate + royal blue tabard + sun crest, starry purple robe with gold trim, classic noob primaries.
- 3D accessories add silhouette: layered brown hair + red scarf (hero), hair buns + bow (mage), black fringe + chest pin (scholar), gold crown + ruby + blue cape + pauldrons (knight), tall star hat + long white beard (wizard).
- Materials (`STYLE.character.materials`): cloth roughness 0.66, metalness 0; knight armor roughness 0.36, metalness 0.5; gold accessories roughness 0.27, metalness 0.85.

## 4. Midnight Academy Set

- **Floor:** dark polished navy marble with an inlaid brass 8-point compass star (rotated 22.5° so no point aims at the viewer), concentric rings, rune ticks, and raised 3D metal rings at radius 1.5, 4.7 and 6.7.
- **Back wall:** navy stone masonry, three tall gothic arch windows with painted starry skies and moons, bronze mullions, fluted columns with gold bands and wall torches, crimson and teal banners, two bookcases with instanced colored books.
- **Dais:** 14.6-wide stone platform at y = 0.48 with two broad steps, gold nosing, crimson step runner and two stone/gold plinths (top at y = 1.03) for the wizard and knight.
- **Enchanted autumn tree:** round stone planter, branching trunk, 500 instanced maple leaves in 12 crimson-to-amber shades across nine canopy clusters, 64 warm fairy-light points, 12 drifting leaves, warm canopy glow. Leaves do not cast shadows.
- **Props:** two-tier turquoise/blush birthday cake with 14+9 frosting drips, 7 cherries and 5 lit candles on a brass pedestal table (left foreground); three oversized gold-banded books with a bookmark (right foreground); three brass cage lanterns; three floating letter bubbles A/B/C; five floating candles; two floating books; background crystal cluster; 274 dust and magic motes.
- **Hero spell orb:** 0.32-radius swirling cyan sphere at (1.18, 3.38, 1.72) with bright core, glass shell, soft halo, two counter-rotating rings, six orbiting shards and a cyan point light. It rises 0.72 with the hero's hand from frame 66 and flares at frame 96–102 on the word "alive".
- **Fog:** `#0A1024`, near 20, far 52. Windows and sky glows have fog disabled.

## 5. Cast Blocking

Locked in `STYLE.cast` with model file, face, position, rotationY, scale and idle phase. Blocking for the sample:

| Actor | Position (x, y, z) | Scale | Notes |
| --- | --- | --- | --- |
| Hero | 0, 0, 0.9 | 0.90 | centre, raises right arm toward orb |
| Mage | -1.52, 0, 0.05 | 0.86 | left of hero, claps after frame 86 |
| Scholar | 1.55, 0, 0.15 | 0.86 | right of hero, floating open book with turning page |
| Wizard | -2.62, 1.03, -4.8 | 0.88 | on a plinth, raises hand |
| Knight | 2.55, 1.03, -4.85 | 0.90 | on a plinth, victory arms |
| Noob | 1.0, 0.48, -4.15 | 0.95 | dais centre, peeks between hero and scholar, waves |

## 6. Lighting & Post

All values are locked in `STYLE.lighting` and `STYLE.cinematic` and read by `MainShort.tsx`, `Props.tsx` and `Room.tsx`.

- Tone mapping: ACES Filmic, exposure 1.1 (`STYLE.cinematic.exposure`).
- Warm key directional `#FFD9A6`, intensity 2.35, from (5.5, 10, 9), castShadow, 1024 shadow map, orthographic bounds left/right ±9, top 9, bottom -7, near 1, far 42, bias -0.0004, normalBias 0.035 (`STYLE.lighting.key`).
- Cool rim directional `#78A8FF`, intensity 2.5, from (-5, 7, -8) (`STYLE.lighting.rim`).
- Cool front-left fill directional `#7E9BE8`, intensity 0.75, from (-7, 5, 7) (`STYLE.lighting.fill`).
- Ambient `#5F72B4` at 0.42; hemisphere sky `#A6C4FF` / ground `#5A3B2B` at 0.72 (`STYLE.lighting.ambient`, `STYLE.lighting.hemisphere`).
- Overhead warm face fill: `#FFCC8A`, intensity 20, at (0, 7.5, 4.5), distance 14, decay 2 (`STYLE.lighting.overhead`).
- Practical point lights (`STYLE.lighting.practicals`, six total to control software-render cost):
  - Shared lantern glow: `#FFAD5A`, intensity 12, at (0.2, 7.4, -1.35), distance 14, decay 2.
  - Cake: `#FFC57A`, intensity 3.5, at (0.1, 3.25, 0.25), distance 5.5, decay 2.
  - Orb: `#58D8FF`, intensity 1.1 plus 4.8 at flash, distance 9, decay 2.
  - Crystals: `#4FC6FF`, intensity 18 plus 8 at flash, at (0.2, 2.35, 0.8), distance 9, decay 2.
  - Tree canopy: `#FF9A45`, intensity 18, at (0, 7.3, -5.3), distance 12, decay 2.
  - Wall torches use emissive flames only.
- Fog: `#0A1024`, near 20, far 52 (`STYLE.cinematic.fogColor`, `fogNear`, `fogFar`).
- Post (`STYLE.cinematic`): mipmap Bloom at 0.5 resolution scale, threshold 0.72, smoothing 0.28, intensity 0.5, radius 0.7; Vignette offset 0.28, darkness 0.68. No grain, no depth-of-field blur.

## 7. Camera

All values are locked in `STYLE.camera`. Shot length is 40 frames (`shotFrames: 40`). Movement is a linear slow push from `from` toward `look` by `push` fraction; fov is fixed per shot. For the 4-second sample:

1. **wide-establishing** (frames 0–39): fov 38, from (0.3, 3.65, 15.7), look (0, 3.35, -1.0), push 0.055.
2. **medium-three-quarter** (frames 40–79): fov 37, from (3.55, 3.4, 10.6), look (-0.05, 3.25, 0.5), push 0.11.
3. **low-hero** (frames 80–119): fov 36.5, from (-2.05, 2.72, 10.35), look (0.22, 3.1, 0.75), push 0.105.

For longer Shorts, keep the same shot grammar: 40-frame (1.33 s) hard cuts and one slow push-in per shot, with faces unobstructed and inside the vertical safe zone.

## 8. Captions

All values are locked in `STYLE.captions` and rendered by `Captions` in `MainShort.tsx`.

- Words for the 4-second sample: **Every / midnight / the / academy / comes / alive** at start frames 0, 20, 40, 60, 80, 100. Longer Shorts change `words` and `wordStartFrames` only; the look stays identical.
- Type: Poppins 900 (fallback `'Arial Black', sans-serif`), 104 px, line-height 1, letter-spacing -0.015em, color `#FFFFFF`, stroke `#000000` at 18 px with `paint-order: stroke fill`.
- Shadow: `0 7px 0 rgba(0,0,0,0.55), 0 12px 26px rgba(0,0,0,0.5)`.
- Position: top 63.5%, centered, max width 88%, single line, never wrapped.
- Pop: spring with damping 14, stiffness 210, mass 0.55; scale = 0.86 + 0.16 × spring, capped at 1.045; opacity fades from 0 to 1 over the first 2 frames of each word. Each word stays until the next word starts.

## 9. Locked Reusable Library

Do not change these without a deliberate style change. Future Shorts copy the look, not the 4-second sample timing.

| File | Role | Locked content |
| --- | --- | --- |
| `src/styleConfig.ts` | Code source of truth for the look | `FPS`, `DURATION_FRAMES`, `colors`, `cinematic`, `lighting`, `character` proportions / face decal / materials, `cast` blocking and model files, `camera`, `captions` |
| `blender/roblox_characters.py` | Source for the six character rigs | Rig proportions, bevels, UV projection, face/outfit accessories, six `.glb` exports |
| `public/models/*.glb` | Committed, ready-to-use character meshes | `hero`, `mage`, `scholar`, `knight`, `wizard`, `noob`; reused by every render |
| `public/models/blender-scripts.sha256` | Blender build stamp | SHA-256 over `blender/*.py`; a matching stamp skips Blender |
| `src/MainShort.tsx` | Scene assembly | Reads lighting, camera, post and captions from `STYLE`; composition `MainShort` stays 1080 × 1920 at 30 fps |
| `src/scene/Cast.tsx` | Cast dressing and animation | Reads cast, face decal and material values from `STYLE` |
| `src/scene/Props.tsx`, `src/scene/Room.tsx` | Set and props | Read practical light values from `STYLE.lighting.practicals` |
| `scripts/render-plan.mjs` | Render planner | Splits `DURATION_FRAMES` into six equal, gap-free chunks |
| `.github/workflows/render.yml` | Build and render pipeline | Reuses committed models, renders six chunks in parallel, stitches with FFmpeg concat |

## 10. Fast Parallel Render Pipeline

1. **Plan** — `node scripts/render-plan.mjs` reads `DURATION_FRAMES` from `src/styleConfig.ts` and emits six equal frame ranges (for example 0–19, 20–39, 40–59, 60–79, 80–99, 100–119 for 120 frames; and 150–300 frames per chunk for 30–60 s Shorts at 30 fps). If the duration is not divisible by six, the first chunks get one extra frame.
2. **Models** — the workflow hashes `blender/*.py` and compares it with `public/models/blender-scripts.sha256`. If all six `.glb` files exist and the hash matches, it skips Blender completely. If a script changed or a model is missing, it installs Blender, rebuilds, and writes a new stamp. The models are passed to render jobs as the `character-models` artifact.
3. **Render in parallel** — six matrix jobs each render one `--frames=start-end` slice of `MainShort` at full scale with `--gl=swangle --concurrency=2 --codec=h264`. Chunks are video-only H.264 so their timestamps join cleanly. Each job uploads `chunk-<index>`.
4. **Stitch** — one job downloads all chunks, joins them in numeric order with `ffmpeg -f concat -safe 0 -i concat.txt -c copy -movflags +faststart out/final.mp4` (stream copy, no re-encoding), checks that the stitched frame count equals `DURATION_FRAMES`, that frame rate equals `FPS` and that duration equals `DURATION_FRAMES / FPS` within 0.05 s, then uploads `rendered-short`.

This removes the single-runner render limit. The visual result stays the same because all chunks use the same composition, scale, codec settings and deterministic frame values.
