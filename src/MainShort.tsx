import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import React, { useEffect, useMemo } from "react";
import {
  ACESFilmicToneMapping,
  BackSide,
  CanvasTexture,
  CylinderGeometry,
  FrontSide,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  SRGBColorSpace,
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

    // Face decal: curved transparent cartoon-ink patch just outside the front (+Z) of the head
    const head = scene.getObjectByName("Hero_Head");
    if (head) {
      const canvas = document.createElement("canvas");
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 512, 512);
        const ink = STYLE.colors.ink;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        // huge white cartoon eyes with bold black outline
        ctx.fillStyle = STYLE.colors.eyeWhite;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 16;
        for (const cx of [136, 376]) {
          ctx.beginPath();
          ctx.arc(cx, 236, 66, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        // small pupils with a tiny highlight
        ctx.fillStyle = ink;
        for (const cx of [148, 364]) {
          ctx.beginPath();
          ctx.arc(cx, 248, 16, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#FFFFFF";
        for (const cx of [153, 369]) {
          ctx.beginPath();
          ctx.arc(cx, 242, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        // arched brows
        ctx.strokeStyle = ink;
        ctx.lineWidth = 20;
        ctx.beginPath();
        ctx.moveTo(56, 138);
        ctx.quadraticCurveTo(136, 92, 216, 132);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(296, 132);
        ctx.quadraticCurveTo(376, 92, 456, 138);
        ctx.stroke();
        // crisp smile
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(196, 336);
        ctx.quadraticCurveTo(256, 416, 316, 336);
        ctx.stroke();
        // subtle cheek marks
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(48, 306);
        ctx.lineTo(68, 320);
        ctx.moveTo(464, 306);
        ctx.lineTo(444, 320);
        ctx.stroke();
      }
      const tex = new CanvasTexture(canvas);
      tex.colorSpace = SRGBColorSpace;
      tex.needsUpdate = true;
      // CylinderGeometry theta 0 is +Z: arc centered on +Z (thetaStart -0.4, length 0.8)
      // radius 0.515 = head radius 0.50 + 0.015 offset, depthWrite false so it isn't occluded
      const geo = new CylinderGeometry(0.515, 0.515, 0.4, 24, 1, true, -0.4, 0.8);
      const mat = new MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
        side: FrontSide,
        toneMapped: false,
      });
      const decal = new Mesh(geo, mat);
      decal.name = "Hero_Face";
      decal.renderOrder = 2;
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
  return <primitive object={scene} position={[2.05, bob, -1.4]} />;
};

const CameraController: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = useThree((s) => s.camera);
  const shots = STYLE.camera.shots;
  const shotIndex = Math.min(shots.length - 1, Math.floor(frame / SHOT_FRAMES));
  const shotFrame = frame - shotIndex * SHOT_FRAMES;
  const shotProgress = Math.min(1, Math.max(0, shotFrame / SHOT_FRAMES));
  const shot = shots[shotIndex];

  // Continuous slow push-in: move toward the look target by `push` fraction over the shot
  const p = shotProgress * shot.push;
  cam.position.set(
    shot.from[0] + (shot.look[0] - shot.from[0]) * p,
    shot.from[1] + (shot.look[1] - shot.from[1]) * p,
    shot.from[2] + (shot.look[2] - shot.from[2]) * p,
  );
  cam.lookAt(shot.look[0], shot.look[1], shot.look[2]);
  return null;
};

const Sky: React.FC = () => {
  const tex = useMemo(() => {
    const W = 1024;
    const H = 1024;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (ctx) {
      // Warm-amber-to-navy gradient, zenith navy down to amber horizon
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0.0, STYLE.colors.skyTwilightTop);
      g.addColorStop(0.3, "#16284E");
      g.addColorStop(0.4, "#24335C");
      g.addColorStop(0.455, "#5A4562");
      g.addColorStop(0.485, STYLE.colors.skyTwilightHorizon);
      g.addColorStop(0.505, "#C98550");
      g.addColorStop(0.56, "#7A5148");
      g.addColorStop(0.7, "#3A3148");
      g.addColorStop(1.0, "#20263A");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);

      // Faint stars in the upper sky (deterministic)
      let seed = 1234567;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < STYLE.sky.starCount; i++) {
        const x = rand() * W;
        const y = (0.06 + rand() * 0.41) * H;
        const r = 0.6 + rand() * 0.7;
        const a = 0.25 + rand() * 0.35;
        ctx.fillStyle = `rgba(255, 244, 224, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const t = new CanvasTexture(c);
    t.needsUpdate = true;
    t.generateMipmaps = false;
    t.minFilter = LinearFilter;
    t.magFilter = LinearFilter;
    return t;
  }, []);
  return (
    <mesh>
      <sphereGeometry args={[60, 48, 32]} />
      <meshBasicMaterial map={tex} side={BackSide} fog={false} toneMapped={false} />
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
        camera={{
          fov: STYLE.camera.fov,
          near: 0.1,
          far: 200,
          position: [
            STYLE.camera.shots[0].from[0],
            STYLE.camera.shots[0].from[1],
            STYLE.camera.shots[0].from[2],
          ],
        }}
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
