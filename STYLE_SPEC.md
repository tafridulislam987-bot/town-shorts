# In This Town Shorts — Visual Style Spec

Reference-derived style values. All future Shorts reuse these. Keep in sync with `src/styleConfig.ts`.

## 1. Character Proportions & Geometry
- Head: vertical cylinder with generously rounded top/bottom caps, smooth shading. Aspect width 1.0 : height 1.08.
- Torso: beveled rectangular prism (bevel ~0.04, smooth bevel normals). w 1.4, h 1.45, d 0.72.
- Arms & Legs: thick beveled rectangular blocks (not cylinders). Arms flush at shoulders (w 0.62, h 1.45, d 0.62). Legs flush beneath torso (w 0.64, h 1.45, d 0.68).
- Hair: sculpted stylized hair mesh on top (layered bangs/strands/bun/spikes), dark brown #2E241E or charcoal #3A414A.
- Scarf/collar: 3D cloth wrapping neck with front hanging ends, striped crimson #B82924 / dark maroon #5C1414.

## 2. Face Decals
- CanvasTexture with fully transparent background (alpha 0), curved onto front of cylindrical head.
- Bold black cartoon-ink line art (#111111, thick rounded strokes): large circular white eyes (#FFFFFF + black outline + pinpoint pupils), expressive eyebrows, crisp mouth, subtle under-eye/cheek lines.
- Skin: solid satin tone on head mesh (#EAE6E1 or #E6BA96), roughness 0.55, no noise.

## 3. Painted Clothing & Material Quality
- No noisy/grainy shading.
- Crisp CanvasTexture clothing on torso/arms/legs: cobalt jacket #2B6BB0, lighter lapels #4A8AD4, white inner tee #EDEAE4, white stitched cuffs, dark pants #2C2E35, painted shoes.
- Material tiers: skin/cloth roughness 0.50-0.65, metalness 0.0; metal trim roughness 0.18-0.28, metalness 0.88, gold #D8A438; emissive props bright with bloom.

## 4. Environment & Cinematic Lighting
- Ground: textured cobble/stone/tile with specular variation + glowing ring/wet sheen.
- Buildings: facades with recessed glowing warm windows #FFC875, dark frames, arched doorways, sloped/shingled roofs, wood beams, railings, awnings; grounded at y=0.
- Foreground framing: 1-2 partial props/pillars/foliage near lower left/right edges.
- Lighting: warm key #FFE0B2 (1024 soft shadows), cool fill #6A90C8, crisp rim behind hero, ACESFilmic, distance fog, soft bloom.
- Sky: rich gradient (daytime blue-to-warm-horizon or twilight #142038 -> #A96844).

## 5. Captions
- 1 word at a time, natural casing.
- Font: extra-bold rounded geometric sans (Poppins ExtraBold, Fredoka, or Nunito Black).
- Pure white #FFFFFF fill with thick solid black outer stroke #000000, paint-order stroke fill, ~10-14 px at 1080p, soft drop shadow.
- Position: lower-center safe zone ~60-65% down from top.
