// Game state for one evening on the water, plus the catch log, the shop
// economy and the deterministic seed used for screenshots and replays.

import { RODS, BAITS, EXTRAS, speciesById, fishValue } from "./species.js";

export const DAY_SECONDS = 210; // one dusk, start to first light

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createState(seed) {
  return {
    rng: makeRng(seed),
    phase: "title",        // title | idle | charging | flying | waiting |
                           // bite | reeling | caught | dayEnd
    overlay: null,         // null | "log" | "shop"
    time: 0,               // seconds into the evening
    dayLeft: DAY_SECONDS,
    spotIndex: 0,
    coins: 40,
    caught: [],            // {speciesId, weight, value, sold}
    totalEarned: 0,
    best: null,
    rodTier: 0,
    baitTier: 0,
    extras: {},            // id -> true
    netUsed: false,
    aim: 0.62,             // 0..1 across the water
    charge: 0,
    bobber: null,          // {x, y, vx, vy, depth01}
    waitTimer: 0,
    biteTimer: 0,
    nibbles: 0,
    hooked: null,          // {species, weight, value, distance, stamina,
                           //  tension, surge, surgeTimer, slackTimer}
    lastCatch: null,
    message: "",
    messageTimer: 0,
    particles: [],
    ripples: [],
    swimmers: [],          // decorative fish under the surface
    shake: 0,
    muted: false,
    castCount: 0,
    escaped: 0,
  };
}

// 0 = dusk, 1 = night, 2 = dawn — the sky and the fish both follow this.
export function hourIndex(state) {
  const t = state.time / DAY_SECONDS;
  return t < 0.38 ? 0 : t < 0.78 ? 1 : 2;
}
export function hourName(state) {
  return ["Dusk", "Night", "Dawn"][hourIndex(state)];
}

export function rodOf(state) { return RODS[state.rodTier]; }
export function baitOf(state) { return BAITS[state.baitTier]; }

export function basketValue(state) {
  return state.caught.filter((c) => !c.sold).reduce((s, c) => s + c.value, 0);
}
export function dayWorth(state) {
  return state.coins + basketValue(state);
}

export function recordCatch(state, species, weight) {
  const entry = {
    speciesId: species.id, weight,
    value: fishValue(species, weight), sold: false,
    at: hourName(state),
  };
  state.caught.push(entry);
  if (!state.best || entry.value > state.best.value) state.best = entry;
  return entry;
}

export function sellBasket(state) {
  const unsold = state.caught.filter((c) => !c.sold);
  const sum = unsold.reduce((s, c) => s + c.value, 0);
  unsold.forEach((c) => { c.sold = true; });
  state.coins += sum;
  state.totalEarned += sum;
  return { count: unsold.length, sum };
}

// Shop rows in display order; each knows its price and whether it is owned.
export function shopRows(state) {
  const rows = [];
  rows.push({ kind: "sell", name: "Sell the basket",
    note: `${state.caught.filter((c) => !c.sold).length} fish waiting`,
    price: -basketValue(state), owned: basketValue(state) === 0 });
  RODS.forEach((r, i) => {
    if (i > 0) rows.push({ kind: "rod", tier: i, name: r.name, note: r.note,
      price: r.price, owned: state.rodTier >= i });
  });
  BAITS.forEach((b, i) => {
    if (i > 0) rows.push({ kind: "bait", tier: i, name: b.name, note: b.note,
      price: b.price, owned: state.baitTier >= i });
  });
  EXTRAS.forEach((x) => rows.push({ kind: "extra", id: x.id, name: x.name,
    note: x.note, price: x.price,
    owned: x.id === "coffee" ? false : !!state.extras[x.id] }));
  return rows;
}

export function buyRow(state, row) {
  if (row.kind === "sell") {
    const { count, sum } = sellBasket(state);
    return count ? `Sold ${count} fish for ${sum} coins.` : "The basket is empty.";
  }
  if (row.owned) return "Already yours.";
  if (state.coins < row.price) return "Not enough coins — sell some fish first.";
  state.coins -= row.price;
  if (row.kind === "rod") state.rodTier = row.tier;
  if (row.kind === "bait") state.baitTier = row.tier;
  if (row.kind === "extra") {
    if (row.id === "coffee") state.dayLeft += 45;
    else state.extras[row.id] = true;
  }
  return `${row.name} is yours.`;
}

export function say(state, text, seconds = 2.6) {
  state.message = text;
  state.messageTimer = seconds;
}

// A believable evening already in progress, built through the game's own
// recordCatch so screenshot scenes show real log entries and totals.
export function seedEvening(state, catches, coins) {
  for (const [id, weight] of catches) recordCatch(state, speciesById(id), weight);
  state.coins = coins;
  state.totalEarned = catches.reduce((s, [id, w]) =>
    s + fishValue(speciesById(id), w), 0);
}
