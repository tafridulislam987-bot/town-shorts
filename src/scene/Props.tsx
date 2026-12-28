import React, { useMemo } from "react";
import * as THREE from "three";
import { FPS, STYLE } from "../styleConfig";
import { makeBadgeTexture, makeOrbTexture, makeSparkTexture } from "./textures";
import { mulberry32, smoothstep, toVec3 } from "./utils";

type Vec3 = [number, number, number];

const GOLD = "#D8A94B";

// ---------------------------------------------------------------------------
// Cake table (left foreground)
// ---------------------------------------------------------------------------

const Candle: React.FC<{ x: number; z: number; height?: number }> = ({ x, z, height = 0.26 }) => (
  <group position={[x, 1.71, z]}>
    <mesh position={[0, height / 2, 0]} castShadow>
      <cylinderGeometry args={[0.036, 0.04, height, 14]} />
      <meshStandardMaterial color="#FFF1D8" roughness={0.55} />
    </mesh>
    <mesh position={[0, height * 0.45, 0]}>
      <cylinderGeometry args={[0.038, 0.04, 0.035, 14]} />
      <meshStandardMaterial color="#E96A8B" roughness={0.5} />
    </mesh>
    <mesh position={[0, height * 0.78, 0]}>
      <cylinderGeometry args={[0.036, 0.038, 0.03, 14]} />
      <meshStandardMaterial color="#E96A8B" roughness={0.5} />
    </mesh>
    {/* Wick and flame. */}
    <mesh position={[0, height + 0.025, 0]}>
      <cylinderGeometry args={[0.007, 0.007, 0.05, 6]} />
      <meshBasicMaterial color="#2A1D14" />
    </mesh>
    <mesh position={[0, height + 0.13, 0]} scale={[0.46, 1.0, 0.46]}>
      <sphereGeometry args={[0.11, 14, 12]} />
      <meshBasicMaterial color="#FFC15C" toneMapped={false} />
    </mesh>
    <mesh position={[0, height + 0.115, 0]} scale={[0.24, 0.58, 0.24]}>
      <sphereGeometry args={[0.11, 12, 10]} />
      <meshBasicMaterial color="#FFF2C2" toneMapped={false} />
    </mesh>
    <mesh position={[0, height + 0.13, 0]}>
      <sphereGeometry args={[0.2, 16, 12]} />
      <meshBasicMaterial color="#FFB347" transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  </group>
);

