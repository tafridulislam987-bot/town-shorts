import React, { useMemo } from "react";
import * as THREE from "three";
import { FPS } from "../styleConfig";
import type { Shot } from "./shots";
import { Baseboard, DoorFrame, DressedCharacter, FramedArt, RESIDENT_DEF, SwitchPlate } from "./actors";
import { BareFoot, BootPrint, BranchTree, ContactShadow, Drift, Glow, LightShaft, WindowPane, type V3 } from "./world";
import {
  makeConcreteTexture,
  makePlasterTexture,
  makeRingAlphaTexture,
  makeSidingTexture,
  makeSkyTexture,
  makeSplatGrassTexture,
  makeTileTexture,
  makeWoodPlankTexture,
} from "./roomTextures";

export type SceneProps = { frame: number; shot: Shot; progress: number };

const CEIL = 2.9;

// ===========================================================================
// hallway_intro — dark night hallway, glowing amber prints on a runner rug
// ===========================================================================
export const HallwayIntro: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#20130C", "#5C3A24"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1C2742", "#2C3A5E"), []);
  const printZ = [1.75, 1.1, 0.45, -0.2, -0.85, -1.5, -2.15, -2.8, -3.4];
  const reveal = shot.beat === "hall_low" ? Math.floor(progress * printZ.length) + 2 : printZ.length;
  const dustOn = shot.beat !== "hall_wide";
  return (
    <group>
      <color attach="background" args={["#080D1E"]} />
      {/* floor, ceiling, walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <planeGeometry args={[2.8, 8.2]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} />
      </mesh>
      <mesh position={[0, CEIL, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 8.2]} />
        <meshStandardMaterial color="#141B2E" roughness={0.9} />
      </mesh>
      <mesh position={[0, CEIL / 2, -5]} castShadow receiveShadow>
        <boxGeometry args={[2.8, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-1.4, CEIL / 2, -1]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 8.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.4, CEIL / 2, -1]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 8.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* wainscot + baseboards */}
      {[-1.33, 1.33].map((x) => (
        <mesh key={x} position={[x, 0.5, -1]}>
          <boxGeometry args={[0.03, 0.9, 8.0]} />
          <meshStandardMaterial color="#28324E" roughness={0.8} />
        </mesh>
      ))}
      <Baseboard position={[-1.32, 0.07, -1]} length={8} rotationY={Math.PI / 2} />
      <Baseboard position={[1.32, 0.07, -1]} length={8} rotationY={Math.PI / 2} />
      <Baseboard position={[0, 0.07, -4.93]} length={2.7} />
      {/* framed closed bedroom door */}
      <DoorFrame position={[0, 0, -4.92]} doorColor="#4A2E1C" open={0} />
      {/* runner rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -1.1]} receiveShadow>
        <planeGeometry args={[1.0, 7.0]} />
        <meshStandardMaterial color="#6A2020" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -1.1]}>
        <planeGeometry args={[0.78, 6.8]} />
        <meshStandardMaterial color="#7E2A26" roughness={0.95} />
      </mesh>
      {/* framed art + light switch + wall sconce */}
      <FramedArt position={[1.32, 1.72, -1.3]} rotationY={-Math.PI / 2} kind={0} />
      <FramedArt position={[1.32, 1.72, -3.1]} rotationY={-Math.PI / 2} kind={1} />
      <FramedArt position={[-1.32, 1.75, -1.0]} rotationY={Math.PI / 2} kind={2} />
      <SwitchPlate position={[1.31, 1.25, -4.35]} rotationY={-Math.PI / 2} />
      {/* warm sconce on the left wall */}
      <mesh position={[-1.28, 2.0, -2.4]}>
        <boxGeometry args={[0.08, 0.2, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[-1.2, 2.02, -2.4]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial color="#FFD79A" toneMapped={false} />
      </mesh>
      <Glow position={[-1.08, 2.02, -2.4]} size={[1.8, 1.8]} rgb="255,190,110" opacity={0.34} />
      <pointLight position={[-0.55, 2.0, -2.4]} color="#FFC27A" intensity={2.7} distance={10} decay={2} />
      {/* cool moonlight window on the left wall */}
      <mesh position={[-1.33, 1.8, 0.9]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 1.1]} />
        <meshBasicMaterial color="#4A6AB0" toneMapped={false} />
      </mesh>
      <Glow position={[-1.28, 1.8, 0.9]} size={[2.0, 2.2]} rgb="110,150,255" opacity={0.3} rotation={[0, Math.PI / 2, 0]} />
      <LightShaft from={[-1.3, 2.1, 0.9]} to={[0.6, 0.03, -0.6]} radius={0.7} color="#7FA0FF" opacity={0.05} />
      <pointLight position={[-0.5, 1.7, 0.8]} color="#7FA0FF" intensity={2.0} distance={10} decay={2} />
      {/* glowing amber boot prints marching to the door */}
      {printZ.map((z, i) => {
        if (i > reveal) return null;
        const last = i === printZ.length - 1;
        return (
          <BootPrint
            key={i}
            position={[i % 2 === 0 ? -0.16 : 0.16, 0.03, z]}
            rotationY={Math.PI + (i % 2 === 0 ? 0.07 : -0.06)}
            scale={0.82}
            side={i % 2 === 0 ? "L" : "R"}
            color="#3A1E08"
            emissive="#FF9A3C"
            emissiveIntensity={last ? 1.1 : 0.75}
            glow
            opacity={i > reveal - 2 && shot.beat === "hall_low" ? 0.75 : 1 - i * 0.05}
          />
        );
      })}
      <pointLight position={[0, 0.7, -1.2]} color="#FFAE58" intensity={2.1} distance={10} decay={2} />
      {dustOn && <Drift frame={frame} center={[0, 0, -1.4]} area={[2.2, 0, 5.5]} yRange={[0.15, 2.2]} count={14} seed={31} fall={0.08} sway={0.25} size={0.045} color="#FFC27A" opacity={0.55} additive />}
      <Drift frame={frame} center={[0, 0, -0.5]} area={[2.4, 0, 3.5]} yRange={[0.2, 1.6]} count={8} seed={77} fall={-0.06} sway={0.3} size={0.07} color="#E8A24A" opacity={0.6} />
    </group>
  );
};

