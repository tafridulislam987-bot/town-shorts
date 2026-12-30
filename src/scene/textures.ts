import * as THREE from "three";
import { mulberry32 } from "./utils";

type Ctx = CanvasRenderingContext2D;

const finishTexture = (
  canvas: HTMLCanvasElement,
  options: { repeat?: boolean; anisotropy?: number } = {},
): THREE.CanvasTexture => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = options.anisotropy ?? 8;
  if (options.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
};

const makeCanvas = (width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not create 2D canvas context");
  }
  return { canvas, ctx };
};

const verticalGradient = (ctx: Ctx, height: number, top: string, bottom: string): void => {
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, height);
};

// ---------------------------------------------------------------------------
// Environment textures
// ---------------------------------------------------------------------------

export const makeFloorTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(1024, 1024);
  const cx = 512;
  const cy = 512;
  const rng = mulberry32(481516);

  ctx.fillStyle = "#080C18";
  ctx.fillRect(0, 0, 1024, 1024);

  const base = ctx.createRadialGradient(cx, cy, 40, cx, cy, 500);
  base.addColorStop(0, "#323C5A");
  base.addColorStop(0.45, "#1F2942");
  base.addColorStop(1, "#0C1120");
  ctx.beginPath();
  ctx.arc(cx, cy, 500, 0, Math.PI * 2);
  ctx.fillStyle = base;
  ctx.fill();

  // Alternating marble wedges between the inner medallion and the outer rim.
  const wedges = 24;
  for (let i = 0; i < wedges; i++) {
    const a0 = (i / wedges) * Math.PI * 2;
    const a1 = ((i + 1) / wedges) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 456, a0, a1);
    ctx.arc(cx, cy, 214, a1, a0, true);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.16)";
    ctx.fill();
  }

  // Fine radial inlay lines.
  ctx.strokeStyle = "rgba(226, 176, 86, 0.34)";
  ctx.lineWidth = 2.5;
  for (let i = 0; i < wedges; i++) {
    const a = (i / wedges) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 214, cy + Math.sin(a) * 214);
    ctx.lineTo(cx + Math.cos(a) * 456, cy + Math.sin(a) * 456);
    ctx.stroke();
  }

  const ring = (radius: number, width: number, color: string, alpha = 1) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  ring(494, 12, "#D9A84A");
  ring(478, 3, "#FFE4A8", 0.8);
  ring(458, 7, "#A87B34");
  ring(408, 2.5, "#F4D89B", 0.5);
  ring(216, 7, "#D3A14A");
  ring(200, 2.5, "#FFE4A8", 0.75);

  // Eight-point compass star.
  const starPath = (points: number, outer: number, inner: number, startAngle: number) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = startAngle + (i * Math.PI) / points;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  starPath(8, 386, 128, -Math.PI / 2 + Math.PI / 8);
  ctx.fillStyle = "#0B1020";
  ctx.fill();
  ctx.strokeStyle = "#E7BA62";
  ctx.lineWidth = 8;
  ctx.stroke();

  starPath(8, 366, 118, -Math.PI / 2 + Math.PI / 8);
  const starFill = ctx.createRadialGradient(cx, cy, 20, cx, cy, 370);
  starFill.addColorStop(0, "#FFE3A2");
  starFill.addColorStop(0.45, "#D9A84A");
  starFill.addColorStop(1, "#8F6528");
  ctx.fillStyle = starFill;
  ctx.fill();

  // Ivory four-point star overlay.
  starPath(4, 318, 62, -Math.PI / 2);
  ctx.fillStyle = "#F4E9D2";
  ctx.fill();
  ctx.strokeStyle = "#0D1322";
  ctx.lineWidth = 6;
  ctx.stroke();

  // Central medallion.
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.fillStyle = "#17203A";
  ctx.fill();
  ctx.strokeStyle = "#FFE2A0";
  ctx.lineWidth = 8;
  ctx.stroke();
  starPath(8, 62, 24, -Math.PI / 2);
  ctx.fillStyle = "#F5C96B";
  ctx.fill();
  ctx.strokeStyle = "#5F3F14";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Small compass runes around the outer ring.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.PI / 16;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 432, cy + Math.sin(a) * 432);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = "rgba(255, 225, 158, 0.82)";
    ctx.fillRect(-3.5, -13, 7, 26);
    ctx.fillRect(-11, -2.5, 22, 5);
    ctx.restore();
  }

  // Subtle polished-stone wear.
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r0 = 210 + rng() * 230;
    const len = 8 + rng() * 36;
    ctx.strokeStyle = `rgba(255,255,255,${0.02 + rng() * 0.05})`;
    ctx.lineWidth = 0.8 + rng() * 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * (r0 + len), cy + Math.sin(a) * (r0 + len));
    ctx.stroke();
  }

  // Darken the outermost edge so the medallion sits into the floor.
  const edge = ctx.createRadialGradient(cx, cy, 380, cx, cy, 512);
  edge.addColorStop(0, "rgba(0,0,0,0)");
  edge.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, 1024, 1024);

  return finishTexture(canvas);
};

