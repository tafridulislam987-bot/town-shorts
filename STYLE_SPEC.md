# In This Town Shorts — Visual Style Spec

Reference-derived style values. All future Shorts reuse these. Keep in sync with `src/styleConfig.ts`.

## 1. Character Proportions & Geometry
- Head: vertical cylinder with generously rounded top/bottom caps, smooth shading. Aspect width 1.0 : height 1.08.
- Torso: beveled rectangular prism (bevel ~0.04, smooth bevel normals). w 1.4, h 1.45, d 0.72.
- Arms & Legs: thick beveled rectangular blocks (not cylinders). Arms flush at shoulders (w 0.62, h 1.45, d 0.62). Legs flush beneath torso (w 0.64, h 1.45, d 0.68).
- Hair: one snug, smooth dark-brown cap (#2E241E or charcoal #3A414A) sitting flush on the rounded head dome (ellipsoid slightly larger than head radius), with layered rounded bangs slightly over the top forehead. No detached side chunks. Hair is parented to the head.
- Scarf/collar: 3D cloth wrapping neck with front hanging ends, striped crimson #B82924 / dark maroon #5C1414.

## 2. Face Decals
- CanvasTexture with fully transparent background (alpha 0), curved onto front (+Z) of cylindrical head.
- Geometry: open CylinderGeometry arc patch, radius = head radius + 0.015 (0.515), theta centered on +Z (thetaStart -0.4, thetaLength 0.8), height 0.40. Material: transparent true, depthWrite false, FrontSide, unlit (toneMapped false), 512x512 canvas at the head center so it is never occluded by the head.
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
- Sky: twilight warm-amber horizon (#C98550) blending up to deep navy zenith (#0C1832), with faint, deterministic stars (#FFF4E0 dots, small, low alpha) in the upper sky. Sky material has fog disabled and is unlit.
- Prop sign: small green sign placed right/back of the hero (x ~2.05, z ~-1.4) so it never crosses the hero's leg.
- Camera (fov 45, full-body hero lookAt ~2.4-2.6): 3 hard-cut shots, 40 frames each, each with a continuous slow push-in toward the look target: (1) wide establishing front, (2) closer 3/4 medium from the right, (3) slightly lower hero shot from the left. Shot values live in `STYLE.camera.shots`.

## 5. Captions
- 1 word at a time, natural casing.
- Font: extra-bold rounded geometric sans (Poppins ExtraBold, Fredoka, or Nunito Black).
- Pure white #FFFFFF fill with thick solid black outer stroke #000000, paint-order stroke fill, ~10-14 px at 1080p, soft drop shadow.
- Position: lower-center safe zone ~60-65% down from top.
