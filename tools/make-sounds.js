// Makes the game's sound effects: little retro "bleeps and bloops", in the same
// style as the free tool jsfxr (sfxr). Each sound is a simple recipe: a wave shape,
// a starting and ending pitch, how long it lasts, and how it fades.
//
// Run from the project folder:   node tools/make-sounds.js
// It writes the .wav files into assets/sounds/. Change a recipe below and run it
// again to change a sound. The random numbers are fixed, so you always get the same sounds.

const fs = require('fs');
const path = require('path');

const RATE = 22050; // samples per second (plenty for retro sounds, and keeps files small)
const OUT = path.join(__dirname, '..', 'assets', 'sounds');

// Each recipe:
//   wave: 'square', 'saw', 'sine', 'triangle' or 'noise'
//   freq: starting pitch (Hz); slide: ending pitch (Hz); (it glides from one to the other)
//   jump: [time, multiply] makes the pitch leap at that time (like a "ding-ding!")
//   length: seconds; attack: seconds to fade in; volume: 0..1
//   vibrato: [speed (Hz), depth (fraction)]; duty: for square waves, how "thin" it sounds
const SOUNDS = {
  jump: { wave: 'square', freq: 320, slide: 720, length: 0.18, duty: 0.35, volume: 0.45 },
  vault: { wave: 'square', freq: 420, slide: 900, length: 0.14, duty: 0.25, volume: 0.4, jump: [0.07, 1.25] },
  slide: { wave: 'noise', freq: 900, slide: 300, length: 0.28, volume: 0.35 },
  land: { wave: 'noise', freq: 400, slide: 120, length: 0.07, volume: 0.25 },
  hit: { wave: 'saw', freq: 420, slide: 90, length: 0.3, volume: 0.5, vibrato: [30, 0.2] },
  shieldOn: { wave: 'sine', freq: 300, slide: 1100, length: 0.35, volume: 0.45, vibrato: [18, 0.08] },
  shieldPop: { wave: 'noise', freq: 2500, slide: 600, length: 0.22, volume: 0.45 },
  reward: { wave: 'square', freq: 520, slide: 520, length: 0.32, duty: 0.5, volume: 0.35, jump: [0.1, 1.5] },
  robot: { wave: 'saw', freq: 110, slide: 140, length: 0.45, volume: 0.25, vibrato: [14, 0.25], attack: 0.08 },
  drone: { wave: 'square', freq: 180, slide: 200, length: 0.45, duty: 0.2, volume: 0.18, vibrato: [40, 0.1], attack: 0.08 },
  right: { wave: 'square', freq: 660, slide: 660, length: 0.3, duty: 0.5, volume: 0.35, jump: [0.09, 1.335] },
  wrong: { wave: 'saw', freq: 220, slide: 150, length: 0.32, volume: 0.35 },
  flip: { wave: 'noise', freq: 3000, slide: 1500, length: 0.06, volume: 0.3 },
  match: { wave: 'sine', freq: 880, slide: 880, length: 0.25, volume: 0.4, jump: [0.08, 1.5] },
  beep: { wave: 'square', freq: 1000, slide: 1000, length: 0.07, duty: 0.5, volume: 0.25 },
  buzz: { wave: 'square', freq: 120, slide: 100, length: 0.25, duty: 0.5, volume: 0.35 },
  tick: { wave: 'noise', freq: 5000, slide: 5000, length: 0.025, volume: 0.25 },
  unlock: { wave: 'square', freq: 300, slide: 300, length: 0.4, duty: 0.4, volume: 0.35, jump: [0.12, 2] },
  complete: { wave: 'square', freq: 523, slide: 523, length: 0.9, duty: 0.5, volume: 0.35, arpeggio: [1, 1.26, 1.5, 2] },
  click: { wave: 'square', freq: 900, slide: 700, length: 0.04, duty: 0.5, volume: 0.25 },
};

// Fixed random numbers (for the "noise" wave).
function makeRandom(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function synth(recipe, seed) {
  const random = makeRandom(seed);
  const total = Math.round(recipe.length * RATE);
  const samples = new Float32Array(total);
  const attack = recipe.attack || 0.005;
  let phase = 0;
  let noiseValue = 0;
  for (let i = 0; i < total; i++) {
    const t = i / RATE;
    const progress = i / total;
    // Pitch: glide from freq to slide, with optional leaps and wobble.
    let freq = recipe.freq + (recipe.slide - recipe.freq) * progress;
    if (recipe.jump && t >= recipe.jump[0]) freq *= recipe.jump[1];
    if (recipe.arpeggio) freq *= recipe.arpeggio[Math.min(recipe.arpeggio.length - 1, Math.floor(progress * recipe.arpeggio.length))];
    if (recipe.vibrato) freq *= 1 + Math.sin(2 * Math.PI * recipe.vibrato[0] * t) * recipe.vibrato[1];

    const before = phase;
    phase = (phase + freq / RATE) % 1;
    let value;
    switch (recipe.wave) {
      case 'square':
        value = phase < (recipe.duty || 0.5) ? 1 : -1;
        break;
      case 'saw':
        value = phase * 2 - 1;
        break;
      case 'triangle':
        value = phase < 0.5 ? phase * 4 - 1 : 3 - phase * 4;
        break;
      case 'sine':
        value = Math.sin(2 * Math.PI * phase);
        break;
      default:
        // Noise: a new random value each time the "pitch" wave wraps round.
        if (phase < before) noiseValue = random() * 2 - 1;
        value = noiseValue;
    }
    // Volume: fade in quickly, then fade out to silence by the end.
    const fadeIn = Math.min(1, t / attack);
    const fadeOut = Math.pow(1 - progress, 1.6);
    samples[i] = value * recipe.volume * fadeIn * fadeOut;
  }
  return samples;
}

// Save samples as a 16-bit mono .wav file.
function writeWav(file, samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) => data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2));
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // size of the format section
  header.writeUInt16LE(1, 20); // plain (PCM) audio
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28); // bytes per second
  header.writeUInt16LE(2, 32); // bytes per sample
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

fs.mkdirSync(OUT, { recursive: true });
let totalBytes = 0;
Object.entries(SOUNDS).forEach(([name, recipe], i) => {
  const file = path.join(OUT, name + '.wav');
  writeWav(file, synth(recipe, 1000 + i));
  totalBytes += fs.statSync(file).size;
});
console.log(`Made ${Object.keys(SOUNDS).length} sounds in assets/sounds/ (${Math.round(totalBytes / 1024)} KB).`);

if (typeof module !== 'undefined') module.exports = { SOUNDS };