const CakeTable: React.FC = () => {
  const drips = useMemo(() => {
    const out: Array<{ x: number; z: number; y: number; s: number; color: string }> = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.12;
      out.push({
        x: Math.cos(a) * 0.6,
        z: Math.sin(a) * 0.6,
        y: 1.39 + (i % 3) * 0.012,
        s: 0.085 + (i % 4) * 0.018,
        color: i % 2 === 0 ? "#F7C7D4" : "#FFF1E7",
      });
    }
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      out.push({
        x: Math.cos(a) * 0.4,
        z: Math.sin(a) * 0.4,
        y: 1.68,
        s: 0.07 + (i % 3) * 0.014,
        color: i % 2 === 0 ? "#FFF6EE" : "#F4A9BE",
      });
    }
    return out;
  }, []);

  const cherries = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.25;
        return { x: Math.cos(a) * 0.29, z: Math.sin(a) * 0.29, y: 1.78 + (i % 2) * 0.015 };
      }),
    [],
  );

  return (
    <group position={[-1.55, 0, 2.35]}>
      {/* Little round pedestal table. */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.52, 0.58, 0.12, 32]} />
        <meshStandardMaterial color={GOLD} roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.11, 0.17, 0.82, 24]} />
        <meshStandardMaterial color={GOLD} roughness={0.3} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.16, 0.045, 10, 28]} />
        <meshStandardMaterial color="#E8BC63" roughness={0.26} metalness={0.86} />
      </mesh>
      <mesh position={[0, 0.86, 0]}>
        <sphereGeometry args={[0.17, 20, 14]} />
        <meshStandardMaterial color={GOLD} roughness={0.28} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.98, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 0.88, 0.11, 48]} />
        <meshStandardMaterial color="#EADABD" roughness={0.48} metalness={0.04} />
      </mesh>
      <mesh position={[0, 1.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.89, 0.045, 12, 56]} />
        <meshStandardMaterial color={GOLD} roughness={0.26} metalness={0.86} />
      </mesh>

      {/* Gold cake platter. */}
      <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.69, 0.72, 0.045, 48]} />
        <meshStandardMaterial color="#D5A548" roughness={0.25} metalness={0.86} />
      </mesh>

      {/* Bottom tier: turquoise base with blush frosting. */}
      <mesh position={[0, 1.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.61, 0.17, 52]} />
        <meshStandardMaterial color="#79CFCB" roughness={0.46} metalness={0.02} />
      </mesh>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.6, 0.6, 0.22, 52]} />
        <meshStandardMaterial color="#F3D5D9" roughness={0.44} metalness={0.02} />
      </mesh>
      <mesh position={[0, 1.415, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.59, 0.045, 10, 52]} />
        <meshStandardMaterial color="#F8C9D5" roughness={0.35} />
      </mesh>

      {/* Top tier. */}
      <mesh position={[0, 1.57, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.405, 0.3, 44]} />
        <meshStandardMaterial color="#F5B6C6" roughness={0.4} metalness={0.02} />
      </mesh>
      <mesh position={[0, 1.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.39, 0.04, 10, 44]} />
        <meshStandardMaterial color="#FFF4EA" roughness={0.34} />
      </mesh>
      <mesh position={[0, 1.53, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.405, 0.026, 8, 44]} />
        <meshStandardMaterial color="#FFE29A" roughness={0.3} metalness={0.55} />
      </mesh>

      {/* Frosting drips. */}
      {drips.map((drip, index) => (
        <mesh key={index} position={[drip.x, drip.y, drip.z]} scale={[drip.s, drip.s * 1.75, drip.s]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color={drip.color} roughness={0.36} />
        </mesh>
      ))}

      {/* Cherries around the top. */}
      {cherries.map((cherry, index) => (
        <group key={index} position={[cherry.x, cherry.y, cherry.z]}>
          <mesh castShadow>
            <sphereGeometry args={[0.065, 16, 12]} />
            <meshStandardMaterial color="#D22738" roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[0.015, 0.075, 0]} rotation={[0.2, 0, -0.4]}>
            <cylinderGeometry args={[0.008, 0.008, 0.1, 6]} />
            <meshStandardMaterial color="#3B7A3E" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* Five striped candles. */}
      <Candle x={0} z={0} height={0.3} />
      <Candle x={0.23} z={0.08} />
      <Candle x={-0.22} z={0.1} />
      <Candle x={0.06} z={-0.23} />
      <Candle x={-0.12} z={0.21} height={0.23} />

      <pointLight
        position={toVec3(STYLE.lighting.practicals.cake.position)}
        color={STYLE.lighting.practicals.cake.color}
        intensity={STYLE.lighting.practicals.cake.intensity}
        distance={STYLE.lighting.practicals.cake.distance}
        decay={STYLE.lighting.practicals.cake.decay}
      />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Oversized storybooks (right foreground)
// ---------------------------------------------------------------------------

type FlatBookProps = {
  width: number;
  depth: number;
  thickness: number;
  color: string;
  position?: Vec3;
  rotationY?: number;
};

const FlatBook: React.FC<FlatBookProps> = ({ width, depth, thickness, color, position = [0, 0, 0], rotationY = 0 }) => {
  const coverThickness = thickness * 0.16;
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Page block. */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width * 0.9, thickness * 0.62, depth * 0.9]} />
        <meshStandardMaterial color="#ECDDB9" roughness={0.86} />
      </mesh>
      {/* Front and back covers. */}
      <mesh position={[0, thickness * 0.42, 0]} castShadow>
        <boxGeometry args={[width, coverThickness, depth]} />
        <meshStandardMaterial color={color} roughness={0.54} metalness={0.04} />
      </mesh>
      <mesh position={[0, -thickness * 0.42, 0]} castShadow>
        <boxGeometry args={[width, coverThickness, depth]} />
        <meshStandardMaterial color={color} roughness={0.54} metalness={0.04} />
      </mesh>
      {/* Rounded spine. */}
      <mesh position={[-width / 2 + 0.025, 0, 0]} castShadow>
        <boxGeometry args={[0.075, thickness, depth]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.05} />
      </mesh>
      {/* Gold spine bands. */}
      {[-depth * 0.28, depth * 0.28].map((z) => (
        <mesh key={z} position={[-width / 2 + 0.008, 0, z]}>
          <boxGeometry args={[0.085, thickness * 0.96, 0.065]} />
          <meshStandardMaterial color="#D9A84A" roughness={0.3} metalness={0.8} />
        </mesh>
      ))}
      {/* Page lines on the long side. */}
      {[0.24, 0.5, 0.76].map((f) => (
        <mesh key={f} position={[width * 0.08, 0, depth * 0.47]}>
          <boxGeometry args={[width * 0.76, 0.011, 0.012]} />
          <meshStandardMaterial color="#BFAE8A" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

const BookStack: React.FC = () => {
  return (
    <group position={[2.05, 0, 2.72]} rotation={[0, -0.34, 0]}>
      <FlatBook width={1.52} depth={1.06} thickness={0.26} color="#1D4E65" position={[0, 0.14, 0]} rotationY={0.04} />
      <FlatBook width={1.42} depth={1.0} thickness={0.22} color="#9E2B2B" position={[0.03, 0.39, -0.02]} rotationY={-0.1} />
      <FlatBook width={1.25} depth={0.9} thickness={0.2} color="#C99B47" position={[-0.02, 0.61, 0.02]} rotationY={0.12} />
      {/* Gold emblem on the top cover. */}
      <mesh position={[-0.04, 0.718, 0.03]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <circleGeometry args={[0.12, 5]} />
        <meshStandardMaterial color="#FFE2A0" roughness={0.3} metalness={0.75} emissive="#7A4E12" emissiveIntensity={0.45} />
      </mesh>
      {/* Crimson ribbon bookmark. */}
      <mesh position={[0.34, 0.57, 0.54]} rotation={[0.16, 0.08, 0.04]} castShadow>
        <boxGeometry args={[0.09, 0.36, 0.018]} />
        <meshStandardMaterial color="#A52632" roughness={0.68} />
      </mesh>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Hanging lanterns
// ---------------------------------------------------------------------------

const LANTERNS: Array<{ pos: Vec3; length: number }> = [
  { pos: [-2.2, 7.35, -1.15], length: 4.85 },
  { pos: [0.2, 7.95, -2.0], length: 4.3 },
  { pos: [2.25, 7.35, -1.2], length: 4.85 },
];

const HangingLanterns: React.FC = () => {
  return (
    <group>
      {LANTERNS.map((lantern, index) => (
        <group key={index} position={lantern.pos}>
          {/* Chain up to the unseen ceiling. */}
          <mesh position={[0, 0.42 + lantern.length / 2, 0]}>
            <cylinderGeometry args={[0.014, 0.014, lantern.length, 6]} />
            <meshStandardMaterial color="#2A1B12" roughness={0.45} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.4, 0]}>
            <torusGeometry args={[0.095, 0.024, 8, 20]} />
            <meshStandardMaterial color="#B88940" roughness={0.32} metalness={0.82} />
          </mesh>
          {/* Brass cap and base. */}
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.15, 0.29, 0.18, 18]} />
            <meshStandardMaterial color="#B88940" roughness={0.32} metalness={0.82} />
          </mesh>
          <mesh position={[0, -0.28, 0]}>
            <cylinderGeometry args={[0.23, 0.12, 0.12, 18]} />
            <meshStandardMaterial color="#B88940" roughness={0.34} metalness={0.82} />
          </mesh>
          <mesh position={[0, -0.38, 0]}>
            <sphereGeometry args={[0.07, 12, 8]} />
            <meshStandardMaterial color="#B88940" roughness={0.3} metalness={0.82} />
          </mesh>
          {/* Warm glass body. */}
          <mesh position={[0, -0.02, 0]}>
            <cylinderGeometry args={[0.2, 0.23, 0.48, 20]} />
            <meshStandardMaterial
              color="#FFB45C"
              emissive="#FF9A3D"
              emissiveIntensity={2.6}
              roughness={0.18}
              metalness={0.1}
              transparent
              opacity={0.9}
            />
          </mesh>
          <mesh position={[0, -0.02, 0]}>
            <sphereGeometry args={[0.15, 16, 12]} />
            <meshBasicMaterial color="#FFF0C0" toneMapped={false} />
          </mesh>
          {/* Brass cage bars. */}
          {[0, 1, 2, 3].map((bar) => {
            const a = (bar / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <mesh key={bar} position={[Math.cos(a) * 0.22, -0.02, Math.sin(a) * 0.22]}>
                <boxGeometry args={[0.032, 0.52, 0.032]} />
                <meshStandardMaterial color="#6F5025" roughness={0.36} metalness={0.8} />
              </mesh>
            );
          })}
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.21, 0.026, 8, 24]} />
            <meshStandardMaterial color="#B88940" roughness={0.32} metalness={0.82} />
          </mesh>
          <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.235, 0.026, 8, 24]} />
            <meshStandardMaterial color="#B88940" roughness={0.32} metalness={0.82} />
          </mesh>
        </group>
      ))}
      {/* One shared warm light for the lantern group keeps the shader light count low. */}
      <pointLight
        position={toVec3(STYLE.lighting.practicals.lanterns.position)}
        color={STYLE.lighting.practicals.lanterns.color}
        intensity={STYLE.lighting.practicals.lanterns.intensity}
        distance={STYLE.lighting.practicals.lanterns.distance}
        decay={STYLE.lighting.practicals.lanterns.decay}
      />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Hero's floating spell orb
// ---------------------------------------------------------------------------

const SpellOrb: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const orbTex = useMemo(() => makeOrbTexture(), []);
  const raise = smoothstep(66, 99, frame);
  const flash = smoothstep(96, 102, frame) * (1 - 0.5 * smoothstep(102, 120, frame));
  const bob = Math.sin(t * 2.4) * 0.07;
  const y = 3.38 + bob + raise * 0.72;
  const scale = 0.9 + flash * 0.12 + 0.025 * Math.sin(t * 4.6 + 2.0);

  const sparks = useMemo(() => Array.from({ length: 6 }, (_, i) => i), []);

  return (
    <group position={[1.18, y, 1.72]} scale={scale}>
      {/* Soft halo. */}
      <mesh>
        <sphereGeometry args={[0.6, 28, 20]} />
        <meshBasicMaterial
          color="#43CFFF"
          transparent
          opacity={0.06 + flash * 0.06}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Swirling water/energy sphere. */}
      <mesh castShadow={false}>
        <sphereGeometry args={[0.32, 40, 28]} />
        <meshStandardMaterial
          map={orbTex}
          emissiveMap={orbTex}
          emissive="#48CCFF"
          emissiveIntensity={1.15 + flash * 0.95 + 0.08 * Math.sin(t * 4.1)}
          color="#C2F4FF"
          roughness={0.12}
          metalness={0.18}
          transparent
          opacity={0.97}
        />
      </mesh>
      {/* Bright core. */}
      <mesh scale={1 + 0.12 * Math.sin(t * 5.0)}>
        <sphereGeometry args={[0.145, 20, 14]} />
        <meshBasicMaterial color="#DDFBFF" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Glass shell. */}
      <mesh>
        <sphereGeometry args={[0.4, 32, 22]} />
        <meshStandardMaterial
          color="#55D8FF"
          transparent
          opacity={0.15 + flash * 0.06}
          roughness={0.05}
          metalness={0.1}
          emissive="#1E9FFF"
          emissiveIntensity={0.45}
          depthWrite={false}
        />
      </mesh>

      {/* Orbiting brass and arcane rings. */}
      <group rotation={[1.05 + Math.sin(t * 0.8) * 0.1, t * 0.9, 0.28]}>
        <mesh>
          <torusGeometry args={[0.46, 0.015, 8, 52]} />
          <meshBasicMaterial color="#FFD27A" toneMapped={false} />
        </mesh>
      </group>
      <group rotation={[-0.55, -t * 0.7, 1.0 + Math.cos(t * 0.7) * 0.1]}>
        <mesh>
          <torusGeometry args={[0.52, 0.011, 8, 52]} />
          <meshBasicMaterial color="#81ECFF" transparent opacity={0.9} toneMapped={false} />
        </mesh>
      </group>

      {/* Tiny shards that orbit faster when the magic wakes up. */}
      {sparks.map((i) => {
        const angle = t * (0.9 + flash * 1.3) + (i * Math.PI * 2) / sparks.length;
        const radius = 0.5 + 0.05 * Math.sin(t * 2.2 + i);
        const py = 0.2 * Math.sin(t * 1.7 + i * 1.9);
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * radius, py, Math.sin(angle) * radius]}
            rotation={[0, angle * 1.4, 0.3]}
            scale={[0.55, 1.1, 0.55]}
          >
            <octahedronGeometry args={[0.048, 0]} />
            <meshBasicMaterial color={i % 2 === 0 ? "#FFE2A0" : "#7FEAFF"} toneMapped={false} />
          </mesh>
        );
      })}

      <pointLight
        color={STYLE.lighting.practicals.orb.color}
        intensity={STYLE.lighting.practicals.orb.intensity + flash * STYLE.lighting.practicals.orb.flashBoost}
        distance={STYLE.lighting.practicals.orb.distance}
        decay={STYLE.lighting.practicals.orb.decay}
      />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Floating letter bubbles
