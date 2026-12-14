// The painted scene: dusk sky rolling into night and dawn, layered water
// with fish moving under it, the lantern dock, the fisher and the line.
// Everything is drawn with canvas paths — no image files at all.

import { SPOTS } from "./species.js";
import { drawFish, fishLength } from "./fish-art.js";

export const VIEW = { w: 1280, h: 720, waterY: 448, dockY: 486, fisherX: 216 };

const SKIES = [
  { top: "#3b2a63", mid: "#8a4a7a", low: "#f08a4b", sun: "#ffd9a0", star: 0.25 },
  { top: "#0d1233", mid: "#1d2a5e", low: "#3a4a7d", sun: "#f4f0dc", star: 1 },
  { top: "#2e3a6e", mid: "#7a6a9e", low: "#f4b183", sun: "#ffe3b3", star: 0.1 },
];

function hexLerp(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(",")})`;
}

export function skyAt(state) {
  const t = Math.min(0.999, state.time / 210) * 2; // dusk -> night -> dawn
  const i = Math.floor(t), f = t - i;
  const A = SKIES[i], B = SKIES[Math.min(2, i + 1)];
  return {
    top: hexLerp(A.top, B.top, f), mid: hexLerp(A.mid, B.mid, f),
    low: hexLerp(A.low, B.low, f), sun: hexLerp(A.sun, B.sun, f),
    star: A.star + (B.star - A.star) * f, phase: t,
  };
}

const STARS = Array.from({ length: 130 }, (_, i) => ({
  x: (i * 173.3) % 1280, y: (i * 97.7) % 330, r: 0.7 + (i % 3) * 0.55,
  tw: i * 1.37,
}));

function drawSky(ctx, state, t) {
  const sky = skyAt(state);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  g.addColorStop(0, sky.top); g.addColorStop(0.58, sky.mid); g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.waterY + 2);
  // stars fade in with the night
  for (const s of STARS) {
    ctx.globalAlpha = sky.star * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + s.tw)));
    ctx.fillStyle = "#fff8e0";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // the moon climbs as the sun sets; both share one arc
  const arc = sky.phase / 2;
  const mx = 240 + arc * 760, my = 330 - Math.sin(arc * Math.PI) * 235;
  const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
  halo.addColorStop(0, "rgba(255,240,200,0.5)");
  halo.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(mx, my, 120, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(180,160,140,0.35)";
  ctx.beginPath(); ctx.arc(mx - 11, my - 6, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx + 13, my + 10, 5, 0, Math.PI * 2); ctx.fill();
  // slow clouds
  ctx.fillStyle = "rgba(40,26,70,0.4)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % 1450) - 90;
    const cy = 62 + i * 44;
    for (const [dx, dy, r] of [[0, 0, 44], [42, 6, 34], [-44, 8, 30], [8, -14, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // far hills and the opposite shore's lantern dots
  ctx.fillStyle = "rgba(34,26,64,0.85)";
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.lineTo(0, 392); ctx.quadraticCurveTo(240, 318, 470, 386);
  ctx.quadraticCurveTo(700, 330, 930, 392);
  ctx.quadraticCurveTo(1120, 348, 1280, 398);
  ctx.lineTo(1280, VIEW.waterY); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 26; i++) {
    const lx = 40 + i * 49 + Math.sin(i * 7.3) * 12;
    const ly = 424 + Math.sin(i * 3.1) * 7;
    ctx.fillStyle = `rgba(255,196,110,${0.55 + 0.4 * Math.sin(t * 2 + i)})`;
    ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, state, t) {
  const spot = SPOTS[state.spotIndex];
  const g = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.h);
  g.addColorStop(0, spot.water);
  g.addColorStop(0.25, "#17335c");
  g.addColorStop(1, "#0a1a36");
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.waterY, VIEW.w, VIEW.h - VIEW.waterY);
  // moon glitter path
  const arc = skyAt(state).phase / 2;
  const mx = 240 + arc * 760;
  for (let i = 0; i < 46; i++) {
    const y = VIEW.waterY + 8 + i * 6;
    const wob = Math.sin(t * 1.6 + i * 1.7) * (10 + i * 1.5);
    const w = 26 + i * 2.6 + Math.sin(i * 5.3 + t * 2) * 14;
    ctx.fillStyle = `rgba(255,226,160,${0.34 - i * 0.006})`;
    ctx.fillRect(mx + wob - w / 2, y, w, 2.6);
  }
  // drifting surface lines
  ctx.strokeStyle = "rgba(190,220,255,0.20)";
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = VIEW.waterY + 16 + row * 36;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 32) {
      const yy = y + Math.sin(x * 0.02 + t * 1.3 + row * 2.1) * 3;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // ripples where things touched the water
  for (const r of state.ripples) {
    ctx.strokeStyle = `rgba(220,240,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawSwimmers(ctx, state, t) {
  for (const f of state.swimmers) {
    drawFish(ctx, f.species, f.x, f.y, f.len, Math.sin(t * 2 + f.seed) * 0.08, {
      silhouette: true, alpha: 0.34, flip: f.dir < 0,
      wag: Math.sin(t * 5 + f.seed),
    });
  }
}

function drawReeds(ctx, t, baseX, count, height) {
  ctx.strokeStyle = "#2e5a44";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const x = baseX + i * 17 + Math.sin(i * 4.7) * 6;
    const sway = Math.sin(t * 1.1 + i * 0.9) * 9;
    const h = height * (0.75 + ((i * 37) % 10) / 22);
    ctx.beginPath();
    ctx.moveTo(x, VIEW.h - 6);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.waterY + 60, x + sway, VIEW.waterY + 60 - h);
    ctx.stroke();
    ctx.fillStyle = "#6a4a2e"; // cattail head
    ctx.beginPath();
    ctx.ellipse(x + sway, VIEW.waterY + 52 - h, 5, 17, sway * 0.01, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBuoy(ctx, t) {
  const x = 1052, y = VIEW.waterY + 26 + Math.sin(t * 1.4) * 5;
  ctx.fillStyle = "#c84a3a";
  ctx.beginPath();
  ctx.moveTo(x - 30, y + 16); ctx.lineTo(x + 30, y + 16);
  ctx.lineTo(x + 16, y - 18); ctx.lineTo(x - 16, y - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f2ede2";
  ctx.fillRect(x - 23, y - 2, 46, 9);
  ctx.strokeStyle = "#5a3a2e"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x, y - 18); ctx.lineTo(x, y - 52); ctx.stroke();
  const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2));
  const halo = ctx.createRadialGradient(x, y - 58, 2, x, y - 58, 46);
  halo.addColorStop(0, `rgba(255,120,90,${0.75 * blink})`);
  halo.addColorStop(1, "rgba(255,120,90,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y - 58, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffd9c9";
  ctx.beginPath(); ctx.arc(x, y - 58, 7, 0, Math.PI * 2); ctx.fill();
}

function lantern(ctx, x, y, t, seed, bright) {
  const glowR = bright ? 92 : 62;
  const halo = ctx.createRadialGradient(x, y, 4, x, y, glowR);
  halo.addColorStop(0, `rgba(255,190,100,${0.55 + 0.12 * Math.sin(t * 7 + seed)})`);
  halo.addColorStop(1, "rgba(255,190,100,0)");
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(x, y, glowR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath(); ctx.ellipse(x, y, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.beginPath(); ctx.ellipse(x, y, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(160,90,30,0.7)"; ctx.lineWidth = 1.6;
  for (const dx of [-8, 0, 8]) {
    ctx.beginPath(); ctx.moveTo(x + dx, y - 15); ctx.lineTo(x + dx, y + 15); ctx.stroke();
  }
  ctx.fillStyle = "#7a4a22";
  ctx.fillRect(x - 8, y - 20, 16, 5);
  ctx.fillRect(x - 8, y + 15, 16, 5);
}

function drawDock(ctx, state, t) {
  const bright = !!state.extras.lantern;
  // posts
  ctx.fillStyle = "#4a3423";
  for (const px of [46, 150, 262, 352]) ctx.fillRect(px, VIEW.dockY, 17, 190);
  // planks
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? "#7a5a3c" : "#86664a";
    ctx.fillRect(8 + i * 44, VIEW.dockY - 14, 42, 16);
  }
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(8, VIEW.dockY + 2, 396, 5);
  // lantern posts with a sagging string of lights
  ctx.fillStyle = "#3e2c1e";
  ctx.fillRect(38, 300, 10, VIEW.dockY - 300);
  ctx.fillRect(356, 316, 10, VIEW.dockY - 316);
  ctx.strokeStyle = "rgba(30,20,40,0.8)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(43, 304);
  ctx.quadraticCurveTo(205, 372, 361, 320);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const u = (i + 0.5) / 7;
    const x = (1 - u) * (1 - u) * 43 + 2 * (1 - u) * u * 205 + u * u * 361;
    const y = (1 - u) * (1 - u) * 304 + 2 * (1 - u) * u * 372 + u * u * 320;
    lantern(ctx, x, y + 20 + Math.sin(t * 1.3 + i) * 2, t, i * 2.4, bright);
  }
  // basket and bucket beside the fisher
  ctx.fillStyle = "#9a7448";
  ctx.beginPath();
  ctx.moveTo(112, VIEW.dockY - 14); ctx.lineTo(160, VIEW.dockY - 14);
  ctx.lineTo(152, VIEW.dockY - 48); ctx.lineTo(120, VIEW.dockY - 48);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#7a5a34"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(136, VIEW.dockY - 48, 17, Math.PI, 0); ctx.stroke();
  if (state.caught.some((c) => !c.sold)) {
    ctx.fillStyle = "#b8d4e8";
    ctx.beginPath(); ctx.ellipse(136, VIEW.dockY - 50, 15, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#5a7a8c";
  ctx.fillRect(300, VIEW.dockY - 44, 34, 30);
  ctx.fillStyle = "#7cc7ff";
  ctx.fillRect(302, VIEW.dockY - 44, 30, 6);
}

// Where the rod tip sits depends on what the fisher is doing.
export function rodTip(state) {
  const base = { x: VIEW.fisherX + 58, y: VIEW.dockY - 118 };
  if (state.phase === "charging") {
    const c = state.charge;
    return { x: base.x - c * 74, y: base.y - c * 66 };
  }
  if (state.phase === "reeling" && state.hooked) {
    const bend = 26 + state.hooked.tension * 58;
    return { x: base.x + 66 - bend * 0.35, y: base.y - 30 + bend * 0.55 };
  }
  if (state.phase === "caught") return { x: base.x + 30, y: base.y - 96 };
  return { x: base.x + 58, y: base.y - 44 };
}

function drawFisher(ctx, state, t) {
  const x = VIEW.fisherX, feet = VIEW.dockY - 14;
  const bob = Math.sin(t * 1.6) * 2;
  const hipY = feet - 58 + bob;
  // legs and boots
  ctx.strokeStyle = "#33415e"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - 4, hipY); ctx.lineTo(x - 14, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY); ctx.lineTo(x + 24, feet - 4); ctx.stroke();
  ctx.fillStyle = "#2a2118";
  ctx.fillRect(x - 26, feet - 9, 26, 9);
  ctx.fillRect(x + 14, feet - 9, 28, 9);
  // coat
  const coat = ctx.createLinearGradient(x, hipY - 74, x, hipY + 14);
  coat.addColorStop(0, "#c85a3a"); coat.addColorStop(1, "#9e422a");
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(x - 24, hipY + 16);
  ctx.quadraticCurveTo(x - 28, hipY - 52, x - 8, hipY - 72);
  ctx.quadraticCurveTo(x + 20, hipY - 76, x + 26, hipY - 44);
  ctx.quadraticCurveTo(x + 28, hipY + 2, x + 24, hipY + 16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f4d8a8"; // scarf
  ctx.beginPath(); ctx.ellipse(x + 4, hipY - 68, 17, 9, 0.15, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 12, hipY - 66, 10, 34);
  // head and hat
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(x + 6, hipY - 92, 19, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a2118";
  ctx.beginPath(); ctx.arc(x + 15, hipY - 94, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#b87a52"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x + 12, hipY - 84, 6, 0.2, 1.5); ctx.stroke();
  ctx.fillStyle = "#e8b84d";
  ctx.beginPath(); ctx.ellipse(x + 4, hipY - 106, 34, 8, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 2, hipY - 114, 19, 13, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = "#c85a3a";
  ctx.fillRect(x - 17, hipY - 110, 38, 6);
  // arms to the rod handle
  const hand = { x: x + 52, y: hipY - 34 };
  ctx.strokeStyle = "#b04e32"; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + 16, hipY - 56); ctx.quadraticCurveTo(x + 40, hipY - 44, hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, hipY - 48); ctx.quadraticCurveTo(x + 30, hipY - 26, hand.x - 14, hand.y + 8); ctx.stroke();
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath(); ctx.arc(hand.x, hand.y, 8, 0, Math.PI * 2); ctx.fill();
  // the rod itself, bending with the fight
  const tip = rodTip(state);
  ctx.strokeStyle = state.rodTier === 2 ? "#8c6a3a" : "#6a4a2e";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 14);
  ctx.quadraticCurveTo(hand.x + 58, hand.y - 62, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,220,190,0.8)"; ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(hand.x - 26, hand.y + 14);
  ctx.quadraticCurveTo(hand.x + 58, hand.y - 62, tip.x, tip.y);
  ctx.stroke();
  // reel
  ctx.fillStyle = "#c9a44d";
  ctx.beginPath(); ctx.arc(hand.x + 2, hand.y + 12, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#7a5a22";
  ctx.beginPath(); ctx.arc(hand.x + 2, hand.y + 12, 4, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(ctx, state, t) {
  const tip = rodTip(state);
  let end = null, sag = 46;
  if (state.bobber) end = state.bobber;
  if (state.phase === "reeling" && state.hooked) {
    end = { x: state.hooked.x, y: state.hooked.y - 6 };
    sag = 8 + (1 - state.hooked.tension) * 40;
  }
  if (state.phase === "caught" && state.lastCatch) {
    end = { x: 1026, y: 290 + Math.sin(t * 3) * 6 }; // to the card fish's mouth
    sag = 26;
  }
  if (!end) return;
  const vib = state.phase === "reeling" ? Math.sin(t * 42) * state.hooked.tension * 2.4 : 0;
  ctx.strokeStyle = "rgba(245,240,225,0.92)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag + vib, end.x, end.y);
  ctx.stroke();
  if (state.bobber && state.phase !== "reeling") {
    const b = state.bobber;
    const dip = state.phase === "bite" ? 9 : state.phase === "waiting" ? Math.sin(t * 3.2) * 2.5 : 0;
    ctx.save();
    ctx.translate(b.x, b.y + dip);
    ctx.rotate(state.phase === "bite" ? Math.sin(t * 30) * 0.3 : Math.sin(t * 2) * 0.08);
    ctx.fillStyle = "#e84a3a";
    ctx.beginPath(); ctx.arc(0, 0, 11, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#f6f2e6";
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI); ctx.fill();
    ctx.fillStyle = "#ffd166";
    ctx.fillRect(-2, -22, 4, 12);
    ctx.beginPath(); ctx.arc(0, -24, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawAimGuide(ctx, state, t) {
  if (state.overlay) return;
  if (state.phase !== "idle" && state.phase !== "charging") return;
  const spot = SPOTS[state.spotIndex];
  const tx = 430 + state.aim * 760;
  const ty = VIEW.waterY + 30 + state.aim * 90;
  ctx.strokeStyle = "rgba(255,225,160,0.85)";
  ctx.lineWidth = 2.6;
  for (const r of [16, 30]) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, r + Math.sin(t * 3) * 2, (r + Math.sin(t * 3) * 2) * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,240,205,0.95)";
  ctx.font = "600 17px Georgia, serif";
  ctx.textAlign = "center";
  const depth = state.aim < spot.castMin ? "too close — shallow"
    : state.aim > 0.8 ? "deep water" : "good water";
  ctx.fillText(depth, tx, ty - 24);
  if (state.phase === "charging") {
    const tip = rodTip(state);
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 260, tip.y - 190 - state.charge * 90,
      430 + state.charge * 760, VIEW.waterY + 30 + state.charge * 90);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawHookedFish(ctx, state, t) {
  const h = state.hooked;
  if (!h || state.phase !== "reeling") return;
  const len = fishLength(h.species, h.weight) * 1.18;
  const leap = h.y < VIEW.waterY + 6;
  drawFish(ctx, h.species, h.x, h.y, len, leap ? -0.55 : Math.sin(t * 6) * 0.16, {
    flip: true, wag: Math.sin(t * (h.surge ? 16 : 9)), mouthOpen: true,
  });
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, state, t) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawSky(ctx, state, t);
  drawWater(ctx, state, t);
  drawSwimmers(ctx, state, t);
  const spot = SPOTS[state.spotIndex];
  if (spot.id === "reeds") { drawReeds(ctx, t, 1080, 11, 190); drawReeds(ctx, t, 430, 5, 120); }
  if (spot.id === "buoy") drawBuoy(ctx, t);
  if (spot.id === "dock") drawReeds(ctx, t, 1180, 5, 130);
  drawDock(ctx, state, t);
  drawAimGuide(ctx, state, t);
  drawFisher(ctx, state, t);
  drawLineAndBobber(ctx, state, t);
  drawHookedFish(ctx, state, t);
  drawParticles(ctx, state);
  ctx.restore();
}

export function splash(state, x, y, count, color = "#dff2ff", power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (state.rng() - 0.5) * 1.7;
    const v = (90 + state.rng() * 240) * power;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 1.6 + state.rng() * 3.2, life: 0.7 + state.rng() * 0.5, color,
    });
  }
  state.ripples.push({ x, y: VIEW.waterY + 14 + (y - VIEW.waterY) * 0.2, r: 8, alpha: 0.75 });
}