// ===========================================================================
// kitchen_fridge — enclosed kitchen, fridge swings open, warm spill on prints
// ===========================================================================
export const KitchenFridge: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const floorTex = useMemo(() => makeTileTexture("#C9C2B2", "#B0A793", "#6E695E"), []);
  const wallTex = useMemo(() => makePlasterTexture("#2A3550", "#3A4868"), []);
  const backsplashTex = useMemo(() => makeTileTexture("#D8D2C4", "#C4BCAA", "#8A8478"), []);
  const printsClose = shot.beat === "kitchen_prints";
  // Door swings open right on "Opening the fridge" and stays open for the print beat.
  const easeOut = 1 - Math.pow(1 - Math.min(1, progress * 1.15), 2.2);
  const doorAngle = printsClose ? 1.42 : 0.06 + easeOut * 1.36;
  const spill = printsClose ? 1 : Math.min(1, 0.25 + easeOut * 0.95);
  return (
    <group>
      <color attach="background" args={["#0A1022"]} />
      {/* tiled floor + walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.7]} receiveShadow>
        <planeGeometry args={[5.4, 6.2]} />
        <meshStandardMaterial map={floorTex} roughness={0.42} metalness={0.04} />
      </mesh>
      <mesh position={[0, CEIL / 2, -2.4]} receiveShadow>
        <boxGeometry args={[5.4, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-2.7, CEIL / 2, 0.7]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 6.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[2.7, CEIL / 2, 0.7]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 6.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, CEIL, 0.7]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.4, 6.2]} />
        <meshStandardMaterial color="#1C2538" roughness={0.9} />
      </mesh>
      {/* backsplash */}
      <mesh position={[1.5, 1.22, -2.33]}>
        <planeGeometry args={[2.3, 0.56]} />
        <meshStandardMaterial map={backsplashTex} roughness={0.5} />
      </mesh>
      {/* base cabinets + counter (back wall, right of fridge) */}
      <mesh position={[1.55, 0.46, -2.02]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.9, 0.68]} />
        <meshStandardMaterial color="#43647A" roughness={0.55} />
      </mesh>
      {[0.72, 1.55, 2.38].map((x) => (
        <React.Fragment key={x}>
          <mesh position={[x, 0.48, -1.67]}>
            <boxGeometry args={[0.72, 0.72, 0.03]} />
            <meshStandardMaterial color="#36566C" roughness={0.55} />
          </mesh>
          <mesh position={[x + 0.26, 0.72, -1.64]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial color="#C99B47" metalness={0.85} roughness={0.25} />
          </mesh>
        </React.Fragment>
      ))}
      <mesh position={[1.55, 0.94, -2.0]} castShadow receiveShadow>
        <boxGeometry args={[2.3, 0.06, 0.76]} />
        <meshStandardMaterial color="#23262E" roughness={0.32} metalness={0.1} />
      </mesh>
      {/* upper cabinets */}
      <mesh position={[1.55, 2.22, -2.2]} castShadow>
        <boxGeometry args={[2.2, 0.72, 0.4]} />
        <meshStandardMaterial color="#43647A" roughness={0.55} />
      </mesh>
      {[0.72, 1.55, 2.38].map((x) => (
        <mesh key={x} position={[x, 2.22, -1.99]}>
          <boxGeometry args={[0.7, 0.66, 0.03]} />
          <meshStandardMaterial color="#36566C" roughness={0.55} />
        </mesh>
      ))}
      {/* right-wall counter + drawers */}
      <mesh position={[2.42, 0.45, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.88, 2.8]} />
        <meshStandardMaterial color="#43647A" roughness={0.55} />
      </mesh>
      <mesh position={[2.4, 0.92, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.06, 2.9]} />
        <meshStandardMaterial color="#23262E" roughness={0.32} metalness={0.1} />
      </mesh>
      {[-1.0, -0.3, 0.4, 1.1].map((z) => (
        <React.Fragment key={z}>
          <mesh position={[2.15, 0.46, z]}>
            <boxGeometry args={[0.03, 0.72, 0.62]} />
            <meshStandardMaterial color="#36566C" roughness={0.55} />
          </mesh>
          <mesh position={[2.12, 0.7, z + 0.22]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial color="#C99B47" metalness={0.85} roughness={0.25} />
          </mesh>
        </React.Fragment>
      ))}
      {/* kettle + fruit bowl props on the counter */}
      <mesh position={[0.75, 1.06, -1.98]} castShadow>
        <cylinderGeometry args={[0.11, 0.14, 0.2, 14]} />
        <meshStandardMaterial color="#B8BEC8" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[1.9, 1.0, -1.98]} castShadow>
        <cylinderGeometry args={[0.2, 0.13, 0.09, 16]} />
        <meshStandardMaterial color="#D8D0C0" roughness={0.5} />
      </mesh>
      {[[1.82, 1.08, -1.98, "#C84A3A"], [1.96, 1.09, -1.94, "#D8A03A"], [1.9, 1.1, -2.05, "#7AA04A"]].map(([x, y, z, c], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]} castShadow>
          <sphereGeometry args={[0.07, 12, 10]} />
          <meshStandardMaterial color={c as string} roughness={0.55} />
        </mesh>
      ))}
      {/* hanging pendant over the counter */}
      <mesh position={[1.5, 2.55, -1.2]}>
        <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
        <meshStandardMaterial color="#1A1A20" />
      </mesh>
      <mesh position={[1.5, 2.2, -1.2]}>
        <coneGeometry args={[0.26, 0.24, 18, 1, true]} />
        <meshStandardMaterial color="#C99B47" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[1.5, 2.12, -1.2]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshBasicMaterial color="#FFE2A8" toneMapped={false} />
      </mesh>
      <Glow position={[1.5, 2.1, -1.2]} size={[1.6, 1.6]} rgb="255,196,120" opacity={0.34} />
      <pointLight position={[1.5, 2.05, -1.1]} color="#FFC27A" intensity={2.7} distance={10} decay={2} />

      {/* FRIDGE: hollow shell (back, sides, top, bottom) so the lit interior reads */}
      <mesh position={[-0.95, 1.05, -2.36]} castShadow receiveShadow>
        <boxGeometry args={[0.95, 2.06, 0.08]} />
        <meshStandardMaterial color="#C6CCD8" roughness={0.34} metalness={0.5} />
      </mesh>
      {[-1.385, -0.515].map((x) => (
        <mesh key={x} position={[x, 1.05, -2.02]} castShadow receiveShadow>
          <boxGeometry args={[0.08, 2.06, 0.66]} />
          <meshStandardMaterial color="#C6CCD8" roughness={0.34} metalness={0.5} />
        </mesh>
      ))}
      {[2.04, 0.06].map((y) => (
        <mesh key={y} position={[-0.95, y, -2.02]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.08, 0.66]} />
          <meshStandardMaterial color="#C6CCD8" roughness={0.34} metalness={0.5} />
        </mesh>
      ))}
      {/* freezer / fridge divider shelf inside the cavity */}
      <mesh position={[-0.95, 1.4, -2.06]}>
        <boxGeometry args={[0.78, 0.045, 0.44]} />
        <meshStandardMaterial color="#D8DEE8" roughness={0.45} metalness={0.2} />
      </mesh>
      {[-1.3, -0.6].map((x) => (
        <mesh key={x} position={[x, 0.03, -1.72]}>
          <boxGeometry args={[0.12, 0.06, 0.1]} />
          <meshStandardMaterial color="#14161C" roughness={0.6} />
        </mesh>
      ))}
      {/* glowing interior: cold-warm freezer back, fridge back, top light strip */}
      <mesh position={[-0.95, 1.65, -2.3]}>
        <boxGeometry args={[0.78, 0.6, 0.04]} />
        <meshBasicMaterial color="#FFE4B8" toneMapped={false} />
      </mesh>
      <mesh position={[-0.95, 0.85, -2.3]}>
        <boxGeometry args={[0.78, 0.9, 0.04]} />
        <meshBasicMaterial color="#FFD596" toneMapped={false} />
      </mesh>
      <mesh position={[-0.95, 1.985, -1.95]}>
        <boxGeometry args={[0.7, 0.04, 0.07]} />
        <meshBasicMaterial color="#FFF2D2" toneMapped={false} />
      </mesh>
      {/* interior shelves with groceries */}
      {[0.62, 1.02, 1.44, 1.78].map((y) => (
        <mesh key={y} position={[-0.95, y, -2.06]}>
          <boxGeometry args={[0.78, 0.03, 0.44]} />
          <meshStandardMaterial color="#E8ECF2" roughness={0.4} />
        </mesh>
      ))}
      {[[-1.18, 0.76, "#E8E2D2", 0.12, 0.22], [-0.98, 0.74, "#C85A4A", 0.14, 0.2], [-0.76, 0.78, "#8AB07A", 0.15, 0.24], [-1.15, 1.18, "#D8C8A8", 0.14, 0.26], [-0.85, 1.16, "#7A9AC0", 0.12, 0.22], [-0.68, 1.2, "#D8A03A", 0.13, 0.22], [-1.05, 1.6, "#C85A4A", 0.16, 0.2], [-0.78, 1.62, "#8AB07A", 0.15, 0.18]].map(([x, y, c, w, h], i) => (
        <mesh key={i} position={[x as number, y as number, -2.08]}>
          <boxGeometry args={[w as number, h as number, 0.12]} />
          <meshStandardMaterial color={c as string} roughness={0.6} />
        </mesh>
      ))}
      <pointLight position={[-0.9, 1.15, -1.4]} color="#FFD29A" intensity={2.0 + spill * 2.8} distance={9} decay={2} />
      {/* door group: freezer door above, fridge door below, seam, gasket, two steel handles, door bins */}
      <group position={[-1.425, 0, -1.62]} rotation={[0, -doorAngle, 0]}>
        <mesh position={[0.475, 1.72, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.62, 0.075]} />
          <meshStandardMaterial color="#D4DAE4" roughness={0.32} metalness={0.5} />
        </mesh>
        <mesh position={[0.475, 0.71, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 1.28, 0.075]} />
          <meshStandardMaterial color="#D4DAE4" roughness={0.32} metalness={0.5} />
        </mesh>
        {/* freezer / fridge door seam */}
        <mesh position={[0.475, 1.38, 0.005]}>
          <boxGeometry args={[0.955, 0.045, 0.092]} />
          <meshStandardMaterial color="#262A32" roughness={0.6} />
        </mesh>
        {/* rubber gasket on the inner face */}
        <mesh position={[0.475, 1.06, -0.045]}>
          <boxGeometry args={[0.88, 1.94, 0.02]} />
          <meshStandardMaterial color="#6E747E" roughness={0.7} />
        </mesh>
        {/* two metallic handles on standoffs */}
        {[{ y: 1.7, h: 0.32 }, { y: 0.98, h: 0.62 }].map(({ y, h }) => (
          <group key={y}>
            {[y - h * 0.3, y + h * 0.3].map((sy) => (
              <mesh key={sy} position={[0.86, sy, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.014, 0.014, 0.07, 8]} />
                <meshStandardMaterial color="#B8C0CC" metalness={0.85} roughness={0.22} />
              </mesh>
            ))}
            <mesh position={[0.86, y, 0.1]} castShadow>
              <cylinderGeometry args={[0.025, 0.025, h, 12]} />
              <meshStandardMaterial color="#C4CCD8" metalness={0.9} roughness={0.18} />
            </mesh>
          </group>
        ))}
        {/* inner door bins + a carton and jug */}
        {[1.74, 1.02, 0.52, 0.2].map((y) => (
          <mesh key={y} position={[0.475, y, -0.075]}>
            <boxGeometry args={[0.78, 0.12, 0.06]} />
            <meshStandardMaterial color="#C8D0DC" roughness={0.4} />
          </mesh>
        ))}
        <mesh position={[0.3, 1.66, -0.11]}>
          <boxGeometry args={[0.13, 0.22, 0.1]} />
          <meshStandardMaterial color="#F2EEE2" roughness={0.6} />
        </mesh>
        <mesh position={[0.64, 0.98, -0.11]}>
          <boxGeometry args={[0.14, 0.2, 0.1]} />
          <meshStandardMaterial color="#7AA0C8" roughness={0.6} />
        </mesh>
      </group>
      {/* warm volumetric spill onto the floor */}
      <LightShaft from={[-0.85, 1.35, -1.75]} to={[-0.42, 0.02, -0.8]} radius={0.9} color="#FFD9A0" opacity={0.055 * spill} />
      <Glow position={[-0.4, 0.03, -0.85]} size={[2.3, 2.0]} rgb="255,196,120" opacity={0.3 * spill} rotation={[-Math.PI / 2, 0, 0]} />
      {/* two sculpted boot prints in the fridge spill, toes toward the fridge */}
      <BootPrint position={[-0.55, 0.02, -0.95]} rotationY={Math.PI - 0.08} scale={1.05} side="L" color="#3A2412" emissive="#FF9A3C" emissiveIntensity={0.42 + spill * 0.28} glow />
      <BootPrint position={[-0.2, 0.02, -0.74]} rotationY={Math.PI + 0.1} scale={1.05} side="R" color="#3A2412" emissive="#FF9A3C" emissiveIntensity={0.42 + spill * 0.28} glow />
      {printsClose && <Drift frame={frame} center={[-0.4, 0.1, -0.8]} area={[1.2, 0, 0.8]} yRange={[0.05, 1.0]} count={10} seed={12} fall={0.05} sway={0.2} size={0.04} color="#FFD9A0" opacity={0.6} additive />}
      <ContactShadow position={[-0.95, 0.006, -1.95]} size={[1.4, 1.1]} opacity={0.55} />
      <ContactShadow position={[1.55, 0.006, -1.9]} size={[2.5, 1.1]} opacity={0.45} />
    </group>
  );
};

