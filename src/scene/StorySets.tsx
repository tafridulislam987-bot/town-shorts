import React from "react";
import { useCurrentFrame } from "remotion";
import { FPS } from "../styleConfig";
import { toVec3 } from "./utils";

// Lightweight, continuously animated story geometry replacing the old academy set.
// Six logical sets are represented by frame-driven visibility and motion.

const BootPrint: React.FC<{ position: [number, number, number]; color: string; scale?: number; opacity?: number }> = ({
  position,
  color,
  scale = 1,
  opacity = 0.9,
}) => (
  <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} scale={scale}>
    <circleGeometry args={[0.35, 16]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
  </mesh>
);

export const StorySets: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;

  // Six set boundaries across the (dynamic) duration; use modulo-safe segments.
  const seg = Math.floor((frame % 3600) / 600);

  // Continuous slow drift for every shot.
  const drift = Math.sin(t * 0.6) * 0.08;

  return (
    <group position={[0, 0, drift]}>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -3]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0B1020" roughness={0.6} metalness={0.2} />
      </mesh>

      {/* Set 1: house exterior/hallway hint */}
      {seg === 0 && (
        <group>
          <mesh position={[0, 2, -8]}>
            <boxGeometry args={[6, 4, 0.3]} />
            <meshStandardMaterial color="#1A2238" roughness={0.8} />
          </mesh>
          {/* Glowing boot prints along hallway */}
          {[0, 1, 2, 3, 4].map((i) => (
            <BootPrint key={i} position={[-1.2 + i * 0.6, 0.02, -2 - i * 0.3]} color="#FFB45C" opacity={0.7} />
          ))}
        </group>
      )}

      {/* Set 2: Mr. Vance flashback slate-blue */}
      {seg === 1 && (
        <group>
          <mesh position={[0, 1.5, -6]}>
            <boxGeometry args={[8, 3, 0.2]} />
            <meshStandardMaterial color="#2A3450" roughness={0.9} />
          </mesh>
          <BootPrint position={[0, 0.02, -3]} color="#78A8FF" />
        </group>
      )}

      {/* Set 3: Jett's bedroom */}
      {seg === 2 && (
        <group>
          {/* Bed */}
          <mesh position={[0, 0.5, -4]}>
            <boxGeometry args={[2.4, 0.6, 3.2]} />
            <meshStandardMaterial color="#3A2418" roughness={0.7} />
          </mesh>
          {/* Doorframe */}
          <mesh position={[2.5, 1.5, -1]}>
            <boxGeometry args={[0.2, 3, 1.8]} />
            <meshStandardMaterial color="#2A1B12" roughness={0.8} />
          </mesh>
          {/* Boot prints pausing outside door */}
          <BootPrint position={[2.2, 0.02, -1]} color="#FFB45C" />
        </group>
      )}

      {/* Set 4: Day Five horror - door knob, boot prints toward bed */}
      {seg === 3 && (
        <group>
          <mesh position={[2.5, 1.2, -1]}>
            <sphereGeometry args={[0.12, 16, 12]} />
            <meshStandardMaterial color="#C99B47" metalness={0.8} roughness={0.3} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <BootPrint key={i} position={[1.5 - i * 0.4, 0.02, -2 - i * 0.3]} color="#FFB45C" />
          ))}
          {/* Wet cyan bare footprints */}
          {[0, 1, 2].map((i) => (
            <BootPrint key={"w" + i} position={[-1.0 + i * 0.3, 0.02, -5 + i * 0.2]} color="#4FD8FF" scale={0.6} />
          ))}
        </group>
      )}

      {/* Set 5: threshold stomp */}
      {seg === 4 && (
        <group>
          <BootPrint position={[0.5, 0.02, -3]} color="#FFB45C" scale={1.2} />
          {[0, 1, 2, 3].map((i) => (
            <BootPrint key={i} position={[-0.5 + i * 0.3, 0.02, -4 - i * 0.4]} color="#4FD8FF" scale={0.6} />
          ))}
        </group>
      )}

      {/* Set 6: morning porch */}
      {seg === 5 && (
        <group>
          <mesh position={[0, 0, -2]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6, 4]} />
            <meshStandardMaterial color="#3A3A3A" roughness={0.8} />
          </mesh>
          <BootPrint position={[0, 0.02, -2]} color="#FFB45C" />
        </group>
      )}

      {/* A simple point light that pulses for motion */}
      <pointLight position={toVec3([0, 4, -3])} color="#FFD9A6" intensity={8 + Math.sin(t * 2) * 2} distance={12} decay={2} />
    </group>
  );
};
