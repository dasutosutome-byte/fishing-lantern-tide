// Everything the player reads: the top bar with the day's tally, spot tabs,
// cast and tension meters, the catch log, the harbour shop, the title card
// and the moment a fish lands. Panels stay at the edges, off the water.

import { SPOTS, RARITY, speciesById } from "./species.js";
import { basketValue, dayWorth, hourName, rodOf, baitOf, shopRows } from "./state.js";
import { drawFish, fishLength } from "./fish-art.js";
import { VIEW } from "./scene.js";

const INK = "#fdf6e3";
const DIM = "#cdbfe8";
const PANEL = "rgba(24,18,48,0.88)";
const EDGE = "rgba(255,209,102,0.55)";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16); ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = "left", weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function spotTabRects() {
  return SPOTS.map((s, i) => ({ x: 18 + i * 196, y: 64, w: 186, h: 46, spot: s }));
}
export function shopRowRects() {
  return shopRowsCache.map((row, i) => ({ x: 356, y: 168 + i * 47, w: 568, h: 42, row }));
}
let shopRowsCache = [];

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, 1252, 46);
  text(ctx, "🏮 Lantern Tide", 30, 36, 24, "#ffd166");
  const mins = Math.max(0, Math.floor(state.dayLeft / 60));
  const secs = Math.max(0, Math.floor(state.dayLeft % 60));
  text(ctx, `${hourName(state)} · ${mins}:${String(secs).padStart(2, "0")} left`,
    300, 36, 21, DIM);
  text(ctx, `Caught: ${state.caught.length}`, 560, 36, 24, INK);
  text(ctx, `Basket: ${basketValue(state)}c`, 720, 36, 21, DIM);
  text(ctx, `Coins: ${state.coins}`, 900, 36, 24, "#ffd166");
  text(ctx, `Day worth: ${dayWorth(state)}c`, 1090, 36, 21, "#8fe3b0");
  // day progress ribbon
  const frac = 1 - state.dayLeft / 210;
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  roundRect(ctx, 292, 50, 190, 5, 3); ctx.fill();
  ctx.fillStyle = "#ffb84d";
  roundRect(ctx, 292, 50, Math.max(6, 190 * Math.min(1, frac)), 5, 3); ctx.fill();
}

function drawSpotTabs(ctx, state) {
  spotTabRects().forEach((r, i) => {
    const active = i === state.spotIndex;
    ctx.fillStyle = active ? "rgba(255,184,77,0.92)" : "rgba(24,18,48,0.72)";
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.fill();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke();
    text(ctx, `${r.spot.key} ${r.spot.name}`, r.x + r.w / 2, r.y + 16, 18,
      active ? "#3a2410" : INK, "center");
    text(ctx, r.spot.note, r.x + r.w / 2, r.y + 35, 13,
      active ? "#6a4518" : DIM, "center", 400);
  });
  text(ctx, `${rodOf(state).name} · ${baitOf(state).name}`, 1252, 80, 17, DIM, "right", 400);
  text(ctx, "L log · B shop · M mute", 1252, 104, 15, DIM, "right", 400);
}

function meter(ctx, x, y, w, frac, color, label, danger) {
  text(ctx, label, x, y - 14, 16, INK);
  ctx.fillStyle = "rgba(10,8,28,0.75)";
  roundRect(ctx, x, y, w, 20, 10); ctx.fill();
  ctx.fillStyle = danger && frac > 0.78 ? "#ff5a4a" : color;
  if (frac > 0.01) { roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), 16, 8); ctx.fill(); }
  if (danger) {
    ctx.fillStyle = "rgba(255,90,74,0.5)";
    ctx.fillRect(x + w * 0.82, y, w * 0.16, 20);
  }
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, 20, 10); ctx.stroke();
}

function drawPhasePrompt(ctx, state, t) {
  const prompts = {
    idle: "Aim with the mouse — HOLD mouse / Space to charge, release to cast",
    charging: "Release to cast! Farther = deeper, heavier fish",
    flying: "…",
    waiting: state.nibbles > 0 ? "Nibble… wait for the real bite" : "Watch the bobber…",
    bite: "BITE! Press SPACE or CLICK — now!",
    reeling: state.hooked && state.hooked.surge
      ? "SURGE — RELEASE! Let it run or the line snaps!"
      : "HOLD to reel · release when it surges · watch the tension",
    caught: "Space / click to cast again",
  };
  const p = prompts[state.phase];
  if (!p) return;
  const urgent = state.phase === "bite" || (state.hooked && state.hooked.surge);
  const w = Math.min(860, 34 + p.length * 11.5);
  const x = (VIEW.w - w) / 2, y = 652;
  ctx.fillStyle = urgent ? "rgba(150,32,24,0.92)" : PANEL;
  roundRect(ctx, x, y, w, 46, 14); ctx.fill();
  ctx.strokeStyle = urgent ? "#ffd166" : EDGE; ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, 46, 14); ctx.stroke();
  const pulse = urgent ? 1 + Math.sin(t * 14) * 0.04 : 1;
  text(ctx, p, VIEW.w / 2, y + 24, Math.round(21 * pulse), INK, "center");
}