// ===========================================================================
// porch_night — bracketed lantern clicks on over the doormat and street
// ===========================================================================
export const PorchNight: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const grassTex = useMemo(() => makeSplatGrassTexture("night"), []);
  const concreteTex = useMemo(() => makeConcreteTexture("#8A867C"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#6A4A30", "#3A2418", "#8A6444"), []);
  const sidingTex = useMemo(() => makeSidingTexture("#4E5B80", "#36405E"), []);
  const skyTex = useMemo(() => makeSkyTexture("#080E22", "#1B2A58", "#4A4468"), []);
  const lampOn = shot.beat === "porch_on" ? progress > 0.2 : true;
  const lampK = shot.beat === "porch_on" ? Math.min(1, Math.max(0, (progress - 0.2) / 0.12)) : 1;
  const printGlow = lampK;
  return (
    <group>
      <color attach="background" args={["#0A1024"]} />
      <fog attach="fog" args={["#0D1630", 16, 46]} />
      {/* sky dome */}
      <mesh>
        <sphereGeometry args={[70, 24, 14]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh position={[10, 16, -34]}>
        <sphereGeometry args={[1.5, 16, 12]} />
        <meshBasicMaterial color="#EAF0FF" toneMapped={false} />
      </mesh>
      <Glow position={[10, 16, -32]} size={[12, 12]} rgb="170,190,255" opacity={0.4} />
      {/* lawn, sidewalk, wet street */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 4]} receiveShadow>
        <planeGeometry args={[44, 34]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 6.9]} receiveShadow>
        <planeGeometry args={[40, 0.7]} />
        <meshStandardMaterial color="#60667A" roughness={0.8} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 9.3]} receiveShadow>
        <planeGeometry args={[40, 4.2]} />
        <meshStandardMaterial color="#1E2232" roughness={0.32} metalness={0.15} />
      </mesh>
      {/* opposite side of the street: lit neighbor houses, trees, streetlamp */}
      {[[-9, 0], [0.5, 1], [9.5, 2]].map(([x, i]) => (
        <group key={i} position={[x, 0, 16.5]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <boxGeometry args={[6.4, 3.2, 4.8]} />
            <meshStandardMaterial color={["#3B4A6E", "#4C3E62", "#3E5248"][i as number]} roughness={0.85} />
          </mesh>
          <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]} scale={[5.2, 1.5, 4.0]}>
            <coneGeometry args={[1, 1, 4, 1]} />
            <meshStandardMaterial color="#33293A" roughness={0.8} />
          </mesh>
          <WindowPane position={[-1.6, 1.8, -2.42]} rotationY={Math.PI} width={0.7} height={0.95} lit={i !== 1} />
          <WindowPane position={[1.5, 1.8, -2.42]} rotationY={Math.PI} width={0.7} height={0.95} lit />
          <mesh position={[0.1, 1.0, -2.44]}>
            <boxGeometry args={[0.8, 1.95, 0.06]} />
            <meshStandardMaterial color="#4A2A1A" roughness={0.6} />
          </mesh>
        </group>
      ))}
      <BranchTree position={[-4.8, 0, 13.0]} height={4.2} seed={51} color="#2A262E" />
      <BranchTree position={[5.0, 0, 13.4]} height={4.0} seed={53} color="#2A262E" />
      <BranchTree position={[-3.9, 0, 0.2]} height={3.6} seed={57} color="#3A2E2A" />
      {/* streetlamp across the road */}
      <mesh position={[3.4, 1.7, 7.0]} castShadow>
        <cylinderGeometry args={[0.055, 0.08, 3.4, 8]} />
        <meshStandardMaterial color="#14161F" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[3.4, 3.46, 7.0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 6]} />
        <meshStandardMaterial color="#14161F" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[3.12, 3.38, 7.0]}>
        <sphereGeometry args={[0.18, 12, 10]} />
        <meshBasicMaterial color="#FFD899" toneMapped={false} />
      </mesh>
      <Glow position={[3.12, 3.36, 7.0]} size={[2.8, 2.8]} rgb="255,196,120" opacity={0.34} />
      <LightShaft from={[3.12, 3.34, 7.0]} to={[3.0, 0.03, 7.2]} radius={1.5} color="#FFC27A" opacity={0.04} />
      <Glow position={[3.12, 0.02, 7.0]} size={[5.5, 5.5]} rgb="255,190,112" opacity={0.2} rotation={[-Math.PI / 2, 0, 0]} />
      <pointLight position={[3.12, 3.2, 7.0]} color="#FFC27A" intensity={3.6} distance={14} decay={2} />

      {/* hero house facade */}
      <mesh position={[0, 1.5, -2.74]} castShadow receiveShadow>
        <boxGeometry args={[6.6, 3.0, 0.26]} />
        <meshStandardMaterial map={sidingTex} roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.58, -2.6]} castShadow>
        <boxGeometry args={[6.8, 0.16, 0.34]} />
        <meshStandardMaterial color="#E6DCC8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 3.0, -2.9]} rotation={[0, Math.PI / 4, 0]} scale={[5.4, 1.6, 4.2]} castShadow>
        <coneGeometry args={[1, 1, 4, 1]} />
        <meshStandardMaterial color="#33293A" roughness={0.8} />
      </mesh>
      {[-3.32, 3.32].map((x) => (
        <mesh key={x} position={[x, 1.5, -2.6]}>
          <boxGeometry args={[0.12, 3.0, 0.06]} />
          <meshStandardMaterial color="#E6DCC8" roughness={0.7} />
        </mesh>
      ))}
      {/* windows with cream mullions */}
      <WindowPane position={[-2.05, 1.55, -2.59]} width={0.8} height={1.15} />
      <WindowPane position={[2.05, 1.55, -2.59]} width={0.8} height={1.15} />
      {/* front door */}
      <DoorFrame position={[0, 0, -2.6]} doorColor="#4A2A1A" open={0} width={0.95} height={2.1} />
      {/* porch deck, steps, follow-on path */}
      <mesh position={[0, 0.1, -1.15]} castShadow receiveShadow>
        <boxGeometry args={[5.4, 0.2, 2.9]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.05, 0.57]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.1, 0.56]} />
        <meshStandardMaterial map={woodTex} roughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 3.9]} receiveShadow>
        <planeGeometry args={[1.9, 5.8]} />
        <meshStandardMaterial map={concreteTex} color="#B4B0A6" roughness={0.3} metalness={0.05} />
      </mesh>
      {/* doormat */}
      <mesh position={[0, 0.215, -1.95]} receiveShadow>
        <boxGeometry args={[0.95, 0.03, 0.56]} />
        <meshStandardMaterial color="#7A2A24" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.232, -1.95]}>
        <boxGeometry args={[0.78, 0.012, 0.4]} />
        <meshStandardMaterial color="#8E3A30" roughness={0.95} />
      </mesh>
      {/* porch columns, railing, roof */}
      {[-2.42, 2.42].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.42, 0.02]} castShadow>
            <boxGeometry args={[0.16, 2.5, 0.16]} />
            <meshStandardMaterial color="#E8E0CE" roughness={0.7} />
          </mesh>
          <mesh position={[x, 0.95, -1.15]} castShadow>
            <boxGeometry args={[0.1, 0.1, 2.7]} />
            <meshStandardMaterial color="#E8E0CE" roughness={0.7} />
          </mesh>
          {[-2.2, -1.7, -1.2, -0.7, -0.2].map((z) => (
            <mesh key={z} position={[x, 0.55, z]}>
              <boxGeometry args={[0.06, 0.8, 0.06]} />
              <meshStandardMaterial color="#E8E0CE" roughness={0.7} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 2.74, -1.05]} castShadow>
        <boxGeometry args={[5.8, 0.18, 3.0]} />
        <meshStandardMaterial color="#33293A" roughness={0.78} />
      </mesh>
      {/* low hedge along the path */}
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 0.28, 2.4]} castShadow>
          <boxGeometry args={[1.2, 0.56, 3.6]} />
          <meshStandardMaterial color="#25402E" roughness={0.95} />
        </mesh>
      ))}
      {/* BRACKETED LANTERN: wall plate, bracket arm, cap, housing, glass */}
      <mesh position={[0.82, 2.08, -2.5]} castShadow>
        <boxGeometry args={[0.15, 0.24, 0.05]} />
        <meshStandardMaterial color="#1E1610" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0.82, 2.18, -2.38]} castShadow>
        <boxGeometry args={[0.045, 0.045, 0.26]} />
        <meshStandardMaterial color="#1E1610" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0.82, 2.1, -2.36]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.17, 0.14, 4, 1]} />
        <meshStandardMaterial color="#1E1610" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0.82, 1.95, -2.36]} castShadow>
        <boxGeometry args={[0.22, 0.06, 0.22]} />
        <meshStandardMaterial color="#1E1610" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0.82, 1.78, -2.36]}>
        <boxGeometry args={[0.2, 0.05, 0.2]} />
        <meshStandardMaterial color="#1E1610" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0.82, 1.92, -2.36]}>
        <boxGeometry args={[0.13, 0.2, 0.13]} />
        <meshStandardMaterial color="#FFE6B2" emissive="#FFCB77" emissiveIntensity={0.1 + lampK * 1.9} toneMapped={false} />
      </mesh>
      {[-0.075, 0.075].map((dx) => (
        <mesh key={dx} position={[0.82 + dx, 1.92, -2.29]}>
          <boxGeometry args={[0.018, 0.21, 0.018]} />
          <meshStandardMaterial color="#1E1610" roughness={0.55} />
        </mesh>
      ))}
      {[-0.075, 0.075].map((dz) => (
        <mesh key={dz} position={[0.82, 1.92, -2.36 + dz]}>
          <boxGeometry args={[0.22, 0.21, 0.018]} />
          <meshStandardMaterial color="#1E1610" roughness={0.55} />
        </mesh>
      ))}
      <Glow position={[0.82, 1.9, -2.2]} size={[2.8, 2.8]} rgb="255,190,110" opacity={0.05 + lampK * 0.3} />
      {/* soft radial bloom across the siding directly behind the glass */}
      <Glow position={[0.82, 1.88, -2.595]} size={[2.8, 2.8]} rgb="255,186,104" opacity={0.03 + lampK * 0.24} />
      <pointLight position={[0.82, 1.95, -1.6]} color="#FFC27A" intensity={0.12 + lampK * 3.8} distance={11} decay={2} />
      <LightShaft from={[0.82, 1.82, -2.28]} to={[0.3, 0.21, -1.2]} radius={1.15} color="#FFC27A" opacity={0.045 * lampK + 0.008} />
      {/* warm falloff across deck, doormat and steps */}
      <Glow position={[0.7, 0.212, -1.7]} size={[3.0, 2.2]} rgb="255,186,104" opacity={0.03 + lampK * 0.2} rotation={[-Math.PI / 2, 0, 0]} />
      <Glow position={[0.35, 0.11, 0.6]} size={[2.2, 1.1]} rgb="255,186,104" opacity={0.02 + lampK * 0.16} rotation={[-Math.PI / 2, 0, 0]} />
      {/* porch boot prints that light up with the lantern */}
      <BootPrint position={[-0.2, 0.21, -1.28]} rotationY={Math.PI + 0.08} scale={0.9} side="L" color="#2A1A0E" emissive="#FF9A3C" emissiveIntensity={0.12 + printGlow * 0.7} glow={lampOn} />
      <BootPrint position={[0.16, 0.21, -1.05]} rotationY={Math.PI - 0.08} scale={0.9} side="R" color="#2A1A0E" emissive="#FF9A3C" emissiveIntensity={0.12 + printGlow * 0.7} glow={lampOn} />
      {/* grass tufts along the path */}
      {Array.from({ length: 16 }).map((_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const z = 0.4 + (i % 8) * 0.72;
        return (
          <mesh key={i} position={[side * (1.15 + (i % 3) * 0.12), 0.1, z]} rotation={[0, i, 0]}>
            <coneGeometry args={[0.05, 0.24, 5]} />
            <meshStandardMaterial color="#2E5A44" roughness={0.95} />
          </mesh>
        );
      })}
      <Drift frame={frame} center={[0, 0, 4]} area={[8, 0, 6]} yRange={[0.3, 3.0]} count={12} seed={14} fall={0.1} sway={0.5} size={0.07} color="#E8A24A" opacity={0.6} />
      {/* lighting: cool night key + soft warm practicals */}
      <hemisphereLight color="#4E68B8" groundColor="#2A2434" intensity={0.64} />
      <directionalLight position={[8, 14, -18]} color="#9FB6FF" intensity={0.95} />
      <directionalLight position={[-8, 5, 12]} color="#FFB878" intensity={0.2} />
    </group>
  );
};