// ---------------------------------------------------------------------------

const BUBBLES: Array<{ letter: string; fill: string; pos: Vec3; delay: number }> = [
  { letter: "A", fill: "#2F8F5A", pos: [-2.25, 6.1, -1.9], delay: 0 },
  { letter: "B", fill: "#1B7EA6", pos: [2.3, 5.85, -1.7], delay: 1.4 },
  { letter: "C", fill: "#B2383A", pos: [-2.35, 5.15, -0.35], delay: 2.6 },
];

const LetterBubble: React.FC<{ letter: string; fill: string; pos: Vec3; delay: number; t: number }> = ({
  letter,
  fill,
  pos,
  delay,
  t,
}) => {
  const tex = useMemo(() => makeBadgeTexture(letter, fill), [letter, fill]);
  return (
    <group position={[pos[0], pos[1] + Math.sin(t * 1.5 + delay) * 0.085, pos[2]]} scale={0.96 + 0.025 * Math.sin(t * 1.7 + delay)}>
      <mesh>
        <sphereGeometry args={[0.44, 24, 18]} />
        <meshStandardMaterial
          color={fill}
          transparent
          opacity={0.18}
          roughness={0.06}
          metalness={0.05}
          emissive={fill}
          emissiveIntensity={0.65}
          depthWrite={false}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.5, 20, 14]} />
        <meshBasicMaterial
          color={fill}
          transparent
          opacity={0.07}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <sprite scale={[0.76, 0.76, 1]} renderOrder={3}>
        <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} fog={false} />
      </sprite>
    </group>
  );
};

