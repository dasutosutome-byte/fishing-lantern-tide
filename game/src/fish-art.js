// Drawing fish so each species reads as itself: body shape, tail, fins,
// pattern and glow all come from the species table. Fish face +x locally;
// callers flip with scale(-1, 1) when a fish swims the other way.

import { RARITY } from "./species.js";

function bodyPath(ctx, len, h) {
  ctx.beginPath();
  ctx.moveTo(-len * 0.5, 0);
  ctx.bezierCurveTo(-len * 0.28, -h * 0.62, len * 0.18, -h * 0.58, len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.18, h * 0.58, -len * 0.28, h * 0.62, -len * 0.5, 0);
  ctx.closePath();
}

function drawTail(ctx, species, len, h, wag) {
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const bx = -len * 0.46, spread = h * (0.62 + wag * 0.12);
  ctx.moveTo(bx, 0);
  ctx.quadraticCurveTo(bx - len * 0.3, -spread, bx - len * 0.34, -spread * 1.05);
  ctx.quadraticCurveTo(bx - len * 0.2, 0, bx - len * 0.34, spread * 1.05);
  ctx.quadraticCurveTo(bx - len * 0.3, spread, bx, 0);
  ctx.fill();
}

function drawFins(ctx, species, len, h, wag) {
  ctx.fillStyle = species.fin;
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.3, -len * 0.16, -h * 0.42);
  ctx.fill();
  // pectoral fin, paddling
  ctx.save();
  ctx.translate(len * 0.16, h * 0.16);
  ctx.rotate(0.7 + wag * 0.35);
  ctx.beginPath();
  ctx.ellipse(0, h * 0.18, len * 0.07, h * 0.24, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPattern(ctx, species, len, h) {
  ctx.save();
  bodyPath(ctx, len, h);
  ctx.clip();
  if (species.pattern === "stripes") {
    ctx.fillStyle = "rgba(20,30,45,0.35)";
    for (let i = 0; i < 4; i++) {
      const x = -len * 0.3 + i * len * 0.19;
      ctx.beginPath();
      ctx.ellipse(x, 0, len * 0.045, h * 0.62, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "spots") {
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    const spots = [[-0.32, -0.15], [-0.12, 0.18], [0.05, -0.22], [0.22, 0.1],
                   [-0.22, 0.25], [0.32, -0.08], [-0.02, 0.02]];
    for (const [sx, sy] of spots) {
      ctx.beginPath();
      ctx.arc(sx * len, sy * h, h * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === "bands") {
    ctx.fillStyle = "rgba(214,120,60,0.75)";
    ctx.beginPath(); ctx.ellipse(-len * 0.18, -h * 0.1, len * 0.17, h * 0.5, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.24, h * 0.12, len * 0.13, h * 0.42, -0.4, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === "glowline") {
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = Math.max(2, h * 0.07);
    ctx.shadowColor = "#ffd166";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, 0);
    ctx.quadraticCurveTo(0, h * 0.18, len * 0.45, -h * 0.05);
    ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = "#fff3c4";
      ctx.beginPath();
      ctx.arc(-len * 0.36 + i * len * 0.18, h * 0.05, h * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// opts: {alpha, silhouette, wag (-1..1 tail beat), mouthOpen}
export function drawFish(ctx, species, x, y, len, angle, opts = {}) {
  const h = len * (species.id === "eel" ? 0.22 : species.id === "catfish" ? 0.42 : 0.34);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (opts.flip) ctx.scale(-1, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  const wag = opts.wag ?? 0;
  const glow = RARITY[species.rarity].glow;
  if (glow && !opts.silhouette) {
    ctx.shadowColor = RARITY[species.rarity].color;
    ctx.shadowBlur = glow;
  }
  drawTail(ctx, species, len, h, wag);
  // body with a belly gradient
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  if (opts.silhouette) {
    grad.addColorStop(0, "rgba(10,24,48,0.85)");
    grad.addColorStop(1, "rgba(10,24,48,0.55)");
  } else {
    grad.addColorStop(0, species.body);
    grad.addColorStop(0.62, species.body);
    grad.addColorStop(1, species.belly);
  }
  bodyPath(ctx, len, h);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  if (!opts.silhouette) {
    drawPattern(ctx, species, len, h);
    drawFins(ctx, species, len, h, wag);
    // gill curve
    ctx.strokeStyle = "rgba(20,30,45,0.35)";
    ctx.lineWidth = Math.max(1.5, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    // eye
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, h * 0.11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#17202e";
    ctx.beginPath(); ctx.arc(len * 0.385, -h * 0.14, h * 0.06, 0, Math.PI * 2); ctx.fill();
    // mouth, open when hooked
    ctx.strokeStyle = "rgba(20,30,45,0.6)";
    ctx.lineWidth = Math.max(1.5, len * 0.014);
    ctx.beginPath();
    if (opts.mouthOpen) ctx.arc(len * 0.47, h * 0.08, h * 0.1, 0, Math.PI * 2);
    else ctx.arc(len * 0.44, h * 0.1, h * 0.09, 0.3, 1.6);
    ctx.stroke();
    if (species.id === "catfish") { // whiskers
      ctx.strokeStyle = "rgba(240,230,250,0.85)";
      ctx.lineWidth = Math.max(1.5, len * 0.01);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.46, h * 0.12);
        ctx.quadraticCurveTo(len * 0.66, h * (0.12 + s * 0.22), len * 0.8, h * (0.05 + s * 0.34));
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// Pixel length for a fish of this weight — a 4 kg tidefish looks the part.
export function fishLength(species, weightKg) {
  return 46 + Math.pow(weightKg, 0.55) * 52;
}
