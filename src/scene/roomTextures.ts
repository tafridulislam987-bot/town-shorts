import * as THREE from "three";
import { mulberry32 } from "./utils";

const finish = (canvas: HTMLCanvasElement, repeat = true): THREE.CanvasTexture => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
};

const makeCanvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return { canvas: c, ctx };
};

export const makeWoodPlankTexture = (base = "#3A2418", dark = "#1F130C", light = "#5A3A26"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 64;
  const rng = mulberry32(7711);
  for (let y = 0; y < 512; y += plankH) {
    // plank body
    const g = ctx.createLinearGradient(0, y, 0, y + plankH);
    g.addColorStop(0, light);
    g.addColorStop(0.5, base);
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.fillRect(0, y + 2, 512, plankH - 4);
    // grain lines
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const yy = y + 4 + rng() * (plankH - 8);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(512, yy + (rng() - 0.5) * 6);
      ctx.stroke();
    }
    // seam
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }
  // vertical cracks
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 8; i++) {
    const x = 20 + rng() * 470;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + (rng() - 0.5) * 8, 512);
    ctx.stroke();
  }
  return finish(canvas);
};

export const makePlasterTexture = (base = "#1F2942", tint = "#2A3450"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(3301);
  for (let i = 0; i < 4000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 0.5 + rng() * 1.5;
    ctx.fillStyle = rng() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.06)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // subtle vertical streaks
  for (let i = 0; i < 12; i++) {
    const x = rng() * 512;
    const w = 8 + rng() * 24;
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.03)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w, 512);
  }
  ctx.fillStyle = tint;
  ctx.globalAlpha = 0.15;
  ctx.fillRect(0, 0, 512, 512);
  ctx.globalAlpha = 1;
  return finish(canvas);
};

export const makeWallpaperTexture = (base = "#1B2238", pattern = "#2A3352"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(9912);
  // damask-ish vertical stripes
  for (let x = 0; x < 512; x += 64) {
    ctx.fillStyle = pattern;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, 0, 32, 512);
    ctx.globalAlpha = 1;
  }
  // small motifs
  for (let i = 0; i < 60; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.strokeStyle = "rgba(217,168,74,0.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, 6 + rng() * 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finish(canvas);
};

export const makeCarpetTexture = (base = "#3B2418", accent = "#5A3322"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(5521);
  for (let i = 0; i < 12000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.6 ? accent : "rgba(0,0,0,0.15)";
    ctx.fillRect(x, y, 1, 1);
  }
  // border
  ctx.strokeStyle = "rgba(217,168,74,0.25)";
  ctx.lineWidth = 8;
  ctx.strokeRect(20, 20, 472, 472);
  ctx.strokeStyle = "rgba(217,168,74,0.12)";
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, 432, 432);
  return finish(canvas);
};

export const makeConcreteTexture = (base = "#3A3A3A"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(4410);
  for (let i = 0; i < 8000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const v = Math.floor(rng() * 40);
    ctx.fillStyle = `rgba(${v},${v},${v},0.12)`;
    ctx.fillRect(x, y, 2, 2);
  }
  // cracks
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    const x0 = rng() * 512;
    const y0 = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    let x = x0, y = y0;
    for (let j = 0; j < 8; j++) {
      x += (rng() - 0.5) * 40;
      y += (rng() - 0.5) * 40;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  return finish(canvas);
};

export const makeGrassTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = "#1F4A2A";
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(2211);
  for (let i = 0; i < 20000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const h = 2 + rng() * 6;
    ctx.strokeStyle = rng() > 0.5 ? "#2E6B3A" : "#173D20";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 3, y - h);
    ctx.stroke();
  }
  return finish(canvas);
};

export const makeSkyTexture = (top: string, mid: string, bottom: string): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 1024);
  const g = ctx.createLinearGradient(0, 0, 0, 1024);
  g.addColorStop(0, top);
  g.addColorStop(0.5, mid);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 1024);
  return finish(canvas, false);
};

export const makeMoonGlowTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,245,220,1)");
  g.addColorStop(0.4, "rgba(255,230,180,0.5)");
  g.addColorStop(1, "rgba(255,230,180,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return finish(canvas, false);
};

// Checker tile floor with grout and a soft worn sheen.
export const makeTileTexture = (base = "#CFC8B8", alt = "#B7AE9C", grout = "#6E695E"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);
  const size = 64;
  const rng = mulberry32(6120);
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? base : alt;
      ctx.fillRect(x * size + 2, y * size + 2, size - 4, size - 4);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(x * size + 6, y * size + 6, size - 22, 3);
    }
  }
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.fillStyle = rng() > 0.5 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(x, y, 2, 2);
  }
  return finish(canvas);
};

// Horizontal clapboard siding.
export const makeSidingTexture = (base = "#D8C7A4", shade = "#A99773"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(1850);
  for (let y = 0; y < 512; y += 32) {
    const g = ctx.createLinearGradient(0, y, 0, y + 32);
    g.addColorStop(0, shade);
    g.addColorStop(0.18, base);
    g.addColorStop(1, base);
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 512, 32);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(0, y + 30, 512, 2);
  }
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = "rgba(0,0,0,0.04)";
    ctx.fillRect(rng() * 512, rng() * 512, 12 + rng() * 30, 1);
  }
  return finish(canvas);
};

