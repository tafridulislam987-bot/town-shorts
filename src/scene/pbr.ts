import * as THREE from "three";
import { mulberry32 } from "./utils";

// ---------------------------------------------------------------------------
// Procedural PBR surface library.
// Every material gets a tiled albedo detail map, a roughness map and a bump
// (height) map generated from seeded value noise, so no surface is a raw flat
// colour. Albedo maps stay near-white so the material colour (and instanced
// per-instance colour) drives the hue while the map adds wear and breakup.
// ---------------------------------------------------------------------------

export type PBRKind =
  | "wood"
  | "plaster"
  | "brick"
  | "stone"
  | "roof"
  | "metal"
  | "fabric"
  | "carpet"
  | "bark"
  | "asphalt"
  | "siding"
  | "snow"
  | "paint"
  | "tile"
  | "foliage"
  | "grass";

const SIZE = 256;

// Tileable value noise on a periodic grid.
const makeNoise = (seed: number, grid: number) => {
  const rng = mulberry32(seed);
  const g = new Float32Array(grid * grid);
  for (let i = 0; i < g.length; i++) g[i] = rng();
  return (u: number, v: number): number => {
    const x = (((u % 1) + 1) % 1) * grid;
    const y = (((v % 1) + 1) % 1) * grid;
    const x0 = Math.floor(x) % grid;
    const y0 = Math.floor(y) % grid;
    const x1 = (x0 + 1) % grid;
    const y1 = (y0 + 1) % grid;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = g[y0 * grid + x0];
    const b = g[y0 * grid + x1];
    const c = g[y1 * grid + x0];
    const d = g[y1 * grid + x1];
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
};

type Channels = {
  albedo: HTMLCanvasElement;
  rough: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  metal: HTMLCanvasElement;
};

const genChannels = (kind: PBRKind, seed: number): Channels => {
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = SIZE;
    c.height = SIZE;
    return c;
  };
  const albedo = mk();
  const rough = mk();
  const bump = mk();
  const metal = mk();
  const actx = albedo.getContext("2d")!;
  const rctx = rough.getContext("2d")!;
  const bctx = bump.getContext("2d")!;
  const mctx = metal.getContext("2d")!;
  const aImg = actx.createImageData(SIZE, SIZE);
  const rImg = rctx.createImageData(SIZE, SIZE);
  const bImg = bctx.createImageData(SIZE, SIZE);
  const mImg = mctx.createImageData(SIZE, SIZE);

  const n1 = makeNoise(seed * 3 + 1, 4);
  const n2 = makeNoise(seed * 3 + 2, 8);
  const n3 = makeNoise(seed * 3 + 3, 16);
  const n4 = makeNoise(seed * 3 + 4, 32);
  const fbm = (u: number, v: number) => n1(u, v) * 0.45 + n2(u, v) * 0.27 + n3(u, v) * 0.18 + n4(u, v) * 0.1;
  const rng = mulberry32(seed * 97 + 13);

  // Kind-specific structured detail sampled per pixel.
  const sample = (u: number, v: number): { light: number; r: number; h: number } => {
    // defaults: soft mottled surface
    const f = fbm(u, v);
    const fine = n4(u * 2, v * 2);
    let light = 0.8 + 0.34 * f;
    let r = 0.62 + 0.3 * f;
    let h = 0.45 + 0.35 * f;
    switch (kind) {
      case "plaster": {
        const streak = n2(u * 0.5, v * 3) * 0.5 + n3(u * 2, v * 0.5) * 0.5;
        light = 0.84 + 0.2 * f + 0.08 * streak - 0.12 * Math.max(0, n1(u * 2, v * 2) - 0.72) * 3;
        r = 0.7 + 0.22 * f;
        h = 0.42 + 0.3 * f + 0.1 * fine;
        break;
      }
      case "paint": {
        // worn painted surface: chips reveal a darker layer
        const chip = n2(u * 3 + 0.3, v * 3 + 0.7);
        const c = chip > 0.74 ? 1 : 0;
        const edge = Math.max(0, 1 - Math.abs(chip - 0.74) * 26);
        light = (0.86 + 0.16 * f) * (c ? 0.68 : 1) - edge * 0.1;
        r = c ? 0.88 : 0.56 + 0.2 * f;
        h = 0.5 + 0.22 * f - c * 0.22;
        break;
      }
      case "wood": {
        const planks = 6;
        const pv = v * planks;
        const row = Math.floor(pv);
        const fr = pv - row;
        const seam = fr < 0.05 || fr > 0.95 ? 1 : 0;
        const off = ((row * 37) % 11) / 11;
        const grain = n1(u * 0.6 + off, v * 9 + row * 0.31) * 0.55 + n4(u * 3 + off, v * 26) * 0.45;
        const joint = Math.abs(((u + off) % 0.5) - 0.25) < 0.004 ? 1 : 0;
        const board = 0.9 + (((row * 53) % 7) / 7 - 0.5) * 0.16;
        light = board * (0.86 + 0.24 * grain) * (seam || joint ? 0.55 : 1);
        r = 0.55 + 0.3 * grain + (seam || joint ? 0.2 : 0);
        h = 0.62 + 0.24 * grain - (seam || joint ? 0.42 : 0);
        break;
      }
      case "siding": {
        const rows = 8;
        const rv = v * rows;
        const fr = rv - Math.floor(rv);
        const lip = fr < 0.08 ? 1 : 0;
        const grain = n2(u * 0.7, v * 12);
        light = (0.86 + 0.16 * f) * (1 - 0.34 * lip) * (0.92 + 0.12 * grain);
        r = 0.62 + 0.22 * f + lip * 0.2;
        h = 0.5 + 0.2 * f - lip * 0.4 + (fr / rows) * 0.2;
        break;
      }
      case "brick": {
        const rows = 10;
        const cols = 5;
        const rv = v * rows;
        const row = Math.floor(rv);
        const fr = rv - row;
        const uv = u * cols + (row % 2) * 0.5;
        const cu = uv - Math.floor(uv);
        const mortar = fr < 0.14 || fr > 0.86 || cu < 0.045 || cu > 0.955 ? 1 : 0;
        const vary = (((row * 41 + Math.floor(uv) * 17) % 13) / 13 - 0.5) * 0.26;
        light = mortar ? 0.62 + 0.1 * fine : 0.84 + vary + 0.16 * f;
        r = mortar ? 0.9 : 0.7 + 0.2 * f;
        h = mortar ? 0.2 + 0.05 * fine : 0.72 + 0.2 * f - (fr < 0.2 || cu < 0.07 ? 0.14 : 0);
        break;
      }
      case "stone": {
        const cell = Math.floor(fbm(u * 1.3, v * 1.3) * 5) / 5;
        const joint = Math.max(0, 1 - Math.abs(fbm(u * 1.3, v * 1.3) * 5 - Math.round(fbm(u * 1.3, v * 1.3) * 5)) * 5 - 0.08);
        light = 0.78 + 0.3 * f + cell * 0.12 - 0.24 * joint;
        r = 0.66 + 0.24 * f;
        h = 0.55 + 0.3 * f - 0.3 * joint;
        break;
      }
      case "roof": {
        const rows = 7;
        const cols = 6;
        const rv = v * rows;
        const row = Math.floor(rv);
        const fr = rv - row;
        const uv = u * cols + (row % 2) * 0.5;
        const cu = uv - Math.floor(uv);
        const gap = fr < 0.12 || cu < 0.05 || cu > 0.95 ? 1 : 0;
        const scallop = fr > 0.82 - 0.06 * Math.cos((cu - 0.5) * Math.PI) ? 1 : 0;
        const vary = (((row * 29 + Math.floor(uv) * 11) % 9) / 9 - 0.5) * 0.2;
        const streak = n2(u * 4, v * 0.6);
        light = (0.82 + vary + 0.16 * f) * (1 - 0.3 * gap) * (0.88 + 0.2 * streak);
        r = 0.58 + 0.26 * streak + gap * 0.15;
        h = 0.5 + 0.28 * (1 - fr) - gap * 0.3 - scallop * 0.12;
        break;
      }
      case "metal": {
        const brush = n1(u * 0.4, v * 14) * 0.6 + n3(u * 8, v * 0.7) * 0.4;
        const scratch = Math.abs(n2(u * 2 + 0.2, v * 18) - 0.5) < 0.012 ? 1 : 0;
        light = 0.84 + 0.18 * brush - scratch * 0.14;
        r = 0.3 + 0.32 * brush + scratch * 0.25;
        h = 0.5 + 0.16 * brush + scratch * 0.1;
        break;
      }
      case "fabric": {
        const weaveU = Math.sin(u * Math.PI * 2 * 26 + f * 2.2) * 0.5 + 0.5;
        const weaveV = Math.sin(v * Math.PI * 2 * 26 + f * 2.2) * 0.5 + 0.5;
        const wv = weaveU * weaveV;
        light = 0.82 + 0.2 * f + 0.12 * (wv - 0.4) + 0.06 * (n2(u * 3, v * 0.7) - 0.5);
        r = 0.78 + 0.16 * f;
        h = 0.42 + 0.34 * wv + 0.1 * fine;
        break;
      }
      case "carpet": {
        const speck = n4(u * 3, v * 3) * 0.6 + n3(u * 2, v * 2) * 0.4;
        light = 0.8 + 0.28 * speck;
        r = 0.86 + 0.1 * speck;
        h = 0.4 + 0.4 * speck;
        break;
      }
      case "bark": {
        const ridge = n2(u * 6, v * 0.8) * 0.6 + n3(u * 12, v * 1.6) * 0.4;
        const furrow = Math.abs(ridge - 0.5) < 0.06 ? 1 : 0;
        light = 0.76 + 0.3 * ridge - furrow * 0.3;
        r = 0.78 + 0.18 * ridge;
        h = 0.3 + 0.6 * ridge - furrow * 0.35;
        break;
      }
      case "asphalt": {
        const speck = n4(u * 4, v * 4);
        const crack = Math.abs(n2(u * 1.3, v * 1.3) - 0.5) < 0.018 ? 1 : 0;
        light = 0.74 + 0.3 * speck + 0.1 * f - crack * 0.3;
        r = 0.66 + 0.2 * speck + crack * 0.2;
        h = 0.45 + 0.3 * speck - crack * 0.3;
        break;
      }
      case "snow": {
        const drift = n1(u * 1.4, v * 1.4) * 0.6 + n2(u * 3, v * 3) * 0.4;
        const sparkle = n4(u * 5, v * 5) > 0.93 ? 0.16 : 0;
        light = 0.9 + 0.14 * drift + sparkle;
        r = 0.4 + 0.3 * drift - sparkle;
        h = 0.42 + 0.4 * drift + sparkle * 0.5;
        break;
      }
      case "grass": {
        // mottled turf with short blade streaks and worn patches
        const blade = n3(u * 10, v * 4) * 0.5 + n4(u * 16, v * 7) * 0.5;
        const patch = n1(u * 1.5 + 0.4, v * 1.5 + 0.2);
        light = 0.7 + 0.3 * blade + 0.22 * (patch - 0.5);
        r = 0.85 + 0.12 * blade;
        h = 0.35 + 0.5 * blade + 0.1 * patch;
        break;
      }
      case "foliage": {
        // needle / leaf clumps: streaky anisotropic detail with dappled light
        const leaf = n2(u * 5, v * 5) * 0.55 + n3(u * 9, v * 0.8) * 0.3 + n4(u * 12, v * 12) * 0.15;
        const dapple = n1(u * 2 + 0.2, v * 2 + 0.6);
        light = 0.7 + 0.36 * leaf + 0.16 * (dapple - 0.5);
        r = 0.8 + 0.16 * leaf;
        h = 0.3 + 0.6 * leaf;
        break;
      }
      case "tile": {
        const rows = 4;
        const cols = 4;
        const rv = v * rows;
        const uv = u * cols;
        const fr = rv - Math.floor(rv);
        const cu = uv - Math.floor(uv);
        const grout = fr < 0.06 || cu < 0.06 ? 1 : 0;
        const cellv = (((Math.floor(rv) * 17 + Math.floor(uv) * 31) % 7) / 7 - 0.5) * 0.14;
        light = grout ? 0.66 : 0.88 + cellv + 0.1 * f;
        r = grout ? 0.92 : 0.34 + 0.22 * f + 0.22 * n2(u * 2, v * 0.6);
        h = grout ? 0.2 : 0.78 + 0.1 * f;
        break;
      }
    }
    return { light: Math.min(1, Math.max(0.1, light)), r: Math.min(1, Math.max(0.05, r)), h: Math.min(1, Math.max(0, h)) };
  };

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const s = sample(x / SIZE, y / SIZE);
      const i = (y * SIZE + x) * 4;
      // Subtle multi-scale hue + brightness breakup (warm/cool cast around neutral).
      const warm = 0.028 * (rng() - 0.5);
      const lv = Math.round(s.light * 255);
      aImg.data[i] = Math.min(255, Math.max(0, lv + warm * 255));
      aImg.data[i + 1] = Math.min(255, Math.max(0, lv + warm * 42));
      aImg.data[i + 2] = Math.min(255, Math.max(0, lv - warm * 210));
      aImg.data[i + 3] = 255;
      const rv = Math.round(s.r * 255);
      rImg.data[i] = rv;
      rImg.data[i + 1] = rv;
      rImg.data[i + 2] = rv;
      rImg.data[i + 3] = 255;
      const hv = Math.round(s.h * 255);
      bImg.data[i] = hv;
      bImg.data[i + 1] = hv;
      bImg.data[i + 2] = hv;
      bImg.data[i + 3] = 255;
      // Metalness mask: only metal kinds are bare metal; worn paint chips expose a metallic underlayer.
      let mv = 0;
      if (kind === "metal") mv = 0.86 + 0.14 * s.light;
      else if (kind === "paint") mv = s.light < 0.75 ? 0.8 : 0;
      const mvv = Math.round(Math.min(1, Math.max(0, mv)) * 255);
      mImg.data[i] = mvv;
      mImg.data[i + 1] = mvv;
      mImg.data[i + 2] = mvv;
      mImg.data[i + 3] = 255;
    }
  }
  actx.putImageData(aImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);
  bctx.putImageData(bImg, 0, 0);
  mctx.putImageData(mImg, 0, 0);
  return { albedo, rough, bump, metal };
};

