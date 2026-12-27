# Roblox-Style 3D Shorts — Visual Style Spec

Derived from the supplied Roblox reference images. All future shorts reuse these values. Keep in sync with `src/styleConfig.ts`.

## 1. What the References Show

- **Character language:** chunky R6-style blocky bodies. Rectangular torso, arms and legs with tight bevels; one-piece block limbs with no elbows or knees; rounded cylinder heads. Faces are bold flat line art: large white eyes, thick black outlines, tiny pupils, simple brows and a small mouth.
- **Casting:** a mixed cast with clear silhouettes and colors: blue-jacket hero with red scarf, green apron mage with hair buns and glasses, red plaid scholar, gold-armored knight, purple wizard, and the classic yellow/blue/green noob. Every outfit has one strong color identity.
- **Set density:** a full fantasy diorama, not an empty stage. Warm windows, huge set-piece (autumn tree), practical lanterns and candles, oversized props in the foreground (cake, books, crystals, letter bubbles), plus layered depth from foreground to far wall.
- **Lighting:** warm amber key against cool blue/moon rim, strong practical glows with soft bloom, glossy floor reflections, dark corners. Faces stay readable.
- **Motion:** subtle constant idle motion, then a clear shared beat where the whole cast reacts and the central magic effect pulses. Camera has slow push-ins and 40-frame hard cuts.
- **Captions:** pure white, very bold rounded sans, thick black outline, centered in the lower-middle safe zone, one word at a time.

## 2. Character Proportions & Rig

Defined in `blender/roblox_characters.py` (units: 1 = one stud-style block step).

- Legs: 0.92 × 1.02 × 1.80, two blocks side by side at x = ±0.50, hip pivot at y = 1.80.
- Torso: 2.00 × 1.00 × 1.70, from y = 1.80 to 3.50.
- Arms: 0.86 × 0.92 × 1.65, at x = ±1.43, shoulder pivot at y = 3.42. They hang 0.03 below the torso bottom, like R6 blocks.
- Head: cylinder radius 0.69, height 1.20, centered at y = 4.10, with a 0.16 multi-segment bevel for rounded rims.
- Bevels: 0.07 on blocks, 2 segments, weighted normals. Not soft toy shapes. Edges stay crisp.
- Rig names: `<Name>_Head`, `<Name>_Torso`, `<Name>_Arm_L`, `<Name>_Arm_R`, `<Name>_Leg_L`, `<Name>_Leg_R`. Limb origins sit at the joint. Hair, hats, crowns, capes and scarves are parented to the right part.
- Front is Blender -Y, which becomes +Z after the +Y-up GLB export.

## 3. Faces & Clothing

- Face decal: open `CylinderGeometry` arc patch, radius 0.702 (head radius + 0.012), height 0.80, arc 1.12 rad centered on +Z. 512 × 512 transparent canvas. `transparent: true`, `depthWrite: false`, `FrontSide`, `toneMapped: false`. Bold ink `#17110F`, stroke widths 13–20 px, round caps.
- Each character has a different face: confident hero, round-glasses mage with blush, excited scholar, stern knight, gold half-moon-spectacled wizard, classic happy noob.
- Clothing is painted on 512 × 512 canvases in `src/scene/textures.ts`: cobalt jacket + white tee + gold buttons, cream blouse + green apron, red plaid, gold plate + royal blue tabard + sun crest, starry purple robe with gold trim, classic noob primaries.
- 3D accessories add silhouette: layered brown hair + red scarf (hero), hair buns + bow (mage), black fringe + chest pin (scholar), gold crown + ruby + blue cape + pauldrons (knight), tall star hat + long white beard (wizard).
- Materials: cloth roughness 0.66, metalness 0; knight armor roughness 0.36, metalness 0.5; gold accessories roughness 0.27, metalness 0.85.

## 4. Midnight Academy Set

