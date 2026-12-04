// Neon Rooftops: the levels.
// Each level is just a seed (the starting number for its randomness), a few rule
// changes that make it harder, and its own sky. The level generator (levelgen.js)
// builds the rest. To add a level, copy one and change its seed and numbers.

const LEVELS = [
  {
    name: 'Level 1',
    subtitle: 'Learn the moves',
    seed: 2, // gap, pipe, wall, robot, drone come in order, well before the checkpoint; 3 chips of 3 kinds
    // The tutorial: shorter (one checkpoint, one break-in, then the safehouse), 3 chips,
    // no secret room, and the obstacles come one kind at a time.
    sectionTime: 25,
    rules: {
      runSpeed: 300,
      stops: ['checkpoint', 'breakin', 'safehouse'],
      chipsOnRoute: 3,
      secretRoom: false,
      firstThingAt: 2000, // nothing on the first roof: the first thing to learn is jumping the gap
      leaps: 1, // one big cinematic leap, after the checkpoint
      thingOrder: ['pipe', 'lowWall', 'robot', 'drone'],
    },
    sky: { top: 0x140a2e, bottom: 0x6b2a7a, moon: 0xff9be9, moonY: 110, stars: 70 },
  },
  {
    name: 'Level 2',
    subtitle: 'Midnight',
    seed: 314, // every obstacle type, 11 robots and drones, 4 wall-jumps
    // A bit faster, wider gaps, bigger steps up, more obstacles closer together.
    rules: {
      runSpeed: 330,
      gapMax: 190,
      stepUpMax: 80,
      thingChance: 0.8,
      thingSpacingTime: 1.05,
      landingClearTime: 0.8,
      edgeClearTime: 0.8,
      minJumpWindow: 0.28,
      thingWeights: { lowWall: 3, acUnit: 2, pipe: 3, sign: 2, robot: 3, drone: 3, tallWall: 2 },
      wallJumps: true,
      chaser: true, // the drone swarm chases you (see swarm.js)
      lasers: true, // some pipes are laser fences (just a different look)
      puddles: 6, // electric puddles to jump (up to: as many as fit in the empty stretches)
      landingCracks: 1, // cracked roofs that give way after a gap (just a few here: lots is new in level 2)
      edgeCracks: 2, // roof edges that crumble away ahead of you
      crumbleBehind: true, // some roof edges crumble behind you (just for show)
      tallBuildingChance: 0.15, // sometimes the next roof is a tall building to wall-jump up
    },
    sky: { top: 0x03041a, bottom: 0x23215e, moon: 0xd9e2ff, moonY: 140, stars: 110 },
  },
  {
    name: 'Level 3',
    subtitle: 'Almost dawn',
    seed: 914, // every obstacle type, 14 robots and drones, 8 wall-jumps (two need two kicks)
    // Faster again, and busier still.
    rules: {
      runSpeed: 360,
      gapMax: 215,
      stepUpMax: 90,
      thingChance: 0.9,
      thingSpacingTime: 0.95,
      landingClearTime: 0.75,
      edgeClearTime: 0.75,
      minJumpWindow: 0.26,
      thingWeights: { lowWall: 3, acUnit: 2, pipe: 3, sign: 2, robot: 4, drone: 4, tallWall: 6 },
      wallJumps: true,
      chaser: true, // the drone swarm chases you (see swarm.js)
      lasers: true, // some pipes are laser fences (just a different look)
      puddles: 9,
      landingCracks: 5,
      edgeCracks: 4,
      crumbleBehind: true,
      twoKickChance: 0.5, // about half the tall walls need two kicks
      tallBuildingChance: 0.25, // sometimes the next roof is a tall building to wall-jump up
      buildingMax: 1300, // some longer roofs, so two-kick walls fit
    },
    sky: { top: 0x24124a, bottom: 0xff8a5c, moon: 0xffd1e8, moonY: 190, stars: 30 },
  },
  {
    name: 'Level 4',
    subtitle: 'Sunrise',
    seed: 1293, // every obstacle type, 18 robots and drones, 4 tall walls (one two-kick), 9 crumbling roofs, 6 puddles
    // Faster and busier again.
    rules: {
      runSpeed: 385,
      gapMax: 225,
      stepUpMax: 95,
      thingChance: 0.9,
      thingSpacingTime: 0.92,
      landingClearTime: 0.72,
      edgeClearTime: 0.72,
      minJumpWindow: 0.25,
      thingWeights: { lowWall: 3, acUnit: 2, pipe: 3, sign: 2, robot: 4, drone: 4, tallWall: 6 },
      wallJumps: true,
      chaser: true, // the drone swarm chases you (see swarm.js)
      lasers: true,
      puddles: 10,
      landingCracks: 5,
      edgeCracks: 5,
      crumbleBehind: true,
      twoKickChance: 0.55,
      tallBuildingChance: 0.28,
      buildingMax: 1350,
    },
    sky: { top: 0x3a1e5c, bottom: 0xffa24f, sun: 0xffc04f, moonY: 300, stars: 8 },
  },
  {
    name: 'Level 5',
    subtitle: 'Neon Storm',
    seed: 430, // every obstacle type, 17 robots and drones, 5 tall walls (one two-kick), 6 tall buildings, 9 crumbling roofs
    // The hardest: the fastest, with the most hazards and robots, and more two-kick walls.
    rules: {
      runSpeed: 410,
      gapMax: 235,
      stepUpMax: 95,
      thingChance: 0.95,
      thingSpacingTime: 0.9,
      landingClearTime: 0.7,
      edgeClearTime: 0.7,
      minJumpWindow: 0.24,
      thingWeights: { lowWall: 3, acUnit: 2, pipe: 3, sign: 2, robot: 5, drone: 5, tallWall: 7 },
      wallJumps: true,
      chaser: true, // the drone swarm chases you (see swarm.js)
      lasers: true,
      puddles: 12,
      landingCracks: 6,
      edgeCracks: 6,
      crumbleBehind: true,
      twoKickChance: 0.6,
      tallBuildingChance: 0.3,
      buildingMax: 1400,
    },
    sky: { top: 0x05060f, bottom: 0x1d2a3a, moon: null, moonY: 0, stars: 0, storm: true },
  },
];

// How many seconds of running each section has (there are 4 sections in a level).
// 33 seconds each, plus the stops, makes a level take about 3 minutes.
// (A level can choose its own: the tutorial has 3 shorter sections.)
const SECTION_TIME = 33;

// Work out the rules for a level. Each section is the same running time,
// whatever the speed. For testing, you can try any seed by adding ?seed=123 to
// the end of the web address.
function levelRules(levelIndex) {
  const level = LEVELS[levelIndex];
  const rules = Object.assign({ seed: level.seed }, level.rules);
  rules.sectionLength = rules.runSpeed * (level.sectionTime || SECTION_TIME);
  if (typeof window !== 'undefined') {
    const fromAddress = new URLSearchParams(window.location.search).get('seed');
    if (fromAddress && /^\d+$/.test(fromAddress)) rules.seed = Number(fromAddress);
  }
  return rules;
}

// The runner's physics, for the generator's "is every jump possible?" checks.
function runnerPhysics() {
  return {
    gravity: TUNING.gravity,
    jumpSpeed: TUNING.jumpSpeed,
    playerWidth: TUNING.playerWidth,
    wallKickSpeed: TUNING.wallKickSpeed,
  };
}

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') {
  module.exports = { LEVELS, levelRules };
}
