// Neon Rooftops: the player's settings, saved in the browser.
//   controls: 'swipe' (the default) or 'buttons' (two on-screen buttons on the right)
//   muted: sound on or off
//   volume: from 0 to 1
//   runnerStyle: the runner's colours (see src/styles.js), unlocked by data chips
//   difficulty: 'easy', 'normal' or 'hard' (see DIFFICULTY in config.js)
//   playerName: the name last entered for the Endless leaderboard
//   unlockAllLevels: while testing, every level can be played (see TESTING in config.js)

const SETTINGS_KEY = 'neonRooftops.settings';
const DEFAULT_SETTINGS = { controls: 'swipe', muted: false, volume: 0.8, runnerStyle: 'classic', unlockAllLevels: true, difficulty: 'normal', playerName: '' };

function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY));
    if (saved && typeof saved === 'object') return Object.assign({}, DEFAULT_SETTINGS, saved);
  } catch (e) {
    // Nothing saved yet, or saving isn't allowed.
  }
  return Object.assign({}, DEFAULT_SETTINGS);
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (e) {
    // Not saved: the game still works.
  }
}

// Change one setting, save it, and apply it straight away.
function changeSetting(game, name, value) {
  const settings = loadSettings();
  settings[name] = value;
  saveSettings(settings);
  applySoundSettings(game, settings);
  return settings;
}

// Phaser has one sound system for the whole game: set its volume and mute.
function applySoundSettings(game, settings = loadSettings()) {
  game.sound.mute = settings.muted;
  game.sound.volume = settings.volume;
  // Browsers keep sound "locked" until the first tap or click. When it unlocks,
  // set the volume again (unlocking can reset it).
  if (game.sound.locked && !game.sound.__settingsWatch) {
    game.sound.__settingsWatch = true;
    game.sound.once('unlocked', () => applySoundSettings(game));
  }
}
