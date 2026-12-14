// Lantern Tide — the game loop and the fishing itself: aim and charge a
// cast, read the bobber, hook on the bite, then reel against a fish that
// surges. Spots, depth, hour and bait decide what is down there.

import { SPOTS, SPECIES, pickSpecies, rollWeight, fishValue, speciesById } from "./species.js";
import {
  createState, hourIndex, rodOf, baitOf, recordCatch, buyRow, say, seedEvening,
} from "./state.js";
import { drawScene, splash, VIEW } from "./scene.js";
import { drawHud, spotTabRects, shopRowRects } from "./hud.js";
import { sfx } from "./audio.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 20261214);
const state = createState(seed);
window.__lanternTide = state; // handy for playtests and screenshots

const input = { holding: false, mouseX: 800, mouseY: 400 };
let elapsed = 0;
let lastStamp = performance.now();

// ---------- helpers ----------
function depthOf(cast01) { return Math.max(0, Math.min(1, cast01)); }
function castTarget(cast01) {
  return { x: 430 + cast01 * 760, y: VIEW.waterY + 30 + cast01 * 90 };
}

function spawnSwimmers() {
  while (state.swimmers.length < 10) {
    const sp = SPECIES[Math.floor(state.rng() * SPECIES.length)];
    const dir = state.rng() < 0.5 ? 1 : -1;
    state.swimmers.push({
      species: sp, dir, seed: state.rng() * 20,
      x: 420 + state.rng() * 820, y: 520 + state.rng() * 165,
      len: 52 + state.rng() * 78, speed: 14 + state.rng() * 30,
    });
  }
}

function updateAmbient(dt) {
  spawnSwimmers();
  for (const f of state.swimmers) {
    f.x += f.dir * f.speed * dt;
    if (f.x > 1360) { f.x = 1360; f.dir = -1; }
    if (f.x < 380) { f.x = 380; f.dir = 1; }
  }
  if (!state.frozen) { // screenshot scenes hold their splash mid-air
    for (const p of state.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt; p.life -= dt * 1.15;
    }
    state.particles = state.particles.filter((p) => p.life > 0 && p.y < VIEW.h + 20);
    for (const r of state.ripples) { r.r += 46 * dt; r.alpha -= dt * 0.55; }
    state.ripples = state.ripples.filter((r) => r.alpha > 0);
  }
  state.shake = Math.max(0, state.shake - dt * 26);
  if (state.messageTimer > 0) state.messageTimer -= dt;
}

// ---------- the fishing ----------
function startCharge() {
  if (state.phase !== "idle" || state.overlay) return;
  state.phase = "charging";
  state.charge = 0;
  state.chargeDir = 1;
}

function releaseCast() {
  if (state.phase !== "charging") return;
  const spot = SPOTS[state.spotIndex];
  const reach = Math.min(1, state.charge * rodOf(state).power);
  const cast01 = Math.max(0.06, reach);
  const target = castTarget(cast01);
  const tip = { x: 330, y: 300 };
  state.bobber = { x: tip.x, y: tip.y, tx: target.x, ty: target.y,
    t: 0, dur: 0.75 + cast01 * 0.35, depth01: depthOf(cast01) };
  state.phase = "flying";
  state.castCount++;
  if (cast01 < spot.castMin) say(state, "Short cast — shallow water, small fish.");
  sfx.cast();
}

function landBobber() {
  const b = state.bobber;
  b.x = b.tx; b.y = b.ty;
  state.phase = "waiting";
  state.nibbles = 0;
  const bait = baitOf(state);
  state.waitTimer = (2.2 + state.rng() * 4.5) / bait.bite;
  state.nibbleTimer = 0.9 + state.rng() * 1.4;
  splash(state, b.x, b.y, 16, "#dff2ff", 0.7);
  sfx.plop();
}

function startBite() {
  const spot = SPOTS[state.spotIndex];
  const species = pickSpecies(state.rng, spot.id, hourIndex(state),
    state.bobber.depth01, baitOf(state), !!state.extras.lantern);
  state.pending = { species, weight: rollWeight(state.rng, species) };
  state.phase = "bite";
  state.biteTimer = species.rarity === "legendary" ? 0.75 : 0.95;
  splash(state, state.bobber.x, state.bobber.y, 26, "#ffffff", 1);
  sfx.bite();
}

