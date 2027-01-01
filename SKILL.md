# In This Town — World-Building & Cinematic Look System

Reuse these rules for every new Short set or prop. One shared config drives
mood and quality; never hard-code a new grade, shadow size or fog colour inside
a scene file.

## Quick Commands

```bash
# Render 1 low-res still per set/mood and stitch one contact sheet (16 panels)
npm run preview:sheet
# or with presets:
node scripts/preview-sheet.mjs --quality=standard --scale=0.4 --out=out/preview_sheet.png

# Gates (run before any push)
npx tsc --noEmit
npx eslint src
node scripts/check-cameras.mjs
npx remotion bundle
```

`preview_sheet.png` is written to `out/preview_sheet.png` (gitignored).
Individual stills are kept in `out/preview_stills/still_00.png` … `still_15.png`.

## Shared Controls (`src/scene/lookConfig.ts`)

### Mood presets — `MOOD_PRESETS`

| Mood | Used by | Grade feel | Bloom threshold / intensity | Grain | Vignette | CA | Mist density | Key:fill |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `night` | interior night, porch night | cool indigo shadows, warm practicals | 1.02 / 0.22 | 0.024 | 0.20 | 0.0008 | 0.11 | 6:1 |
| `night_deep` | town swoop, snow window, wet hall | deeper indigo, stronger bloom | 1.00 / 0.26 | 0.026 | 0.22 | 0.0009 | 0.15 | 6:1 |
| `golden` | morning hall / porch | warm amber highlights, teal-blue shadows | 1.10 / 0.18 | 0.020 | 0.18 | 0.0008 | 0.10 | 5:1 |
| `day` | morning yard | warm highlights, neutral midtones, cool lift | 1.12 / 0.16 | 0.018 | 0.16 | 0.0008 | 0.08 | 3:1 |

- `SCENE_MOOD: Record<SceneId, MoodId>` maps every scene to one preset. `MOODS`
  and `getMood(scene)` resolve the final mood (including the few per-scene
  overrides such as town cloud colour or doorknob bloom).
- Each `Mood` carries lift/gamma/gain, saturation, contrast, bloom, grain,
  vignette, chromatic aberration, cloud/ridge colours, haze/mist colour and
  density, god-ray colour/opacity, particle kind and `keyFillRatio`.
- Add a new scene: add its id to `SCENE_MOOD`, `SCENE_TERRAIN` and `SETS`/`SCENE_LIGHTING`.

### Quality presets — `QUALITY_PRESETS`

Select with Remotion input props: `--props='{"quality":"standard"}'` (default
`standard` if omitted). The workflow input is `quality` with values
`draft | standard | high`.

| Key | `draft` | `standard` | `high` |
| --- | --- | --- | --- |
| `shadowMapSize` | 1024 | 2048 | 4096 |
| `shadowRadius` | 2 | 4 | 6 |
| `ao` | half-res performance, 4 samples, 1.2 | half-res performance, 8 samples, 1.5 | full-res medium, 16 samples, 1.6 |
| `bloomResolutionScale` | 0.4 | 0.5 | 0.6 |
| `dof` | off | close-ups only | close-ups only |
| `instancingDensity` | 0.55 | 1.0 | 1.5 |
| `particleDensity` | 0.55 | 1.0 | 1.4 |
| `cloudLayers` | 2 | 3 | 3 |
| `rayMarchedClouds` | off | off | on (8-step fragment dome) |
| `terrainRings` | 2 | 3 | 3 |
| `grain` / `chromaticAberration` | on / off | on / on | on / on |

`resolveQuality()` also accepts `low` (= draft) and `ultra` (= high).
`getTerrainMode(scene, quality)` returns `clipmap` for `town_swoop`,
`skirt` for outdoor porches/yards/snow window, and `off` for interiors; draft
downgrades clipmap to skirt.

## The 13 Features (implementation map)

1. **Procedural modelling** — `src/scene/geometry.ts`
   - `generateFacade(lot)` builds plinth → 3 wall bays → recessed windows
     (inset `0.08–0.18`) with frames, sills and cross mullions → cornice/eaves
     → chimney cap, vents, downpipe and gutter, stepped door casing, porch.
   - `imperfect(piece, rng, opts)` adds position `±0.005–0.02`, tilt
     `±0.5–2.0°`, scale `±3–8%`, optional colour shift.
   - `bevelBoxGeometry(w, h, d, bevel=0.02)` chamfers hero edges (`0.01–0.03`).
   - Streets: raised kerbs, gutter dips, sidewalk slab seams, recessed manhole
     covers, bollards, utility poles and `buildCatenaryGeometry()` sagging wires
     in `town.tsx`.
   - Interiors: `src/scene/architecture.tsx` `RoomTrim` adds crown/ceiling
     molding, optional baseboards, recessed ceiling lights and a shelf with
     varied-height instanced clutter. Existing `Baseboard`, `DoorFrame`,
     `SwitchPlate`, `FramedArt` live in `actors.tsx`.