- **Floor:** dark polished navy marble with an inlaid brass 8-point compass star, concentric rings, rune ticks, and raised 3D metal rings at radius 1.5, 4.7 and 6.7.
- **Back wall:** navy stone masonry, three tall gothic arch windows with painted starry skies and moons, bronze mullions, fluted columns with gold bands and wall torches, crimson and teal banners, two bookcases with instanced colored books.
- **Dais:** 14.6-wide stone platform at y = 0.48 with two broad steps, gold nosing and crimson step runner.
- **Enchanted autumn tree:** round stone planter, branching trunk, 560 instanced maple leaves in 12 crimson-to-amber shades across nine canopy clusters, 64 warm fairy-light points, 16 drifting leaves, warm canopy glow.
- **Props:** two-tier turquoise/blush birthday cake with 14+9 frosting drips, 7 cherries and 5 lit candles on a brass pedestal table (left foreground); three oversized gold-banded books with a bookmark (right foreground); three brass cage lanterns; three floating letter bubbles A/B/C; five floating candles; two floating books; background crystal cluster; 274 dust and magic motes.
- **Hero spell orb:** 0.36-radius swirling cyan sphere with bright core, glass shell, soft halo, two counter-rotating rings, six orbiting shards and a cyan point light. It rises with the hero's hand from frame 66 and flares at frame 96–102 on the word "alive".
- **Fog:** `#0A1024`, near 20, far 52. Windows and sky glows have fog disabled.

## 5. Cast Blocking

| Actor | Position (x, y, z) | Scale | Notes |
| --- | --- | --- | --- |
| Hero | 0, 0, 0.9 | 0.90 | centre, raises right arm toward orb |
| Mage | -1.52, 0, 0.05 | 0.86 | left of hero, claps after frame 86 |
| Scholar | 1.55, 0, 0.15 | 0.86 | right of hero, floating open book with turning page |
| Wizard | -2.62, 0.48, -4.8 | 0.88 | on the dais, raises hand |
| Knight | 2.55, 0.48, -4.85 | 0.90 | on the dais, victory arms |
| Noob | 2.35, 0, 1.45 | 0.74 | foreground right, waves |

## 6. Lighting & Post

- Tone mapping: ACES Filmic, exposure 1.12.
- Warm key directional `#FFD9A6`, intensity 2.35, from (5.5, 10, 9), 1024 shadow map.
- Cool rim directional `#78A8FF`, intensity 2.4, from (-5, 7, -8).
- Window moonlight directional `#8E86FF`, intensity 1.0, from (0, 10, -12).
- Cool front-left fill directional `#7E9BE8`, intensity 0.7.
- Ambient `#5F72B4` at 0.42; hemisphere sky `#A6C4FF` / ground `#5A3B2B` at 0.72.
- Point lights: overhead warm fill 28; lanterns 8 each; cake 6; orb 5 (+17 at flash); crystals 26 (+14); tree canopy 48; wall torches 60 each.
- Post: mipmap Bloom threshold 0.7, intensity 0.58, radius 0.72; Vignette offset 0.28, darkness 0.68. No grain, no depth-of-field blur.

## 7. Camera

Three shots, 40 frames each, linear slow push toward `look`:

1. **wide-establishing** (frames 0–39): fov 38, from (0.35, 3.6, 14.9) to look (0, 3.3, -1.0), push 5.5%.
2. **medium-three-quarter** (frames 40–79): fov 37, from (3.25, 3.35, 9.7) to look (-0.1, 3.2, 0.55), push 11%.
3. **low-hero** (frames 80–119): fov 36, from (-1.95, 2.72, 10.05) to look (0.12, 3.08, 0.75), push 10.5%.

## 8. Captions

- Script for the 4-second sample: **Every / midnight / the / academy / comes / alive** at frames 0, 20, 40, 60, 80, 100.
- Poppins 900 (fallback Arial Black), 104 px, white `#FFFFFF`, 18 px black stroke, paint-order stroke fill, black drop shadow. Letter spacing -0.015em.
- Position: top 63.5%, centered, max width 88%, single line.
- 5-frame spring pop from 86% to 100% scale, 2-frame fade-in.