// ===========================================================================
// hallway_resident — nervous resident pressed to the wall, prints fade out
// ===========================================================================
export const HallwayResident: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3A2418", "#20130C", "#5C3A24"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1E2944", "#2E3C62"), []);
  const prints = [0.9, 0.25, -0.4, -1.05, -1.7, -2.35, -3.0, -3.65];
  return (
    <group>
      <color attach="background" args={["#080D1E"]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -1]} receiveShadow>
        <planeGeometry args={[2.8, 8.2]} />
        <meshStandardMaterial map={floorTex} roughness={0.62} />
      </mesh>
      <mesh position={[0, CEIL, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 8.2]} />
        <meshStandardMaterial color="#141B2E" roughness={0.9} />
      </mesh>
      {/* back wall with open doorway */}
      <mesh position={[-0.95, CEIL / 2, -5]} castShadow receiveShadow>
        <boxGeometry args={[0.9, CEIL, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0.95, CEIL / 2, -5]} castShadow receiveShadow>
        <boxGeometry args={[0.9, CEIL, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.55, -5]}>
        <boxGeometry args={[1.0, 0.7, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-1.4, CEIL / 2, -1]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 8.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.4, CEIL / 2, -1]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 8.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {[-1.33, 1.33].map((x) => (
        <mesh key={x} position={[x, 0.5, -1]}>
          <boxGeometry args={[0.03, 0.9, 8.0]} />
          <meshStandardMaterial color="#2A3654" roughness={0.8} />
        </mesh>
      ))}
      <Baseboard position={[-1.32, 0.07, -1]} length={8} rotationY={Math.PI / 2} />
      <Baseboard position={[1.32, 0.07, -1]} length={8} rotationY={Math.PI / 2} />
      <DoorFrame position={[0, 0, -4.93]} doorColor="#4A2E1C" open={1.2} />
      {/* warm room beyond the open doorway */}
      <mesh position={[0, 1.4, -5.9]}>
        <planeGeometry args={[2.0, 2.8]} />
        <meshBasicMaterial color="#3A2A1A" toneMapped={false} />
      </mesh>
      <Glow position={[0, 1.2, -5.0]} size={[3.0, 3.4]} rgb="255,190,110" opacity={0.28} />
      <pointLight position={[0, 1.5, -5.6]} color="#FFC27A" intensity={3.0} distance={12} decay={2} />
      {/* runner rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -1.1]} receiveShadow>
        <planeGeometry args={[1.0, 7.0]} />
        <meshStandardMaterial color="#6A2020" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, -1.1]}>
        <planeGeometry args={[0.78, 6.8]} />
        <meshStandardMaterial color="#7E2A26" roughness={0.95} />
      </mesh>
      {/* art, switch, cool window light + warm sconce */}
      <FramedArt position={[1.32, 1.74, -0.5]} rotationY={-Math.PI / 2} kind={0} />
      <FramedArt position={[1.32, 1.74, -2.7]} rotationY={-Math.PI / 2} kind={2} />
      <SwitchPlate position={[1.31, 1.25, -4.25]} rotationY={-Math.PI / 2} />
      <mesh position={[-1.33, 1.8, -3.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 1.1]} />
        <meshBasicMaterial color="#4A6AB0" toneMapped={false} />
      </mesh>
      <Glow position={[-1.28, 1.8, -3.2]} size={[2.2, 2.4]} rgb="110,150,255" opacity={0.3} rotation={[0, Math.PI / 2, 0]} />
      <LightShaft from={[-1.3, 2.15, -3.2]} to={[0.55, 0.03, -2.0]} radius={0.75} color="#7FA0FF" opacity={0.05} />
      <mesh position={[-1.28, 2.0, 0.7]}>
        <boxGeometry args={[0.08, 0.2, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[-1.2, 2.02, 0.7]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial color="#FFD79A" toneMapped={false} />
      </mesh>
      <Glow position={[-1.08, 2.02, 0.7]} size={[1.8, 1.8]} rgb="255,190,110" opacity={0.3} />
      <pointLight position={[-0.45, 2.0, 0.7]} color="#FFC27A" intensity={2.4} distance={9} decay={2} />
      {/* prints: glow on the rug; in the door beat the closest ones fade through the doorway */}
      {prints.map((z, i) => {
        const beyond = z < -1.9;
        if (shot.beat === "resident_door" && beyond && -z - 1.9 > progress * 2.2) return null;
        const fade = shot.beat === "resident_door" ? Math.max(0.25, 1 - Math.max(0, -z - 1.6) * 0.45) : 1;
        return (
          <BootPrint
            key={i}
            position={[i % 2 === 0 ? -0.16 : 0.16, 0.03, z]}
            rotationY={Math.PI + (i % 2 === 0 ? 0.07 : -0.06)}
            scale={0.82}
            side={i % 2 === 0 ? "L" : "R"}
            color="#3A1E08"
            emissive="#FF9A3C"
            emissiveIntensity={0.8 * fade}
            glow
            opacity={fade}
          />
        );
      })}
      {/* nervous resident (scholar) pressed to the left wall, turned toward camera */}
      <DressedCharacter def={RESIDENT_DEF} position={[-0.92, 0, -1.1]} rotationY={Math.PI / 2 - 0.35} frame={frame} expression={shot.expression} idle={0.35} />
      <ContactShadow position={[-0.62, 0.005, -1.1]} size={[1.2, 1.5]} opacity={0.4} />
      <Drift frame={frame} center={[0, 0, -2.4]} area={[2.2, 0, 4.5]} yRange={[0.2, 2.2]} count={12} seed={41} fall={0.06} sway={0.25} size={0.04} color="#FFC27A" opacity={0.3} additive />
      <pointLight position={[0, 0.8, -1.4]} color="#FFAE58" intensity={1.7} distance={10} decay={2} />
    </group>
  );
};