2. **PBR textures** — `src/scene/pbr.ts`
   - Cached 256² tileable canvas maps per `kind|seed|repeat`: albedo (multi-scale
     noise + hue breakup), roughness map, bump map and metalness map.
   - Kinds: `wood plaster brick stone roof metal fabric carpet bark asphalt
     siding snow paint tile foliage grass`.
   - `onBeforeCompile` adds a local-Y base-to-top grime gradient (darker and
     +0.14 rougher near `y = -0.5`), crevice darkening from the albedo map, and
     binary metalness (metal clamped `>= 0.85`, dielectric `~0.02`).
   - Typical roughness values: wood 0.55–0.75, plaster/concrete 0.78–0.95,
     painted surfaces 0.56–0.88, metal 0.30–0.52, asphalt 0.55–0.86.
   - Use `pbr()` for shared material instances, `pbrProps()` for JSX spread.
3. **Instancing** — `src/scene/world.tsx` `Instanced` + `geometry.ts` scatter
   - Every repeated asset uses one `InstancedMesh` batch per geometry/material:
     grass tufts, rocks, bricks, debris, fence pickets, leaves, leaf cards,
     poles, bollards, seams, manholes, branches, bare trees.
   - `vary={{ yaw, tilt, scale, tint, seed }}` adds deterministic random yaw,
     `±tilt°`, non-uniform scale and `±tint` colour shift. `contact` adds one
     extra instanced decal batch under all instances.
   - Scatter helpers: `jitteredGrid()` for grass/rocks with mask rules and
     pose functions; `poissonScatter()` for debris clustered along kerbs.
     `instancingDensity` scales cell size/count per quality.
4. **Space colonisation** — `src/scene/spaceColonize.ts`
   - `spaceColonise({ seed, height, shape: "sphere"|"cone"|"ellipsoid",
     killDistance, influenceRadius, stepLength, pipeExponent, baseRadius,
     maxNodes, roots })` grows toward attractors, then computes radius from
     subtree tip counts with pipe exponent `2.1–2.4` (defaults `2.25`).
   - `getTreeVariants(biome, count=4, seedBase, height)` caches 3–5 variants per
     biome (`temperate | pine | dead | snow | golden`).
   - `BranchTree` can attach instanced leaf cards only at terminal tips
     (`foliage`); the town scatters pre-generated variants via `Instanced`.
5. **Geometry clipmaps** — `town.tsx` + `lookConfig.ts`
   - `town_swoop`: camera-centred concentric ring clipmap snapped to 12.5-unit
     grid cells, dense 100×100 inner grid + `50→130` and `130→280` rings with
     2× coarser cells; all rings sample the same world-space `heightAt(x, z)`,
     vertices on shared seams are clamped to the inner edge so seams are
     watertight. Toggle with `getTerrainMode()` (`clipmap | skirt | off`).
   - `skirt` (porches, yard, snow window): hero ground plane + `HorizonRings`
     ridge skirts with fog fade. `off`: interiors.
6. **Photo scans** — `src/scene/scans.ts`
   - `usePhotoScan(url, opts, enabled)` / `usePhotoScanObject()` load a GLB via
     `GLTFLoader`; disabled unless enabled or `REMOTION_ENABLE_SCANS=true`.
     Missing/offline files return `null` and the procedural prop stays.
   - `normalizeScan()` fits the largest dimension to `size` (default 1.2),
     recentres bottom pivot to `y = 0`, decimates meshes over
     `triangleBudget` (default 60k), and enables cast/receive shadow and fog.
   - Active hero surface: `public/textures/door_scan.jpg` on the doorknob door.
     Optional mesh slot: `public/scans/door_panel.glb` in `Doorknob`.
7. **Soft shadows + AO** — `src/MainShort.tsx` + `src/scene/postfx.tsx`
   - One shadow-casting directional key per scene, repositioned per shot to aim
     at the shot centre with a tight orthographic frustum (`CU 2.4`, `DETAIL 3`,
     `MS 4.8`, `WS 8`, `AERIAL 34`). Map size/radius come from quality.
     Bias `-0.0006`, normalBias `0.045` from `STYLE.lighting.key.shadows`.
   - Cool hemisphere + fill + rim separate silhouettes; directional fill is
     gently scaled toward the mood `keyFillRatio`.
   - N8AO runs before tonemapping (`aoRadius 0.62`, `distanceFalloff 1.0`,
     colour `#060A14`). Contact decals: `ContactShadow` supports `height` and
     `maxHeight` fade; actors get one under their feet; `Instanced contact`
     batches decals under trees, poles, bollards and fences.