// Splat-mapped yard: grass, packed dirt patches and a worn path.
export const makeSplatGrassTexture = (mood: "morning" | "night" = "morning"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grass = mood === "morning" ? "#3F7A34" : "#1F3A2A";
  const light = mood === "morning" ? "#6BA246" : "#2E5640";
  const dark = mood === "morning" ? "#27522A" : "#142A1E";
  const dirt = mood === "morning" ? "#6E5738" : "#3A2E24";
  ctx.fillStyle = grass;
  ctx.fillRect(0, 0, 512, 512);
  const rng = mulberry32(4477);
  // Large worn dirt splats.
  for (let i = 0; i < 14; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 26 + rng() * 54;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, dirt);
    g.addColorStop(0.6, dirt);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.3, r, rng() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Grass blades.
  for (let i = 0; i < 16000; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const h = 2 + rng() * 6;
    ctx.strokeStyle = rng() > 0.55 ? light : dark;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 3, y - h);
    ctx.stroke();
  }
  return finish(canvas);
};

// Soft radial alpha mask for contact shadows / fake AO decals / glows.
export const makeRadialAlphaTexture = (rgb = "0,0,0", alpha = 0.7): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
};

// Warm handwritten caption strip texture for framed art (no readable words).
export const makeFramedArtTexture = (kind = 0): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 320);
  const palettes = [
    ["#22304E", "#D9A84A", "#7FA0D8"],
    ["#3A2434", "#E0B36A", "#9A6A8A"],
    ["#1F3A34", "#D8C48A", "#6AA08A"],
  ];
  const [bg, gold, blue] = palettes[kind % palettes.length];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 320);
  const g = ctx.createLinearGradient(0, 0, 0, 320);
  g.addColorStop(0, "rgba(255,255,255,0.16)");
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  g.addColorStop(1, "rgba(0,0,0,0.3)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 320);
  // Hills.
  ctx.fillStyle = blue;
  ctx.beginPath();
  ctx.moveTo(0, 236);
  ctx.quadraticCurveTo(70, 176, 140, 226);
  ctx.quadraticCurveTo(196, 188, 256, 232);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.fill();
  // Moon.
  ctx.fillStyle = gold;
  ctx.beginPath();
  ctx.arc(184, 86, 30, 0, Math.PI * 2);
  ctx.fill();
  // House.
  ctx.fillStyle = "#1A1410";
  ctx.fillRect(64, 206, 78, 62);
  ctx.beginPath();
  ctx.moveTo(54, 208);
  ctx.lineTo(103, 168);
  ctx.lineTo(152, 208);
  ctx.fill();
  ctx.fillStyle = gold;
  ctx.fillRect(80, 222, 18, 22);
  ctx.fillRect(112, 222, 18, 22);
  return finish(canvas, false);
};

// Soft radial ring (dust shockwave / floor ripple): transparent centre, bright
// thin band, then a long fade to zero.
export const makeRingAlphaTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 126);
  g.addColorStop(0.0, "rgba(255,255,255,0)");
  g.addColorStop(0.58, "rgba(255,255,255,0)");
  g.addColorStop(0.74, "rgba(255,255,255,0.5)");
  g.addColorStop(0.84, "rgba(255,255,255,0.82)");
  g.addColorStop(0.93, "rgba(255,255,255,0.22)");
  g.addColorStop(1.0, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return finish(canvas, false);
};