function drawMeters(ctx, state) {
  if (state.phase === "charging") {
    panel(ctx, 440, 560, 400, 74);
    meter(ctx, 466, 596, 348, state.charge, "#ffb84d", "CAST POWER");
  }
  if (state.phase === "reeling" && state.hooked) {
    const h = state.hooked;
    panel(ctx, 330, 548, 620, 92);
    text(ctx, `${h.species.name} · ${h.weight.toFixed(2)} kg · ${h.value}c`,
      356, 570, 20, RARITY[h.species.rarity].color);
    meter(ctx, 356, 606, 270, h.tension, "#ffd166", "LINE TENSION", true);
    meter(ctx, 654, 606, 270, 1 - h.distance, "#7cc7ff", "REELING IT IN");
  }
  if (state.phase === "bite" && state.bobber) {
    const b = state.bobber;
    ctx.fillStyle = "#ff5a4a";
    ctx.beginPath(); ctx.arc(b.x, b.y - 74, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(b.x, b.y - 74, 27, 0, Math.PI * 2); ctx.stroke();
    text(ctx, "!", b.x, b.y - 72, 38, "#fff", "center", 800);
  }
}

export function drawLogPanel(ctx, state, compact = false) {
  const w = compact ? 352 : 560;
  const x = compact ? 914 : 360;
  const y = compact ? 122 : 96;
  const rows = state.caught.slice(-(compact ? 7 : 9)).reverse();
  const h = 118 + Math.max(1, rows.length) * 34;
  panel(ctx, x, y, w, h);
  text(ctx, compact ? "📒 Catch Log" : "📒 Catch Log — what the day was worth",
    x + 22, y + 32, compact ? 20 : 23, "#ffd166");
  if (!rows.length) text(ctx, "Nothing yet. The water is patient.", x + 22, y + 74, 18, DIM, "left", 400);
  rows.forEach((c, i) => {
    const sp = speciesById(c.speciesId);
    const ry = y + 72 + i * 34;
    ctx.fillStyle = RARITY[sp.rarity].color;
    ctx.beginPath(); ctx.arc(x + 30, ry, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, sp.name, x + 46, ry, 18, INK);
    text(ctx, `${c.weight.toFixed(2)} kg`, x + w - 92, ry, 16, DIM, "right", 400);
    text(ctx, c.sold ? `${c.value}c ✓` : `${c.value}c`, x + w - 22, ry, 18,
      c.sold ? "#8fe3b0" : "#ffd166", "right");
  });
  const ty = y + h - 26;
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(x + 20, ty - 18); ctx.lineTo(x + w - 20, ty - 18); ctx.stroke();
  text(ctx, `Caught ${state.caught.length} · basket ${basketValue(state)}c · coins ${state.coins} · day worth ${dayWorth(state)}c`,
    x + w / 2, ty, compact ? 15 : 18, "#8fe3b0", "center");
}

export function drawShopPanel(ctx, state) {
  shopRowsCache = shopRows(state);
  panel(ctx, 330, 84, 620, 560);
  text(ctx, "🛒 Harbour Shop", 640, 118, 30, "#ffd166", "center");
  text(ctx, `Coins: ${state.coins} · basket worth ${basketValue(state)}c · click a row, B/Esc to close`,
    640, 148, 17, DIM, "center", 400);
  shopRowRects().forEach(({ x, y, w, h, row }) => {
    const afford = row.kind === "sell" ? !row.owned : state.coins >= row.price;
    ctx.fillStyle = row.owned ? "rgba(90,140,110,0.35)"
      : afford ? "rgba(255,255,255,0.09)" : "rgba(255,255,255,0.04)";
    roundRect(ctx, x, y, w, h, 10); ctx.fill();
    text(ctx, row.name, x + 16, y + 15, 19, row.owned ? "#8fe3b0" : INK);
    text(ctx, row.note, x + 16, y + 33, 14, DIM, "left", 400);
    const price = row.kind === "sell"
      ? (row.owned ? "empty" : `+${-row.price}c`)
      : row.owned ? "owned ✓" : `${row.price}c`;
    text(ctx, price, x + w - 16, y + 21, 20,
      row.owned ? "#8fe3b0" : afford ? "#ffd166" : "#ff8a7a", "right");
  });
}

function drawCaughtCard(ctx, state, t) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = speciesById(c.speciesId);
  panel(ctx, 560, 120, 640, 330);
  text(ctx, "🎣 CAUGHT!", 880, 162, 34, "#ffd166", "center", 800);
  drawFish(ctx, sp, 880, 262 + Math.sin(t * 3) * 7,
    Math.min(330, fishLength(sp, c.weight) * 1.55), Math.sin(t * 2.4) * 0.07,
    { wag: Math.sin(t * 7), mouthOpen: true });
  text(ctx, sp.name, 880, 356, 36, RARITY[sp.rarity].color, "center", 800);
  text(ctx, `${RARITY[sp.rarity].label} · ${c.weight.toFixed(2)} kg · worth ${c.value} coins`,
    880, 394, 22, INK, "center");
  text(ctx, `“${sp.blurb}”`, 880, 424, 17, DIM, "center", 400);
}