const LetterBubbles: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  return (
    <group>
      {BUBBLES.map((bubble) => (
        <LetterBubble key={bubble.letter} {...bubble} t={t} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------
// Floating candles and books
// ---------------------------------------------------------------------------

const FLOATING_CANDLES: Array<{ pos: Vec3; phase: number }> = [
  { pos: [-2.6, 4.25, -1.0], phase: 0.2 },
  { pos: [2.62, 4.5, -1.25], phase: 1.1 },
  { pos: [-2.7, 5.0, -2.8], phase: 2.2 },
  { pos: [2.68, 5.15, -2.9], phase: 3.0 },
  { pos: [-3.05, 3.55, -2.0], phase: 4.1 },
];

const FloatingCandles: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  return (
    <group>
      {FLOATING_CANDLES.map((candle, index) => (
        <group
          key={index}
          position={[candle.pos[0], candle.pos[1] + Math.sin(t * 1.7 + candle.phase) * 0.1, candle.pos[2]]}
          rotation={[Math.sin(t * 0.9 + candle.phase) * 0.08, 0, Math.cos(t * 0.8 + candle.phase) * 0.08]}
          scale={0.95}
        >
          <mesh>
            <cylinderGeometry args={[0.13, 0.1, 0.028, 18]} />
            <meshStandardMaterial color={GOLD} roughness={0.3} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <cylinderGeometry args={[0.05, 0.052, 0.28, 14]} />
            <meshStandardMaterial color="#FFF1D8" roughness={0.56} />
          </mesh>
          <mesh position={[0, 0.17, 0]}>
            <cylinderGeometry args={[0.052, 0.054, 0.035, 14]} />
            <meshStandardMaterial color="#E96A8B" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.38, 0]} scale={[0.46, 1.0, 0.46]}>
            <sphereGeometry args={[0.11, 12, 10]} />
            <meshBasicMaterial color="#FFC15C" toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.365, 0]} scale={[0.24, 0.58, 0.24]}>
            <sphereGeometry args={[0.11, 10, 8]} />
            <meshBasicMaterial color="#FFF2C2" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const FloatingBooks: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  return (
    <group>
      <group
        position={[-2.78, 4.28 + Math.sin(t * 1.35 + 0.7) * 0.1, -1.72]}
        rotation={[0.22 + Math.sin(t * 0.8) * 0.12, 0.55 + t * 0.35, 0.16 + Math.cos(t * 0.9) * 0.1]}
        scale={0.72}
      >
        <FlatBook width={1.1} depth={0.82} thickness={0.22} color="#225C76" />
      </group>
      <group
        position={[2.78, 4.34 + Math.sin(t * 1.45 + 2.1) * 0.1, -2.1]}
        rotation={[-0.2 + Math.cos(t * 0.85) * 0.12, -0.6 - t * 0.32, -0.12 + Math.sin(t * 0.95) * 0.1]}
        scale={0.72}
      >
        <FlatBook width={1.1} depth={0.82} thickness={0.22} color="#7F2430" />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------------------
// Crystal cluster (background, echoing the crystal-mine reference)
// ---------------------------------------------------------------------------

const SHARDS: Array<{ pos: Vec3; rot: Vec3; scale: Vec3; color: string; emissive: number }> = [
  { pos: [-0.15, 1.55, 0], rot: [0.05, 0.3, 0.12], scale: [0.7, 2.25, 0.7], color: "#5FC9FF", emissive: 1.15 },
  { pos: [-0.72, 1.05, 0.18], rot: [0.12, 0.8, -0.34], scale: [0.52, 1.5, 0.52], color: "#7D9CFF", emissive: 0.95 },
  { pos: [0.45, 0.95, 0.24], rot: [-0.16, 0.1, 0.42], scale: [0.46, 1.35, 0.46], color: "#46E0E8", emissive: 1.0 },
  { pos: [0.86, 0.62, -0.1], rot: [0.08, 0.8, 0.72], scale: [0.32, 0.9, 0.32], color: "#5FC9FF", emissive: 1.05 },
  { pos: [-1.05, 0.55, -0.16], rot: [-0.15, 0.2, -0.78], scale: [0.3, 0.82, 0.3], color: "#9B8CFF", emissive: 0.9 },
];

const CrystalCluster: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const flash = smoothstep(96, 102, frame) * (1 - 0.5 * smoothstep(102, 120, frame));
  const materials = useMemo(
    () =>
      SHARDS.map(
        (shard) =>
          new THREE.MeshStandardMaterial({
            color: shard.color,
            emissive: "#1A73FF",
            emissiveIntensity: shard.emissive,
            roughness: 0.14,
            metalness: 0.2,
            flatShading: true,
            transparent: true,
            opacity: 0.93,
          }),
      ),
    [],
  );

  return (
    <group position={[-3.65, 0.48, -5.65]}>
      {/* Dark rock socket. */}
      <mesh position={[0, 0.22, 0]} scale={[1.5, 0.5, 1.15]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.78, 0]} />
        <meshStandardMaterial color="#2A3350" roughness={0.84} />
      </mesh>
      {SHARDS.map((shard, index) => (
        <mesh key={index} position={shard.pos} rotation={shard.rot} scale={shard.scale} material={materials[index]}>
          <octahedronGeometry args={[0.62, 0]} />
        </mesh>
      ))}
      {/* Two levitating splinters. */}
      <mesh position={[1.05, 2.55 + Math.sin(t * 1.9) * 0.14, 0.5]} rotation={[0.3, t * 0.5, 0.5]} scale={[0.2, 0.56, 0.2]} material={materials[2]}>
        <octahedronGeometry args={[0.62, 0]} />
      </mesh>
      <mesh position={[-1.2, 3.05 + Math.sin(t * 1.6 + 1.4) * 0.14, 0.2]} rotation={[0.5, -t * 0.45, -0.6]} scale={[0.16, 0.46, 0.16]} material={materials[1]}>
        <octahedronGeometry args={[0.62, 0]} />
      </mesh>
      <pointLight
        position={toVec3(STYLE.lighting.practicals.crystals.position)}
        color={STYLE.lighting.practicals.crystals.color}
        intensity={STYLE.lighting.practicals.crystals.intensity + flash * STYLE.lighting.practicals.crystals.flashBoost}
        distance={STYLE.lighting.practicals.crystals.distance}
        decay={STYLE.lighting.practicals.crystals.decay}
      />
    </group>
  );
};

// ---------------------------------------------------------------------------
// Dust motes and magic sparks
// ---------------------------------------------------------------------------

const MagicParticles: React.FC<{ frame: number }> = ({ frame }) => {
  const t = frame / FPS;
  const sparkTex = useMemo(() => makeSparkTexture(), []);
  const flash = smoothstep(96, 102, frame) * (1 - 0.5 * smoothstep(102, 120, frame));

  const { warm, cyan } = useMemo(() => {
    const rng = mulberry32(60123);
    const makePoints = (count: number, xr: number, yr: [number, number], zr: [number, number]) => {
      const arr = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        arr[i * 3] = (rng() * 2 - 1) * xr;
        arr[i * 3 + 1] = yr[0] + rng() * (yr[1] - yr[0]);
        arr[i * 3 + 2] = zr[0] + rng() * (zr[1] - zr[0]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      return g;
    };
    return {
      warm: makePoints(190, 5.4, [0.5, 9.4], [-8, 3.2]),
      cyan: makePoints(84, 3.2, [1.2, 6.6], [-4.5, 3.0]),
    };
  }, []);

  return (
    <group rotation={[0, Math.sin(t * 0.25) * 0.018, 0]} position={[0, Math.sin(t * 0.55) * 0.04, 0]}>
      <points geometry={warm}>
        <pointsMaterial
          map={sparkTex}
          color="#FFD99A"
          size={0.08 + flash * 0.015}
          sizeAttenuation
          transparent
          opacity={0.5 + 0.14 * Math.sin(t * 2.2) + flash * 0.16}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
      <points geometry={cyan}>
        <pointsMaterial
          map={sparkTex}
          color="#7DE8FF"
          size={0.075 + flash * 0.02}
          sizeAttenuation
          transparent
          opacity={0.48 + 0.14 * Math.sin(t * 2.7 + 1.2) + flash * 0.2}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
};

export const SceneProps: React.FC<{ frame: number }> = ({ frame }) => {
  return (
    <group>
      <CakeTable />
      <BookStack />
      <HangingLanterns />
      <SpellOrb frame={frame} />
      <LetterBubbles frame={frame} />
      <FloatingCandles frame={frame} />
      <FloatingBooks frame={frame} />
      <CrystalCluster frame={frame} />
      <MagicParticles frame={frame} />
    </group>
  );
};