// Stylised portrait illustration of Jett (right, blue jacket, dark hair) and
// Grandpa (left, cap, glasses, flannel) in a warm sepia photo.
export const makePhotoTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 320);
  // Warm dusk backdrop with a soft sun disc.
  const sky = ctx.createLinearGradient(0, 0, 0, 320);
  sky.addColorStop(0, "#F0DCB4");
  sky.addColorStop(0.55, "#D8B482");
  sky.addColorStop(1, "#8A6C48");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 320);
  const sun = ctx.createRadialGradient(190, 70, 4, 190, 70, 70);
  sun.addColorStop(0, "rgba(255,244,214,0.95)");
  sun.addColorStop(0.4, "rgba(255,224,168,0.5)");
  sun.addColorStop(1, "rgba(255,214,150,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(110, 0, 146, 150);
  // Lawn + distant fence line.
  ctx.fillStyle = "#7A6A44";
  ctx.beginPath();
  ctx.moveTo(0, 232);
  ctx.quadraticCurveTo(128, 214, 256, 236);
  ctx.lineTo(256, 320);
  ctx.lineTo(0, 320);
  ctx.fill();
  ctx.fillStyle = "#9A8656";
  for (let x = 8; x < 256; x += 22) ctx.fillRect(x, 208, 5, 20);
  ctx.fillRect(0, 214, 256, 4);

  // Rounded Roblox-style bust: head, hair/cap, face, tinted shoulders.
  const bust = (
    cx: number,
    headY: number,
    headR: number,
    skin: string,
    shirt: string,
    shirtDark: string,
    hair: string,
    opts: { glasses?: boolean; cap?: boolean; scarf?: boolean } = {},
  ) => {
    // shoulders / torso
    const sw = headR * 2.5;
    const sy = headY + headR * 0.98;
    ctx.fillStyle = shirt;
    ctx.beginPath();
    ctx.roundRect(cx - sw / 2, sy, sw, 74, 12);
    ctx.fill();
    ctx.fillStyle = shirtDark;
    ctx.fillRect(cx - sw / 2 + 8, sy + 6, 10, 64);
    ctx.fillRect(cx + sw / 2 - 18, sy + 6, 10, 64);
    // neck
    ctx.fillStyle = skin;
    ctx.fillRect(cx - headR * 0.34, headY + headR * 0.72, headR * 0.68, headR * 0.4);
    // head
    const hg = ctx.createLinearGradient(cx - headR, headY - headR, cx + headR, headY + headR);
    hg.addColorStop(0, skin);
    hg.addColorStop(1, "#B98E62");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.roundRect(cx - headR, headY - headR, headR * 2, headR * 2.06, headR * 0.38);
    ctx.fill();
    // hair or cap
    ctx.fillStyle = hair;
    if (opts.cap) {
      ctx.beginPath();
      ctx.roundRect(cx - headR * 1.06, headY - headR * 1.16, headR * 2.12, headR * 0.62, 10);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + headR * 0.72, headY - headR * 0.56, headR * 0.86, headR * 0.2, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fillRect(cx - headR * 0.9, headY - headR * 1.02, headR * 1.8, 5);
    } else {
      ctx.beginPath();
      ctx.roundRect(cx - headR * 1.02, headY - headR * 1.14, headR * 2.04, headR * 0.72, 12);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx - headR * 1.02, headY - headR * 0.62, headR * 0.3, headR * 0.62, 8);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx + headR * 0.72, headY - headR * 0.62, headR * 0.3, headR * 0.62, 8);
      ctx.fill();
    }
    // eyes with catchlights
    const ey = headY + headR * 0.08;
    for (const side of [-1, 1]) {
      ctx.fillStyle = "#2A1E14";
      ctx.beginPath();
      ctx.ellipse(cx + side * headR * 0.38, ey, headR * 0.115, headR * 0.17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFF8EA";
      ctx.beginPath();
      ctx.arc(cx + side * headR * 0.38 - 1.5, ey - headR * 0.06, headR * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
    if (opts.glasses) {
      ctx.strokeStyle = "#C99A3D";
      ctx.lineWidth = 2.4;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + side * headR * 0.38, ey + 1, headR * 0.24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(cx - headR * 0.14, ey + 1);
      ctx.lineTo(cx + headR * 0.14, ey + 1);
      ctx.stroke();
    }
    // brows + smile
    ctx.strokeStyle = opts.glasses ? "#E8E0D0" : "#3A2A1C";
    ctx.lineWidth = opts.glasses ? 3.4 : 2.4;
    ctx.lineCap = "round";
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * headR * 0.56, ey - headR * 0.32);
      ctx.quadraticCurveTo(cx + side * headR * 0.38, ey - headR * 0.4, cx + side * headR * 0.2, ey - headR * 0.32);
      ctx.stroke();
    }
    ctx.strokeStyle = "#3A2216";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, headY + headR * 0.42, headR * 0.34, 0.22, Math.PI - 0.22);
    ctx.stroke();
    if (opts.scarf) {
      ctx.fillStyle = "#C24A3C";
      ctx.beginPath();
      ctx.roundRect(cx - headR * 0.52, sy - 2, headR * 1.04, 13, 6);
      ctx.fill();
    }
  };

  // Grandpa (left, tall) and Jett (right, small, leaning in).
  bust(80, 128, 34, "#D8B48E", "#7A4A3A", "#5A3228", "#EDE6DB", { glasses: true, cap: true });
  bust(172, 168, 27, "#E4C29C", "#3A5E92", "#2A4670", "#3A2A1E", { scarf: true });
  // Grandpa's hand resting on Jett's shoulder.
  ctx.fillStyle = "#D8B48E";
  ctx.beginPath();
  ctx.ellipse(136, 226, 15, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Soft sepia wash + vignette + white photo border.
  const tint = ctx.createLinearGradient(0, 0, 0, 320);
  tint.addColorStop(0, "rgba(255,224,170,0.16)");
  tint.addColorStop(0.6, "rgba(255,200,130,0.04)");
  tint.addColorStop(1, "rgba(60,36,16,0.28)");
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 320);
  const vig = ctx.createRadialGradient(128, 150, 70, 128, 160, 200);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(40,24,10,0.42)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 256, 320);
  ctx.strokeStyle = "#F4EAD2";
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 306);
  return finish(canvas, false);
};