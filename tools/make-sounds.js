// Makes the game's sound effects with jsfxr (https://sfxr.me), the free retro
// sound-effect maker. Each sound starts from one of jsfxr's presets ("jump",
// "hitHurt", "powerUp"...), uses fixed random numbers so it's the same every time,
// and can have a few settings changed.
//
// To run it (from the project folder), first install jsfxr in the tools folder:
//   cd tools
//   npm install jsfxr@1.4.1
//   cd ..
//   node tools/make-sounds.js
// It writes the .wav files into assets/sounds/.
//
// To change a sound: try a different seed (just a number) until you like it, pick a
// different preset, or change a setting. The settings are explained on sfxr.me.
// Tip: on sfxr.me you can design a sound by ear, press "serialize", and copy the
// numbers you want into `tweak` below.

const fs = require('fs');
const path = require('path');
const { sfxr } = require('jsfxr');

const RATE = 22050; // samples per second (plenty for retro sounds, and keeps files small)
const OUT = path.join(__dirname, '..', 'assets', 'sounds');

// preset: one of jsfxr's presets. seed: which variation of it.
// minLength: if a seed gives a shorter sound, the next seed is tried instead.
// maxLength: cut to this many seconds (with a quick fade). loudness: 0..1 compared with the others.
// tweak: jsfxr settings to change (see sfxr.me).
const SOUNDS = {
  jump: { preset: 'jump', seed: 3, minLength: 0.12, maxLength: 0.25, loudness: 0.8 },
  vault: { preset: 'jump', seed: 9, minLength: 0.1, maxLength: 0.22, loudness: 0.8, tweak: { p_base_freq: 0.45 } },
  slide: { preset: 'explosion', seed: 2, minLength: 0.15, maxLength: 0.3, loudness: 0.5, tweak: { p_base_freq: 0.35, p_env_attack: 0.05 } },
  land: { preset: 'hitHurt', seed: 4, maxLength: 0.08, loudness: 0.45, tweak: { wave_type: 3, p_base_freq: 0.15 } },
  hit: { preset: 'hitHurt', seed: 7, minLength: 0.15, maxLength: 0.35, loudness: 0.9 },
  shieldOn: { preset: 'powerUp', seed: 2, minLength: 0.25, maxLength: 0.45, loudness: 0.8 },
  shieldPop: { preset: 'explosion', seed: 5, minLength: 0.15, maxLength: 0.3, loudness: 0.8 },
  reward: { preset: 'powerUp', seed: 7, minLength: 0.25, maxLength: 0.5, loudness: 0.8 },
  robot: { preset: 'synth', seed: 4, maxLength: 0.45, loudness: 0.45, tweak: { p_base_freq: 0.15, p_vib_strength: 0.4, p_vib_speed: 0.5 } },
  drone: { preset: 'tone', seed: 1, maxLength: 0.45, loudness: 0.35, tweak: { wave_type: 0, p_base_freq: 0.25, p_vib_strength: 0.2, p_vib_speed: 0.7 } },
  right: { preset: 'pickupCoin', seed: 1, minLength: 0.2, maxLength: 0.4, loudness: 0.8 },
  wrong: { preset: 'hitHurt', seed: 10, minLength: 0.15, maxLength: 0.35, loudness: 0.7, tweak: { wave_type: 1, p_base_freq: 0.2 } },
  flip: { preset: 'click', seed: 3, maxLength: 0.08, loudness: 0.6 },
  match: { preset: 'pickupCoin', seed: 7, minLength: 0.15, maxLength: 0.35, loudness: 0.75 },
  beep: { preset: 'blipSelect', seed: 3, minLength: 0.05, maxLength: 0.1, loudness: 0.6 },
  buzz: { preset: 'blipSelect', seed: 16, minLength: 0.12, maxLength: 0.3, loudness: 0.7, tweak: { wave_type: 1, p_base_freq: 0.1 } },
  tick: { preset: 'click', seed: 8, maxLength: 0.03, loudness: 0.5 },
  unlock: { preset: 'powerUp', seed: 11, minLength: 0.25, maxLength: 0.55, loudness: 0.85 },
  complete: { preset: 'powerUp', seed: 4, minLength: 0.5, maxLength: 1.0, loudness: 0.9, tweak: { p_env_sustain: 0.5, p_env_decay: 0.4, p_repeat_speed: 0 } },
  chip: { preset: 'pickupCoin', seed: 21, minLength: 0.15, maxLength: 0.35, loudness: 0.8, tweak: { p_base_freq: 0.55 } },
  kick: { preset: 'jump', seed: 12, minLength: 0.12, maxLength: 0.22, loudness: 0.85, tweak: { p_base_freq: 0.5, p_freq_ramp: 0.3 } },
  click: { preset: 'blipSelect', seed: 1, maxLength: 0.06, loudness: 0.55 },
  // A low, rolling rumble for the storm in level 5.
  thunder: { preset: 'explosion', seed: 3, minLength: 0.8, maxLength: 1.6, loudness: 0.55, tweak: { p_base_freq: 0.07, p_env_attack: 0.12, p_env_sustain: 0.45, p_env_decay: 0.6, p_freq_ramp: -0.05 } },
};

