// Neon Rooftops: settings.
// All the numbers that control how the game looks and feels live here,
// so they're easy to find and tweak.

// The game is always drawn at this size, then stretched to fit the screen.
// 960 x 540 is a wide "landscape" shape, like a phone held sideways.
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

// Our neon colours. Numbers like 0x140a2e are colours written as hex (0xRRGGBB).
// The ones in quotes ('#ff4fd8') are the same idea, in the format text needs.
const COLORS = {
  skyTop: 0x140a2e, // deep purple at the top of the sky
  skyBottom: 0x6b2a7a, // pinkish purple near the horizon
  star: 0xffffff,
  roof: 0x0f3b44, // dark teal rooftops
  roofDetail: 0x0b2e35, // slightly darker teal for vents and lines
  roofEdge: 0xffe14f, // glowing yellow edge you can run on
  roofSide: 0x1d6470, // the lit-up sides of buildings
  runner: 0x4ff3ff, // the cyan runner box
  wall: 0x2b5560, // low walls
  wallTop: 0x7fd6e0,
  acUnit: 0x8a96b8, // air-conditioning units
  pipe: 0x6f7f99, // overhead pipes
  pipeStripe: 0xffb14f,
  robot: 0x55607a, // security robot
  enemyEye: 0xff3b5c, // the glowing red eyes of robots and drones
  heart: 0xff4f8b,
  neonPink: '#ff4fd8',
  neonCyan: '#4ff3ff',
  neonYellow: '#ffe14f',
  white: '#ffffff',
};

// While we're still testing: Settings has a "Testing: Unlock all levels" switch (on at first),
// so every level can be played without finishing the one before. Your real progress is still
// saved underneath. When testing is over, set showOption to false: the switch disappears
// from Settings and levels unlock the normal way again.
const TESTING = { showOption: true };

// Are all levels unlocked for testing right now?
function testingUnlockAll() {
  return TESTING.showOption && loadSettings().unlockAllLevels;
}

// Difficulty (chosen on the level select). The whole game world runs slower or faster
// (so every jump arc keeps exactly the same shape, and stays fair), and you get more or
// fewer hearts. Normal is the game as designed.
const DIFFICULTY = {
  easy: { name: 'Easy', speed: 0.85, hearts: 4 },
  normal: { name: 'Normal', speed: 1, hearts: 3 },
  hard: { name: 'Hard', speed: 1.1, hearts: 2 },
};
const DIFFICULTY_ORDER = ['easy', 'normal', 'hard'];

// The difficulty chosen right now: { key, name, speed, hearts }.
function currentDifficulty() {
  const key = DIFFICULTY[loadSettings().difficulty] ? loadSettings().difficulty : 'normal';
  return Object.assign({ key }, DIFFICULTY[key]);
}

// How the runner moves. Speeds are in pixels per second.
const TUNING = {
  runSpeed: 300, // how fast the runner moves forward on their own
  gravity: 2000, // how strongly the runner is pulled down
  jumpSpeed: 760, // how hard a jump pushes up (this gives a jump about 145 px high)

  // Two tricks that make jumping feel fair and "snappy":
  // "Coyote time": you can still jump for a tiny moment after running off an edge.
  coyoteTime: 0.1, // seconds
  // "Jump buffer": pressing jump just before you land still counts.
  jumpBuffer: 0.15, // seconds

  // The runner's size (standing).
  playerWidth: 32,
  playerHeight: 56,

  // Sliding: the runner drops low (half height) for a short time.
  slideHeight: 28,
  slideTime: 0.6, // seconds
  // Sliding while in the air makes the runner drop fast, then slide on landing.
  fastFallSpeed: 900,

  // Vaulting: press jump when a low wall is this close ahead (pixels), and the
  // runner vaults over it automatically, with a quick, low hop.
  vaultReach: 170,
  vaultSpeed: 560,

  // Hearts: how many you start with, and how long you flash (and can't be hit
  // again) after losing one.
  hearts: 3,
  safeTimeAfterHit: 1.5, // seconds

  // Wall-jumps (levels 2 and 3): press jump while touching a tall wall to kick up it.
  wallKickSpeed: 900, // how hard each kick pushes up (about 200 pixels high: higher than a normal jump)
  wallKicks: 2, // kicks allowed on one wall (landing on the ground gives them back)
  wallSlideSpeed: 110, // touching a wall, you slide down no faster than this
  wallMissTime: 0.6, // seconds at a wall without kicking before it counts as a miss

  // How far from the left of the screen the runner stays while the world scrolls.
  playerScreenX: 220,
};

// Which things are drawn in front of which. Bigger numbers are drawn on top.
const DEPTH = {
  sky: 0,
  abyss: 5,
  buildings: 10,
  props: 20,
  overhead: 22,
  enemies: 25,
  runner: 30,
  effects: 35,
  hud: 100,
  overlay: 200,
};
