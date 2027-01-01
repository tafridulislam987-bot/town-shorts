import React, { useMemo } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";
import { FPS } from "../styleConfig";
import type { SceneProps } from "./setsHouse";
import { Baseboard, DoorFrame, DressedCharacter, FramedArt, JETT_DEF, MOM_DEF, SwitchPlate, VANCE_DEF } from "./actors";
import { BootPrint, ContactShadow, Drift, Glow, Instanced, LightShaft, Pine, WindowPane, makeGrassClumpGeometry, type V3, type Xf } from "./world";
import { pbr, pbrProps } from "./pbr";
import { CloudSky, GroundMist, HorizonRings, MOODS } from "./atmosphere";
import { RoomTrim } from "./architecture";
import { usePhotoScanObject } from "./scans";
import { mulberry32 } from "./utils";
import {
  makeCarpetTexture,
  makeConcreteTexture,
  makePhotoTexture,
  makePlasterTexture,
  makeSkyTexture,
  makeSidingTexture,
  makeSplatGrassTexture,
  makeWallpaperTexture,
  makeWoodPlankTexture,
} from "./roomTextures";

const CEIL = 2.9;

// ===========================================================================
// vance_room — angry Mr. Vance sweeping; arm attached, broom in right hand
// ===========================================================================
export const VanceRoom: React.FC<SceneProps> = ({ frame, shot }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#5A3A24", "#33200F", "#7C5634"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#2E3A5A", "#3E4C72"), []);
  const t = frame / FPS;
  const sweep = Math.sin(t * 2 * Math.PI * 2.2);
  // Broom bristles sweep a wide side-to-side arc at 2.2 Hz across the glowing prints.
  const broomX = 0.5 + sweep * 0.5;
  const broomZ = -0.3 + Math.cos(t * 2 * Math.PI * 2.2) * 0.22;
  return (
    <group>
      <color attach="background" args={["#101A30"]} />
      <RoomTrim width={5.2} length={5.8} center={[0, 0.5]} height={CEIL} seed={23} shelf={{ wall: "left", at: 1.5, y: 1.5, width: 1.05 }} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.5]} receiveShadow>
        <planeGeometry args={[5.2, 5.8]} />
        <meshStandardMaterial map={floorTex} roughness={0.55} />
      </mesh>
      <mesh position={[0, CEIL + 0.02, 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.2, 5.8]} />
        <meshStandardMaterial color="#1C2438" roughness={0.9} />
      </mesh>
      <mesh position={[0, CEIL / 2, -2.4]} castShadow receiveShadow>
        <boxGeometry args={[5.2, CEIL, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-2.6, CEIL / 2, 0.5]} receiveShadow>
        <boxGeometry args={[0.14, CEIL, 5.8]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.6, CEIL / 2, 0.5]} receiveShadow>
        <boxGeometry args={[0.14, CEIL, 5.8]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {[-1.24, 1.24].map((z) => (
        <mesh key={z} position={[-2.52, 0.5, z]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[2.5, 0.95, 0.03]} />
          <meshStandardMaterial color="#34405E" roughness={0.8} />
        </mesh>
      ))}
      <Baseboard position={[-2.52, 0.07, -0.75]} length={3.2} rotationY={Math.PI / 2} />
      <Baseboard position={[-2.52, 0.07, 1.9]} length={1.9} rotationY={Math.PI / 2} />
      <Baseboard position={[0, 0.07, -2.32]} length={5.1} />
      {/* window on the back wall + warm winter light */}
      <WindowPane position={[-1.55, 1.72, -2.32]} width={0.85} height={1.15} />
      <Glow position={[-1.55, 1.72, -2.1]} size={[3.0, 3.0]} rgb="255,196,120" opacity={0.26} />
      <LightShaft from={[-1.55, 2.2, -2.2]} to={[-0.4, 0.02, -0.2]} radius={0.85} color="#FFD9A0" opacity={0.05} />
      <FramedArt position={[2.52, 1.74, -0.6]} rotationY={-Math.PI / 2} kind={0} />
      <FramedArt position={[2.52, 1.74, -1.9]} rotationY={-Math.PI / 2} kind={1} />
      <SwitchPlate position={[2.52, 1.28, 0.3]} rotationY={-Math.PI / 2} />
      {/* hanging warm pendant + wall sconce */}
      <mesh position={[0.1, 2.62, -0.5]}>
        <cylinderGeometry args={[0.012, 0.012, 0.5, 6]} />
        <meshStandardMaterial color="#1A1A20" />
      </mesh>
      <mesh position={[0.1, 2.3, -0.5]} castShadow>
        <coneGeometry args={[0.3, 0.26, 18, 1, true]} />
        <meshStandardMaterial color="#B8863E" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.1, 2.2, -0.5]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial color="#FFE2A8" toneMapped={false} />
      </mesh>
      <Glow position={[0.1, 2.18, -0.5]} size={[2.4, 2.4]} rgb="255,196,120" opacity={0.3} />
      <pointLight position={[0.1, 2.1, -0.2]} color="#FFC27A" intensity={3.5} distance={9} decay={2} />

      {/* MR. VANCE: angry, sweeping. His left arm is parented inside the torso
          shoulder socket and the broom is parented to his right hand (Cast.tsx). */}
      <DressedCharacter def={VANCE_DEF} position={[-0.35, 0, -0.9]} rotationY={0.12} frame={frame} expression={shot.expression} idle={0.7} />
      {/* broom contact shadow on the wood floor */}
      <ContactShadow position={[broomX, 0.008, broomZ]} size={[1.0, 0.75]} opacity={0.55} />

      {/* three stubborn glowing amber boot prints on the wood floor: they stay lit */}
      {[[0.26, 0.18, "L"], [0.62, 0.42, "R"], [0.34, 0.7, "L"]].map(([x, z, side], i) => (
        <BootPrint key={i} position={[x as number, 0.016, z as number]} rotationY={0.3 + i * 0.14} scale={1.0} side={side as "L" | "R"} color="#3A1E08" emissive="#FFB347" emissiveIntensity={1.4} glow />
      ))}
      <ContactShadow position={[-0.35, 0.006, -0.9]} size={[1.2, 1.2]} opacity={0.5} />

      {/* lighting: cool slate fill + soft warm practicals (kept low so the face reads) */}
      <hemisphereLight color="#6A82C8" groundColor="#3A2E2A" intensity={0.64} />
      <directionalLight position={[4, 8, 7]} color="#A8B8FF" intensity={0.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-far={24} />
      <directionalLight position={[-5, 5, 3]} color="#FFD9A6" intensity={0.42} />
      <pointLight position={[-0.9, 1.4, 1.5]} color="#FFC27A" intensity={1.8} distance={10} decay={2} />
    </group>
  );
};