// Fixed random numbers, so each seed always gives the same sound.
function seededRandom(seed) {
  let a = seed * 7919 + 13;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Ask jsfxr for a sound, and return its samples as numbers from -1 to 1.
function makeSamples(recipe) {
  // jsfxr uses Math.random, both to pick a preset's settings and to make "noise"
  // sounds, so swap in fixed random numbers while it works.
  const realRandom = Math.random;
  Math.random = seededRandom(recipe.seed);
  const params = sfxr.generate(recipe.preset);
  Object.assign(params, recipe.tweak || {}, { sample_rate: RATE, sample_size: 16, sound_vol: 0.5 });
  const bytes = sfxr.toBuffer(params); // 16-bit sound, 2 bytes per sample
  Math.random = realRandom;
  const samples = new Float32Array(bytes.length / 2);
  for (let i = 0; i < samples.length; i++) {
    let v = bytes[i * 2] | (bytes[i * 2 + 1] << 8);
    if (v >= 32768) v -= 65536;
    samples[i] = v / 32768;
  }
  return samples;
}

// Cut to the maximum length (fading out quickly), and even out the loudness:
// every sound is scaled to the same "average loudness" times its `loudness`.
function finish(samples, recipe) {
  const length = Math.min(samples.length, Math.round(recipe.maxLength * RATE));
  const out = samples.slice(0, length);
  const fade = Math.min(length, Math.round(0.02 * RATE));
  for (let i = 0; i < fade; i++) out[length - 1 - i] *= i / fade;
  let sumSquares = 0;
  let peak = 0;
  for (const v of out) {
    sumSquares += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  const rms = Math.sqrt(sumSquares / out.length) || 1;
  const gain = Math.min((0.18 * recipe.loudness) / rms, 0.9 / (peak || 1)); // never clip
  return out.map((v) => v * gain);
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
for (const [name, recipe] of Object.entries(SOUNDS)) {
  const file = path.join(OUT, name + '.wav');
  // Try this seed, then the next ones, until the sound is long enough.
  let raw = makeSamples(recipe);
  const firstSeed = recipe.seed;
  while (raw.length < (recipe.minLength || 0) * RATE && recipe.seed < firstSeed + 50) {
    recipe.seed++;
    raw = makeSamples(recipe);
  }
  const samples = finish(raw, recipe);
  writeWav(file, samples);
  totalBytes += fs.statSync(file).size;
  console.log(`${name.padEnd(10)} ${recipe.preset.padEnd(11)} seed ${String(recipe.seed).padEnd(3)} ${(samples.length / RATE).toFixed(2)} s`);
}
console.log(`Made ${Object.keys(SOUNDS).length} sounds with jsfxr in assets/sounds/ (${Math.round(totalBytes / 1024)} KB).`);
