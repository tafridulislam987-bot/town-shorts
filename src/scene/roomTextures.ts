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