// ===========================================================================
// hallway_wet — linen closet, glossy wet bare prints, stomp, stairs, front door
// ===========================================================================
type WetPrintDef = { p: V3; rot: number; side: "L" | "R"; scale: number };

const WET_PATH: WetPrintDef[] = [
  { p: [-0.22, 0.014, 2.3], rot: Math.PI + 0.06, side: "L", scale: 0.92 },
  { p: [0.14, 0.014, 1.84], rot: Math.PI - 0.06, side: "R", scale: 0.92 },
  { p: [-0.2, 0.014, 1.38], rot: Math.PI + 0.05, side: "L", scale: 0.92 },
  { p: [0.16, 0.014, 0.92], rot: Math.PI - 0.07, side: "R", scale: 0.92 },
  { p: [-0.24, 0.014, 0.46], rot: Math.PI + 0.08, side: "L", scale: 0.92 },
  { p: [0.12, 0.014, 0.0], rot: Math.PI - 0.05, side: "R", scale: 0.92 },
  { p: [-0.18, 0.014, -0.46], rot: Math.PI + 0.06, side: "L", scale: 0.94 },
  { p: [0.16, 0.014, -0.92], rot: Math.PI - 0.08, side: "R", scale: 0.94 },
  { p: [-0.2, 0.014, -1.38], rot: Math.PI + 0.05, side: "L", scale: 0.95 },
  { p: [0.14, 0.014, -1.84], rot: Math.PI - 0.06, side: "R", scale: 0.96 },
  { p: [-0.12, 0.014, -2.3], rot: Math.PI + 0.07, side: "L", scale: 0.98 },
  { p: [0.06, 0.014, -2.76], rot: Math.PI - 0.04, side: "R", scale: 1.0 },
  { p: [0.46, 0.014, -3.14], rot: Math.PI - 0.55, side: "L", scale: 1.0 },
  { p: [0.76, 0.014, -3.48], rot: Math.PI - 0.85, side: "R", scale: 1.0 },
];