8. **Volumetric light haze** — `src/scene/atmosphere.tsx`
   - Scene fog from `SCENE_LIGHTING[scene].fog` (`[colour, near, far]`) starts
     behind the subject plane; `GroundMist` adds two low-alpha FBM planes near
     `y = 0` using the mood `mistColor` / `mistDensity`.
   - No brute-force per-pixel ray marching in the standard real-time path.
9. **God rays** — `world.tsx` `LightShaft`
   - Additive cone shader anchored apex→mouth, with axial feather, view-angle
     Fresnel fade, animated FBM breakup, and opacity capped at `0.18`
     (mood `rayOpacity` `0.12–0.16`; scene calls `0.03–0.06`). Already placed
     at windows, lamps, door spill and the golden morning window.
10. **Volumetric clouds** — `atmosphere.tsx` `CloudSky`
    - Fast default: 2–3 drifting sphere-shell layers textured with a cached
      tileable multi-octave FBM cloud canvas with warm sun-side rim / cool
      underside and horizon fade.
    - High optional: `RayMarchedClouds` 8-step fragment dome (one shader pass)
      rendered only when `quality.rayMarchedClouds` is true.
11. **Particles** — `world.tsx` `Drift`
    - One `InstancedMesh` emitter, seeded phases (`mulberry32`), shapes:
      `plane | sphere | streak | leaf | pollen | smoke`. Opacity is kept in
      `0.15–0.35` and motes `0.02–0.05`; snow/streak in `VanceWindowSnow`,
      autumn leaves/dust in `TownSwoop`, lamp motes in `PorchNight`, sun-beam
      dust in `PorchMorning`. `particleDensity` scales counts.
12. **Colour grading** — `src/scene/postfx.tsx` + `lookConfig.ts`
    - ACES Filmic tone map runs first; the mood `GradeEffect` (lift / gamma /
      gain / exposure / saturation / contrast) runs after ACES and before bloom.
      Mood presets implement day, golden hour and night looks from the spec.
13. **Cinematic finish** — `src/scene/postfx.tsx`
    - Exact child order: `N8AO → ToneMapping(ACES_FILMIC) → GradeLive → Bloom →
      DepthOfField (CU only) → Vignette → ChromaticAberration → Noise`.
    - Bloom uses `luminanceThreshold` mood values `1.00–1.12`, intensity
      `0.16–0.26`, radius `0.62–0.66`, `mipmapBlur`. DoF is close-up only.
      Vignette darkness `0.16–0.22`, offset `0.26`. Grain `0.018–0.026`.
      CA `0.0008–0.0009` (`<= 0.002`), disabled in draft.

## Render Pipeline Notes

- `MainShort.tsx` sets `shadows="soft"`, `toneMapping: THREE.NoToneMapping`,
  and `remotion.config.ts` allows 120 s delay-render for slow software GL.
- Do not install Blender or run full `remotion render` locally; the workflow
  renders chunks on GitHub Actions.
- `scripts/check-cameras.mjs` guards 69 shots, `PREVIEW_STILLS` (16 unique
  panels), no `Math.random(`, no default avatar reference, and must keep
  seeing `buildTown` and `buildTerrain` in `town.tsx`.
- `src/scene/sets.ts` keeps per-scene key/rim/fill/practical lighting; mood
  only controls grade, haze, mist, clouds, rays and particles.
- `STYLE.cinematic.gradeExposure` is the finishing exposure (`0.95`);
  `STYLE.lighting.key.shadows` supplies bias/normalBias.

## Adding a New Set (Checklist)

1. Add its `SceneId` in `shots.ts`.
2. Add `SCENE_MOOD`, `SCENE_TERRAIN` and `MOODS` entry in `lookConfig.ts`.
3. Add `SCENE_LIGHTING` in `sets.ts` with fog starting behind the subject.
4. Build with PBR only (no flat `meshStandardMaterial` colours on large surfaces).
5. Reuse `Instanced` + `vary` for any repeated prop; use `growTree` /
   `getTreeVariants` for organic shapes.
6. Attach `LightShaft` at openings/lamps, `ContactShadow` under every character
   and resting prop, and `GroundMist` outdoors.
7. Add one preview entry if the set needs a dedicated slot, then run
   `npm run preview:sheet` and inspect the contact sheet before any video render.