type TexSet = { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; metalnessMap: THREE.CanvasTexture };
const texCache = new Map<string, TexSet>();

const getMaps = (kind: PBRKind, seed: number, repeat: [number, number]): TexSet => {
  const key = `${kind}|${seed}|${repeat[0]}x${repeat[1]}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const ch = genChannels(kind, seed);
  const mk = (canvas: HTMLCanvasElement, srgb: boolean, rep: [number, number]) => {
    const t = new THREE.CanvasTexture(canvas);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rep[0], rep[1]);
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  const set: TexSet = {
    map: mk(ch.albedo, true, repeat),
    roughnessMap: mk(ch.rough, false, repeat),
    bumpMap: mk(ch.bump, false, repeat),
    metalnessMap: mk(ch.metal, false, repeat),
  };
  texCache.set(key, set);
  return set;
};

export type PBROpts = {
  roughness?: number;
  metalness?: number;
  bump?: number;
  repeat?: [number, number];
  seed?: number;
  emissive?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
  fog?: boolean;
};

const matCache = new Map<string, THREE.MeshStandardMaterial>();

/** Cached procedural PBR material: albedo detail + roughness map + bump map. */
export function pbr(kind: PBRKind, color: string, opts: PBROpts = {}): THREE.MeshStandardMaterial {
  const repeat = opts.repeat ?? [2, 2];
  const seed = opts.seed ?? 7;
  const key = `${kind}|${color}|${seed}|${repeat.join("x")}|${opts.roughness ?? ""}|${opts.metalness ?? ""}|${opts.bump ?? ""}|${opts.emissive ?? ""}|${opts.emissiveIntensity ?? ""}|${opts.transparent ?? ""}|${opts.opacity ?? ""}`;
  const hit = matCache.get(key);
  if (hit) return hit;
  const maps = getMaps(kind, seed, repeat);
  // Binary metalness: bare metal stays 0.85-1.0, dielectrics stay near 0.
  const metalness = kind === "metal" ? Math.max(0.85, opts.metalness ?? 0.9) : opts.metalness ?? 0.02;
  const mat = new THREE.MeshStandardMaterial({
    color,
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    metalnessMap: maps.metalnessMap,
    roughness: opts.roughness ?? 0.85,
    metalness,
    bumpMap: maps.bumpMap,
    bumpScale: opts.bump ?? 0.035,
    emissive: opts.emissive ?? "#000000",
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
    depthWrite: opts.depthWrite ?? true,
    fog: opts.fog ?? true,
  });
  mat.name = `pbr:${kind}:${color}`;
  // Base-to-top grime gradient + crevice darkening without extra passes: local
  // geometry Y drives a darker, rougher band near ground contact.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vPbrY;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPbrY = position.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying float vPbrY;",
      )
      .replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n  float pbrGrime = smoothstep(0.22, -0.52, vPbrY);\n  diffuseColor.rgb *= mix(1.0, 0.76, pbrGrime);\n  float pbrLuma = dot(sampledDiffuseColor.rgb, vec3(0.3333));\n  diffuseColor.rgb *= mix(0.88, 1.0, smoothstep(0.15, 0.72, pbrLuma));",
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\n  roughnessFactor = min(1.0, roughnessFactor + pbrGrime * 0.14);",
      );
  };
  mat.customProgramCacheKey = () => `pbr-grime-v1:${kind}`;
  matCache.set(key, mat);
  return mat;
}

/** Same as pbr(), returned as JSX material props: `<meshStandardMaterial {...pbrProps(...)} />`. */
export function pbrProps(kind: PBRKind, color: string, opts: PBROpts = {}) {
  const m = pbr(kind, color, opts);
  return {
    color,
    map: m.map,
    roughnessMap: m.roughnessMap,
    metalnessMap: m.metalnessMap,
    bumpMap: m.bumpMap,
    bumpScale: opts.bump ?? 0.035,
    roughness: opts.roughness ?? 0.85,
    metalness: m.metalness,
    side: opts.side ?? THREE.FrontSide,
  };
}

/** Emissive helper that still carries surface detail (for lit panes / glass). */
export function pbrBasicMap(kind: PBRKind, seed = 5, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  return getMaps(kind, seed, repeat).map;
}