export const HallwayWet: React.FC<SceneProps> = ({ frame, shot, progress }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#3C261A", "#22140D", "#5E3C26"), []);
  const wallTex = useMemo(() => makePlasterTexture("#1A2540", "#29375A"), []);
  const grassTex = useMemo(() => makeSplatGrassTexture("night"), []);
  const concreteTex = useMemo(() => makeConcreteTexture("#6E6A62"), []);
  const woodTex = useMemo(() => makeWoodPlankTexture("#4A2E1C", "#2A1810", "#6A4630"), []);
  const towelTex = useMemo(() => makePlasterTexture("#D8D0C0", "#C8BEA8"), []);
  const t = frame / FPS;
  const beat = shot.beat;

  const prints: Array<WetPrintDef & { opacity: number; dy?: number; pulse?: number }> = [];
  if (beat === "wet_close") {
    WET_PATH.slice(8, 12).forEach((w) => prints.push({ ...w, opacity: 1 }));
    prints[3] = { ...prints[3], pulse: 1.03 + 0.045 * Math.sin(progress * Math.PI * 5) };
  } else if (beat === "wet_hall" || beat === "wet_wide") {
    WET_PATH.slice(1, 13).forEach((w, i) => prints.push({ ...w, opacity: 0.95 - i * 0.02 }));
  } else if (beat === "wet_low") {
    const start = 11 - Math.floor(progress * 7);
    WET_PATH.slice(Math.max(0, start), 13).forEach((w) => prints.push({ ...w, opacity: 1 }));
  } else if (beat === "wet_door") {
    WET_PATH.slice(6, 14).forEach((w) => prints.push({ ...w, opacity: 1 }));
  } else if (beat === "linen") {
    WET_PATH.slice(5, 13).forEach((w) => prints.push({ ...w, opacity: 1 }));
  } else if (beat === "stairs") {
    WET_PATH.slice(9, 14).forEach((w) => prints.push({ ...w, opacity: 0.95 }));
  } else if (beat === "stomp" || beat === "stomp_after") {
    WET_PATH.slice(9, 12).forEach((w) => prints.push({ ...w, opacity: 0.9 }));
  } else if (beat === "wet_halted") {
    WET_PATH.slice(8, 14).forEach((w) => prints.push({ ...w, opacity: 1 }));
  } else if (beat === "retreat_hall") {
    WET_PATH.slice(0, 13).forEach((w, i) => {
      const dz = -progress * 2.1;
      const z = w.p[2] + dz;
      const fade = z < -4.1 ? Math.max(0, 1 - (-4.1 - z) / 0.5) : 1;
      const p: V3 = [w.p[0], w.p[1], z];
      if (fade > 0.02) prints.push({ ...w, p, opacity: fade * (i > 8 ? 1 : 0.8) });
    });
  } else if (beat === "retreat_stairs") {
    // prints dragging down the steps toward the front door
    const steps: WetPrintDef[] = [
      { p: [-0.2, 0.006, -4.5], rot: Math.PI, side: "L", scale: 0.95 },
      { p: [0.16, -0.144, -4.77], rot: Math.PI + 0.05, side: "R" as const, scale: 0.95 },
      { p: [-0.18, -0.294, -5.04], rot: Math.PI - 0.05, side: "L" as const, scale: 0.95 },
      { p: [0.14, -0.444, -5.31], rot: Math.PI + 0.06, side: "R" as const, scale: 0.95 },
      { p: [-0.16, -0.594, -5.58], rot: Math.PI - 0.06, side: "L" as const, scale: 0.95 },
      { p: [0.12, -0.744, -5.85], rot: Math.PI + 0.05, side: "R" as const, scale: 0.95 },
      { p: [-0.14, -0.884, -6.35], rot: Math.PI, side: "L" as const, scale: 0.95 },
      { p: [0.18, -0.884, -6.72], rot: Math.PI - 0.08, side: "R" as const, scale: 0.95 },
    ];
    const drop = Math.floor(progress * 2.2);
    steps.forEach((s, i) => {
      if (i >= drop) prints.push({ ...s, opacity: 1 });
    });
  } else if (beat === "retreat_door") {
    const dz = -progress * 1.4;
    const out: WetPrintDef[] = [
      { p: [-0.18, -0.884, -6.4], rot: Math.PI, side: "L", scale: 0.95 },
      { p: [0.16, -0.884, -6.76], rot: Math.PI - 0.05, side: "R" as const, scale: 0.95 },
      { p: [-0.2, -0.9, -7.6], rot: Math.PI, side: "L" as const, scale: 0.95 },
      { p: [0.18, -0.9, -8.3], rot: Math.PI + 0.05, side: "R" as const, scale: 0.95 },
      { p: [-0.14, -0.9, -9.1], rot: Math.PI, side: "L" as const, scale: 0.95 },
    ];
    out.forEach((w, i) => {
      const z = w.p[2] + dz * (0.6 + i * 0.2);
      const fade = Math.max(0, Math.min(1, 1.15 - progress * (0.55 + i * 0.16)));
      const p: V3 = [w.p[0], w.p[1], Math.min(-7.45, z)];
      if (fade > 0.02) prints.push({ ...w, p, opacity: fade });
    });
  }

  const stomp = beat === "stomp" || beat === "stomp_after";
  const ringTex = useMemo(() => makeRingAlphaTexture(), []);
  const ringK = beat === "stomp" ? Math.min(1, progress * 1.7) : 1;
  // Fast-fading dust shockwave: gone well before the cut.
  const ringFade = beat === "stomp" ? Math.pow(Math.max(0, 1 - progress), 1.9) : 0;

  return (
    <group>
      <color attach="background" args={["#070B1A"]} />
      <fog attach="fog" args={["#0A1226", 10, 26]} />
      {/* hall floor (z -4.5 .. 3.0) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.75]} receiveShadow>
        <planeGeometry args={[2.8, 7.5]} />
        <meshStandardMaterial map={floorTex} roughness={0.5} />
      </mesh>
      {/* landing floor at the bottom of the stairs */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.89, -6.66]} receiveShadow>
        <planeGeometry args={[2.8, 1.1]} />
        <meshStandardMaterial map={floorTex} roughness={0.5} />
      </mesh>
      {/* stairs */}
      {Array.from({ length: 6 }).map((_, i) => {
        const top = -0.15 * (i + 1);
        const z = -4.5 - 0.135 - i * 0.27;
        return (
          <group key={i}>
            <mesh position={[0, top - 0.075, z]} castShadow receiveShadow>
              <boxGeometry args={[2.8, 0.15, 0.27]} />
              <meshStandardMaterial map={woodTex} roughness={0.6} />
            </mesh>
            <mesh position={[0, top + 0.006, z]}>
              <boxGeometry args={[0.72, 0.012, 0.2]} />
              <meshStandardMaterial color="#6A2020" roughness={0.95} />
            </mesh>
            <ContactShadow position={[0, top + 0.014, z + 0.12]} size={[2.6, 0.3]} opacity={0.28} />
          </group>
        );
      })}
      {/* left wall full length */}
      <mesh position={[-1.46, CEIL / 2, -2.1]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL + 0.9, 10.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* right wall pieces around the bedroom doorway (z -4.2 .. -3.2) */}
      <mesh position={[1.46, CEIL / 2, -5.7]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL + 0.9, 3.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.46, CEIL / 2, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 6.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.46, 2.53, -3.7]}>
        <boxGeometry args={[0.12, 0.76, 1.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* charcoal wainscot + baseboards */}
      <mesh position={[-1.39, 0.5, -0.75]}>
        <boxGeometry args={[0.03, 0.9, 7.4]} />
        <meshStandardMaterial color="#2C3856" roughness={0.8} />
      </mesh>
      <mesh position={[1.39, 0.5, -0.1]}>
        <boxGeometry args={[0.03, 0.9, 6.1]} />
        <meshStandardMaterial color="#2C3856" roughness={0.8} />
      </mesh>
      <Baseboard position={[-1.38, -0.62, -5.7]} length={2.9} rotationY={Math.PI / 2} />
      <Baseboard position={[-1.38, 0.07, -0.75]} length={7.4} rotationY={Math.PI / 2} />
      <Baseboard position={[1.38, 0.07, -0.1]} length={6.1} rotationY={Math.PI / 2} />
      {/* bedroom doorway on the right wall, door ajar + warm slit */}
      <DoorFrame position={[1.4, 0, -3.7]} rotationY={-Math.PI / 2} width={1.0} height={2.15} doorColor="#3E2818" open={0.72} />
      <mesh position={[1.7, 1.1, -3.7]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.0, 2.15]} />
        <meshBasicMaterial color="#2A1C12" toneMapped={false} />
      </mesh>
      <Glow position={[1.36, 1.1, -3.7]} size={[2.6, 1.4]} rgb="255,180,95" opacity={0.26} rotation={[0, -Math.PI / 2, 0]} />
      <pointLight position={[0.5, 1.3, -3.7]} color="#FFB45C" intensity={2.6} distance={10} decay={2} />

      {/* LINEN CLOSET (recessed, left wall, z -2.45 .. -1.35) with ajar louvered door */}
      <group>
        <mesh position={[-1.4, 1.05, -1.9]}>
          <boxGeometry args={[0.05, 2.1, 1.1]} />
          <meshStandardMaterial color="#232C40" roughness={0.85} />
        </mesh>
        {[2.12, 0.03].map((y) => (
          <mesh key={y} position={[-1.16, y, -1.9]} castShadow>
            <boxGeometry args={[0.1, 0.12, 1.24]} />
            <meshStandardMaterial color="#D6CCB6" roughness={0.7} />
          </mesh>
        ))}
        {[-2.47, -1.33].map((z) => (
          <mesh key={z} position={[-1.16, 1.075, z]} castShadow>
            <boxGeometry args={[0.1, 2.1, 0.11]} />
            <meshStandardMaterial color="#D6CCB6" roughness={0.7} />
          </mesh>
        ))}
        {[0.5, 0.92, 1.34, 1.76].map((y) => (
          <mesh key={y} position={[-1.25, y, -1.9]} castShadow>
            <boxGeometry args={[0.3, 0.035, 1.06]} />
            <meshStandardMaterial color="#8A7658" roughness={0.7} />
          </mesh>
        ))}
        {/* folded linens: two stacks per shelf */}
        {[0.5, 0.92, 1.34, 1.76].map((y, si) =>
          [-2.22, -1.72].map((z, ti) => {
            const colors = ["#A8C8B8", "#E0D4B8", "#C89A9A", "#8AA8C8", "#D8C8A0", "#B0C0D0", "#C8B0C8", "#D0D8C0"];
            const c = colors[(si * 2 + ti) % colors.length];
            return (
              <group key={`${si}-${ti}`} position={[-1.25, y + 0.02, z]}>
                {[0, 1, 2].map((k) => (
                  <mesh key={k} position={[0, 0.05 + k * 0.095, 0]} castShadow>
                    <boxGeometry args={[0.25, 0.085, 0.42 - k * 0.02]} />
                    <meshStandardMaterial color={c} map={towelTex} roughness={0.92} />
                  </mesh>
                ))}
              </group>
            );
          }),
        )}
        {/* louvered doors: one swung open into the hall, one nearly closed */}
        <group position={[-1.12, 0, -2.46]} rotation={[0, 1.0, 0]}>
          <mesh position={[0, 1.07, 0.27]} castShadow>
            <boxGeometry args={[0.04, 2.06, 0.53]} />
            <meshStandardMaterial color="#E2D8C2" roughness={0.7} />
          </mesh>
          {Array.from({ length: 7 }).map((_, k) => (
            <mesh key={k} position={[0.03, 0.38 + k * 0.22, 0.27]} rotation={[0.5, 0, 0]}>
              <boxGeometry args={[0.03, 0.13, 0.44]} />
              <meshStandardMaterial color="#D2C8B0" roughness={0.7} />
            </mesh>
          ))}
        </group>
        <group position={[-1.12, 0, -1.34]} rotation={[0, -0.18, 0]}>
          <mesh position={[0, 1.07, -0.27]} castShadow>
            <boxGeometry args={[0.04, 2.06, 0.53]} />
            <meshStandardMaterial color="#E2D8C2" roughness={0.7} />
          </mesh>
          {Array.from({ length: 7 }).map((_, k) => (
            <mesh key={k} position={[0.03, 0.38 + k * 0.22, -0.27]} rotation={[-0.5, 0, 0]}>
              <boxGeometry args={[0.03, 0.13, 0.44]} />
              <meshStandardMaterial color="#D2C8B0" roughness={0.7} />
            </mesh>
          ))}
        </group>
        <pointLight position={[-0.35, 1.7, -1.9]} color="#FFD9A6" intensity={1.1} distance={5} decay={2} />
        <Glow position={[-1.1, 1.75, -1.9]} size={[1.8, 2.2]} rgb="255,200,130" opacity={0.2} rotation={[0, Math.PI / 2, 0]} />
        <ContactShadow position={[-1.0, 0.006, -1.9]} size={[0.9, 1.6]} opacity={0.5} />
      </group>

      {/* framed art + switch near the doorway */}
      <FramedArt position={[1.38, 1.72, -2.7]} rotationY={-Math.PI / 2} kind={1} />
      <FramedArt position={[1.38, 1.72, -0.9]} rotationY={-Math.PI / 2} kind={0} />
      <SwitchPlate position={[1.37, 1.25, -4.38]} rotationY={-Math.PI / 2} />
      {/* warm stair sconce */}
      <mesh position={[-1.38, 1.95, -4.9]}>
        <boxGeometry args={[0.08, 0.18, 0.12]} />
        <meshStandardMaterial color="#2A1B12" roughness={0.6} />
      </mesh>
      <mesh position={[-1.28, 1.97, -4.9]}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <meshBasicMaterial color="#FFD79A" toneMapped={false} />
      </mesh>
      <Glow position={[-1.16, 1.97, -4.9]} size={[1.6, 1.6]} rgb="255,190,110" opacity={0.24} />
      <pointLight position={[-0.6, 1.9, -4.9]} color="#FFC27A" intensity={1.25} distance={9} decay={2} />

      {/* FRONT DOOR at the bottom of the stairs, open to the misty night yard */}
      <mesh position={[-1.1, -0.15, -7.22]}>
        <boxGeometry args={[1.3, 2.4, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.1, -0.15, -7.22]}>
        <boxGeometry args={[1.3, 2.4, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[0, 1.55, -7.22]}>
        <boxGeometry args={[0.95, 1.0, 0.14]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <DoorFrame position={[0, -0.9, -7.16]} width={0.95} height={2.15} doorColor="#4A2E1C" open={-0.95} />
      {/* night yard beyond the front door */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.92, -12.5]} receiveShadow>
        <planeGeometry args={[22, 11]} />
        <meshStandardMaterial map={grassTex} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, -9.6]} receiveShadow>
        <planeGeometry args={[1.5, 4.8]} />
        <meshStandardMaterial map={concreteTex} color="#7A8898" roughness={0.35} />
      </mesh>
      <BranchTree position={[-3.2, -0.92, -11.5]} height={4.2} seed={71} color="#1E222C" depth={3} shadow={false} />
      <BranchTree position={[3.6, -0.92, -12.4]} height={4.6} seed={73} color="#1E222C" depth={3} shadow={false} />
      <BranchTree position={[0.9, -0.92, -15.5]} height={5.0} seed={79} color="#1A1E28" depth={3} shadow={false} />
      <mesh position={[-2.4, 0.8, -12.2]}>
        <cylinderGeometry args={[0.05, 0.07, 3.4, 6]} />
        <meshStandardMaterial color="#14161F" roughness={0.6} />
      </mesh>
      <mesh position={[-2.4, 2.55, -12.2]}>
        <sphereGeometry args={[0.17, 12, 10]} />
        <meshBasicMaterial color="#FFD899" toneMapped={false} />
      </mesh>
      <Glow position={[-2.4, 2.55, -12.2]} size={[3.4, 3.4]} rgb="255,196,120" opacity={0.3} />
      <pointLight position={[-2.4, 2.4, -12.0]} color="#FFC27A" intensity={2.3} distance={14} decay={2} />
      <pointLight position={[0, 0.9, -8.0]} color="#7FA0D8" intensity={1.3} distance={12} decay={2} />
      {/* drifting mist in the yard and on the stairs */}
      {[[-9.0, 0.06], [-10.6, 0.05], [-12.2, 0.04]].map(([z, op], i) => (
        <mesh key={i} position={[Math.sin(t * 0.5 + i) * 0.8, -0.1 + i * 0.25, z]}>
          <planeGeometry args={[11, 2.2]} />
          <meshBasicMaterial color="#9FB8E8" transparent opacity={op} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}

      {/* sculpted glossy wet bare prints */}
      {prints.map((w, i) => (
        <React.Fragment key={i}>
          <BareFoot position={w.p} rotationY={w.rot} scale={(w.pulse ?? 1) * w.scale} opacity={w.opacity} side={w.side} />
          <ContactShadow position={[w.p[0], w.p[1] - 0.004, w.p[2]]} size={[0.34 * w.scale, 0.6 * w.scale]} opacity={0.3 * w.opacity} />
        </React.Fragment>
      ))}
      {/* splashes/drips under the closest prints in the squelch beat */}
      {beat === "wet_close" &&
        [[-0.28, 0.016, -2.3], [0.2, 0.016, -2.55], [-0.16, 0.016, -2.9]].map((p, i) => (
          <mesh key={i} position={[p[0], p[1], p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.045 + (i % 2) * 0.02, 12]} />
            <meshStandardMaterial color="#C8E0F0" roughness={0.28} metalness={0.05} transparent opacity={0.42} emissive="#16364A" emissiveIntensity={0.4} />
          </mesh>
        ))}

      {/* STOMP: grandpa's boots land on the threshold with a dust ring burst */}
      {stomp && (
        <group>
          <BootPrint position={[0.02, 0.016, -3.52]} rotationY={Math.PI + 0.06} scale={1.42} side="L" color="#0E0C14" emissive="#FF9A3C" emissiveIntensity={0.3} />
          <BootPrint position={[0.4, 0.016, -3.46]} rotationY={Math.PI - 0.08} scale={1.42} side="R" color="#0E0C14" emissive="#FF9A3C" emissiveIntensity={0.3} />
          {/* thin fast-fading radial floor dust burst hugging y = 0.015 */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.015, -3.5]} scale={[0.6 + ringK * 3.0, 0.6 + ringK * 3.0, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={ringTex} color="#E8D8BE" transparent opacity={0.72 * ringFade} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.2, 0.014, -3.5]} scale={[0.4 + ringK * 1.7, 0.4 + ringK * 1.7, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial map={ringTex} color="#9FC4FF" transparent opacity={0.38 * ringFade} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <Glow position={[0.2, 0.016, -3.5]} size={[1.7, 1.25]} rgb="255,196,130" opacity={0.22 * ringFade} rotation={[-Math.PI / 2, 0, 0]} />
          <Drift frame={frame} center={[0.2, 0.12, -3.45]} area={[1.6, 0, 1.1]} yRange={[0.05, 1.1]} count={22} seed={33} fall={-0.5} sway={0.35} size={0.04} color="#D8C8B0" opacity={0.32} additive />
        </group>
      )}

      {/* lights: cool moon through the front door, warm doorways, soft fill.
          Stair and front-door glare is cut so landing wood, stairs and yard door stay readable. */}
      <hemisphereLight color="#4E68B8" groundColor="#251F30" intensity={0.62} />
      <directionalLight position={[0.5, 3, -16]} color="#9FB6FF" intensity={0.9} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-far={26} />
      <pointLight position={[0, 1.8, 0.8]} color="#8FA8E8" intensity={2.2} distance={10} decay={2} />
      <pointLight position={[0, 1.6, -4.6]} color="#FFC27A" intensity={1.5} distance={10} decay={2} />
      <Drift frame={frame} center={[0, 0, -2.2]} area={[2.4, 0, 5.5]} yRange={[0.15, 2.3]} count={16} seed={47} fall={0.05} sway={0.3} size={0.03} color="#B8CCF0" opacity={0.3} additive />
    </group>
  );
};

// ===========================================================================
// hallway_morning — golden sunbeams across a spotless, empty hallway
// ===========================================================================
export const HallwayMorning: React.FC<SceneProps> = ({ frame }) => {
  const floorTex = useMemo(() => makeWoodPlankTexture("#7A5634", "#4A3020", "#A67C4C"), []);
  const wallTex = useMemo(() => makePlasterTexture("#C8B48E", "#E0CDA6"), []);
  const skyTex = useMemo(() => makeSkyTexture("#8FC4FF", "#CFE6FF", "#FFE2B0"), []);
  return (
    <group>
      <color attach="background" args={["#FFE2B0"]} />
      <fog attach="fog" args={["#F2D8A8", 18, 40]} />
      <mesh>
        <sphereGeometry args={[60, 20, 12]} />
        <meshBasicMaterial map={skyTex} side={THREE.BackSide} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* floor + ceiling + walls */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2.1]} receiveShadow>
        <planeGeometry args={[2.8, 10.2]} />
        <meshStandardMaterial map={floorTex} roughness={0.38} metalness={0.04} />
      </mesh>
      <mesh position={[0, CEIL + 0.05, -2.1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.8, 10.2]} />
        <meshStandardMaterial color="#E8D8B8" roughness={0.9} />
      </mesh>
      <mesh position={[0, CEIL / 2, -7.2]} castShadow receiveShadow>
        <boxGeometry args={[2.8, CEIL, 0.12]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[-1.46, CEIL / 2, -2.1]} receiveShadow>
        <boxGeometry args={[0.12, CEIL, 10.2]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* right wall with a sunny window opening (z -1.9 .. -0.9) */}
      <mesh position={[1.46, CEIL / 2, 1.05]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 3.9]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.46, CEIL / 2, -4.55]} castShadow receiveShadow>
        <boxGeometry args={[0.12, CEIL, 5.3]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.46, 0.55, -1.4]}>
        <boxGeometry args={[0.12, 1.1, 1.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      <mesh position={[1.46, 2.55, -1.4]}>
        <boxGeometry args={[0.12, 0.7, 1.0]} />
        <meshStandardMaterial map={wallTex} roughness={0.86} />
      </mesh>
      {/* bright morning window + sheer curtain */}
      <mesh position={[1.55, 1.65, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.95, 1.1]} />
        <meshBasicMaterial color="#FFF4D6" toneMapped={false} />
      </mesh>
      <Glow position={[1.38, 1.65, -1.4]} size={[2.6, 2.4]} rgb="255,220,150" opacity={0.38} rotation={[0, -Math.PI / 2, 0]} />
      <mesh position={[1.33, 1.65, -1.86]} castShadow>
        <boxGeometry args={[0.04, 1.2, 0.3]} />
        <meshStandardMaterial color="#F2E8D2" roughness={0.9} transparent opacity={0.88} />
      </mesh>
      {/* closed doors on the right wall + framed art + switch */}
      <DoorFrame position={[1.4, 0, -3.7]} rotationY={-Math.PI / 2} width={1.0} height={2.15} doorColor="#6A4020" open={0} />
      <DoorFrame position={[0, 0, -7.14]} width={0.95} height={2.15} doorColor="#6A4020" open={0} />
      <mesh position={[1.39, 0.5, -0.1]}>
        <boxGeometry args={[0.03, 0.9, 3.6]} />
        <meshStandardMaterial color="#E4D4B4" roughness={0.8} />
      </mesh>
      <Baseboard position={[-1.38, 0.07, -2.1]} length={10} rotationY={Math.PI / 2} />
      <Baseboard position={[1.38, 0.07, 0.9]} length={4.2} rotationY={Math.PI / 2} />
      <Baseboard position={[1.38, 0.07, -4.8]} length={4.6} rotationY={Math.PI / 2} />
      <FramedArt position={[-1.38, 1.68, -0.6]} rotationY={Math.PI / 2} kind={1} />
      <FramedArt position={[-1.38, 1.68, -3.4]} rotationY={Math.PI / 2} kind={0} />
      <SwitchPlate position={[1.37, 1.25, -2.85]} rotationY={-Math.PI / 2} />
      {/* clean runner rug */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -2.6]} receiveShadow>
        <planeGeometry args={[0.95, 6.6]} />
        <meshStandardMaterial color="#8A3430" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, -2.6]}>
        <planeGeometry args={[0.74, 6.4]} />
        <meshStandardMaterial color="#A0463C" roughness={0.95} />
      </mesh>
      {/* golden sun shafts + floor pools (zero footprints) */}
      <LightShaft from={[1.6, 2.1, -1.4]} to={[-0.85, 0.02, -3.6]} radius={0.62} color="#FFD98A" opacity={0.06} />
      <LightShaft from={[1.6, 3.1, -1.4]} to={[-0.2, 0.02, -5.4]} radius={0.5} color="#FFE2A8" opacity={0.05} />
      <LightShaft from={[1.6, 2.1, -1.4]} to={[0.0, 0.02, -0.9]} radius={0.55} color="#FFD98A" opacity={0.05} />
      <Glow position={[-0.35, 0.02, -3.0]} size={[1.7, 3.6]} rgb="255,220,150" opacity={0.3} rotation={[-Math.PI / 2, 0, -0.5]} />
      <Glow position={[-0.1, 0.02, -5.2]} size={[1.5, 3.0]} rgb="255,220,150" opacity={0.26} rotation={[-Math.PI / 2, 0, -0.35]} />
      <Glow position={[0.3, 0.02, -0.8]} size={[1.4, 2.2]} rgb="255,220,150" opacity={0.24} rotation={[-Math.PI / 2, 0, -0.7]} />
      <Drift frame={frame} center={[0, 0, -2.8]} area={[2.2, 0, 6.5]} yRange={[0.25, 2.5]} count={26} seed={61} fall={0.05} sway={0.25} size={0.035} color="#FFE2A8" opacity={0.7} additive />
      <Drift frame={frame} center={[0.3, 0, -1.2]} area={[2.5, 0, 3.0]} yRange={[0.3, 2.2]} count={10} seed={67} fall={0.12} sway={0.5} size={0.08} color="#F2C46A" opacity={0.75} />
      {/* golden morning lighting: warm daylight falling off softly across the wood */}
      <hemisphereLight color="#FFE6C0" groundColor="#8A6A4A" intensity={0.76} />
      <directionalLight position={[7, 7, -0.5]} color="#FFDFA8" intensity={1.55} castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-camera-far={22} />
      <directionalLight position={[-4, 4, 6]} color="#FFF0D0" intensity={0.45} />
      <pointLight position={[0.6, 1.9, -1.6]} color="#FFE2A8" intensity={2.2} distance={11} decay={2} />
      <pointLight position={[0, 2.2, -5.0]} color="#FFE2A8" intensity={1.8} distance={11} decay={2} />
    </group>
  );
};