function hookFish() {
  if (state.phase !== "bite" || !state.pending) return;
  const { species, weight } = state.pending;
  state.hooked = {
    species, weight, value: fishValue(species, weight),
    distance: 0.3 + state.bobber.depth01 * 0.62,
    tension: 0.38, surge: false, telegraph: false,
    surgeTimer: 1.4 + state.rng() * 1.6, slackTimer: 0,
    x: state.bobber.x, y: state.bobber.y + 26,
  };
  state.bobber = null;
  state.phase = "reeling";
  state.shake = 5;
  splash(state, state.hooked.x, VIEW.waterY + 30, 34, "#ffffff", 1.25);
  say(state, `Hooked! Something ${species.fight > 0.85 ? "heavy" : "lively"} is on!`);
  sfx.hook();
}

function loseFish(reason) {
  state.escaped++;
  state.hooked = null;
  state.bobber = null;
  state.phase = "idle";
  say(state, reason, 3.2);
}

function landFish() {
  const h = state.hooked;
  const entry = recordCatch(state, h.species, h.weight);
  state.lastCatch = entry;
  state.hooked = null;
  state.phase = "caught";
  splash(state, 470, VIEW.waterY + 20, 46, "#ffe9a8", 1.4);
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: 470 + (state.rng() - 0.5) * 220, y: 250 + state.rng() * 60,
      vx: (state.rng() - 0.5) * 130, vy: -40 - state.rng() * 90,
      r: 2 + state.rng() * 3.4, life: 1 + state.rng() * 0.7,
      color: ["#ffd166", "#8fe3b0", "#7cc7ff", "#ffb8d9"][i % 4],
    });
  }
  sfx.caught(h.species.rarity);
}

function updateReeling(dt) {
  const h = state.hooked;
  if (!h) return;
  // surge cycle: telegraph, then the run
  h.surgeTimer -= dt;
  if (!h.surge && h.surgeTimer < 0.45 && h.surgeTimer > 0) h.telegraph = true;
  if (h.surgeTimer <= 0) {
    h.surge = !h.surge;
    h.telegraph = false;
    h.surgeTimer = h.surge ? 0.85 + state.rng() * 0.6 : 1.5 + state.rng() * 1.7;
    if (h.surge) { splash(state, h.x, VIEW.waterY + 24, 30, "#ffffff", 1.3); sfx.surge(); }
  }
  const fight = h.species.fight * (0.75 + h.weight * 0.16);
  if (input.holding) {
    h.slackTimer = 0;
    h.distance -= dt * (h.surge ? 0.018 : 0.145) * (0.8 + state.rodTier * 0.22);
    h.tension += dt * (h.surge ? 0.95 : 0.30) * fight / rodOf(state).tension;
  } else {
    h.tension -= dt * 0.62;
    h.distance += dt * (h.surge ? 0.075 : 0.012);
    h.slackTimer += dt;
  }
  h.tension = Math.max(0.04, h.tension);
  h.distance = Math.min(1, h.distance);
  // where the fish shows itself: nearer the dock as you win line back,
  // leaping clear when it surges
  h.x = 396 + h.distance * 700;
  const leap = h.surge ? Math.abs(Math.sin(elapsed * 5.2)) * 118 : Math.abs(Math.sin(elapsed * 2.6)) * 34;
  h.y = VIEW.waterY + 52 - leap;
  if (h.surge && state.rng() < dt * 9) splash(state, h.x, VIEW.waterY + 26, 7, "#dff2ff", 0.9);
  if (h.tension >= 1) {
    if (state.extras.net && !state.netUsed) {
      state.netUsed = true;
      h.tension = 0.45;
      say(state, "The landing net saves it — line held!", 3);
      sfx.splash();
    } else {
      sfx.snap();
      loseFish("Snap! The line parted. Release sooner on the surge.");
    }
    return;
  }
  if (h.slackTimer > 2.4) {
    sfx.escape();
    loseFish("Too much slack — it shook the hook and left.");
    return;
  }
  if (h.distance <= 0.02) landFish();
}