export const makeStoneTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  const rng = mulberry32(99173);

  ctx.fillStyle = "#0C1322";
  ctx.fillRect(0, 0, 512, 512);

  const rowH = 64;
  const blockW = 128;
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : -64;
    for (let col = -1; col <= 5; col++) {
      const x = offset + col * blockW;
      const y = row * rowH;
      const shade = 24 + Math.floor(rng() * 20);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade + 13}, ${shade + 32})`;
      ctx.fillRect(x + 3, y + 3, blockW - 6, rowH - 6);
      ctx.fillStyle = "rgba(150, 180, 255, 0.09)";
      ctx.fillRect(x + 5, y + 5, blockW - 10, 3);
      ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
      ctx.fillRect(x + 5, y + rowH - 9, blockW - 10, 4);
      // tiny cracks and chips
      if (rng() > 0.55) {
        ctx.strokeStyle = "rgba(0,0,0,0.28)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        const cx0 = x + 16 + rng() * (blockW - 40);
        const cy0 = y + 14 + rng() * (rowH - 30);
        ctx.moveTo(cx0, cy0);
        ctx.lineTo(cx0 + 10 + rng() * 18, cy0 + (rng() - 0.5) * 16);
        ctx.stroke();
      }
    }
  }

  return finishTexture(canvas, { repeat: true });
};

export const makeWindowTexture = (variant: number): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 1024);
  const rng = mulberry32(7000 + variant * 131);

  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, "#05081D");
  sky.addColorStop(0.32, "#111746");
  sky.addColorStop(0.58, "#35266F");
  sky.addColorStop(0.78, "#8A3F78");
  sky.addColorStop(0.95, "#E89963");
  sky.addColorStop(1, "#F5BD7D");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 1024);

  // Nebula glows.
  const nebula = ctx.createRadialGradient(variant === 1 ? 260 : 140, 330, 10, variant === 1 ? 260 : 140, 330, 230);
  nebula.addColorStop(0, "rgba(124, 107, 255, 0.42)");
  nebula.addColorStop(0.55, "rgba(72, 115, 255, 0.14)");
  nebula.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, 512, 760);

  const rose = ctx.createRadialGradient(410, 560, 10, 410, 560, 190);
  rose.addColorStop(0, "rgba(255, 128, 160, 0.28)");
  rose.addColorStop(1, "rgba(255, 128, 160, 0)");
  ctx.fillStyle = rose;
  ctx.fillRect(0, 300, 512, 560);

  // Stars.
  for (let i = 0; i < 170; i++) {
    const x = rng() * 512;
    const y = rng() * 720;
    const r = 0.8 + rng() * 1.9;
    const a = 0.45 + rng() * 0.55;
    ctx.fillStyle = `rgba(235, 240, 255, ${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (r > 2.25) {
      ctx.strokeStyle = `rgba(220, 232, 255, ${(a * 0.55).toFixed(3)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y);
      ctx.moveTo(x, y - 10);
      ctx.lineTo(x, y + 10);
      ctx.stroke();
    }
  }

  // Moon in the centre window; crescent glow in the others.
  if (variant === 1) {
    const halo = ctx.createRadialGradient(256, 245, 40, 256, 245, 170);
    halo.addColorStop(0, "rgba(255, 236, 196, 0.55)");
    halo.addColorStop(0.45, "rgba(255, 210, 150, 0.16)");
    halo.addColorStop(1, "rgba(255, 210, 150, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(256, 245, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFE9BD";
    ctx.beginPath();
    ctx.arc(256, 245, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(214, 168, 112, 0.32)";
    ctx.beginPath();
    ctx.arc(280, 225, 14, 0, Math.PI * 2);
    ctx.arc(230, 268, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const mx = variant === 0 ? 142 : 376;
    const my = 225;
    const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 110);
    halo.addColorStop(0, "rgba(255, 234, 190, 0.42)");
    halo.addColorStop(1, "rgba(255, 234, 190, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(mx, my, 110, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFE7B6";
    ctx.beginPath();
    ctx.arc(mx, my, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = sky;
    ctx.beginPath();
    ctx.arc(mx + 18, my - 9, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant fantasy school silhouette and hills.
  ctx.fillStyle = "#1A1B45";
  ctx.beginPath();
  ctx.moveTo(0, 900);
  ctx.quadraticCurveTo(90, 840, 190, 878);
  ctx.quadraticCurveTo(290, 920, 390, 858);
  ctx.quadraticCurveTo(460, 820, 512, 860);
  ctx.lineTo(512, 1024);
  ctx.lineTo(0, 1024);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0E1030";
  const towers = [
    [150, 160, 760],
    [168, 210, 720],
    [330, 150, 780],
    [370, 110, 810],
  ];
  for (const [tx, tw, ty] of towers) {
    ctx.fillRect(tx, ty, tw, 1024 - ty);
    ctx.beginPath();
    ctx.moveTo(tx - 12, ty + 8);
    ctx.lineTo(tx + tw / 2, ty - 72);
    ctx.lineTo(tx + tw + 12, ty + 8);
    ctx.closePath();
    ctx.fill();
  }
  // Tiny lit windows in the distant towers.
  ctx.fillStyle = "#FFD487";
  for (let i = 0; i < 22; i++) {
    const wx = 110 + rng() * 300;
    const wy = 828 + rng() * 120;
    ctx.fillRect(wx, wy, 5, 8);
  }

  const vignette = ctx.createLinearGradient(0, 0, 512, 0);
  vignette.addColorStop(0, "rgba(3, 5, 16, 0.65)");
  vignette.addColorStop(0.12, "rgba(3, 5, 16, 0)");
  vignette.addColorStop(0.88, "rgba(3, 5, 16, 0)");
  vignette.addColorStop(1, "rgba(3, 5, 16, 0.65)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 512, 1024);

  return finishTexture(canvas);
};

export const makeBannerTexture = (primary: string, secondary: string, accent: string): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 840);

  ctx.clearRect(0, 0, 256, 840);
  const banner = () => {
    ctx.beginPath();
    ctx.moveTo(14, 8);
    ctx.lineTo(242, 8);
    ctx.lineTo(242, 808);
    ctx.lineTo(128, 748);
    ctx.lineTo(14, 808);
    ctx.closePath();
  };

  banner();
  const g = ctx.createLinearGradient(0, 0, 0, 840);
  g.addColorStop(0, primary);
  g.addColorStop(0.55, secondary);
  g.addColorStop(1, primary);
  ctx.fillStyle = g;
  ctx.fill();

  // Cloth folds.
  for (let i = 0; i < 5; i++) {
    const x = 34 + i * 46;
    const fold = ctx.createLinearGradient(x, 0, x + 26, 0);
    fold.addColorStop(0, "rgba(0,0,0,0)");
    fold.addColorStop(0.5, i % 2 === 0 ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.07)");
    fold.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fold;
    ctx.fillRect(x, 8, 30, 790);
  }

  // Gold border.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(26, 22);
  ctx.lineTo(230, 22);
  ctx.lineTo(230, 786);
  ctx.lineTo(128, 732);
  ctx.lineTo(26, 786);
  ctx.closePath();
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 229, 166, 0.4)";
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 34, 180, 700);

  // Emblem: sun disc and star.
  const cx = 128;
  const cy = 330;
  ctx.fillStyle = "rgba(8, 12, 28, 0.5)";
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = accent;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 48 : 21;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Small chevrons below the emblem.
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    const y = 520 + i * 46;
    ctx.beginPath();
    ctx.moveTo(86, y);
    ctx.lineTo(128, y + 26);
    ctx.lineTo(170, y);
    ctx.stroke();
  }

  return finishTexture(canvas);
};

// ---------------------------------------------------------------------------
// Face decals
// ---------------------------------------------------------------------------

export type FaceKind = "hero" | "mage" | "scholar" | "knight" | "wizard";

const INK = "#17110F";

const eye = (
  ctx: Ctx,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  pupilDx: number,
  pupilDy: number,
  pupilR: number,
  lineWidth = 14,
): void => {
  ctx.fillStyle = "#FFFFFF";
  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx + pupilDx, cy + pupilDy, pupilR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(cx + pupilDx + pupilR * 0.3, cy + pupilDy - pupilR * 0.35, pupilR * 0.34, 0, Math.PI * 2);
  ctx.fill();
};

const brow = (ctx: Ctx, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, width = 18): void => {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
};

const smile = (ctx: Ctx, y: number, halfWidth: number, depth: number, width = 17): void => {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(256 - halfWidth, y);
  ctx.quadraticCurveTo(256, y + depth, 256 + halfWidth, y);
  ctx.stroke();
};

export type FaceExpression = "smile" | "worried" | "shocked" | "neutral" | "soft_smile" | "angry" | "scared" | "sad" | "dread" | "eyes-closed";

export const makeFaceTexture = (kind: FaceKind, expression: FaceExpression = "smile"): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (kind === "hero") {
    const shocked = expression === "shocked" || expression === "scared";
    const worried = expression === "worried" || expression === "sad" || expression === "dread";
    const eyesClosed = expression === "eyes-closed";
    const angry = expression === "angry";
    const eyeRx = shocked ? 74 : 62;
    const eyeRy = shocked ? 84 : 72;
    const pupilR = shocked ? 20 : 17;
    if (eyesClosed) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(90, 228);
      ctx.lineTo(234, 228);
      ctx.moveTo(278, 228);
      ctx.lineTo(422, 228);
      ctx.stroke();
    } else {
      eye(ctx, 162, 228, eyeRx, eyeRy, shocked ? 0 : 9, shocked ? 0 : 8, pupilR);
      eye(ctx, 350, 228, eyeRx, eyeRy, shocked ? 0 : 9, shocked ? 0 : 8, pupilR);
    }
    // brows
    if (worried || shocked || angry) {
      if (angry) {
        brow(ctx, 86, 100, 162, 130, 236, 100);
        brow(ctx, 276, 100, 352, 130, 428, 100);
      } else {
        brow(ctx, 86, 120, 162, 90, 236, 118);
        brow(ctx, 276, 118, 352, 90, 428, 120);
      }
    } else {
      brow(ctx, 86, 140, 162, 100, 236, 132);
      brow(ctx, 276, 132, 352, 100, 428, 142);
    }
    // mouth
    if (shocked) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(256, 372, 26, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F6E7D8";
      ctx.beginPath();
      ctx.ellipse(256, 360, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.ellipse(256, 372, 26, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (angry) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(180, 392);
      ctx.quadraticCurveTo(256, 336, 332, 392);
      ctx.stroke();
    } else if (worried) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(188, 372);
      ctx.quadraticCurveTo(256, 356, 324, 372);
      ctx.stroke();
    } else if (expression === "neutral") {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(200, 360);
      ctx.lineTo(312, 360);
      ctx.stroke();
    } else if (expression === "soft_smile") {
      smile(ctx, 360, 52, 34, 16);
    } else {
      smile(ctx, 354, 68, 78, 18);
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(178, 346);
      ctx.lineTo(186, 366);
      ctx.moveTo(334, 346);
      ctx.lineTo(326, 366);
      ctx.stroke();
    }
    // Cheek ticks (only for smile variants).
    if (expression === "smile" || expression === "soft_smile") {
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(56, 314);
      ctx.lineTo(78, 328);
      ctx.moveTo(456, 314);
      ctx.lineTo(434, 328);
      ctx.stroke();
    }
  } else if (kind === "mage") {
    const eyesClosed = expression === "eyes-closed";
    // Blush.
    ctx.fillStyle = "rgba(238, 128, 112, 0.4)";
    ctx.beginPath();
    ctx.ellipse(92, 314, 34, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(420, 314, 34, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    if (eyesClosed) {
      // Peacefully shut eyes: soft curved lids.
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(104, 236);
      ctx.quadraticCurveTo(160, 262, 216, 236);
      ctx.moveTo(296, 236);
      ctx.quadraticCurveTo(352, 262, 408, 236);
      ctx.stroke();
      ctx.strokeStyle = "#C99A3D";
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(160, 244, 56, 0.18, Math.PI - 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(352, 244, 56, 0.18, Math.PI - 0.18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(216, 252);
      ctx.lineTo(296, 252);
      ctx.stroke();
      smile(ctx, 362, 42, 26, 14);
    } else {
      // Glasses lenses.
      eye(ctx, 160, 234, 57, 59, -8, 3, 13, 14);
      eye(ctx, 352, 234, 57, 59, -8, 3, 13, 14);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(217, 234);
      ctx.quadraticCurveTo(256, 214, 295, 234);
      ctx.moveTo(103, 226);
      ctx.lineTo(68, 212);
      ctx.moveTo(409, 226);
      ctx.lineTo(444, 212);
      ctx.stroke();
      brow(ctx, 100, 154, 160, 124, 220, 148, 15);
      brow(ctx, 292, 148, 352, 124, 412, 154, 15);
      smile(ctx, 356, 52, 54, 16);
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(202, 350);
      ctx.lineTo(208, 366);
      ctx.moveTo(310, 350);
      ctx.lineTo(304, 366);
      ctx.stroke();
    }
  } else if (kind === "scholar") {
    const worried = expression === "worried" || expression === "sad" || expression === "dread";
    const scared = expression === "shocked" || expression === "scared";
    eye(ctx, 160, 228, scared ? 70 : 62, scared ? 78 : 66, worried ? -14 : 10, worried ? -10 : -6, scared ? 20 : 15);
    eye(ctx, 352, 228, scared ? 70 : 62, scared ? 78 : 66, worried ? 14 : -10, worried ? -10 : -6, scared ? 20 : 15);
    if (worried) {
      // Inner brow ends lifted: nervous, not cheerful.
      brow(ctx, 84, 128, 160, 84, 236, 112);
      brow(ctx, 276, 112, 352, 84, 428, 128);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(196, 376);
      ctx.quadraticCurveTo(256, 360, 316, 376);
      ctx.stroke();
    } else if (scared) {
      brow(ctx, 84, 150, 160, 112, 236, 140);
      brow(ctx, 276, 140, 352, 112, 428, 150);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(256, 374, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      brow(ctx, 84, 136, 160, 96, 236, 126);
      brow(ctx, 276, 126, 352, 96, 428, 136);
      // Small open smile.
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(256, 374, 36, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F6E7D8";
      ctx.beginPath();
      ctx.ellipse(256, 360, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#E57C79";
      ctx.beginPath();
      ctx.ellipse(256, 392, 18, 10, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.ellipse(256, 374, 36, 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (kind === "knight") {
    eye(ctx, 160, 238, 58, 64, 0, 4, 16);
    eye(ctx, 352, 238, 58, 64, 0, 4, 16);
    // Determined sloping brows.
    brow(ctx, 90, 168, 158, 164, 228, 206, 20);
    brow(ctx, 284, 206, 354, 164, 422, 168, 20);
    // Confident smirk.
    ctx.strokeStyle = INK;
    ctx.lineWidth = 17;
    ctx.beginPath();
    ctx.moveTo(188, 370);
    ctx.quadraticCurveTo(262, 414, 334, 354);
    ctx.stroke();
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(334, 354);
    ctx.lineTo(344, 338);
    ctx.stroke();
    // Chin mark.
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(236, 430);
    ctx.quadraticCurveTo(256, 440, 276, 430);
    ctx.stroke();
  } else if (kind === "wizard") {
    const angry = expression === "angry";
    const worried = expression === "worried" || expression === "sad";
    const scared = expression === "scared" || expression === "shocked";
    // Bushy white brows.
    ctx.fillStyle = "#EDE6DB";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 10;
    for (const side of [-1, 1]) {
      // Angry brows slant DOWN toward the nose (inner end low, outer end high)
      // and are thinner/sharper so Vance reads angry, not worried.
      const tilt = angry ? -side * 0.46 : worried ? -side * 0.26 : side * 0.22;
      ctx.beginPath();
      ctx.ellipse(256 + side * 94, angry ? 158 : 160, angry ? 65 : 62, angry ? 18 : 24, tilt, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    eye(ctx, 160, 240, scared ? 58 : 48, scared ? 66 : 52, 2, 2, 12, 13);
    eye(ctx, 352, 240, scared ? 58 : 48, scared ? 66 : 52, 2, 2, 12, 13);
    // Half-moon gold spectacles resting under the eyes.
    ctx.strokeStyle = "#C99A3D";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(160, 244, 56, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(352, 244, 56, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(216, 252);
    ctx.lineTo(296, 252);
    ctx.stroke();
    ctx.strokeStyle = INK;
    if (angry) {
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(194, 392);
      ctx.quadraticCurveTo(256, 344, 318, 392);
      ctx.stroke();
    } else if (scared) {
      ctx.lineWidth = 14;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(256, 372, 24, 30, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (worried) {
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(200, 372);
      ctx.quadraticCurveTo(256, 356, 312, 372);
      ctx.stroke();
    } else {
      smile(ctx, 376, 44, 34, 14);
    }
  } else {
    // Warm default smile face.
    eye(ctx, 166, 232, 56, 68, 0, 3, 15, 14);
    eye(ctx, 346, 232, 56, 68, 0, 3, 15, 14);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(168, 354);
    ctx.quadraticCurveTo(256, 456, 344, 354);
    ctx.stroke();
  }

  return finishTexture(canvas);
};

// ---------------------------------------------------------------------------
// Clothing textures
// ---------------------------------------------------------------------------

export type CharacterKind = "hero" | "mage" | "scholar" | "knight" | "wizard";

const seam = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, width = 4): void => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
};

export const makeTorsoTexture = (kind: CharacterKind): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 512);

  if (kind === "hero") {
    // Jett's simple navy pajama shirt: soft weave, pale piping, small buttons.
    verticalGradient(ctx, 512, "#2B3F70", "#172546");
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 0, 30, 512);
    ctx.fillRect(482, 0, 30, 512);
    // Crew neckline + collar band.
    ctx.fillStyle = "#22335C";
    ctx.beginPath();
    ctx.moveTo(196, 0);
    ctx.quadraticCurveTo(256, 84, 316, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#E6E2D8";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.quadraticCurveTo(256, 96, 322, 0);
    ctx.stroke();
    // Button placket with piping and pale buttons.
    ctx.fillStyle = "#22335C";
    ctx.fillRect(240, 60, 32, 452);
    seam(ctx, 240, 60, 240, 512, "#E6E2D8", 5);
    seam(ctx, 272, 60, 272, 512, "#E6E2D8", 5);
    for (const y of [150, 250, 350, 450]) {
      ctx.fillStyle = "#F2EEE4";
      ctx.beginPath();
      ctx.arc(256, y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#9AA2B4";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Chest pocket.
    ctx.strokeStyle = "#E6E2D8";
    ctx.lineWidth = 5;
    ctx.strokeRect(322, 190, 92, 86);
    // Tiny pale star print on the pajama cloth.
    ctx.fillStyle = "rgba(240,236,220,0.45)";
    for (const [x, y, r] of [[96, 148, 7], [150, 320, 5], [92, 420, 6], [408, 360, 6], [420, 120, 5], [184, 470, 5], [356, 470, 5]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 486, 512, 26);
  } else if (kind === "mage") {
    verticalGradient(ctx, 512, "#F4EBDD", "#D9CAB6");
    // Green apron bib.
    ctx.fillStyle = "#2F7050";
    ctx.fillRect(132, 118, 248, 394);
    const apronShade = ctx.createLinearGradient(132, 0, 380, 0);
    apronShade.addColorStop(0, "rgba(0,0,0,0.25)");
    apronShade.addColorStop(0.25, "rgba(255,255,255,0.07)");
    apronShade.addColorStop(0.7, "rgba(255,255,255,0.02)");
    apronShade.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = apronShade;
    ctx.fillRect(132, 118, 248, 394);
    // Straps.
    ctx.fillStyle = "#2A6648";
    ctx.fillRect(144, 0, 36, 128);
    ctx.fillRect(332, 0, 36, 128);
    ctx.strokeStyle = "#153724";
    ctx.lineWidth = 5;
    ctx.strokeRect(132, 118, 248, 394);
    ctx.strokeRect(144, 0, 36, 128);
    ctx.strokeRect(332, 0, 36, 128);
    // Collar.
    ctx.fillStyle = "#FFF9EF";
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(256, 88);
    ctx.lineTo(230, 0);
    ctx.closePath();
    ctx.moveTo(322, 0);
    ctx.lineTo(256, 88);
    ctx.lineTo(282, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#C7B9A4";
    ctx.lineWidth = 4;
    ctx.stroke();
    // Waist ribbon and pocket.
    ctx.fillStyle = "#8D5A2B";
    ctx.fillRect(126, 320, 260, 26);
    ctx.fillStyle = "#F1D08A";
    ctx.beginPath();
    ctx.arc(256, 333, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#173D29";
    ctx.lineWidth = 5;
    ctx.strokeRect(170, 392, 172, 74);
    seam(ctx, 186, 406, 326, 406, "#5EA47D", 3);
    // Leaf badge.
    ctx.fillStyle = "#D9B45B";
    ctx.beginPath();
    ctx.ellipse(248, 210, 13, 26, 0.55, 0, Math.PI * 2);
    ctx.ellipse(268, 210, 13, 26, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6B4A14";
    ctx.fillRect(254, 202, 4, 42);
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.fillRect(0, 486, 512, 26);
  } else if (kind === "scholar") {
    // Regular neighbor: an ordinary slate-blue shirt (no plaid, no costume).
    verticalGradient(ctx, 512, "#4C6076", "#33465A");
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 0, 30, 512);
    ctx.fillRect(482, 0, 30, 512);
    // Folded collar.
    ctx.fillStyle = "#405468";
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.lineTo(256, 92);
    ctx.lineTo(230, 0);
    ctx.closePath();
    ctx.moveTo(322, 0);
    ctx.lineTo(256, 92);
    ctx.lineTo(282, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#2A3A4A";
    ctx.lineWidth = 5;
    ctx.stroke();
    // Button placket.
    ctx.fillStyle = "#405468";
    ctx.fillRect(244, 60, 24, 452);
    seam(ctx, 244, 60, 244, 512, "#2A3A4A", 4);
    seam(ctx, 268, 60, 268, 512, "#2A3A4A", 4);
    for (const y of [168, 268, 368, 452]) {
      ctx.fillStyle = "#E8E2D2";
      ctx.beginPath();
      ctx.arc(256, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#7E8898";
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // Chest pocket.
    ctx.strokeStyle = "rgba(24,32,42,0.55)";
    ctx.lineWidth = 5;
    ctx.strokeRect(318, 206, 96, 88);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 486, 512, 26);
  } else if (kind === "knight") {
    const gold = ctx.createLinearGradient(0, 0, 0, 512);
    gold.addColorStop(0, "#F2CD6C");
    gold.addColorStop(0.32, "#D5A33E");
    gold.addColorStop(0.68, "#B47D27");
    gold.addColorStop(1, "#E1B451");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, 512, 512);
    // Armor ribs.
    for (let i = 0; i < 5; i++) {
      const y = 86 + i * 78;
      ctx.strokeStyle = "rgba(92, 57, 14, 0.55)";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(44, y);
      ctx.quadraticCurveTo(256, y + 32, 468, y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 239, 188, 0.42)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(44, y + 9);
      ctx.quadraticCurveTo(256, y + 41, 468, y + 9);
      ctx.stroke();
    }
    // Blue royal tabard.
    ctx.fillStyle = "#1B3C7E";
    ctx.fillRect(186, 34, 140, 478);
    ctx.strokeStyle = "#FFE29B";
    ctx.lineWidth = 7;
    ctx.strokeRect(186, 34, 140, 478);
    ctx.strokeStyle = "rgba(7, 18, 46, 0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(198, 46, 116, 454);
    // Sun crest.
    const cx = 256;
    const cy = 196;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#F6CE6D";
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.beginPath();
      ctx.moveTo(-8, -34);
      ctx.lineTo(0, -72);
      ctx.lineTo(8, -34);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFF0C2";
    ctx.beginPath();
    ctx.arc(-9, -9, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Rivets.
    ctx.fillStyle = "#FFEBB0";
    for (const [x, y] of [
      [64, 58],
      [448, 58],
      [64, 454],
      [448, 454],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(50, 27, 4, 0.25)";
    ctx.fillRect(0, 488, 512, 24);
  } else if (kind === "wizard") {
    // Mr. Vance: plain brown knit sweater (no star robe, no runes).
    verticalGradient(ctx, 512, "#7A5232", "#55361F");
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.fillRect(0, 0, 34, 512);
    ctx.fillRect(478, 0, 34, 512);
    // Knit ribbing.
    ctx.strokeStyle = "rgba(40, 22, 10, 0.22)";
    ctx.lineWidth = 3;
    for (let x = 44; x < 480; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 64);
      ctx.lineTo(x, 456);
      ctx.stroke();
    }
    // Crew neck rib.
    ctx.fillStyle = "#4A2E1A";
    ctx.beginPath();
    ctx.moveTo(190, 0);
    ctx.quadraticCurveTo(256, 88, 322, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#8A6240";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(186, 0);
    ctx.quadraticCurveTo(256, 96, 326, 0);
    ctx.stroke();
    // Ribbed hem.
    ctx.fillStyle = "#4A2E1A";
    ctx.fillRect(0, 452, 512, 60);
    ctx.strokeStyle = "rgba(20, 12, 6, 0.4)";
    ctx.lineWidth = 3;
    for (let x = 10; x < 512; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 456);
      ctx.lineTo(x, 510);
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(0, 500, 512, 12);
  } else {
    // Generic blue tunic torso.
    verticalGradient(ctx, 512, "#3C7CC4", "#235A9F");
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(40, 0, 22, 512);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.fillRect(0, 0, 26, 512);
    ctx.fillRect(486, 0, 26, 512);
    ctx.strokeStyle = "rgba(15, 46, 96, 0.7)";
    ctx.lineWidth = 5;
    ctx.strokeRect(330, 218, 98, 92);
    seam(ctx, 330, 232, 428, 232, "#17427F", 4);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(0, 488, 512, 24);
  }

  return finishTexture(canvas);
};

export const makeArmTexture = (kind: CharacterKind): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 512);

  if (kind === "hero") {
    // Navy pajama sleeve with a pale cuff band.
    verticalGradient(ctx, 512, "#2F4478", "#1A2A50");
    ctx.fillStyle = "rgba(255,255,255,0.09)";
    ctx.fillRect(0, 0, 10, 512);
    ctx.fillStyle = "#E6E2D8";
    ctx.fillRect(0, 410, 256, 14);
    ctx.fillStyle = "#22335C";
    ctx.fillRect(0, 424, 256, 88);
    ctx.fillStyle = "#B9B2A4";
    ctx.fillRect(0, 492, 256, 20);
    // Small pale hand.
    ctx.fillStyle = "#E8BE93";
    ctx.fillRect(36, 436, 184, 54);
    ctx.strokeStyle = "rgba(120, 80, 50, 0.4)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 450);
    ctx.lineTo(128, 480);
    ctx.stroke();
  } else if (kind === "mage") {
    verticalGradient(ctx, 512, "#F6EFE2", "#DCCFBB");
    ctx.fillStyle = "#CDBFA9";
    ctx.fillRect(0, 398, 256, 10);
    ctx.fillStyle = "#2F7050";
    ctx.fillRect(0, 408, 256, 104);
    ctx.fillStyle = "#22573D";
    ctx.fillRect(0, 488, 256, 24);
    // Small skin hand.
    ctx.fillStyle = "#E5B183";
    ctx.fillRect(34, 432, 188, 58);
    ctx.strokeStyle = "rgba(120, 76, 40, 0.5)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 446);
    ctx.lineTo(128, 480);
    ctx.stroke();
  } else if (kind === "scholar") {
    // Matching plain shirt sleeve with a bare hand.
    verticalGradient(ctx, 512, "#4E6278", "#35485C");
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(0, 0, 10, 512);
    ctx.fillStyle = "#E2D6C0";
    ctx.fillRect(0, 408, 256, 14);
    ctx.fillStyle = "#3A4C60";
    ctx.fillRect(0, 422, 256, 90);
    ctx.fillStyle = "#E4B88E";
    ctx.fillRect(30, 436, 196, 56);
    ctx.strokeStyle = "rgba(120, 80, 50, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 450);
    ctx.lineTo(128, 480);
    ctx.stroke();
  } else if (kind === "knight") {
    const gold = ctx.createLinearGradient(0, 0, 256, 0);
    gold.addColorStop(0, "#B47D27");
    gold.addColorStop(0.4, "#E7B954");
    gold.addColorStop(0.65, "#F4D279");
    gold.addColorStop(1, "#B17A26");
    ctx.fillStyle = gold;
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = "rgba(92, 57, 14, 0.5)";
    ctx.fillRect(0, 316, 256, 8);
    ctx.fillRect(0, 336, 256, 8);
    // Gauntlet.
    ctx.fillStyle = "#C79435";
    ctx.fillRect(0, 388, 256, 124);
    ctx.fillStyle = "#8D6120";
    ctx.fillRect(0, 388, 256, 16);
    ctx.fillStyle = "#EBCB78";
    ctx.fillRect(0, 404, 256, 8);
    for (let x = 30; x < 256; x += 49) {
      ctx.fillStyle = "rgba(90, 55, 12, 0.55)";
      ctx.fillRect(x, 430, 6, 56);
    }
  } else if (kind === "wizard") {
    // Brown sweater sleeve with ribbed cuff and a bare hand.
    verticalGradient(ctx, 512, "#7E5636", "#583921");
    ctx.fillStyle = "rgba(0,0,0,0.14)";
    ctx.fillRect(0, 0, 10, 512);
    ctx.strokeStyle = "rgba(40, 22, 10, 0.22)";
    ctx.lineWidth = 3;
    for (let x = 14; x < 256; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 30);
      ctx.lineTo(x, 388);
      ctx.stroke();
    }
    ctx.fillStyle = "#4A2E1A";
    ctx.fillRect(0, 380, 256, 44);
    ctx.strokeStyle = "rgba(20, 12, 6, 0.4)";
    ctx.lineWidth = 3;
    for (let x = 8; x < 256; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, 384);
      ctx.lineTo(x, 422);
      ctx.stroke();
    }
    // Skin hand.
    ctx.fillStyle = "#E9C8A8";
    ctx.fillRect(38, 430, 180, 58);
    ctx.strokeStyle = "rgba(120, 80, 50, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(128, 444);
    ctx.lineTo(128, 474);
    ctx.stroke();
  } else {
    verticalGradient(ctx, 512, "#C99A2E", "#A97A18");
    ctx.fillStyle = "#F2C326";
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    ctx.fillRect(0, 0, 18, 512);
  }

  return finishTexture(canvas);
};

export const makeLegTexture = (kind: CharacterKind): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 512);

  if (kind === "hero") {
    // Navy pajama pants with soft house socks.
    verticalGradient(ctx, 512, "#263A68", "#14213E");
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(22, 0, 24, 392);
    seam(ctx, 128, 0, 128, 392, "rgba(0,0,0,0.25)", 5);
    ctx.fillStyle = "#E6E2D8";
    ctx.fillRect(0, 388, 256, 8);
    // Soft grey-blue socks/slippers.
    ctx.fillStyle = "#AEB6C6";
    ctx.fillRect(0, 400, 256, 112);
    ctx.fillStyle = "#8E97AA";
    ctx.fillRect(0, 486, 256, 26);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(0, 404, 256, 10);
  } else if (kind === "mage") {
    verticalGradient(ctx, 512, "#28443F", "#172B29");
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(24, 0, 22, 360);
    // Brown boots.
    ctx.fillStyle = "#6B3D27";
    ctx.fillRect(0, 378, 256, 134);
    ctx.fillStyle = "#4C2919";
    ctx.fillRect(0, 376, 256, 20);
    ctx.fillStyle = "#3A1E12";
    ctx.fillRect(0, 486, 256, 26);
    ctx.fillStyle = "#D9A84A";
    ctx.fillRect(72, 404, 112, 22);
    ctx.fillStyle = "#5B311D";
    ctx.fillRect(86, 408, 84, 14);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(28, 398, 16, 82);
  } else if (kind === "scholar") {
    // Dark trousers and brown shoes.
    verticalGradient(ctx, 512, "#33363F", "#1C1E26");
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(24, 0, 22, 380);
    seam(ctx, 128, 0, 128, 390, "rgba(0,0,0,0.3)", 5);
    ctx.fillStyle = "#4A3220";
    ctx.fillRect(0, 396, 256, 116);
    ctx.fillStyle = "#2C1C10";
    ctx.fillRect(0, 486, 256, 26);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(0, 398, 256, 10);
  } else if (kind === "knight") {
    verticalGradient(ctx, 512, "#25365F", "#151F3C");
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(20, 0, 22, 300);
    // Gold greaves.
    const g = ctx.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#A87322");
    g.addColorStop(0.42, "#E3B551");
    g.addColorStop(0.68, "#F5D57C");
    g.addColorStop(1, "#A97525");
    ctx.fillStyle = g;
    ctx.fillRect(0, 296, 256, 134);
    ctx.fillStyle = "rgba(80, 48, 8, 0.55)";
    ctx.fillRect(0, 296, 256, 12);
    ctx.fillRect(0, 420, 256, 10);
    // Knee studs.
    ctx.fillStyle = "#FFE5A4";
    ctx.beginPath();
    ctx.arc(128, 352, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#8F601B";
    ctx.beginPath();
    ctx.arc(128, 352, 8, 0, Math.PI * 2);
    ctx.fill();
    // Boot.
    ctx.fillStyle = "#3B2B22";
    ctx.fillRect(0, 430, 256, 82);
    ctx.fillStyle = "#241811";
    ctx.fillRect(0, 488, 256, 24);
  } else if (kind === "wizard") {
    // Grey trousers and dark leather shoes.
    verticalGradient(ctx, 512, "#4E525C", "#30333C");
    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.fillRect(22, 0, 20, 380);
    seam(ctx, 128, 0, 128, 386, "rgba(0,0,0,0.28)", 5);
    ctx.fillStyle = "#3A2418";
    ctx.fillRect(0, 384, 256, 128);
    ctx.fillStyle = "#24150D";
    ctx.fillRect(0, 486, 256, 26);
    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.fillRect(0, 386, 256, 10);
    // Shoelace hints.
    ctx.strokeStyle = "rgba(210, 180, 130, 0.45)";
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(84, 414 + i * 16);
      ctx.lineTo(172, 414 + i * 16);
      ctx.stroke();
    }
  } else {
    verticalGradient(ctx, 512, "#3BA348", "#257833");
    ctx.fillStyle = "rgba(255,255,255,0.11)";
    ctx.fillRect(22, 0, 22, 460);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.fillRect(0, 472, 256, 40);
  }

  return finishTexture(canvas);
};

// ---------------------------------------------------------------------------
// Prop textures
// ---------------------------------------------------------------------------

export const makeSparkTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.85)");
  g.addColorStop(0.55, "rgba(255,255,255,0.28)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = finishTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
};

export const makeOrbTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 256);
  const rng = mulberry32(9091);

  const base = ctx.createLinearGradient(0, 0, 0, 256);
  base.addColorStop(0, "#0B3F8F");
  base.addColorStop(0.45, "#1B97DD");
  base.addColorStop(0.72, "#39D3F2");
  base.addColorStop(1, "#0D4AA3");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 256);

  // Swirling currents, drawn three times so the sphere seam matches.
  for (const offset of [-512, 0, 512]) {
    ctx.save();
    ctx.translate(offset, 0);
    const swirls: Array<[number, number, number, number, string, number]> = [
      [40, 150, 190, 74, "rgba(190, 247, 255, 0.72)", 14],
      [220, 76, 210, 68, "rgba(244, 253, 255, 0.7)", 10],
      [90, 212, 170, 48, "rgba(12, 54, 138, 0.7)", 16],
      [300, 190, 150, 58, "rgba(130, 236, 255, 0.58)", 9],
      [16, 38, 130, 42, "rgba(255, 238, 175, 0.52)", 7],
    ];
    for (const [x, y, rx, ry, color, width] of swirls) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, -0.32, 0.25, Math.PI * 1.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  for (let i = 0; i < 70; i++) {
    const x = rng() * 512;
    const y = rng() * 256;
    ctx.fillStyle = `rgba(240, 252, 255, ${0.35 + rng() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + rng() * 2.6, 0, Math.PI * 2);
    ctx.fill();
  }

  return finishTexture(canvas, { repeat: true });
};

export const makeBookPageTexture = (): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(512, 384);
  const rng = mulberry32(1212);

  const paper = ctx.createLinearGradient(0, 0, 512, 0);
  paper.addColorStop(0, "#F3E4C2");
  paper.addColorStop(0.48, "#FFFBEF");
  paper.addColorStop(0.52, "#D9C29B");
  paper.addColorStop(0.56, "#FFFAEB");
  paper.addColorStop(1, "#ECDCB9");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 512, 384);

  // Gutter shading.
  const gutter = ctx.createLinearGradient(236, 0, 276, 0);
  gutter.addColorStop(0, "rgba(90, 62, 32, 0)");
  gutter.addColorStop(0.5, "rgba(90, 62, 32, 0.35)");
  gutter.addColorStop(1, "rgba(90, 62, 32, 0)");
  ctx.fillStyle = gutter;
  ctx.fillRect(230, 0, 52, 384);

  // Text lines on both pages.
  ctx.lineCap = "round";
  for (const pageX of [30, 286]) {
    const center = pageX + 98;
    // Heading.
    ctx.fillStyle = "#5F3B1E";
    ctx.fillRect(center - 56, 30, 112, 9);
    for (let row = 0; row < 10; row++) {
      const y = 64 + row * 26;
      const width = row === 9 ? 98 + rng() * 40 : 152 + rng() * 32;
      ctx.strokeStyle = "rgba(45, 53, 82, 0.76)";
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(center - width / 2, y);
      ctx.lineTo(center + width / 2, y);
      ctx.stroke();
    }
    // Gold alchemy diagram.
    ctx.strokeStyle = "#C89332";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(center, 316, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      const x = center + Math.cos(a) * 24;
      const y = 316 + Math.sin(a) * 24;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  return finishTexture(canvas);
};

export const makeBadgeTexture = (letter: string, fill: string): THREE.CanvasTexture => {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  const g = ctx.createRadialGradient(98, 84, 12, 128, 128, 116);
  g.addColorStop(0, "#FFFFFF");
  g.addColorStop(0.14, fill);
  g.addColorStop(0.8, fill);
  g.addColorStop(1, "#0A1220");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#FFD98A";
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = "900 148px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = 14;
  ctx.strokeStyle = "rgba(8, 12, 20, 0.8)";
  ctx.strokeText(letter, 128, 138);
  ctx.fillStyle = "#FFF8EA";
  ctx.fillText(letter, 128, 138);

  return finishTexture(canvas);
};
