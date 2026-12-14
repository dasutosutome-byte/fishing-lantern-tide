// Tiny WebAudio sound kit: every sound is synthesized, no audio files.
// Gentle plucks and splashes to match the lantern-lit mood; M mutes.

let ctx = null;
let master = null;

function ensureContext() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.16, slideTo = null, delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, filterFreq, delay = 0) {
  if (!ensureContext()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  cast()   { noiseBurst(0.28, 0.10, 2400); tone(620, 0.22, "sine", 0.05, 240); },
  plop()   { tone(340, 0.16, "sine", 0.14, 120); noiseBurst(0.12, 0.08, 900); },
  nibble() { tone(880, 0.07, "triangle", 0.07); },
  bite()   { tone(1180, 0.1, "triangle", 0.16); tone(1560, 0.14, "triangle", 0.14, null, 0.08); },
  hook()   { tone(520, 0.12, "square", 0.06, 780); noiseBurst(0.2, 0.14, 1600); },
  splash() { noiseBurst(0.35, 0.16, 1200); },
  surge()  { tone(190, 0.3, "sawtooth", 0.05, 130); noiseBurst(0.3, 0.12, 800); },
  snap()   { tone(1400, 0.08, "square", 0.1, 300); },
  escape() { tone(440, 0.35, "sine", 0.1, 180); },
  caught(rarity) {
    const base = rarity === "legendary" ? 660 : rarity === "epic" ? 587 : 523;
    [0, 4, 7, 12].forEach((step, i) =>
      tone(base * Math.pow(2, step / 12), 0.34, "triangle", 0.14, null, i * 0.09));
    if (rarity === "legendary" || rarity === "epic")
      tone(base * 2, 0.6, "sine", 0.1, null, 0.4);
  },
  coin()   { tone(1320, 0.09, "square", 0.05); tone(1760, 0.16, "square", 0.05, null, 0.07); },
  buy()    { tone(784, 0.12, "triangle", 0.12); tone(1046, 0.2, "triangle", 0.12, null, 0.1); },
  denied() { tone(220, 0.18, "square", 0.06, 185); },
  click()  { tone(700, 0.05, "triangle", 0.06); },
};