function update(dt) {
  updateAmbient(dt);
  if (state.frozen) return; // screenshot scenes hold their pose
  if (state.phase !== "title" && state.phase !== "dayEnd") {
    state.time += dt;
    state.dayLeft -= dt;
    if (state.dayLeft <= 0 && ["idle", "charging", "waiting", "bite"].includes(state.phase)) {
      state.phase = "dayEnd";
      state.bobber = null;
      state.overlay = null;
      return;
    }
  }
  switch (state.phase) {
    case "charging":
      state.charge += dt * 0.85 * state.chargeDir;
      if (state.charge >= 1) { state.charge = 1; state.chargeDir = -1; }
      if (state.charge <= 0.04 && state.chargeDir < 0) state.chargeDir = 1;
      break;
    case "flying": {
      const b = state.bobber;
      b.t += dt / b.dur;
      const u = Math.min(1, b.t);
      b.x = 330 + (b.tx - 330) * u;
      b.y = 300 + (b.ty - 300) * u - Math.sin(u * Math.PI) * 210;
      if (u >= 1) landBobber();
      break;
    }
    case "waiting":
      state.waitTimer -= dt;
      state.nibbleTimer -= dt;
      if (state.nibbleTimer <= 0 && state.waitTimer > 0.4) {
        state.nibbles++;
        state.nibbleTimer = 0.8 + state.rng() * 1.5;
        state.ripples.push({ x: state.bobber.x, y: state.bobber.y + 8, r: 6, alpha: 0.7 });
        sfx.nibble();
      }
      if (state.waitTimer <= 0) startBite();
      break;
    case "bite":
      state.biteTimer -= dt;
      if (state.biteTimer <= 0) {
        state.escaped++;
        state.bobber = null;
        state.phase = "idle";
        say(state, "Too slow — it took the bait and told its friends.");
        sfx.escape();
      }
      break;
    case "reeling":
      updateReeling(dt);
      break;
  }
}

// ---------- input ----------
function canvasPoint(ev) {
  const r = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left) * (VIEW.w / r.width),
    y: (ev.clientY - r.top) * (VIEW.h / r.height),
  };
}

function press() {
  if (state.muted) { /* still allow play */ }
  if (state.phase === "title") { state.phase = "idle"; sfx.click(); return; }
  if (state.overlay) return;
  if (state.phase === "bite") { hookFish(); return; }
  if (state.phase === "caught") { state.phase = "idle"; return; }
  if (state.phase === "idle") startCharge();
}

function release() {
  if (state.phase === "charging") releaseCast();
}

