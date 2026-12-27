import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import React, { useEffect, useMemo } from "react";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  CylinderGeometry,
  Mesh,
  MeshBasicMaterial,
} from "three";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { STYLE } from "./styleConfig";

const SHOT_FRAMES = 40;

const WORDS = STYLE.captions.words;
const WORD_STARTS = STYLE.captions.wordStartFrames;

function currentWord(frame: number): string {
  let idx = 0;
  for (let i = 0; i < WORDS.length; i++) {
    if (frame >= WORD_STARTS[i]) idx = i;
    else break;
  }
  return WORDS[idx];
}

const Character: React.FC<{ frame: number }> = ({ frame }) => {
  const gltf = useLoader(GLTFLoader, staticFile("models/hero.glb"));
  const scene = useMemo(() => gltf.scene.clone(), [gltf]);

  useEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as {
        isMesh?: boolean;
        castShadow?: boolean;
        receiveShadow?: boolean;
        name?: string;
        material?: { map?: unknown; roughness?: number; metalness?: number; needsUpdate?: boolean };
      };
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const n = mesh.name || "";
        if (n.includes("Head")) {
          if (mesh.material) {
            mesh.material.roughness = STYLE.roughness.skin;
            mesh.material.metalness = STYLE.metalness.cloth;
          }
        } else if (n.includes("Torso") || n.includes("Arm")) {
          if (mesh.material) {
            mesh.material.roughness = (STYLE.roughness.clothMin + STYLE.roughness.clothMax) / 2;
            mesh.material.metalness = STYLE.metalness.cloth;
          }
        } else if (n.includes("Leg")) {
          if (mesh.material) {
            mesh.material.roughness = (STYLE.roughness.clothMin + STYLE.roughness.clothMax) / 2;
            mesh.material.metalness = STYLE.metalness.cloth;
          }
        } else if (n.includes("Button")) {
          if (mesh.material) {
            mesh.material.roughness = STYLE.roughness.metalMin;
            mesh.material.metalness = STYLE.metalness.metal;
          }
        }
      }
    });

    // Clothing canvas textures
    const torso = scene.getObjectByName("Hero_Torso") as { material?: { map?: unknown; needsUpdate?: boolean } } | null;
    // torso texture: open cobalt jacket with tee
    const torsoCanvas = document.createElement("canvas");
    torsoCanvas.width = 512;
    torsoCanvas.height = 512;
    const tctx = torsoCanvas.getContext("2d");
    if (tctx && torso && torso.material) {
      tctx.fillStyle = STYLE.colors.jacketCobalt;
      tctx.fillRect(0, 0, 512, 512);
      // lapels
      tctx.fillStyle = STYLE.colors.jacketLapel;
      tctx.fillRect(180, 0, 60, 220);
      tctx.fillRect(272, 0, 60, 220);
      // inner tee
      tctx.fillStyle = STYLE.colors.teeWhite;
      tctx.fillRect(210, 0, 92, 260);
      // buttons
      tctx.fillStyle = STYLE.colors.gold;
      for (let i = 0; i < 3; i++) {
        tctx.beginPath();
        tctx.arc(256, 120 + i * 70, 8, 0, Math.PI * 2);
        tctx.fill();
      }
      const ttex = new CanvasTexture(torsoCanvas);
      ttex.needsUpdate = true;
      torso.material.map = ttex;
      torso.material.needsUpdate = true;
    }

    const armL = scene.getObjectByName("Hero_Arm_L") as { material?: { map?: unknown; needsUpdate?: boolean } } | null;
    const armR = scene.getObjectByName("Hero_Arm_R") as { material?: { map?: unknown; needsUpdate?: boolean } } | null;
    const armCanvas = document.createElement("canvas");
    armCanvas.width = 256;
    armCanvas.height = 512;
    const actx = armCanvas.getContext("2d");
    if (actx) {
      actx.fillStyle = STYLE.colors.jacketCobalt;
      actx.fillRect(0, 0, 256, 512);
      // cuff
      actx.fillStyle = STYLE.colors.teeWhite;
      actx.fillRect(0, 420, 256, 92);
      const atex = new CanvasTexture(armCanvas);
      atex.needsUpdate = true;
      if (armL && armL.material) {
        armL.material.map = atex;
        armL.material.needsUpdate = true;
      }
      if (armR && armR.material) {
        armR.material.map = atex.clone();
        armR.material.needsUpdate = true;
      }
    }

    const legL = scene.getObjectByName("Hero_Leg_L") as { material?: { map?: unknown; needsUpdate?: boolean } } | null;
    const legR = scene.getObjectByName("Hero_Leg_R") as { material?: { map?: unknown; needsUpdate?: boolean } } | null;
    const legCanvas = document.createElement("canvas");
    legCanvas.width = 256;
    legCanvas.height = 512;
    const lctx = legCanvas.getContext("2d");
    if (lctx) {
      lctx.fillStyle = STYLE.colors.pantsDark;
      lctx.fillRect(0, 0, 256, 360);
      // shoes
      lctx.fillStyle = "#1a1a1a";
      lctx.fillRect(0, 360, 256, 152);
      const ltex = new CanvasTexture(legCanvas);
      ltex.needsUpdate = true;
      if (legL && legL.material) {
        legL.material.map = ltex;
        legL.material.needsUpdate = true;
      }
      if (legR && legR.material) {
        legR.material.map = ltex.clone();
        legR.material.needsUpdate = true;
      }
    }

    // Face decal, curved onto front of cylindrical head
    const head = scene.getObjectByName("Hero_Head");
    if (head) {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 256, 256);
        const ink = STYLE.colors.ink;
        // eyes
        ctx.fillStyle = STYLE.colors.eyeWhite;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(80, 110, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(176, 110, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // pupils
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(86, 116, 6, 0, Math.PI * 2);
        ctx.arc(182, 116, 6, 0, Math.PI * 2);
        ctx.fill();
        // eyebrows (arched)
        ctx.strokeStyle = ink;
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(52, 78);
        ctx.quadraticCurveTo(80, 62, 108, 78);
        ctx.moveTo(148, 78);
        ctx.quadraticCurveTo(176, 62, 204, 78);
        ctx.stroke();
        // mouth
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(128, 160, 34, 0.2, Math.PI - 0.2);
        ctx.stroke();
        // under-eye/cheek lines
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(52, 145);
        ctx.lineTo(70, 150);
        ctx.moveTo(186, 150);
        ctx.lineTo(204, 145);
        ctx.stroke();
      }
      const tex = new CanvasTexture(canvas);
      tex.needsUpdate = true;
      const geo = new CylinderGeometry(0.505, 0.505, 0.35, 16, 1, true, Math.PI / 2 - 0.5, 1.0);
      const mat = new MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
      const decal = new Mesh(geo, mat);
      head.add(decal);
    }
  }, [scene]);

  const t = frame / 30;
  const head = scene.getObjectByName("Hero_Head");
  const torso = scene.getObjectByName("Hero_Torso");
  const armL = scene.getObjectByName("Hero_Arm_L");
  const armR = scene.getObjectByName("Hero_Arm_R");
  const legL = scene.getObjectByName("Hero_Leg_L");
  const legR = scene.getObjectByName("Hero_Leg_R");

  if (head) head.rotation.y = Math.sin(t * 2) * 0.12;
  if (torso) torso.rotation.y = Math.sin(t * 1.5) * 0.05;
  if (armL) armL.rotation.x = Math.sin(t * 3) * 0.4 - 0.6;
  if (armR) armR.rotation.x = -Math.sin(t * 3) * 0.4 - 0.6;
  if (legL) legL.rotation.x = Math.sin(t * 3) * 0.3;
  if (legR) legR.rotation.x = -Math.sin(t * 3) * 0.3;

  return <primitive object={scene} position={[0, 0, 0]} />;
};

