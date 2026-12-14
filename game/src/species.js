// The fish of Lantern Tide: every species the dusk water holds, where it
// likes to swim, when it bites, and what the harbour shop pays for it.
// Spots and time of day genuinely change the odds table below.

export const RARITY = {
  common:    { label: "Common",    color: "#cfd8e3", glow: 0 },
  uncommon:  { label: "Uncommon",  color: "#8fe3b0", glow: 0 },
  rare:      { label: "Rare",      color: "#7cc7ff", glow: 6 },
  epic:      { label: "Epic",      color: "#d29bff", glow: 12 },
  legendary: { label: "Legendary", color: "#ffd166", glow: 22 },
};

// pattern: "plain" | "stripes" | "spots" | "bands" | "glowline"
// spots: which fishing spots it favours; hours: [dusk, night, dawn] appetite
export const SPECIES = [
  { id: "minnow", name: "Ember Minnow", rarity: "common", pattern: "plain",
    body: "#e8845a", belly: "#ffd9a8", fin: "#c95f38", size: [0.08, 0.22],
    value: 6, fight: 0.25, spots: ["dock", "reeds", "buoy"], hours: [3, 2, 3], depth: "shallow",
    blurb: "Warm as a coal, quick as a spark." },
  { id: "perch", name: "Glass Perch", rarity: "common", pattern: "stripes",
    body: "#9fc6c0", belly: "#e8f4ef", fin: "#6d9a94", size: [0.25, 0.6],
    value: 14, fight: 0.4, spots: ["dock", "reeds"], hours: [3, 1, 3], depth: "shallow",
    blurb: "You can nearly read the sky through it." },
  { id: "dace", name: "Reed Dace", rarity: "common", pattern: "spots",
    body: "#a8b06a", belly: "#eef0d0", fin: "#7d8a48", size: [0.2, 0.5],
    value: 12, fight: 0.35, spots: ["reeds"], hours: [3, 1, 2], depth: "shallow",
    blurb: "Lives its whole life between two reed stems." },
  { id: "bass", name: "Dusk Bass", rarity: "uncommon", pattern: "stripes",
    body: "#5a7a8c", belly: "#cfe0e4", fin: "#3e5a6a", size: [0.7, 1.9],
    value: 34, fight: 0.65, spots: ["dock", "buoy"], hours: [4, 2, 3], depth: "mid",
    blurb: "Hits the lure like it owes the bass money." },
  { id: "trout", name: "Pearl Trout", rarity: "uncommon", pattern: "spots",
    body: "#c9a7b8", belly: "#f6e8ee", fin: "#a67d92", size: [0.5, 1.4],
    value: 42, fight: 0.7, spots: ["reeds", "buoy"], hours: [2, 1, 4], depth: "mid",
    blurb: "Dawn fish. Scales like wet mother-of-pearl." },
  { id: "pike", name: "Reed Pike", rarity: "rare", pattern: "spots",
    body: "#4e7a52", belly: "#d8e6c8", fin: "#36583a", size: [1.2, 3.4],
    value: 78, fight: 0.9, spots: ["reeds"], hours: [3, 2, 2], depth: "mid",
    blurb: "A green torpedo with opinions." },
  { id: "eel", name: "Lantern Eel", rarity: "rare", pattern: "glowline",
    body: "#3a4a7a", belly: "#8fb0e8", fin: "#2a3860", size: [0.9, 2.6],
    value: 96, fight: 0.85, spots: ["dock", "buoy"], hours: [1, 5, 1], depth: "deep",
    blurb: "Carries its own light down the dark water." },
  { id: "catfish", name: "Velvet Catfish", rarity: "epic", pattern: "plain",
    body: "#5a4668", belly: "#b8a4c8", fin: "#41304e", size: [2.0, 5.5],
    value: 165, fight: 1.1, spots: ["buoy"], hours: [1, 4, 1], depth: "deep",
    blurb: "Whiskers first, questions never." },
  { id: "koi", name: "Moon Koi", rarity: "epic", pattern: "bands",
    body: "#f2ede2", belly: "#ffffff", fin: "#e0d4bc", size: [1.0, 2.8],
    value: 210, fight: 0.8, spots: ["dock", "reeds"], hours: [2, 4, 2], depth: "mid",
    blurb: "Said to surface only when the moon does." },
  { id: "starfin", name: "Starfin", rarity: "epic", pattern: "spots",
    body: "#2e5a8c", belly: "#a8d4f0", fin: "#1e4066", size: [0.8, 2.2],
    value: 240, fight: 1.0, spots: ["buoy"], hours: [1, 5, 1], depth: "deep",
    blurb: "A scrap of night sky that learned to swim." },
  { id: "tidefish", name: "Golden Tidefish", rarity: "legendary", pattern: "bands",
    body: "#f4b942", belly: "#ffe9b0", fin: "#d18f22", size: [1.6, 4.2],
    value: 520, fight: 1.35, spots: ["buoy", "dock"], hours: [2, 3, 2], depth: "deep",
    blurb: "The harbour bell rings itself, some say." },
];