// ===========================================================================
// vance_yard_broom — bright golden morning yard, splatted grass, fence, trees
// ===========================================================================
export const VanceYardBroom: React.FC<SceneProps> = ({ frame }) => {
  const grassTex = useMemo(() => {
    const tex = makeSplatGrassTexture("morning");
    tex.repeat.set(13, 13);
    return tex;
  }, []);
  const grassBump = useMemo(() => pbr("grass", "#ffffff", { roughness: 0.96, bump: 0.05, repeat: [22, 22], seed: 8 }), []);
  const yardMood = MOODS.vance_yard_broom;
  const skyTex = useMemo(() => makeSkyTexture("#7FB8F2", "#C8E4FF", "#EEF4DE"), []);
  const geoBox = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const geoPicket = useMemo(() => new THREE.BoxGeometry(0.13, 0.92, 0.045), []);
  const geoClump = useMemo(() => makeGrassClumpGeometry(10, 0.36, 0.22), []);
  const geoBush = useMemo(() => new THREE.SphereGeometry(1, 9, 7), []);
  const geoStraw = useMemo(() => new THREE.BoxGeometry(0.2, 0.018, 0.03), []);
  const matPicket = useMemo(() => pbr("paint", "#E6DCC8", { roughness: 0.85, bump: 0.04, repeat: [1, 1], seed: 12, side: THREE.DoubleSide }), []);
  const matPost = useMemo(() => pbr("wood", "#BFB08E", { roughness: 0.86, bump: 0.05, repeat: [1, 2], seed: 14 }), []);
  const matRail = useMemo(() => pbr("wood", "#CDBF9F", { roughness: 0.85, bump: 0.05, repeat: [3, 1], seed: 14 }), []);
  const matClump = useMemo(() => pbr("foliage", "#7CAE64", { roughness: 0.95, bump: 0.045, repeat: [1, 1], seed: 11, side: THREE.DoubleSide }), []);
  const matBush = useMemo(() => pbr("foliage", "#ffffff", { roughness: 0.95, bump: 0.06, repeat: [1, 1], seed: 15 }), []);
  const matTrunk = useMemo(() => pbr("bark", "#5A4232", { roughness: 0.9, bump: 0.07, repeat: [1, 2], seed: 5 }), []);
  const matCanopy = useMemo(() => pbr("foliage", "#ffffff", { roughness: 0.95, bump: 0.07, repeat: [1, 1], seed: 11 }), []);
  const matStraw = useMemo(() => pbr("wood", "#D8B25C", { roughness: 0.9, bump: 0.04, repeat: [1, 1], seed: 41 }), []);
  const matPine = useMemo(() => pbr("bark", "#8A5A34", { roughness: 0.78, bump: 0.04, repeat: [1, 2], seed: 5 }), []);

  const { pickets, clumps, bushes, trunks, canopies, posts, rails, straws } = useMemo(() => {
    const p: Xf[] = [];
    for (let x = -9; x <= 9; x += 0.42) p.push({ p: [x, 0.46, -5.6], r: [0, 0, Math.sin(x * 2.1) * 0.03], s: 1 });
    // side fences
    for (let z = -5.2; z <= 1.0; z += 0.42) {
      p.push({ p: [-9, 0.46, z], r: [0, Math.PI / 2, 0], s: 1 });
      p.push({ p: [9, 0.46, z], r: [0, Math.PI / 2, 0], s: 1 });
    }
    // Fence posts sunk into the ground (y from 0) + rails.
    const ps: Xf[] = [];
    for (const x of [-9, -6, -3, 0, 3, 6, 9]) ps.push({ p: [x, 0.58, -5.63], s: [0.16, 1.16, 0.16] });
    for (const z of [-5.2, -3.1, -1.0, 1.1]) {
      ps.push({ p: [-9.0, 0.58, z], s: [0.16, 1.16, 0.16] });
      ps.push({ p: [9.0, 0.58, z], s: [0.16, 1.16, 0.16] });
    }
    const rs: Xf[] = [
      { p: [0, 0.28, -5.64], s: [18.2, 0.09, 0.06] },
      { p: [0, 0.86, -5.64], s: [18.2, 0.09, 0.06] },
      { p: [-9.02, 0.28, -2.1], r: [0, Math.PI / 2, 0], s: [6.4, 0.09, 0.06] },
      { p: [-9.02, 0.86, -2.1], r: [0, Math.PI / 2, 0], s: [6.4, 0.09, 0.06] },
      { p: [9.02, 0.28, -2.1], r: [0, Math.PI / 2, 0], s: [6.4, 0.09, 0.06] },
      { p: [9.02, 0.86, -2.1], r: [0, Math.PI / 2, 0], s: [6.4, 0.09, 0.06] },
    ];
    // Crisp grass clumps + rounded bushes (no green cones).
    const t: Xf[] = [];
    const rng = mulberry32(1234);
    for (let i = 0; i < 130; i++) {
      const x = (rng() - 0.5) * 17;
      const z = -5.3 + rng() * 9.6;
      if (Math.abs(x) < 1.7 && z > -0.2 && z < 1.4) continue;
      const gPalette = ["#6C9C58", "#5E8E4C", "#78A862", "#548448", "#82B06A"];
      t.push({ p: [x, 0, z], r: [0, rng() * 3, 0], s: [0.8 + rng() * 0.8, 0.65 + rng() * 0.75, 0.8 + rng() * 0.8], c: gPalette[Math.floor(rng() * gPalette.length)] });
    }
    const b: Xf[] = [];
    const bs = [[-7.6, -4.9], [-5.8, -5.0], [-2.6, -5.1], [2.4, -5.1], [6.0, -5.0], [7.8, -4.9], [-8.3, -2.0], [8.3, -1.6], [-6.2, 0.6], [6.6, 1.2]];
    bs.forEach(([x, z], i) => {
      const r = 0.42 + (i % 3) * 0.1;
      b.push({ p: [x, r * 0.78, z], s: [r * 1.25, r, r * 1.15], c: i % 2 === 0 ? "#3E7034" : "#4A7C3A" });
      b.push({ p: [x + r * 0.55, r * 0.6, z + 0.15], s: [r * 0.8, r * 0.7, r * 0.8], c: "#35622E" });
    });
    // Rounded leafy trees: trunk + 4 canopy blobs each.
    const tr: Xf[] = [];
    const cn: Xf[] = [];
    const treeDefs: Array<[number, number, number, number]> = [[-4.4, -3.8, 4.4, 11], [4.6, -4.2, 4.8, 23], [-7.2, -4.9, 3.8, 29], [7.6, -4.6, 4.2, 31]];
    treeDefs.forEach(([x, z, h, seed]) => {
      tr.push({ p: [x, h * 0.3, z], s: [0.17, h * 0.62, 0.17] });
      const r2 = mulberry32(seed);
      for (let k = 0; k < 5; k++) {
        const cr = h * (0.2 + r2() * 0.1);
        cn.push({
          p: [x + (r2() - 0.5) * h * 0.4, h * 0.68 + (r2() - 0.35) * h * 0.22, z + (r2() - 0.5) * h * 0.4],
          s: [cr * (0.9 + r2() * 0.3), cr * (0.8 + r2() * 0.3), cr * (0.9 + r2() * 0.3)],
          c: ["#3E7A36", "#4C8A3E", "#356B30", "#5A9646", "#43803A"][k],
        });
      }
    });
    const s: Xf[] = [
      { p: [1.42, 0.026, 0.5], r: [0, 0.4, 0], s: 1 },
      { p: [1.36, 0.024, 0.28], r: [0, -0.3, 0], s: 1 },
      { p: [1.56, 0.024, 0.38], r: [0, 0.9, 0], s: 1 },
      { p: [1.1, 0.024, 0.68], r: [0, 0.2, 0], s: 1 },
      { p: [1.66, 0.024, 0.2], r: [0, -0.6, 0], s: 1 },
      { p: [0.9, 0.024, 0.34], r: [0, 0.7, 0], s: 1 },
    ];
    return { pickets: p, clumps: t, bushes: b, trunks: tr, canopies: cn, posts: ps, rails: rs, straws: s };
  }, []);

  return (
    <group>
      <color attach="background" args={["#CDE6FF"]} />
      <fog attach="fog" args={["#DCEAF2", 22, 58]} />
      <mesh>
        <sphereGeometry args={[70, 24, 14]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <Glow position={[10, 12, -22]} size={[16, 16]} rgb="255,236,190" opacity={0.45} />
      {/* layered clouds + pale blue ridge rings for deep parallax distance */}
      <CloudSky mood={yardMood} frame={frame} horizon={-3} />
      <GroundMist mood={yardMood} y={0.03} area={72} opacity={0.72} seed={41} />
      <HorizonRings mood={yardMood} y={-0.2} seed={13} radii={[[30, 42, 1.6, 4.5, yardMood.ridgeColor], [44, 56, 2.6, 7, yardMood.ridgeColor], [58, 70, 3.8, 9, yardMood.ridgeFar]]} />
      {/* splatted grass yard with bump detail */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={new THREE.MeshStandardMaterial({ map: grassTex, roughnessMap: grassBump.roughnessMap, bumpMap: grassBump.bumpMap, bumpScale: 0.06, roughness: 0.95 })}>
        <planeGeometry args={[70, 70]} />
      </mesh>
      {/* worn dirt patch beneath the broom */}
      <ContactShadow position={[0.35, 0.008, 0.45]} size={[3.4, 2.1]} opacity={0.28} />
      {/* wooden fence: instanced pickets, posts sunk to the ground + rails */}
      <Instanced geo={geoPicket} mat={matPicket} items={pickets} />
      <Instanced geo={geoBox} mat={matPost} items={posts} />
      <Instanced geo={geoBox} mat={matRail} items={rails} shadow={false} />
      {/* crisp grass clumps, rounded bushes, leafy trees and layered pines */}
      <Instanced geo={geoClump} mat={matClump} items={clumps} shadow={false} />
      <Instanced geo={geoBush} mat={matBush} items={bushes} />
      <Instanced geo={geoBox} mat={matTrunk} items={trunks} />
      <Instanced geo={geoBush} mat={matCanopy} items={canopies} />
      <Pine position={[-8.6, 0, -2.8]} height={4.6} radius={1.05} color="#234436" />
      <Pine position={[8.6, 0, -3.2]} height={5.0} radius={1.1} color="#234436" />
      <ContactShadow position={[-4.4, 0.006, -3.8]} size={[3.0, 2.6]} opacity={0.4} />
      <ContactShadow position={[4.6, 0.006, -4.2]} size={[3.2, 2.8]} opacity={0.4} />
      <ContactShadow position={[0, 0.006, -5.3]} size={[19, 1.3]} opacity={0.42} />

      {/* SNAPPED WOODEN BROOM: one 0.72 m and one 0.62 m half resting flat on the grass,
          splintered ends, rope collar and a flat straw head that touches the ground */}
      <group>
        {/* half A: 0.72 m handle lying flat, splintered at both ends */}
        <mesh position={[-0.26, 0.042, 0.5]} rotation={[0, 0.475, Math.PI / 2]} castShadow material={matPine}>
          <cylinderGeometry args={[0.03, 0.034, 0.72, 12]} />
        </mesh>
        <mesh position={[-0.63, 0.042, 0.68]} rotation={[0, 0.475, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.029, 0.11, 6]} />
          <meshStandardMaterial color="#C8A878" roughness={0.9} />
        </mesh>
        <mesh position={[0.11, 0.042, 0.33]} rotation={[0, 0.475, Math.PI / 2]} castShadow>
          <coneGeometry args={[0.032, 0.12, 6]} />
          <meshStandardMaterial color="#B89A6A" roughness={0.9} />
        </mesh>
        {/* half B: 0.62 m shaft, splintered break, rope collar and the straw head */}
        <mesh position={[0.42, 0.038, 0.3]} rotation={[0, -0.36, Math.PI / 2]} castShadow material={matPine}>
          <cylinderGeometry args={[0.03, 0.034, 0.62, 12]} />
        </mesh>
        <mesh position={[0.08, 0.038, 0.18]} rotation={[0, 2.78, -Math.PI / 2]} castShadow>
          <coneGeometry args={[0.029, 0.11, 6]} />
          <meshStandardMaterial color="#C8A878" roughness={0.9} />
        </mesh>
        <mesh position={[0.74, 0.045, 0.42]} rotation={[0, -0.36, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.065, 0.16, 12]} />
          <meshStandardMaterial color="#3A2A1A" roughness={0.85} />
        </mesh>
        {/* flat straw head: thin slats lying on the grass, nothing floats */}
        <group position={[0.8, 0.022, 0.44]} rotation={[0, -0.36, 0]}>
          {[-2, -1, 0, 1, 2].map((i) => (
            <mesh key={i} position={[0.26 + (i % 2 === 0 ? 0.02 : 0), 0.01 + Math.abs(i) * 0.006, i * 0.034]} rotation={[0, i * 0.085, 0]} castShadow>
              <boxGeometry args={[0.48 - Math.abs(i) * 0.05, 0.016, 0.095]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#D8B25C" : "#C6A04A"} roughness={0.92} />
            </mesh>
          ))}
          <mesh position={[0.11, 0.03, 0]} rotation={[0, 0.02, 0]} castShadow>
            <boxGeometry args={[0.22, 0.022, 0.17]} />
            <meshStandardMaterial color="#E2C070" roughness={0.92} />
          </mesh>
          <mesh position={[0.05, 0.034, 0]}>
            <boxGeometry args={[0.04, 0.05, 0.19]} />
            <meshStandardMaterial color="#3A2A1A" roughness={0.85} />
          </mesh>
        </group>
        <Instanced geo={geoStraw} mat={matStraw} items={straws} shadow={false} />
        <ContactShadow position={[-0.28, 0.006, 0.5]} size={[1.1, 0.4]} opacity={0.5} />
        <ContactShadow position={[0.42, 0.006, 0.3]} size={[0.9, 0.4]} opacity={0.5} />
        <ContactShadow position={[0.9, 0.006, 0.2]} size={[1.1, 0.7]} opacity={0.5} />
      </group>

      {/* soft sun haze + sunlit dust drifting inside the beam only */}
      <LightShaft from={[9, 10, -12]} to={[0.5, 0.05, 0.5]} radius={2.6} color="#FFE9B8" opacity={0.045} />
      <LightShaft from={[9, 10, -12]} to={[-1.4, 0.05, -0.4]} radius={1.5} color="#FFF0CC" opacity={0.035} />
      <Drift frame={frame} center={[1.6, 0, 0.5]} area={[5, 0, 4]} yRange={[0.35, 2.6]} count={22} seed={61} fall={0.07} sway={0.45} size={0.018} color="#FFF0D0" opacity={0.3} additive />

      {/* golden morning lighting */}
      <hemisphereLight color="#FFF4DC" groundColor="#5A7A38" intensity={0.76} />
      <directionalLight position={[6, 10, 7]} color="#FFF0CC" intensity={1.75} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={40} />
      <directionalLight position={[-6, 6, -4]} color="#BFD8FF" intensity={0.45} />
      <pointLight position={[0.8, 2.0, 2.0]} color="#FFE6B8" intensity={1.6} distance={12} decay={2} />
    </group>
  );
};

// ===========================================================================
// vance_window_snow — framed bedroom window onto a snowy night yard
// ===========================================================================
export const VanceWindowSnow: React.FC<SceneProps> = ({ frame }) => {
  const wallTex = useMemo(() => makePlasterTexture("#2A324C", "#3A4464"), []);
  const floorTex = useMemo(() => makeWoodPlankTexture("#33251A", "#1E140E", "#4E3826"), []);
  const skyTex = useMemo(() => makeSkyTexture("#060B1C", "#14224A", "#2E3E6C"), []);
  const geoPicket = useMemo(() => new THREE.BoxGeometry(0.14, 0.95, 0.05), []);
  const matPicket = useMemo(() => pbr("paint", "#4A5C7A", { roughness: 0.9, bump: 0.04, repeat: [1, 1], seed: 12, side: THREE.DoubleSide }), []);
  const matSnow = useMemo(() => pbr("snow", "#D2E2F6", { roughness: 0.85, metalness: 0, bump: 0.05, repeat: [8, 6], seed: 6 }), []);
  const matSnowMound = useMemo(() => pbr("snow", "#E2EEFC", { roughness: 0.9, metalness: 0, bump: 0.05, repeat: [2, 2], seed: 6 }), []);
  const matTrim = useMemo(() => pbr("paint", "#E2D6BE", { roughness: 0.72, bump: 0.03, repeat: [1, 1], seed: 4 }), []);
  const matCurtain = useMemo(() => pbr("fabric", "#ffffff", { roughness: 0.94, bump: 0.04, repeat: [1, 2], seed: 16, side: THREE.DoubleSide }), []);
  const snowMood = MOODS.vance_window_snow;
  const pickets = useMemo(() => {
    const p: Xf[] = [];
    for (let x = -9; x <= 9; x += 0.36) p.push({ p: [x, 0.57, -8.6], s: 1 });
    return p;
  }, []);
  // Six glowing amber boot prints directly outside the glass: four pace
  // left-to-right across the moonlit snow, the final pair turns to face the window.
  const snowPrints: Array<{ p: V3; rot: number; side: "L" | "R" }> = [
    { p: [-0.5, 0.104, -2.78], rot: Math.PI / 2 + 0.06, side: "L" },
    { p: [-0.22, 0.104, -2.62], rot: Math.PI / 2 - 0.05, side: "R" },
    { p: [0.08, 0.104, -2.8], rot: Math.PI / 2 + 0.05, side: "L" },
    { p: [0.36, 0.104, -2.64], rot: Math.PI / 2 - 0.06, side: "R" },
    { p: [0.47, 0.104, -2.5], rot: 0.12, side: "L" },
    { p: [0.22, 0.104, -2.46], rot: -0.1, side: "R" },
  ];
  return (
    <group>
      <color attach="background" args={["#0A1024"]} />
      {/* night sky + moon */}
      <mesh>
        <sphereGeometry args={[44, 24, 14]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[2.9, 4.9, -15]}>
        <sphereGeometry args={[0.75, 18, 12]} />
        <meshBasicMaterial color="#EEF2FF" toneMapped={false} />
      </mesh>
      <mesh position={[3.15, 4.98, -14.7]}>
        <sphereGeometry args={[0.64, 18, 12]} />
        <meshBasicMaterial color="#0E1834" toneMapped={false} />
      </mesh>
      <Glow position={[2.9, 4.9, -14]} size={[8, 8]} rgb="170,196,255" opacity={0.4} />
      {/* night cloud shells + distant snow ridges seen through the window */}
      <CloudSky mood={snowMood} frame={frame} horizon={-18} scale={0.3} />
      <GroundMist mood={snowMood} y={-0.02} area={38} opacity={0.7} seed={47} />
      <HorizonRings mood={snowMood} y={-0.4} seed={17} radii={[[26, 33, 1.2, 2.4, snowMood.ridgeColor], [32, 40, 2.0, 3.8, snowMood.ridgeFar]]} />
      {/* snowy yard + fence + branching snow-covered trees */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, -9.5]} receiveShadow material={matSnow}>
        <planeGeometry args={[30, 18]} />
      </mesh>
      <mesh position={[-3.4, 0.2, -6.2]} scale={[3.4, 0.3, 2.2]} material={matSnowMound}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <mesh position={[3.8, 0.18, -7.4]} scale={[3.8, 0.26, 2.4]} material={matSnowMound}>
        <sphereGeometry args={[1, 16, 10]} />
      </mesh>
      <Instanced geo={geoPicket} mat={matPicket} items={pickets} shadow={false} />
      {/* layered evergreen silhouettes at varied depths */}
      <Pine position={[-2.3, 0.1, -8.4]} height={5.4} radius={1.35} color="#24384A" snow />
      <Pine position={[1.7, 0.1, -9.8]} height={6.4} radius={1.5} color="#223648" snow />
      <Pine position={[-5.2, 0.1, -11.0]} height={6.8} radius={1.6} color="#1C2C40" snow shadow={false} />
      <Pine position={[5.0, 0.1, -10.4]} height={6.0} radius={1.4} color="#1C2C40" snow shadow={false} />
      <Pine position={[-0.4, 0.1, -12.6]} height={7.2} radius={1.7} color="#182638" snow shadow={false} />
      <Pine position={[3.4, 0.1, -12.8]} height={6.6} radius={1.6} color="#182638" snow shadow={false} />
      {/* glowing amber boot prints pacing in the snow outside the window */}
      {snowPrints.map((s, i) => (
        <BootPrint key={i} position={s.p} rotationY={s.rot} scale={1.25} side={s.side} color="#3A1E08" emissive="#FFB347" emissiveIntensity={1.4} glow />
      ))}
      {/* volumetric moonlight + falling snow */}
      <LightShaft from={[2.6, 4.4, -14]} to={[-0.6, 0.12, -4.2]} radius={2.4} color="#9FBFFF" opacity={0.04} />
      <LightShaft from={[0.3, 2.4, 0.3]} to={[-0.5, 0.15, -4.4]} radius={1.0} color="#9FBFFF" opacity={0.045} />
      {/* soft glowing circular snowflakes at varied depths (far layer + near layer) */}
      <Drift frame={frame} center={[0, 0, -7.5]} area={[12, 0, 9]} yRange={[0.2, 5.2]} count={80} seed={43} fall={1.0} sway={0.4} size={0.045} color="#FFFFFF" opacity={0.35} shape="sphere" additive />
      <Drift frame={frame} center={[0.3, 0, -3.6]} area={[6, 0, 3.4]} yRange={[0.3, 4.0]} count={26} seed={47} fall={0.9} sway={0.3} size={0.03} color="#DCE8FF" opacity={0.32} shape="streak" additive />

      {/* interior wall around the window opening (x +-0.5, y 0.95..2.1) */}
      <mesh position={[-1.35, CEIL / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, CEIL, 0.16]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.35, CEIL / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.7, CEIL, 0.16]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, 0.475, 0]} receiveShadow>
        <boxGeometry args={[1.0, 0.95, 0.16]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <boxGeometry args={[1.0, 0.8, 0.16]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <Baseboard position={[-1.45, 0.07, 0.09]} length={1.6} />
      <Baseboard position={[1.45, 0.07, 0.09]} length={1.6} />
      {/* interior floor, side walls, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1.65]} receiveShadow>
        <planeGeometry args={[4.2, 3.3]} />
        <meshStandardMaterial map={floorTex} roughness={0.6} />
      </mesh>
      <mesh position={[-2.1, CEIL / 2, 1.65]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 3.3]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.1, CEIL / 2, 1.65]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 3.3]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, CEIL, 1.65]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.2, 3.3]} />
        <meshStandardMaterial color="#1A2238" roughness={0.9} />
      </mesh>
      {/* crisp window casing, sill and thin muntins (not thick black bars) */}
      {[-0.54, 0.54].map((x) => (
        <mesh key={x} position={[x, 1.525, 0.1]} castShadow material={matTrim}>
          <boxGeometry args={[0.09, 1.32, 0.16]} />
        </mesh>
      ))}
      {[0.91, 2.14].map((y) => (
        <mesh key={y} position={[0, y, 0.1]} castShadow material={matTrim}>
          <boxGeometry args={[1.17, 0.09, 0.16]} />
        </mesh>
      ))}
      <mesh position={[0, 0.9, 0.14]} castShadow>
        <boxGeometry args={[1.26, 0.06, 0.26]} />
        <meshStandardMaterial color="#D6C8AC" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.525, 0.04]}>
        <boxGeometry args={[0.025, 1.16, 0.035]} />
        <meshStandardMaterial color="#E2D6BE" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.525, 0.04]}>
        <boxGeometry args={[1.0, 0.025, 0.035]} />
        <meshStandardMaterial color="#E2D6BE" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.525, 0.02]}>
        <planeGeometry args={[1.0, 1.16]} />
        <meshStandardMaterial color="#9FC4FF" transparent opacity={0.07} roughness={0.05} metalness={0.2} depthWrite={false} />
      </mesh>
      {/* warm gathered curtains on a rod with tiebacks */}
      <mesh position={[0, 2.17, 0.18]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.02, 0.02, 1.46, 8]} />
        <meshStandardMaterial color="#8A7440" metalness={0.6} roughness={0.4} />
      </mesh>
      {[-0.44, 0.44].map((x, i) => (
        <group key={x}>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[x + (i === 0 ? -1 : 1) * (k - 1) * 0.055, 1.6, 0.17 + (k % 2) * 0.015]} rotation={[0, 0.02 * (k - 1), 0]}>
              <planeGeometry args={[0.16, 1.32]} />
              <meshStandardMaterial color={k === 1 ? "#C8A070" : "#B58A5C"} map={matCurtain.map} roughnessMap={matCurtain.roughnessMap} bumpMap={matCurtain.bumpMap} bumpScale={0.04} roughness={0.94} side={THREE.DoubleSide} />
            </mesh>
          ))}
          <mesh position={[x, 1.32, 0.2]}>
            <boxGeometry args={[0.2, 0.05, 0.05]} />
            <meshStandardMaterial color="#E0B86A" roughness={0.6} metalness={0.2} />
          </mesh>
        </group>
      ))}
      <Glow position={[0, 1.2, 0.22]} size={[1.1, 1.6]} rgb="255,190,120" opacity={0.14} />
      {/* sill still life: potted plant, stacked books and a lit candle */}
      <mesh position={[0.36, 1.02, 0.16]}>
        <cylinderGeometry args={[0.07, 0.055, 0.14, 12]} />
        <meshStandardMaterial color="#B8643A" roughness={0.7} />
      </mesh>
      <mesh position={[0.36, 1.16, 0.16]}>
        <sphereGeometry args={[0.11, 10, 8]} />
        <meshStandardMaterial color="#3E7048" roughness={0.9} />
      </mesh>
      <mesh position={[-0.3, 0.95, 0.16]} castShadow>
        <boxGeometry args={[0.26, 0.04, 0.16]} />
        <meshStandardMaterial color="#8A3A32" roughness={0.8} />
      </mesh>
      <mesh position={[-0.29, 0.985, 0.16]} rotation={[0, 0.12, 0]} castShadow>
        <boxGeometry args={[0.23, 0.035, 0.14]} />
        <meshStandardMaterial color="#3E5E82" roughness={0.8} />
      </mesh>
      <mesh position={[0.08, 0.98, 0.16]}>
        <cylinderGeometry args={[0.025, 0.03, 0.1, 10]} />
        <meshStandardMaterial color="#F2E6CE" roughness={0.7} />
      </mesh>
      <mesh position={[0.08, 1.045, 0.16]}>
        <sphereGeometry args={[0.018, 8, 6]} />
        <meshBasicMaterial color="#FFD27A" toneMapped={false} />
      </mesh>
      <Glow position={[0.08, 1.05, 0.2]} size={[0.5, 0.5]} rgb="255,200,120" opacity={0.3} />
      {/* interior warm practical (keeps blacks lifted) + cool moon key */}
      <hemisphereLight color="#3E5290" groundColor="#0E162C" intensity={0.58} />
      <directionalLight position={[3, 5, -12]} color="#9FBFFF" intensity={1.05} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} shadow-camera-far={34} />
      <pointLight position={[-0.95, 1.6, 1.4]} color="#FFB45C" intensity={1.9} distance={9} decay={2} />
      <Glow position={[-1.7, 1.1, 0.3]} size={[1.6, 1.6]} rgb="255,180,95" opacity={0.2} />
    </group>
  );
};