function drawTitle(ctx, state, t) {
  ctx.fillStyle = "rgba(14,10,36,0.42)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 330, 92, 620, 470);
  text(ctx, "🏮", 640, 152, 52, INK, "center");
  text(ctx, "LANTERN TIDE", 640, 218, 58, "#ffd166", "center", 800);
  text(ctx, "One dusk. Three spots. Fish with reputations.", 640, 262, 21, DIM, "center", 400);
  const lines = [
    "🎯  Aim with the mouse · hold & release to cast",
    "❗  When the bobber plunges — Space / click to hook",
    "🎣  Hold to reel · RELEASE when the fish surges",
    "🗺  1/2/3 change spot — depth, hour & bait pick the fish",
    "📒  L catch log · B harbour shop · sell, upgrade, cast farther",
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 312 + i * 36, 20, INK, "center", 400));
  const pulse = 0.75 + 0.25 * Math.sin(t * 3.4);
  ctx.globalAlpha = pulse;
  text(ctx, "Press SPACE or CLICK to light the lanterns", 640, 522, 24, "#8fe3b0", "center", 800);
  ctx.globalAlpha = 1;
}

function drawDayEnd(ctx, state) {
  ctx.fillStyle = "rgba(14,10,36,0.55)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 110, 600, 470);
  text(ctx, "🌅 First light — the day is done", 640, 164, 34, "#ffd166", "center", 800);
  const rows = [
    ["Fish caught", `${state.caught.length}`],
    ["Casts made", `${state.castCount}`],
    ["Got away", `${state.escaped}`],
    ["Best catch", state.best
      ? `${speciesById(state.best.speciesId).name} · ${state.best.weight.toFixed(2)} kg · ${state.best.value}c`
      : "—"],
    ["Coins in pocket", `${state.coins}`],
    ["Basket still unsold", `${basketValue(state)}c`],
    ["THE DAY WAS WORTH", `${dayWorth(state)} coins`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 226 + i * 44;
    const last = i === rows.length - 1;
    text(ctx, k, 400, y, last ? 23 : 20, last ? "#8fe3b0" : DIM, "left", last ? 800 : 400);
    text(ctx, v, 880, y, last ? 26 : 21, last ? "#8fe3b0" : INK, "right", last ? 800 : 600);
  });
  text(ctx, "Press R for another dusk", 640, 548, 22, "#ffd166", "center", 800);
}

export function drawHud(ctx, state, t) {
  if (state.phase !== "title") {
    drawTopBar(ctx, state);
    drawSpotTabs(ctx, state);
  }
  drawMeters(ctx, state);
  if (state.overlay === "log") drawLogPanel(ctx, state, state.phase === "reeling");
  if (state.overlay === "shop") drawShopPanel(ctx, state);
  if (state.phase === "caught") drawCaughtCard(ctx, state, t);
  if (state.phase === "title") drawTitle(ctx, state, t);
  if (state.phase === "dayEnd") drawDayEnd(ctx, state);
  if (state.messageTimer > 0 && state.message) {
    const w = 40 + state.message.length * 10.6;
    panel(ctx, (VIEW.w - w) / 2, 118, w, 44);
    text(ctx, state.message, VIEW.w / 2, 141, 20, "#ffe9b0", "center");
  }
  if (!state.overlay && state.phase !== "title" && state.phase !== "dayEnd")
    drawPhasePrompt(ctx, state, t);
}
