import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import React, { useEffect, useMemo } from "react";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
} from "three";
import { ThreeCanvas } from "@remotion/three";
import {
  AbsoluteFill,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const SHOT_FRAMES = 40;

const CAPTIONS: { from: number; text: string }[] = [
  { from: 0, text: "In this town" },
  { from: 40, text: "everyone smiles" },
  { from: 80, text: "always" },
];

const Character: React.FC<{ frame: number }> = ({ frame }) => {
  const gltf = useLoader(GLTFLoader, staticFile("models/hero.glb"));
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
  const bob = Math.sin(t * 2) * 0.05;
  return <primitive object={scene} position={[0.9, 0.4 + bob, 0.2]} />;
};


const CameraController: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = useThree((s) => s.camera);
  const shotIndex = Math.floor(frame / SHOT_FRAMES);
  const shotFrame = frame - shotIndex * SHOT_FRAMES;
  const shotProgress = shotFrame / SHOT_FRAMES;

  // base positions per shot (hard cut)
  const bases = [
    { x: 0, y: 1.6, z: 4.2 },
    { x: 0.4, y: 1.5, z: 3.8 },
    { x: -0.3, y: 1.7, z: 4.0 },
  ];
  const base = bases[shotIndex % bases.length];

  // constant slow push-in
  const z = base.z - shotProgress * 0.6;
  cam.position.set(base.x, base.y, z);
  cam.lookAt(0, 1.3, 0);
  return null;
};

const FaceDecal: React.FC = () => {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#f2d2b6";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#2b1d12";
      // eyes
      ctx.beginPath();
      ctx.arc(80, 100, 14, 0, Math.PI * 2);
      ctx.arc(176, 100, 14, 0, Math.PI * 2);
      ctx.fill();
      // catchlights
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(74, 94, 4, 0, Math.PI * 2);
      ctx.arc(170, 94, 4, 0, Math.PI * 2);
      ctx.fill();
      // brows
      ctx.strokeStyle = "#2b1d12";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(60, 78);
      ctx.lineTo(100, 72);
      ctx.moveTo(156, 72);
      ctx.lineTo(196, 78);
      ctx.stroke();
      // smile
      ctx.beginPath();
      ctx.arc(128, 150, 40, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
    const tex = new CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  return (
    <mesh position={[0, 1.7, 0.45]}>
      <planeGeometry args={[0.35, 0.35]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
};

export const MainShort: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const caption = CAPTIONS.reduce((acc, c) => (frame >= c.from ? c.text : acc), "");

  const captionOpacity = interpolate(
    frame % SHOT_FRAMES,
    [0, 6, SHOT_FRAMES - 6, SHOT_FRAMES],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const captionScale = spring({ frame: frame % SHOT_FRAMES, fps: 30, config: { damping: 12 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#87ceeb" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 45, near: 0.1, far: 100, position: [0, 1.6, 4.2] }}
      >
        <color attach="background" args={["#87ceeb"]} />
        <fog attach="fog" args={["#bfe3ff", 8, 40]} />

        <ambientLight intensity={0.4} />
        <directionalLight
          position={[5, 8, 4]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[-4, 3, -2]} intensity={0.6} color="#ffe9c2" />
        {/* rim */}
        <spotLight position={[-3, 4, -6]} intensity={1.4} angle={0.5} penumbra={0.6} color="#ffffff" />

        <CameraController />

        {/* ground */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#6fa36b" />
        </mesh>

        {/* simple town buildings */}
        <mesh position={[-6, 1, -8]} castShadow receiveShadow>
          <boxGeometry args={[3, 2, 3]} />
          <meshStandardMaterial color="#c9b79c" />
        </mesh>
        <mesh position={[7, 1.5, -10]} castShadow receiveShadow>
          <boxGeometry args={[4, 3, 4]} />
          <meshStandardMaterial color="#b8a892" />
        </mesh>

        <Character frame={frame} />
        <Prop frame={frame} />
        <FaceDecal />

        <EffectComposer>
          <Bloom luminanceThreshold={0.7} intensity={0.35} />
        </EffectComposer>
      </ThreeCanvas>

      {/* Captions */}
      <AbsoluteFill
        style={{
          justifyContent: "flex-end",
          alignItems: "center",
          paddingBottom: "8%",
          pointerEvents: "none",
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontSize: 72,
            fontWeight: 900,
            textTransform: "uppercase",
            textShadow: "0 4px 12px rgba(0,0,0,0.8)",
            opacity: captionOpacity,
            transform: `scale(${captionScale})`,
            textAlign: "center",
            maxWidth: "88%",
            lineHeight: 1.1,
          }}
        >
          {caption}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