export const SPOTS = [
  { id: "dock",  name: "Lantern Dock",   key: "1", note: "Steady bites, koi at night",
    water: "#1d3a5f", castMin: 0.25, castMax: 0.8 },
  { id: "reeds", name: "Reed Shallows",  key: "2", note: "Pike hide in the green",
    water: "#1e4a4a", castMin: 0.15, castMax: 0.65 },
  { id: "buoy",  name: "Deep Buoy",      key: "3", note: "Far casts, heavy fish",
    water: "#16294e", castMin: 0.45, castMax: 1.0 },
];

// Gear changes the cast, the bite and the fight — not just the numbers.
export const RODS = [
  { name: "Bamboo Rod",     price: 0,   power: 1.0,  tension: 1.0,  note: "Grandad's. It creaks with love." },
  { name: "Cedar Rod",      price: 120, power: 1.18, tension: 1.25, note: "Longer casts, calmer line." },
  { name: "Harbourmaster",  price: 340, power: 1.38, tension: 1.55, note: "Built for fish with reputations." },
];
export const BAITS = [
  { name: "Bread Crumb",   price: 0,   bite: 1.0,  rare: 0,    note: "The minnows approve." },
  { name: "Glow Worms",    price: 70,  bite: 1.35, rare: 0.6,  note: "Night fish cannot resist." },
  { name: "Moon Moths",    price: 190, bite: 1.6,  rare: 1.4,  note: "Koi and worse come looking." },
];
export const EXTRAS = [
  { id: "lantern", name: "Brighter Lantern", price: 150, note: "Rare fish drift into the light." },
  { id: "coffee",  name: "Thermos of Coffee", price: 60, note: "+45 seconds of dusk, right now." },
  { id: "net",     name: "Landing Net",      price: 110, note: "Forgives one snapped line per day." },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Weighted pick: spot, hour of the evening, cast depth and bait all matter.
export function pickSpecies(rng, spotId, hourIndex, depth01, bait, lanternLit) {
  const weights = SPECIES.map((s) => {
    let w = { common: 46, uncommon: 26, rare: 13, epic: 6, legendary: 1.6 }[s.rarity];
    if (!s.spots.includes(spotId)) w *= 0.12;
    w *= 0.35 + s.hours[hourIndex] * 0.45;
    const want = s.depth === "shallow" ? 0.25 : s.depth === "mid" ? 0.55 : 0.88;
    w *= 1.25 - Math.abs(depth01 - want) * 1.1;
    if (s.rarity !== "common") w *= 1 + bait.rare * 0.35;
    if (lanternLit && (s.rarity === "epic" || s.rarity === "legendary")) w *= 1.8;
    return Math.max(0.02, w);
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.size;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are stories
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}

export function fishValue(species, weightKg) {
  const mid = (species.size[0] + species.size[1]) / 2;
  return Math.max(2, Math.round(species.value * (0.55 + weightKg / mid * 0.65)));
}