// ===========================================================================
// bedroom — Jett tucked behind a raised folded blanket; door, prints, gust
// ===========================================================================
export const Bedroom: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const frameFloor = useMemo(() => makeWoodPlankTexture("#3A2418", "#20130C", "#5C3A24"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#1F2A48", "#2E3C64"), []);
  const carpetTex = useMemo(() => makeCarpetTexture("#2E2018", "#42302A"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4E3018", "#2C1A10", "#6E4A2A"), []);
  const photoTex = useMemo(() => makePhotoTexture(), []);
  const pillowTex = useMemo(() => makePlasterTexture("#EDE4D2", "#F6EFE2"), []);
  const t = frame / FPS;
  const beat = shot.beat;

  const isGust = beat === "gust_ots" || beat === "gust_curtains";
  const curtainSwing = isGust ? Math.sin(t * 8.5) * (0.28 + 0.21 * progress) : Math.sin(t * 1.6) * 0.04;
  const closedDoor = beat === "door_gap" || beat === "door_pause" || beat === "door_pass" || beat === "door_pass_fast" || beat === "room_wide";
  const doorOpen = beat === "door_creak" ? progress * 1.0 : closedDoor ? 0 : 1.0;
  const showPrints = beat === "dents_low" || beat === "dents_close" || beat === "topdown_1" || beat === "topdown_2" || beat === "topdown_wide" || beat === "shift_step" || beat === "empty_air" || beat === "gust_ots" || beat === "door_pass_fast" || beat === "mattress_groan" || beat === "boards_creak";
  const printShift = beat === "shift_step" ? progress * 0.16 : 0;
  const showPhoto = beat === "bed_sad" || beat === "bed_sad_cu" || beat === "photo";
  const blanketLift = beat === "blanket_up" ? progress * 0.045 : 0;

  // Under-door silhouette prints (closed-door beats)
  const underDoor = (() => {
    if (beat === "door_gap") {
      const k = Math.min(1, progress * 1.6);
      return [{ z: -0.25 - k * 0.62, o: 1 }, { z: -0.55 - k * 0.62, o: 1 }];
    }
    if (beat === "door_pause") {
      const k = Math.min(1, progress * 2.5);
      return [{ z: 0.1 - k * 0.98, o: 1 }, { z: -0.2 - k * 0.98, o: 1 }];
    }
    if (beat === "door_pass" || beat === "door_pass_fast") {
      const k = progress * (beat === "door_pass" ? 1.0 : 1.9);
      return [{ z: 0.5 - k * 1.9, o: 1 }, { z: 0.2 - k * 1.9, o: 1 }];
    }
    return [];
  })();

  // Gust: curtains billow sideways with a damped wave up to 28 degrees (0.49 rad).
  const curtainBlow = isGust
    ? (side: number) => [0.06 + 0.16 * progress, side * 0.14 * progress, Math.max(-0.49, Math.min(0.49, side * (0.3 * progress + curtainSwing)))] as V3
    : (side: number) => [0.03, 0, side * curtainSwing * 0.4] as V3;

  // Arms stay forward and tucked in so they never clip the mattress edges.
  const jettPose = useMemo(() => {
    if (showPhoto) return { headRotX: 0.14, leftArmRotX: -1.04, leftArmRotZ: 0.1, rightArmRotX: -1.04, rightArmRotZ: -0.1 };
    if (beat === "blanket_up") return { headRotX: 0.06, leftArmRotX: -0.5, leftArmRotZ: 0.04, rightArmRotX: -0.5, rightArmRotZ: -0.04 };
    if (beat === "bed_smile" || beat === "bed_familiar") return { headRotX: -0.05, headRotY: Math.sin(t * 1.3) * 0.1, leftArmRotX: -0.16, leftArmRotZ: 0.03, rightArmRotX: -0.16, rightArmRotZ: -0.03 };
    return undefined;
  }, [beat, showPhoto, t]);

  return (
    <group>
      <color attach="background" args={["#080D1E"]} />
      {/* floor, carpet, walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.2]} receiveShadow>
        <planeGeometry args={[4.6, 5.6]} />
        <meshStandardMaterial map={frameFloor} roughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.02, 0.012, -0.75]} receiveShadow>
        <planeGeometry args={[2.56, 3.7]} />
        <meshStandardMaterial map={carpetTex} roughness={0.96} />
      </mesh>
      {/* back wall with window opening at x -1.9..-1.0, y 1.2..2.25 */}
      <mesh position={[-2.1, CEIL / 2, -2.6]} castShadow receiveShadow>
        <boxGeometry args={[0.4, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0.65, CEIL / 2, -2.6]} castShadow receiveShadow>
        <boxGeometry args={[3.3, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-1.45, 0.6, -2.6]} receiveShadow>
        <boxGeometry args={[0.9, 1.2, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-1.45, 2.575, -2.6]}>
        <boxGeometry args={[0.9, 0.65, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-2.3, CEIL / 2, 0.2]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 5.6]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* right wall pieces around the doorway (z -1.475..-0.325, h 2.15) */}
      <mesh position={[2.3, CEIL / 2, -2.03]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 1.15]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.3, CEIL / 2, 1.34]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 3.34]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.3, 2.525, -0.9]}>
        <boxGeometry args={[0.12, 0.75, 1.15]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <Baseboard position={[-0.15, 0.07, -2.53]} length={1.9} />
      <Baseboard position={[1.5, 0.07, -2.53]} length={1.5} />
      <Baseboard position={[-2.23, 0.07, 0.3]} length={5.2} rotationY={Math.PI / 2} />
      <Baseboard position={[2.23, 0.07, 1.45]} length={2.6} rotationY={Math.PI / 2} />
      {/* night window: starry sky, moon glow, curtains, casing + muntins */}
      <mesh position={[-1.45, 1.72, -2.67]}>
        <planeGeometry args={[0.95, 1.1]} />
        <meshBasicMaterial color="#0C1838" toneMapped={false} />
      </mesh>
      <Glow position={[-1.2, 2.0, -2.64]} size={[1.2, 1.2]} rgb="150,180,255" opacity={0.3} />
      <mesh position={[-1.22, 2.02, -2.66]}>
        <sphereGeometry args={[0.11, 14, 10]} />
        <meshBasicMaterial color="#C6D6FF" toneMapped={false} />
      </mesh>
      {[-1.92, -1.45, -0.98].map((x) => (
        <mesh key={x} position={[x, 1.72, -2.53]}>
          <boxGeometry args={[0.045, 1.18, 0.06]} />
          <meshStandardMaterial color="#DED2BA" roughness={0.7} />
        </mesh>
      ))}
      {[1.16, 1.72, 2.28].map((y) => (
        <mesh key={y} position={[-1.45, y, -2.53]}>
          <boxGeometry args={[0.98, 0.045, 0.06]} />
          <meshStandardMaterial color="#DED2BA" roughness={0.7} />
        </mesh>
      ))}
      {/* curtains that blow sideways in the gust */}
      {([-1, 1] as const).map((side) => {
        const cr = curtainBlow(side);
        return (
          <mesh key={side} position={[-1.45 + side * 0.4, 1.72, -2.44]} rotation={[cr[0], cr[1], cr[2]]}>
            <planeGeometry args={[0.46, 1.34]} />
            <meshStandardMaterial color="#DCE2F0" roughness={0.92} transparent opacity={0.9} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      <mesh position={[-1.45, 2.45, -2.44]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 1.16, 8]} />
        <meshStandardMaterial color="#8A7440" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* framed art + light switch + wall trim */}
      <FramedArt position={[0.95, 1.88, -2.53]} kind={2} width={0.56} height={0.7} />
      <FramedArt position={[-2.23, 1.72, -0.4]} rotationY={Math.PI / 2} kind={1} width={0.5} height={0.64} />
      <SwitchPlate position={[2.23, 1.25, -0.14]} rotationY={-Math.PI / 2} />

      {/* BED: frame, legs, headboard, mattress, pillows, raised folded blanket */}
      <mesh position={[-0.77, 0.14, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.28, 3.1]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      {[[-1.66, -2.5], [0.12, -2.5], [-1.66, 0.5], [0.12, 0.5]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.07, z]} castShadow>
          <boxGeometry args={[0.1, 0.14, 0.1]} />
          <meshStandardMaterial color="#3A2414" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[-0.77, 0.74, -2.52]} castShadow receiveShadow>
        <boxGeometry args={[1.96, 1.12, 0.12]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[-0.77, 1.33, -2.52]} castShadow>
        <boxGeometry args={[2.04, 0.1, 0.17]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[-0.77, 0.44, -1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.24, 2.94]} />
        <meshStandardMaterial color="#E8DCC8" roughness={0.85} />
      </mesh>
      {[[-1.22, -0.04], [-0.32, 0.05]].map(([x, r], i) => (
        <mesh key={i} position={[x, 0.66, -2.2]} rotation={[0, 0, r]} castShadow>
          <boxGeometry args={[0.72, 0.17, 0.48]} />
          <meshStandardMaterial map={pillowTex} roughness={0.92} />
        </mesh>
      ))}
      {/* raised folded blanket (group lifts slightly in the blanket-up beat) */}
      <group position={[0, blanketLift, -blanketLift * 0.8]}>
        <mesh position={[-0.77, 0.86, -0.42]} castShadow receiveShadow>
          <boxGeometry args={[1.88, 0.3, 1.66]} />
          <meshStandardMaterial color="#3C5C8E" roughness={0.92} />
        </mesh>
        <mesh position={[-0.77, 1.01, -1.27]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 1.88, 14]} />
          <meshStandardMaterial color="#4C6EA4" roughness={0.92} />
        </mesh>
        <mesh position={[-0.77, 1.02, -0.42]} castShadow>
          <boxGeometry args={[1.9, 0.06, 0.5]} />
          <meshStandardMaterial color="#4A6A9E" roughness={0.92} />
        </mesh>
        <mesh position={[-0.77, 1.015, 0.38]} castShadow>
          <boxGeometry args={[1.9, 0.06, 0.34]} />
          <meshStandardMaterial color="#48679A" roughness={0.92} />
        </mesh>
      </group>
      {/* JETT: upright in bed, legs under the blanket, head at pillow height */}
      <DressedCharacter def={JETT_DEF} position={[-0.77, 0.02, -1.6]} rotationY={0} frame={frame} expression={shot.expression} idle={0.35} pose={jettPose} noShadow />
      {/* framed photo of Jett and Grandpa held at the chest on the sad beats */}
      {showPhoto && (
        <group position={[-0.77, 1.12, -1.17]} rotation={[-0.22, 0.04, 0.02]}>
          <mesh castShadow>
            <boxGeometry args={[0.34, 0.42, 0.035]} />
            <meshStandardMaterial color="#8A6A3A" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.023]}>
            <planeGeometry args={[0.28, 0.36]} />
            <meshStandardMaterial map={photoTex} roughness={0.7} emissive="#FFD9A0" emissiveMap={photoTex} emissiveIntensity={0.18} />
          </mesh>
        </group>
      )}
      {/* nightstand with grounded lamp (base, stem, shade) */}
      <mesh position={[1.72, 0.29, -2.26]} castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.58, 0.56]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[1.72, 0.34, -1.97]}>
        <boxGeometry args={[0.44, 0.2, 0.03]} />
        <meshStandardMaterial color="#3E2614" roughness={0.6} />
      </mesh>
      <mesh position={[1.72, 0.34, -1.94]}>
        <sphereGeometry args={[0.028, 10, 8]} />
        <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[1.72, 0.605, -2.26]} castShadow>
        <cylinderGeometry args={[0.085, 0.11, 0.05, 14]} />
        <meshStandardMaterial color="#3A2418" roughness={0.55} />
      </mesh>
      <mesh position={[1.72, 0.78, -2.26]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.3, 10]} />
        <meshStandardMaterial color="#B08A4A" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[1.72, 1.0, -2.26]} castShadow>
        <cylinderGeometry args={[0.15, 0.21, 0.24, 18, 1, true]} />
        <meshStandardMaterial color="#FFE2B0" emissive="#FFB45C" emissiveIntensity={1.05} side={THREE.DoubleSide} roughness={0.7} toneMapped={false} />
      </mesh>
      <Glow position={[1.72, 1.0, -2.24]} size={[1.9, 1.9]} rgb="255,190,110" opacity={0.26} />
      <pointLight position={[1.5, 1.05, -1.7]} color="#FFB45C" intensity={2.7} distance={9} decay={2} />
      <ContactShadow position={[1.72, 0.006, -2.26]} size={[1.0, 1.0]} opacity={0.5} />

      {/* doorway on the right wall + hallway beyond */}
      <DoorFrame position={[2.3, 0, -0.9]} rotationY={-Math.PI / 2} width={1.15} height={2.15} doorColor="#3E2A1A" open={doorOpen} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.2, 0.002, -0.9]}>
        <planeGeometry args={[1.8, 1.7]} />
        <meshStandardMaterial color="#2A3558" roughness={0.7} />
      </mesh>
      <mesh position={[4.1, 1.1, -0.9]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[2.0, 2.4]} />
        <meshStandardMaterial color="#1E2946" roughness={0.86} />
      </mesh>
      <Glow position={[3.0, 0.7, -0.9]} size={[2.2, 1.8]} rgb="150,180,255" opacity={0.26} rotation={[-Math.PI / 2, 0, 0]} />
      <pointLight position={[3.25, 1.2, -0.9]} color="#8FA8E8" intensity={closedDoor ? 1.5 : 2.8} distance={10} decay={2} />
      {/* warm light spilling under the closed door + silhouette prints sliding past.
          The floor pool sits 0.034 above the carpet and the strip is a soft additive
          band offset off the door leaf, so nothing z-fights or flickers. */}
      {closedDoor && (
        <>
          <Glow position={[1.95, 0.034, -0.9]} size={[1.3, 1.25]} rgb="255,186,105" opacity={0.26} rotation={[-Math.PI / 2, 0, 0]} />
          <mesh position={[2.238, 0.03, -0.9]} rotation={[0, -Math.PI / 2, 0]}>
            <planeGeometry args={[0.9, 0.034]} />
            <meshBasicMaterial color="#FFC27A" transparent opacity={0.42} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
          </mesh>
          {underDoor.map((u, i) => (
            <mesh key={i} position={[2.245, 0.035, u.z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.09, 0.28]} />
              <meshBasicMaterial color="#05060A" transparent opacity={0.92 * u.o} depthWrite={false} />
            </mesh>
          ))}
        </>
      )}
      {/* door creak: warm hallway light floods across the carpet */}
      {beat === "door_creak" && (
        <>
          <LightShaft from={[2.25, 1.35, -0.9]} to={[0.8, 0.03, -0.7]} radius={0.95} color="#FFC27A" opacity={0.055 * doorOpen} />
          <Glow position={[1.45, 0.02, -0.8]} size={[2.6, 2.0]} rgb="255,190,110" opacity={0.3 * doorOpen} rotation={[-Math.PI / 2, 0, 0.3]} />
        </>
      )}

      {/* glowing amber work-boot prints on the carpet: heels by the bedframe (x 0.24),
          toes toward the doorway (+x), parallel side-by-side with a +-0.11 m offset */}
      {showPrints && (
        <group>
          {(beat === "dents_low" || beat === "dents_close") &&
            [
              { x: 1.92, z: -0.86 },
              { x: 1.3, z: -1.0 },
              { x: 0.86, z: -0.78 },
              { x: 0.4, z: -0.9 },
            ].map((p, i) => (
              <BootPrint
                key={`dent-${i}`}
                position={[p.x + printShift, 0.02, p.z]}
                rotationY={Math.PI / 2 + (i % 2 === 0 ? 0.04 : -0.04)}
                scale={1.0}
                side={i % 2 === 0 ? "R" : "L"}
                color="#3A1E08"
                emissive="#FFB347"
                emissiveIntensity={1.4}
                glow
                opacity={Math.min(1, Math.max(0.12, progress * 1.7 - i * 0.26))}
              />
            ))}
          {(beat === "topdown_1" || beat === "topdown_2" || beat === "topdown_wide" || beat === "shift_step" || beat === "empty_air" || beat === "gust_ots" || beat === "door_pass_fast" || beat === "mattress_groan" || beat === "boards_creak") && (
            <>
              <BootPrint position={[0.4 + printShift, 0.02, -1.01]} rotationY={Math.PI / 2 + 0.03} scale={1.0} side="R" color="#3A1E08" emissive="#FFB347" emissiveIntensity={1.4} glow />
              <BootPrint position={[0.4 + printShift, 0.02, -0.79]} rotationY={Math.PI / 2 - 0.04} scale={1.0} side="L" color="#3A1E08" emissive="#FFB347" emissiveIntensity={1.4} glow />
            </>
          )}
          <ContactShadow position={[0.4 + printShift, 0.018, -0.9]} size={[0.5, 0.62]} opacity={0.3} />
        </group>
      )}

      {/* gust: swirling cold mist and a tumbling paper sheet */}
      {isGust && (
        <>
          <Drift frame={frame} center={[0.8, 0.85, -0.6]} area={[3.2, 0, 2.6]} yRange={[0.15, 1.9]} count={30} seed={57} fall={0.25} sway={0.7} size={0.075} color="#BFD4F0" opacity={0.5} additive />
          <mesh position={[1.9 - progress * 2.5, 0.52 + Math.sin(progress * 6.5) * 0.12, -0.85 + progress * 0.4]} rotation={[progress * 6, progress * 4, progress * 5]}>
            <planeGeometry args={[0.2, 0.15]} />
            <meshStandardMaterial color="#EDE6D6" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          <ContactShadow position={[0.62, 0.018, -0.88]} size={[0.9, 1.4]} opacity={0.3} />
        </>
      )}

      {/* lighting: cool moon key through window + warm lamp + cool rim on Jett */}
      <hemisphereLight color="#7E98DC" groundColor="#3A2E3E" intensity={0.62} />
      <directionalLight position={[-4, 4.5, -5]} color="#9FB6FF" intensity={1.05} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-far={20} />
      <directionalLight position={[2.4, 2.6, 1.6]} color="#C8D8FF" intensity={0.7} />
      <pointLight position={[0.9, 1.8, 1.3]} color="#7F9AE0" intensity={1.9} distance={10} decay={2} />
      <pointLight position={[-1.1, 1.8, -1.45]} color="#8FA8E8" intensity={1.5} distance={8} decay={2} />
    </group>
  );
};

