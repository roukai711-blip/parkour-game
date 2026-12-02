// Neon Rooftops: music and sound effects.
//
// Music has two moods, each with two tracks that take turns:
//   'run'  (while running):                   Electric City part 2, Cyber Runner
//   'calm' (menus, checkpoints, break-ins):   Electric City part 1, Calm Ambient (Synthwave 4k)
// Switching mood fades smoothly from one track to the next track in the other mood.
// When a track ends, the next one in the same mood starts.
//
// Phones only allow sound after the first tap, so the music waits until then.

const MUSIC = {
  run: ['run-electric-city', 'run-cyber-runner'],
  calm: ['calm-electric-city', 'calm-synthwave-4k'],
};
const MUSIC_VOLUME = 0.55; // music a little quieter than the sound effects
const FADE_TIME = 1200; // milliseconds

// The sound effects (made by tools/make-sounds.js).
const SOUND_EFFECTS = [
  'jump', 'vault', 'slide', 'land', 'hit', 'shieldOn', 'shieldPop', 'reward', 'robot', 'drone',
  'right', 'wrong', 'flip', 'match', 'beep', 'buzz', 'tick', 'unlock', 'complete', 'click', 'kick', 'chip', 'thunder',
];

// Play a sound effect, if it has loaded.
function playSound(scene, key, volume = 1) {
  if (!scene.cache.audio.exists(key)) return;
  scene.sound.play(key, { volume });
}

// Ask for a music mood from any screen: setMusicMood(this, 'run').
function setMusicMood(scene, mood) {
  const music = scene.scene.get('MusicScene');
  if (music) music.setMood(mood);
}

// A screen you never see, which runs the whole time and looks after the music.
class MusicScene extends Phaser.Scene {
  constructor() {
    super('MusicScene');
  }

  create() {
    this.mood = 'calm';
    this.turn = { run: 0, calm: 0 }; // which track in each mood plays next
    this.current = null;
    this.ready = false;

    // Load the music in the background, after the game has started (so nobody waits for it).
    Object.values(MUSIC).flat().forEach((key) => this.load.audio(key, `assets/music/${key}.mp3`));
    this.load.once('complete', () => {
      this.ready = true;
      this.start();
    });
    this.load.start();

    // Phones: start once the first tap unlocks sound.
    this.sound.once('unlocked', () => this.start());
  }

  setMood(mood) {
    if (mood === this.mood && this.current) return;
    this.mood = mood;
    this.start();
  }

  // Fade out whatever is playing, and fade in the next track for the current mood.
  start() {
    if (!this.ready || this.sound.locked) return;
    const list = MUSIC[this.mood];
    const key = list[this.turn[this.mood] % list.length];
    this.turn[this.mood]++;

    const old = this.current;
    if (old) {
      this.tweens.add({ targets: old, volume: 0, duration: FADE_TIME, onComplete: () => old.destroy() });
    }
    const track = this.sound.add(key, { volume: 0 });
    track.once('complete', () => {
      if (this.current === track) this.start(); // the track ended: on to the next one
    });
    track.play({ volume: 0 }); // start silent... (playing on its own would reset it to full volume)
    this.tweens.add({ targets: track, volume: { from: 0, to: MUSIC_VOLUME }, duration: FADE_TIME }); // ...and fade in
    this.current = track;
  }
}