const Prop: React.FC<{ frame: number }> = ({ frame }) => {
  const gltf = useLoader(GLTFLoader, staticFile("models/prop.glb"));
  const scene = useMemo(() => gltf.scene.clone(), [gltf]);

  useEffect(() => {
    scene.traverse((obj) => {
      const mesh = obj as { isMesh?: boolean; castShadow?: boolean; receiveShadow?: boolean };
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
  }, [scene]);

  const t = frame / 30;
  const bob = Math.sin(t * 2) * 0.02;
  return <primitive object={scene} position={[0.9, bob, 0.2]} />;
};

const CameraController: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = useThree((s) => s.camera);
  const shotIndex = Math.floor(frame / SHOT_FRAMES);
  const shotFrame = frame - shotIndex * SHOT_FRAMES;
  const shotProgress = shotFrame / SHOT_FRAMES;

  const bases = [
    { x: 0, y: 3.4, z: 12.0 },
    { x: 0.5, y: 3.3, z: 11.6 },
    { x: -0.4, y: 3.5, z: 11.8 },
  ];
  const base = bases[shotIndex % bases.length];

  const z = base.z - shotProgress * 0.8;
  cam.position.set(base.x, base.y, z);
  cam.lookAt(0, 2.4, 0);
  return null;
};

const Sky: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2;
    c.height = 512;
    const ctx = c.getContext("2d");
    if (ctx) {
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, STYLE.colors.skyTwilightTop);
      g.addColorStop(1, STYLE.colors.skyTwilightHorizon);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 2, 512);
    }
    const t = new CanvasTexture(c);
    t.needsUpdate = true;
    return t;
  }, []);
  return (
    <mesh>
      <sphereGeometry args={[60, 32, 32]} />
      <meshBasicMaterial map={tex} side={2} />
    </mesh>
  );
};