// ===========================================================================
// mom_room — dim downstairs bedroom, Mom asleep under dark covers (never skipped)
// ===========================================================================
export const MomRoom: React.FC<SceneProps> = () => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2A20", "#1E1410", "#5A4030"), []);
  const wallTex = useMemo(() => makeWallpaperTexture("#1C2440", "#2A3456"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A3222", "#2A1A10", "#6A4A30"), []);
  const pillowTex = useMemo(() => makePlasterTexture("#D8D0C4", "#E8E0D2"), []);
  return (
    <group>
      <color attach="background" args={["#070B1A"]} />
      {/* floor, ceiling, walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.3]} receiveShadow>
        <planeGeometry args={[4.6, 5.0]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} />
      </mesh>
      <mesh position={[0, CEIL, -0.3]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.6, 5.0]} />
        <meshStandardMaterial color="#141B2E" roughness={0.9} />
      </mesh>
      <mesh position={[0, CEIL / 2, -2.8]} receiveShadow>
        <boxGeometry args={[4.6, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-2.3, CEIL / 2, -0.3]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 5.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.3, CEIL / 2, -0.3]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 5.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <Baseboard position={[0, 0.07, -2.73]} length={4.5} />
      <Baseboard position={[-2.23, 0.07, -0.3]} length={4.9} rotationY={Math.PI / 2} />
      {/* dim blue window on the back wall + curtains */}
      <mesh position={[0.9, 1.7, -2.73]}>
        <planeGeometry args={[0.95, 1.05]} />
        <meshBasicMaterial color="#2A3E70" toneMapped={false} />
      </mesh>
      {[0.42, 0.9, 1.38].map((x) => (
        <mesh key={x} position={[x, 1.7, -2.66]}>
          <boxGeometry args={[0.04, 1.12, 0.06]} />
          <meshStandardMaterial color="#C8BCA8" roughness={0.7} />
        </mesh>
      ))}
      {[1.16, 1.7, 2.24].map((y) => (
        <mesh key={y} position={[0.9, y, -2.66]}>
          <boxGeometry args={[0.98, 0.04, 0.06]} />
          <meshStandardMaterial color="#C8BCA8" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[-0.1, 1.65, -2.6]}>
        <planeGeometry args={[0.42, 1.3]} />
        <meshStandardMaterial {...pbrProps("fabric", "#8E8AA8", { roughness: 0.94, bump: 0.04, repeat: [1, 2], seed: 16, side: THREE.DoubleSide })} />
      </mesh>
      <mesh position={[1.9, 1.65, -2.6]}>
        <planeGeometry args={[0.42, 1.3]} />
        <meshStandardMaterial {...pbrProps("fabric", "#8E8AA8", { roughness: 0.94, bump: 0.04, repeat: [1, 2], seed: 16, side: THREE.DoubleSide })} />
      </mesh>
      <Glow position={[0.9, 1.7, -2.62]} size={[2.0, 2.0]} rgb="130,160,240" opacity={0.24} />
      <FramedArt position={[-1.2, 1.85, -2.73]} kind={1} width={0.5} height={0.64} />
      {/* nightstand with a dim lamp */}
      <mesh position={[-1.52, 0.28, -1.9]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.56, 0.5]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[-1.52, 0.9, -1.9]}>
        <cylinderGeometry args={[0.12, 0.17, 0.2, 16, 1, true]} />
        <meshStandardMaterial color="#D8B890" emissive="#FFB45C" emissiveIntensity={0.5} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      <Glow position={[-1.52, 0.9, -1.88]} size={[1.5, 1.5]} rgb="255,180,95" opacity={0.2} />
      <pointLight position={[-1.2, 1.05, -1.7]} color="#FFB45C" intensity={2.0} distance={7} decay={2} />

      {/* BED: frame, mattress, headboard, pillow, dark covers */}
      <mesh position={[0.05, 0.2, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.4, 2.3]} />
        <meshStandardMaterial map={woodTex} roughness={0.62} />
      </mesh>
      <mesh position={[0.05, 0.5, -0.5]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.2, 2.14]} />
        <meshStandardMaterial {...pbrProps("fabric", "#CFC8BC", { roughness: 0.88, bump: 0.04, repeat: [2, 3], seed: 16 })} />
      </mesh>
      <mesh position={[0.05, 0.78, -1.68]} castShadow receiveShadow>
        <boxGeometry args={[1.76, 1.1, 0.12]} />
        <meshStandardMaterial map={woodTex} roughness={0.62} />
      </mesh>
      <mesh position={[0.05, 0.66, -1.26]} rotation={[0.04, 0, 0]} castShadow>
        <boxGeometry args={[0.82, 0.14, 0.46]} />
        <meshStandardMaterial map={pillowTex} roughness={0.94} />
      </mesh>
      {/* Mom lying on her back under the covers, eyes peacefully shut */}
      <DressedCharacter def={MOM_DEF} position={[0.05, 0.5, 0.12]} rotationY={0} frame={1} expression="eyes-closed" idle={0} lying noShadow />
      <ContactShadow position={[0.05, 0.606, -0.4]} size={[1.5, 1.9]} opacity={0.42} />
      {/* dark covers over her from the chest down */}
      <mesh position={[0.05, 0.76, 0.0]} castShadow receiveShadow>
        <boxGeometry args={[1.58, 0.16, 1.35]} />
        <meshStandardMaterial {...pbrProps("fabric", "#3A4A6E", { roughness: 0.94, bump: 0.05, repeat: [3, 3], seed: 16 })} />
      </mesh>
      <mesh position={[0.05, 0.845, -0.62]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.065, 0.065, 1.58, 14]} />
        <meshStandardMaterial {...pbrProps("fabric", "#46587E", { roughness: 0.94, bump: 0.05, repeat: [3, 1], seed: 16 })} />
      </mesh>
      <mesh position={[0.05, 0.845, 0.34]} castShadow>
        <boxGeometry args={[1.6, 0.04, 0.36]} />
        <meshStandardMaterial {...pbrProps("fabric", "#42547A", { roughness: 0.94, bump: 0.05, repeat: [3, 1], seed: 16 })} />
      </mesh>
      {/* lighting: dim blue moonlight + warm lamp falloff */}
      <hemisphereLight color="#5E74BC" groundColor="#241E2E" intensity={0.86} />
      <directionalLight position={[-3, 4.5, 3]} color="#8EA6D0" intensity={1.7} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={4} shadow-camera-bottom={-4} shadow-camera-far={18} />
      <pointLight position={[0.6, 1.6, 1.6]} color="#8FA8F0" intensity={2.4} distance={9} decay={2} />
      <pointLight position={[0.05, 1.7, -1.0]} color="#FFC98A" intensity={2.2} distance={6} decay={2} />
      <directionalLight position={[0.4, 3.2, -0.4]} color="#FFD9B0" intensity={0.55} />
    </group>
  );
};