canvas.addEventListener("mousemove", (ev) => {
  const p = canvasPoint(ev);
  input.mouseX = p.x; input.mouseY = p.y;
  if (state.phase === "idle" || state.phase === "charging")
    state.aim = Math.max(0.05, Math.min(1, (p.x - 430) / 760));
});
canvas.addEventListener("mousedown", (ev) => {
  const p = canvasPoint(ev);
  input.holding = true;
  if (state.overlay === "shop") {
    const hit = shopRowRects().find((r) =>
      p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
    if (hit) {
      const msg = buyRow(state, hit.row);
      say(state, msg);
      if (msg.includes("Sold") || msg.includes("yours")) sfx.coin(); else sfx.denied();
    }
    return;
  }
  const tab = spotTabRects().find((r) =>
    p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h);
  if (tab && (state.phase === "idle" || state.phase === "title")) {
    state.spotIndex = SPOTS.indexOf(tab.spot);
    say(state, `${tab.spot.name} — ${tab.spot.note}.`);
    sfx.click();
    return;
  }
  press();
});
window.addEventListener("mouseup", () => { input.holding = false; release(); });
canvas.addEventListener("touchstart", (ev) => {
  ev.preventDefault();
  input.holding = true;
  press();
}, { passive: false });
canvas.addEventListener("touchend", (ev) => {
  ev.preventDefault();
  input.holding = false;
  release();
}, { passive: false });

window.addEventListener("keydown", (ev) => {
  if (ev.code === "Space") {
    ev.preventDefault();
    if (!ev.repeat) { input.holding = true; press(); }
  }
  if (ev.key === "1" || ev.key === "2" || ev.key === "3") {
    if (state.phase === "idle") {
      state.spotIndex = Number(ev.key) - 1;
      say(state, `${SPOTS[state.spotIndex].name} — ${SPOTS[state.spotIndex].note}.`);
    }
  }
  if (ev.key === "l" || ev.key === "L")
    state.overlay = state.overlay === "log" ? null : "log";
  if (ev.key === "b" || ev.key === "B")
    state.overlay = state.overlay === "shop" ? null : "shop";
  if (ev.key === "Escape") state.overlay = null;
  if (ev.key === "m" || ev.key === "M") {
    state.muted = !state.muted;
    say(state, state.muted ? "Sound off." : "Sound on.");
  }
  if ((ev.key === "r" || ev.key === "R") && state.phase === "dayEnd") {
    Object.assign(state, createState(seed + Math.floor(elapsed)));
    state.phase = "idle";
  }
});
window.addEventListener("keyup", (ev) => {
  if (ev.code === "Space") { input.holding = false; release(); }
});

// ---------- screenshot scenes (?shot=…) ----------
// Each scene is set up through the game's own state so the log, totals and
// meters on screen are the game's real numbers, held still for the camera.
function setupShot(name) {
  state.frozen = true;
  if (name === "reel" || name === "cover") {
    seedEvening(state, [["minnow", 0.18], ["perch", 0.44], ["bass", 1.32],
      ["trout", 0.96], ["pike", 2.41], ["eel", 1.78], ["koi", 1.64]], 186);
    state.phase = "reeling";
    state.overlay = "log";
    state.spotIndex = 2;
    state.time = 96; state.dayLeft = 114;
    state.rodTier = 1; state.baitTier = 1;
    const sp = speciesById("koi"); // pale and glowing — reads at a glance
    state.hooked = { species: sp, weight: 2.36, value: fishValue(sp, 2.36),
      distance: 0.42, tension: 0.66, surge: true, telegraph: false,
      surgeTimer: 1, slackTimer: 0, x: 672, y: VIEW.waterY - 66 };
    // advance the splash a beat so droplets hang around the leaping fish
    splash(state, 672, VIEW.waterY + 30, 52, "#ffffff", 1.45);
    splash(state, 596, VIEW.waterY + 44, 22, "#dff2ff", 0.95);
    for (const p of state.particles) {
      p.x += p.vx * 0.22; p.y += p.vy * 0.22 + 15; p.life = Math.max(p.life, 0.85);
    }
    say(state, "Hooked! Something heavy is on!", 99);
  } else if (name === "cast") {
    seedEvening(state, [["perch", 0.38], ["bass", 1.05], ["dace", 0.31]], 96);
    state.phase = "charging";
    state.spotIndex = 1;
    state.time = 34; state.dayLeft = 176;
    state.aim = 0.74; state.charge = 0.72; state.chargeDir = 1;
    say(state, "Reed Shallows — pike hide in the green.", 99);
  } else if (name === "shop") {
    seedEvening(state, [["minnow", 0.15], ["perch", 0.52], ["bass", 1.47],
      ["trout", 1.12], ["pike", 2.05], ["eel", 2.2], ["koi", 1.9],
      ["catfish", 3.6]], 248);
    state.caught.slice(0, 3).forEach((c) => { c.sold = true; });
    state.phase = "idle";
    state.overlay = "shop";
    state.spotIndex = 0;
    state.time = 128; state.dayLeft = 82;
    state.rodTier = 1;
  } else if (name === "caught") {
    seedEvening(state, [["perch", 0.44], ["bass", 1.32], ["pike", 2.41],
      ["eel", 1.78], ["koi", 1.64], ["trout", 0.96], ["starfin", 1.5],
      ["catfish", 3.1]], 312);
    const sp = speciesById("tidefish");
    state.lastCatch = recordCatch(state, sp, 3.27);
    state.phase = "caught";
    state.spotIndex = 2;
    state.time = 178; state.dayLeft = 32;
    state.rodTier = 2; state.baitTier = 2;
    splash(state, 470, VIEW.waterY + 20, 40, "#ffe9a8", 1.3);
  } else if (name === "title") {
    state.phase = "title";
    state.time = 20;
  }
}
if (params.get("shot")) setupShot(params.get("shot"));
spawnSwimmers();

// ---------- main loop ----------
function frame(stamp) {
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  elapsed += dt;
  update(dt);
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  drawScene(ctx, state, elapsed);
  drawHud(ctx, state, elapsed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