const Building: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  roofColor?: string;
}> = ({ position, size, color, roofColor = "#5a3a2a" }) => {
  const [w, h, d] = size;
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {/* roof */}
      <mesh position={[0, h / 2 + 0.3, 0]} castShadow>
        <coneGeometry args={[Math.max(w, d) * 0.75, 0.6, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.8} />
      </mesh>
      {/* windows (front face, +z) */}
      {[-0.3, 0.3].map((x) =>
        [0.2, 0.6].map((y) => (
          <mesh key={`${x}-${y}`} position={[x * w, y * h - h / 2 + 0.5, d / 2 + 0.01]}>
            <planeGeometry args={[0.35, 0.45]} />
            <meshStandardMaterial
              color={STYLE.colors.windowGlow}
              emissive={STYLE.colors.windowGlow}
              emissiveIntensity={1.2}
            />
          </mesh>
        )),
      )}
    </group>
  );
};

export const MainShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const word = currentWord(frame);
  const wordOpacity = interpolate(frame % 20, [0, 4, 16, 20], [0, 1, 1, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#142038" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@900&display=swap');`}</style>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: STYLE.lighting.toneMappingExposure }}
        camera={{ fov: 45, near: 0.1, far: 200, position: [0, 3.4, 12.0] }}
      >
        <Sky />
        <color attach="background" args={["#142038"]} />
        <fog attach="fog" args={["#1a2a48", STYLE.lighting.fogNear, STYLE.lighting.fogFar]} />

        <ambientLight intensity={0.3} color={STYLE.colors.fillLight} />
        <hemisphereLight
          color={STYLE.colors.fillLight}
          groundColor={STYLE.colors.cobble}
          intensity={STYLE.lighting.hemisphereIntensity}
        />
        <directionalLight
          position={[5, 8, 4]}
          color={STYLE.colors.keyLight}
          intensity={STYLE.lighting.keyIntensity}
          castShadow
          shadow-mapSize-width={STYLE.lighting.shadowMap}
          shadow-mapSize-height={STYLE.lighting.shadowMap}
        />
        <pointLight position={[-4, 3, -2]} color={STYLE.colors.fillLight} intensity={STYLE.lighting.fillIntensity} />
        <pointLight position={[0, 2.4, 4.5]} color={STYLE.colors.fillLight} intensity={STYLE.lighting.frontFillIntensity} />
        <spotLight position={[0, 3, -6]} color="#ffffff" intensity={STYLE.lighting.rimIntensity} angle={0.6} penumbra={0.5} />

        <CameraController />

        {/* ground cobble */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color={STYLE.colors.cobble} roughness={0.85} metalness={0.05} />
        </mesh>

        {/* glowing decorative ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -2]}>
          <ringGeometry args={[1.6, 1.9, 32]} />
          <meshStandardMaterial
            color={STYLE.colors.windowGlow}
            emissive={STYLE.colors.windowGlow}
            emissiveIntensity={0.8}
          />
        </mesh>

        {/* road */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -2]} receiveShadow>
          <planeGeometry args={[6, 30]} />
          <meshStandardMaterial color="#3a3a3a" roughness={0.9} />
        </mesh>

        {/* sidewalks */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.5, 0.02, -2]} receiveShadow>
          <planeGeometry args={[1, 30]} />
          <meshStandardMaterial color="#8a8a8a" roughness={0.8} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3.5, 0.02, -2]} receiveShadow>
          <planeGeometry args={[1, 30]} />
          <meshStandardMaterial color="#8a8a8a" roughness={0.8} />
        </mesh>

        {/* buildings */}
        <Building position={[-4.5, 1.5, -9]} size={[3, 3, 3]} color="#8b5a3c" />
        <Building position={[-2.5, 2, -10]} size={[2.6, 4, 2.6]} color="#a0623a" />
        <Building position={[2.5, 1.5, -9]} size={[3, 3, 3]} color="#7a4a2c" />
        <Building position={[4.5, 2.5, -11]} size={[4, 5, 4]} color="#6b3f24" />
        <Building position={[-3.5, 1.2, -15]} size={[3, 2.4, 3]} color="#9c6a44" />
        <Building position={[0, 1.8, -16]} size={[4, 3.6, 4]} color="#8a5530" />
        <Building position={[3.5, 1.2, -15]} size={[3, 2.4, 3]} color="#7a4a2c" />

        {/* foreground framing pillars */}
        <mesh position={[-2.5, 1.2, 0.5]} castShadow>
          <boxGeometry args={[0.4, 2.4, 0.4]} />
          <meshStandardMaterial color="#4a3a2a" roughness={0.7} />
        </mesh>
        <mesh position={[2.5, 1.2, 0.5]} castShadow>
          <boxGeometry args={[0.4, 2.4, 0.4]} />
          <meshStandardMaterial color="#4a3a2a" roughness={0.7} />
        </mesh>
        {/* foliage hints */}
        <mesh position={[-2.5, 2.6, 0.5]} castShadow>
          <sphereGeometry args={[0.7, 8, 8]} />
          <meshStandardMaterial color="#2d6a4f" roughness={0.8} />
        </mesh>
        <mesh position={[2.5, 2.6, 0.5]} castShadow>
          <sphereGeometry args={[0.7, 8, 8]} />
          <meshStandardMaterial color="#2d6a4f" roughness={0.8} />
        </mesh>

        {/* street lamps */}
        <group position={[-4, 0, -4]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
            <meshStandardMaterial color="#333333" />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#FFE0B2" emissive="#FFE0B2" emissiveIntensity={1.0} />
          </mesh>
        </group>
        <group position={[4, 0, -4]}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 3, 8]} />
            <meshStandardMaterial color="#333333" />
          </mesh>
          <mesh position={[0, 3.1, 0]}>
            <sphereGeometry args={[0.15, 8, 8]} />
            <meshStandardMaterial color="#FFE0B2" emissive="#FFE0B2" emissiveIntensity={1.0} />
          </mesh>
        </group>

        <Character frame={frame} />
        <Prop frame={frame} />

        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={0.35} />
        </EffectComposer>
      </ThreeCanvas>

      {/* Captions */}
      <div
        style={{
          position: "absolute",
          top: `${STYLE.captions.positionTopPercent}%`,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: "#FFFFFF",
            fontSize: STYLE.captions.fontSize,
            fontWeight: 900,
            fontFamily: STYLE.captions.font,
            WebkitTextStroke: `${STYLE.captions.strokePx}px #000000`,
            paintOrder: "stroke fill",
            textShadow: "0 4px 8px rgba(0,0,0,0.5)",
            opacity: wordOpacity,
            textAlign: "center",
            maxWidth: "88%",
            lineHeight: 1.1,
          }}
        >
          {word}
        </div>
      </div>
    </AbsoluteFill>
  );
};