// ===========================================================================
// doorknob — tight beat on the satin brass knob turning 0 -> +45 deg on a real framed door
// ===========================================================================
export const Doorknob: React.FC<SceneProps> = ({ frame, progress }) => {
  const wallTex = useMemo(() => makePlasterTexture("#1C2742", "#2C3A5E"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4E3018", "#2C1A10", "#6E4A2A"), []);
  // Optional photogrammetry mesh (disabled unless REMOTION_ENABLE_SCANS=true).
  const doorScanMesh = usePhotoScanObject("scans/door_panel.glb", { size: 2.05, triangleBudget: 50000 }, false);
  // Scanned weathered-walnut surface map, reused as the surface layer of the hero door prop.
  const doorScan = useMemo(() => {
    const t = new THREE.TextureLoader().load(staticFile("textures/door_scan.jpg"));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, []);
  // +45 degrees clockwise as seen from the bedroom side.
  const angle = -progress * (Math.PI / 4);
  const t = frame / FPS;
  // Warm satin brass: never mirror-black (low metalness, never zero roughness).
  const brass = { color: "#D8AB4E", metalness: 0.82, roughness: 0.3, envMapIntensity: 0.55, emissive: "#3A2A10", emissiveIntensity: 0.26 } as const;
  return (
    <group>
      <color attach="background" args={["#0A1022"]} />
      {/* wall behind (front face z = -1.29), wainscot, floor */}
      <mesh position={[0.35, 1.5, -1.34]} receiveShadow>
        <boxGeometry args={[3.4, 3.2, 0.1]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0.35, 0.45, -1.28]}>
        <boxGeometry args={[3.4, 0.9, 0.03]} />
        <meshStandardMaterial color="#2A3654" roughness={0.8} />
      </mesh>
      <Baseboard position={[0.35, 0.07, -1.27]} length={3.4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.35, 0, -0.1]} receiveShadow>
        <planeGeometry args={[3.4, 2.6]} />
        <meshStandardMaterial map={woodTex} roughness={0.55} />
      </mesh>
      {/* casing around the door centred at x = 0.35 */}
      {[-0.165, 0.865].map((x) => (
        <mesh key={x} position={[x, 1.08, -1.18]} castShadow>
          <boxGeometry args={[0.1, 2.24, 0.16]} />
          <meshStandardMaterial color="#D9CFBA" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0.35, 2.22, -1.18]} castShadow>
        <boxGeometry args={[1.14, 0.1, 0.16]} />
        <meshStandardMaterial color="#D9CFBA" roughness={0.7} />
      </mesh>
      {/* door leaf with two recessed panels and hinges */}
      <mesh position={[0.35, 1.05, -1.22]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 2.1, 0.08]} />
        <meshStandardMaterial {...pbrProps("wood", "#5A3A24", { roughness: 0.62, metalness: 0.02, bump: 0.06, repeat: [2, 2], seed: 31 })} map={doorScan} />
      </mesh>
      {[1.56, 0.56].map((y) => (
        <mesh key={y} position={[0.35, y, -1.175]}>
          <boxGeometry args={[0.64, 0.64, 0.02]} />
          <meshStandardMaterial {...pbrProps("wood", "#4A2E1C", { roughness: 0.66, metalness: 0.02, bump: 0.06, repeat: [2, 2], seed: 31 })} map={doorScan} />
        </mesh>
      ))}
      {doorScanMesh && <primitive object={doorScanMesh} position={[0.35, 0.01, -1.22]} />}
      {[0.3, 1.05, 1.8].map((y) => (
        <mesh key={y} position={[-0.04, y, -1.18]} castShadow>
          <boxGeometry args={[0.05, 0.14, 0.04]} />
          <meshStandardMaterial {...brass} />
        </mesh>
      ))}
      {/* keyplate + keyhole */}
      <mesh position={[0.35, 0.73, -1.17]}>
        <boxGeometry args={[0.075, 0.17, 0.025]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position={[0.35, 0.75, -1.155]}>
        <circleGeometry args={[0.016, 12]} />
        <meshBasicMaterial color="#0A0806" />
      </mesh>
      {/* rosette backplate */}
      <mesh position={[0.35, 0.95, -1.17]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.085, 0.085, 0.025, 28]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* stem */}
      <mesh position={[0.35, 0.95, -1.155]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.026, 0.032, 0.05, 16]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* turning satin-brass knob at (0.35, 0.95, -1.14); rotates about the door normal */}
      <group position={[0.35, 0.95, -1.14]} rotation={[0, 0, angle]}>
        <mesh scale={[1, 1, 0.86]} castShadow>
          <sphereGeometry args={[0.07, 28, 20]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        {/* raised grip bar so the 45-degree turn reads clearly */}
        <mesh position={[0.055, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.022, 0.03]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        <mesh position={[0, 0.048, 0.032]}>
          <sphereGeometry args={[0.016, 12, 10]} />
          <meshStandardMaterial {...brass} />
        </mesh>
      </group>
      <Glow position={[0.35, 0.95, -1.08]} size={[0.42, 0.42]} rgb="255,214,140" opacity={0.1 + 0.03 * Math.sin(t * 5)} />
      <ContactShadow position={[0.35, -0.02, -1.08]} size={[0.7, 0.85]} opacity={0.3} horizontal={false} />

      {/* lighting: warm key on brass + cool indigo rim */}
      <hemisphereLight color="#5A72C0" groundColor="#2A2234" intensity={0.72} />
      <pointLight position={[0.35, 1.25, -0.1]} color="#FFE2BE" intensity={2.7} distance={6} decay={2} />
      <directionalLight position={[-1.6, 2.4, 0.6]} color="#8FB0FF" intensity={0.75} />
      <directionalLight position={[1.8, 1.6, 0.4]} color="#FFC27A" intensity={0.9} />
    </group>
  );
};

// ===========================================================================
// porch_morning — grounded Jett on damp sunlit concrete, one muddy boot print
// ===========================================================================
export const PorchMorning: React.FC<SceneProps> = ({ frame, shot }) => {
  const grassTex = useMemo(() => {
    const tex = makeSplatGrassTexture("morning");
    tex.repeat.set(14, 12);
    return tex;
  }, []);
  const concreteTex = useMemo(() => {
    const tex = makeConcreteTexture("#C8C2B4");
    tex.repeat.set(2, 3);
    return tex;
  }, []);
  const walkTex = useMemo(() => {
    const tex = makeConcreteTexture("#BEB8AA");
    tex.repeat.set(1.5, 3);
    return tex;
  }, []);
  const sidingTex = useMemo(() => makeSidingTexture("#E6D6B2", "#BBA680"), []);
  const skyTex = useMemo(() => makeSkyTexture("#86C2FF", "#D6ECFF", "#FFE2AE"), []);
  const geoPicket = useMemo(() => new THREE.BoxGeometry(0.12, 0.86, 0.04), []);
  const geoClump = useMemo(() => makeGrassClumpGeometry(10, 0.34, 0.2), []);
  const geoBush = useMemo(() => new THREE.SphereGeometry(1, 9, 7), []);
  const geoBaluster = useMemo(() => new THREE.BoxGeometry(0.055, 0.78, 0.055), []);
  const matPicket = useMemo(() => pbr("paint", "#EFE6D2", { roughness: 0.85, bump: 0.04, repeat: [1, 1], seed: 12, side: THREE.DoubleSide }), []);
  const matClump = useMemo(() => pbr("foliage", "#4E7C40", { roughness: 0.95, bump: 0.05, repeat: [1, 1], seed: 11, side: THREE.DoubleSide }), []);
  const matBush = useMemo(() => pbr("foliage", "#4A823C", { roughness: 0.95, bump: 0.06, repeat: [1, 1], seed: 15 }), []);
  const matBaluster = useMemo(() => pbr("paint", "#EFE6D2", { roughness: 0.8, bump: 0.03, repeat: [1, 2], seed: 4 }), []);
  const porchMood = MOODS.porch_morning;

  const { pickets, balusters, clumps, bushes } = useMemo(() => {
    const p: Xf[] = [];
    for (let x = -13; x <= 13; x += 0.5) p.push({ p: [x, 0.43, 12.4], s: 1 });
    // hero yard side fences
    for (let z = -2.4; z <= 5.6; z += 0.5) {
      p.push({ p: [-5.6, 0.43, z], r: [0, Math.PI / 2, 0], s: 1 });
      p.push({ p: [5.6, 0.43, z], r: [0, Math.PI / 2, 0], s: 1 });
    }
    const b: Xf[] = [];
    for (let z = -2.55; z <= 0.6; z += 0.34) {
      b.push({ p: [-1.86, 0.5, z], s: 1 });
      b.push({ p: [1.86, 0.5, z], s: 1 });
    }
    const t: Xf[] = [];
    const rng = mulberry32(4321);
    for (let i = 0; i < 110; i++) {
      const x = (rng() - 0.5) * 15;
      const z = -2.6 + rng() * 13.5;
      if (Math.abs(x) < 2.2 && z > -3.2 && z < 2.7) continue;
      if (Math.abs(x) < 1.25 && z >= 2.6 && z < 6.7) continue;
      if (Math.abs(z - 8.9) < 2.4) continue;
      t.push({ p: [x, 0, z], r: [0, rng() * 3, 0], s: [0.8 + rng() * 0.75, 0.65 + rng() * 0.7, 0.8 + rng() * 0.75] });
    }
    // rounded shrubs along the hero facade, the walkway and across the street
    const bu: Xf[] = [];
    const spots: Array<[number, number, number]> = [
      [-3.6, -2.5, 0.5], [-2.9, -2.75, 0.42], [3.5, -2.5, 0.52], [2.85, -2.75, 0.44],
      [-2.0, 4.0, 0.46], [2.05, 4.6, 0.5], [-2.2, 6.2, 0.44], [2.3, 7.4, 0.42],
      [-8.4, 13.6, 0.58], [-2.4, 13.8, 0.54], [3.2, 13.7, 0.6], [8.6, 13.5, 0.52],
    ];
    spots.forEach(([x, z, r], i) => {
      bu.push({ p: [x, r * 0.76, z], s: [r * 1.3, r, r * 1.15], c: i % 2 === 0 ? "#4A823C" : "#3E7234" });
    });
    return { pickets: p, balusters: b, clumps: t, bushes: bu };
  }, []);

  const sun = [7, 10, 7] as V3;
  return (
    <group>
      <color attach="background" args={["#FFDCA8"]} />
      <fog attach="fog" args={["#F2DDB4", 24, 72]} />
      <mesh>
        <sphereGeometry args={[80, 24, 14]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* layered warm clouds + pale blue ridge rings for deep parallax distance */}
      <CloudSky mood={porchMood} frame={frame} horizon={-3} />
      <GroundMist mood={porchMood} y={-0.01} area={86} opacity={0.8} seed={53} />
      <HorizonRings mood={porchMood} y={-0.2} seed={19} radii={[[28, 40, 3, 8, porchMood.ridgeColor], [40, 54, 6, 14, porchMood.ridgeFar], [56, 74, 10, 22, porchMood.ridgeFar]]} />
      <Glow position={[14, 16, -34]} size={[22, 22]} rgb="255,236,190" opacity={0.45} />
      <mesh position={[14, 16, -36]}>
        <sphereGeometry args={[2.0, 16, 12]} />
        <meshBasicMaterial color="#FFF6DC" toneMapped={false} />
      </mesh>
      {/* sunlit lawn */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0, 3]} receiveShadow>
        <planeGeometry args={[64, 54]} />
        <meshStandardMaterial {...pbrProps("grass", "#C4D0B8", { roughness: 0.95, bump: 0.05, repeat: [16, 14], seed: 8 })} map={grassTex} />
      </mesh>
      {/* concrete porch slab (top y = 0.06), step, walkway */}
      <mesh position={[0, 0.0, -0.4]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 0.12, 5.4]} />
        <meshStandardMaterial {...pbrProps("stone", "#CFC9BC", { roughness: 0.44, metalness: 0.04, bump: 0.04, repeat: [3, 4], seed: 19 })} map={concreteTex} />
      </mesh>
      <mesh position={[0, -0.015, 2.5]} castShadow receiveShadow>
        <boxGeometry args={[3.8, 0.09, 0.4]} />
        <meshStandardMaterial {...pbrProps("stone", "#B8B2A4", { roughness: 0.52, bump: 0.04, repeat: [3, 1], seed: 19 })} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.041, 4.6]} receiveShadow>
        <planeGeometry args={[1.9, 4.1]} />
        <meshStandardMaterial {...pbrProps("stone", "#C2BCAE", { roughness: 0.46, bump: 0.045, repeat: [2, 4], seed: 19 })} map={walkTex} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 6.2]} receiveShadow>
        <planeGeometry args={[50, 0.9]} />
        <meshStandardMaterial {...pbrProps("stone", "#D6CEBE", { roughness: 0.85, bump: 0.035, repeat: [10, 1], seed: 19 })} />
      </mesh>
      {/* wet sunlit street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.036, 8.9]} receiveShadow>
        <planeGeometry args={[50, 4.4]} />
        <meshStandardMaterial {...pbrProps("asphalt", "#3E4250", { roughness: 0.48, metalness: 0.08, bump: 0.045, repeat: [12, 2], seed: 23 })} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 8.9]}>
        <planeGeometry args={[50, 0.14]} />
        <meshStandardMaterial color="#E8D48A" roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 11.6]} receiveShadow>
        <planeGeometry args={[50, 0.9]} />
        <meshStandardMaterial {...pbrProps("stone", "#D6CEBE", { roughness: 0.85, bump: 0.035, repeat: [10, 1], seed: 19 })} />
      </mesh>
      {/* houses across the street, sunlit */}
      {[[-10.5, 0], [0.5, 1], [11, 2]].map(([x, i]) => (
        <group key={i} position={[x, 0, 17.2]}>
          <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
            <boxGeometry args={[7.0, 3.3, 5.0]} />
            <meshStandardMaterial {...pbrProps("siding", ["#E2C494", "#C6D2B8", "#D8B0A0"][i as number], { roughness: 0.85, bump: 0.055, repeat: [3, 2], seed: 21 })} />
          </mesh>
          <mesh position={[0, 4.1, 0]} rotation={[0, Math.PI / 4, 0]} scale={[5.6, 1.7, 4.1]} castShadow>
            <coneGeometry args={[1, 1, 4, 1]} />
            <meshStandardMaterial {...pbrProps("roof", ["#7A4A3A", "#5A6258", "#6A4A50"][i as number], { roughness: 0.8, bump: 0.09, repeat: [4, 3], seed: 33 })} />
          </mesh>
          <mesh position={[1.9, 4.5, -0.6]}>
            <boxGeometry args={[0.55, 1.5, 0.55]} />
            <meshStandardMaterial color="#B89880" roughness={0.85} />
          </mesh>
          <WindowPane position={[-1.9, 1.85, -2.52]} rotationY={Math.PI} width={0.8} height={1.0} lit={false} />
          <WindowPane position={[1.7, 1.85, -2.52]} rotationY={Math.PI} width={0.8} height={1.0} lit={false} />
          <mesh position={[0.1, 1.05, -2.56]}>
            <boxGeometry args={[0.9, 2.05, 0.08]} />
            <meshStandardMaterial {...pbrProps("wood", "#6A4026", { roughness: 0.62, bump: 0.05, repeat: [1, 2], seed: 31 })} />
          </mesh>
          <ContactShadow position={[0, 0.012, -3.0]} size={[8, 2.2]} opacity={0.4} />
        </group>
      ))}
      {/* rounded leafy trees flanking the house + layered pines along the far street */}
      {[[-4.4, -1.0, 4.6, 1], [4.6, -1.2, 4.8, 2]].map(([x, z, h, k]) => (
        <group key={k} position={[x, 0, z]}>
          <mesh position={[0, h * 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.2, h * 0.62, 8]} />
            <meshStandardMaterial {...pbrProps("bark", "#5A4232", { roughness: 0.9, bump: 0.06, repeat: [1, 2], seed: 5 })} />
          </mesh>
          {[[0, 0.74, 0, 1.0], [-0.55, 0.66, 0.25, 0.78], [0.55, 0.68, -0.2, 0.82], [0.1, 0.9, 0.1, 0.72]].map(([dx, dy, dz, r], i) => (
            <mesh key={i} position={[dx * h * 0.3, dy * h, dz * h * 0.3]} castShadow>
              <sphereGeometry args={[r * h * 0.27, 10, 8]} />
              <meshStandardMaterial {...pbrProps("foliage", ["#4E8A3E", "#3E7A36", "#5A9646", "#43803A"][i], { roughness: 0.95, bump: 0.07, repeat: [1, 1], seed: 11 })} />
            </mesh>
          ))}
        </group>
      ))}
      <Pine position={[-5.6, 0, 13.4]} height={5.0} radius={1.2} color="#2A4A38" />
      <Pine position={[6.4, 0, 13.8]} height={4.6} radius={1.15} color="#2E503C" />
      {/* picket fences + crisp grass clumps + rounded shrubs + evergreen pines */}
      <Instanced geo={geoPicket} mat={matPicket} items={pickets} />
      <Instanced geo={geoClump} mat={matClump} items={clumps} shadow={false} />
      <Instanced geo={geoBush} mat={matBush} items={bushes} />
      <Instanced geo={geoBaluster} mat={matBaluster} items={balusters} />
      <Pine position={[-16.5, 0, 15.4]} height={5.6} radius={1.3} color="#2A4A38" />
      <Pine position={[16.2, 0, 15.8]} height={5.0} radius={1.2} color="#2A4A38" />
      <Pine position={[-5.8, 0, 16.0]} height={4.2} radius={1.05} color="#2E503C" />
      <Pine position={[7.0, 0, 16.2]} height={4.4} radius={1.05} color="#2E503C" />
      {/* streetlamps along the near sidewalk, catching the morning sun */}
      {[-4.6, 5.2].map((x) => (
        <group key={x} position={[x, 0, 6.55]}>
          <mesh position={[0, 1.7, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.075, 3.4, 8]} />
            <meshStandardMaterial {...pbrProps("metal", "#1C1F28", { roughness: 0.55, metalness: 0.45, bump: 0.025, repeat: [1, 2], seed: 9 })} />
          </mesh>
          <mesh position={[0, 3.44, 0]}>
            <sphereGeometry args={[0.18, 12, 10]} />
            <meshStandardMaterial color="#FFF0CC" emissive="#FFE2A8" emissiveIntensity={0.45} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {/* hero house facade, porch roof, posts, railings, door, window */}
      <mesh position={[0, 1.6, -3.24]} castShadow receiveShadow>
        <boxGeometry args={[9.0, 3.2, 0.26]} />
        <meshStandardMaterial {...pbrProps("siding", "#ffffff", { roughness: 0.85, bump: 0.055, repeat: [4, 2], seed: 21 })} map={sidingTex} />
      </mesh>
      <mesh position={[0, 3.22, -3.1]} castShadow>
        <boxGeometry args={[9.2, 0.18, 0.36]} />
        <meshStandardMaterial {...pbrProps("paint", "#F4EAD2", { roughness: 0.7, bump: 0.03, repeat: [3, 1], seed: 4 })} />
      </mesh>
      <mesh position={[0, 3.7, -4.4]} rotation={[0, Math.PI / 4, 0]} scale={[7.4, 2.0, 5.6]} castShadow>
        <coneGeometry args={[1, 1, 4, 1]} />
        <meshStandardMaterial {...pbrProps("roof", "#7A4A38", { roughness: 0.8, bump: 0.085, repeat: [4, 3], seed: 33 })} />
      </mesh>
      {[-4.5, 4.5].map((x) => (
        <mesh key={x} position={[x, 1.6, -3.08]}>
          <boxGeometry args={[0.14, 3.2, 0.06]} />
          <meshStandardMaterial {...pbrProps("paint", "#F4EAD2", { roughness: 0.7, bump: 0.03, repeat: [3, 1], seed: 4 })} />
        </mesh>
      ))}
      <DoorFrame position={[0, 0.06, -3.08]} width={1.0} height={2.15} doorColor="#7A4A26" open={0.55} />
      {/* interior dark behind the open door + warm glow */}
      <mesh position={[0, 1.2, -3.42]}>
        <planeGeometry args={[1.2, 2.3]} />
        <meshBasicMaterial color="#3A2A1C" toneMapped={false} />
      </mesh>
      <WindowPane position={[-1.85, 1.78, -3.07]} width={0.85} height={1.1} lit={false} />
      <WindowPane position={[1.85, 1.78, -3.07]} width={0.85} height={1.1} lit={false} />
      {[[-2.44, 0], [-1.26, 1], [1.26, 0], [2.44, 1]].map(([x], i) => (
        <mesh key={i} position={[x, 1.78, -3.05]}>
          <boxGeometry args={[0.2, 1.2, 0.05]} />
          <meshStandardMaterial color="#3E6A62" roughness={0.7} />
        </mesh>
      ))}
      {/* porch posts, beams, roof, railings */}
      {[-1.86, 1.86].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.42, 0.9]} castShadow>
            <boxGeometry args={[0.17, 2.72, 0.17]} />
            <meshStandardMaterial {...pbrProps("paint", "#F2E8D2", { roughness: 0.7, bump: 0.03, repeat: [1, 2], seed: 4 })} />
          </mesh>
          <mesh position={[x, 0.92, -1.05]} castShadow>
            <boxGeometry args={[0.11, 0.1, 3.95]} />
            <meshStandardMaterial {...pbrProps("paint", "#F2E8D2", { roughness: 0.7, bump: 0.03, repeat: [1, 2], seed: 4 })} />
          </mesh>
          <mesh position={[x, 0.15, -1.05]}>
            <boxGeometry args={[0.09, 0.08, 3.95]} />
            <meshStandardMaterial color="#E6DCC4" roughness={0.7} />
          </mesh>
          <mesh position={[x, 1.42, 0.9]} castShadow>
            <boxGeometry args={[0.24, 0.14, 0.24]} />
            <meshStandardMaterial {...pbrProps("paint", "#F2E8D2", { roughness: 0.7, bump: 0.03, repeat: [1, 2], seed: 4 })} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.72, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[8.4, 0.2, 4.3]} />
        <meshStandardMaterial {...pbrProps("wood", "#7A4A38", { roughness: 0.78, bump: 0.05, repeat: [4, 2], seed: 41 })} />
      </mesh>
      <mesh position={[0, 2.84, 0.98]}>
        <boxGeometry args={[8.6, 0.24, 0.14]} />
        <meshStandardMaterial {...pbrProps("paint", "#F2E8D2", { roughness: 0.7, bump: 0.03, repeat: [1, 2], seed: 4 })} />
      </mesh>
      {/* porch swing / bench against the wall for lived-in dressing */}
      <mesh position={[-1.15, 0.42, -2.72]} castShadow>
        <boxGeometry args={[1.15, 0.08, 0.42]} />
        <meshStandardMaterial {...pbrProps("wood", "#7A4A2C", { roughness: 0.72, bump: 0.05, repeat: [2, 1], seed: 41 })} />
      </mesh>
      <mesh position={[-1.15, 0.72, -2.9]} castShadow>
        <boxGeometry args={[1.15, 0.5, 0.08]} />
        <meshStandardMaterial {...pbrProps("wood", "#7A4A2C", { roughness: 0.72, bump: 0.05, repeat: [2, 1], seed: 41 })} />
      </mesh>
      <ContactShadow position={[-1.15, 0.065, -2.72]} size={[1.5, 0.8]} opacity={0.45} />
      {/* doormat */}
      <mesh position={[0, 0.075, -2.45]}>
        <boxGeometry args={[0.95, 0.03, 0.56]} />
        <meshStandardMaterial {...pbrProps("fabric", "#5A6A3A", { roughness: 0.95, bump: 0.05, repeat: [1, 1], seed: 16 })} />
      </mesh>

      {/* wet concrete pad joining the porch step and the walkway under the last print */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.042, 1.9]} receiveShadow>
        <planeGeometry args={[2.0, 1.5]} />
        <meshStandardMaterial {...pbrProps("stone", "#BEB8AA", { roughness: 0.42, bump: 0.045, repeat: [2, 2], seed: 19 })} map={walkTex} />
      </mesh>
      {/* JETT: grounded on the concrete porch, shoe soles flush at y = 0.06 */}
      <DressedCharacter def={JETT_DEF} position={[-0.2, 0.06, 0.85]} rotationY={0} frame={frame} expression={shot.expression} idle={0.5} />
      {/* ONE muddy-amber boot print only: heel toward the door, toe pointing OUT toward the street (+Z) */}
      <BootPrint position={[0.3, 0.063, 1.74]} rotationY={0.04} scale={1.0} side="R" color="#5A4630" emissive="#FFB347" emissiveIntensity={0.45} glow opacity={0.95} />
      <ContactShadow position={[0.3, 0.061, 1.74]} size={[0.34, 0.52]} opacity={0.3} />
      {/* sun shafts + tiny warm dust motes confined to the beam */}
      <LightShaft from={[8, 9, 4]} to={[-1.2, 0.06, 1.2]} radius={1.8} color="#FFE6B0" opacity={0.045} />
      <LightShaft from={[8, 9, 4]} to={[0.6, 0.06, 3.4]} radius={1.2} color="#FFF0CC" opacity={0.035} />
      <Drift frame={frame} center={[1.3, 0, 2.2]} area={[5, 0, 4]} yRange={[0.25, 2.8]} count={22} seed={63} fall={0.08} sway={0.5} size={0.018} color="#FFF2D8" opacity={0.32} additive />

      {/* golden morning lighting: rich, low key so siding, railing, concrete and jacket stay crisp */}
      <hemisphereLight color="#FFF2DC" groundColor="#8A7A4A" intensity={0.72} />
      <directionalLight position={sun} color="#FFE4B4" intensity={1.7} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-camera-far={40} />
      <directionalLight position={[-6, 6, -5]} color="#BFD8FF" intensity={0.45} />
      <directionalLight position={[2, 4, -6]} color="#FFD9A0" intensity={0.55} />
      <pointLight position={[0, 2.2, 0.6]} color="#FFE6B8" intensity={2.0} distance={12} decay={2} />
    </group>
  );
};
