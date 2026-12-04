// Neon Rooftops: the level generator.
// Nobody designs levels by hand. This file builds a level from simple rules and a
// "seed" (a starting number for the randomness). The same seed always gives the
// same level, so players can learn it and get better.
//
// This file only works out WHERE things go (plain numbers). The running screen
// then draws them. Keeping it separate means we can test it without a browser:
//     node tests/levelgen.test.js

// ---------------------------------------------------------------------------
// Seeded random numbers.
// Math.random() gives different numbers every time. This gives the SAME list of
// "random" numbers for the same seed. (It's a well-known recipe called Mulberry32.)
function makeRandom(seed) {
  let a = seed >>> 0;
  const next = function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // a number from 0 up to (not including) 1
  };
  next.between = (min, max) => min + Math.floor(next() * (max - min + 1)); // whole number, min..max
  next.chance = (probability) => next() < probability; // true some of the time
  return next;
}

// ---------------------------------------------------------------------------
// The rules. Each level can change these to be easier or harder.
const DEFAULT_RULES = {
  seed: 1,
  runSpeed: 300, // pixels per second
  startWidth: 1300, // the first rooftop is long and flat, to get going

  // A level is made of sections of running, each ending at a "stop":
  //   'checkpoint': a calm rooftop with a question (and a place to restart from)
  //   'breakin': a locked security gate with a puzzle to open it (also a place to restart from)
  //   'safehouse': the end of the level (run inside to finish)
  sectionLength: 9900, // pixels of running per section (300 px/s for 33 seconds)
  stops: ['checkpoint', 'breakin', 'checkpoint', 'safehouse'],
  stopWidth: 1100, // stop rooftops are wide and flat, with no obstacles
  stopMarkerAt: 420, // where on the stop rooftop the runner stops

  buildingMin: 520, // shortest rooftop
  buildingMax: 1100, // longest rooftop
  gapMin: 70, // narrowest gap
  gapMax: 170, // widest gap (it's made narrower if a jump would be too hard)

  roofHighest: 300, // the highest a roof can be (smaller number = higher up the screen)
  roofLowest: 460, // the lowest a roof can be
  stepUpMax: 70, // the most the next roof can be higher (you must jump up to it)
  dropMax: 100, // the most the next roof can be lower (you drop down to it)
  dropNoGapChance: 0.3, // how often a lower roof joins straight on, with no gap

  // Fairness: the moment you can press jump and still make it must last at least
  // this long. Longer = more forgiving.
  minJumpWindow: 0.3, // seconds

  // Obstacles on the rooftops ("things"). Times are in seconds of running.
  thingChance: 0.65, // how likely each free spot is to get an obstacle
  landingClearTime: 0.9, // keep this much running space after the start of a roof...
  landingReactTime: 0.5, // ...and at least this much after the furthest place you could land
  edgeClearTime: 0.9, // ... and before the roof ends (to get ready for the next jump)
  thingSpacingTime: 1.3, // the least running time between two obstacles
  firstThingAt: 1000, // keep the start of the level clear, to get going
  // How often each kind of obstacle or enemy is picked (bigger = more often).
  thingWeights: { lowWall: 3, acUnit: 2, pipe: 3, sign: 2, robot: 2, drone: 2 },

  // Wall-jumps (version 2). Off unless a level turns them on.
  wallJumps: false,
  // Heights are kept clearly apart, so it's obvious whether a wall needs one kick or two:
  // a normal jump reaches about 144, one kick about 200.
  tallWallHeights: [160, 185], // one-kick walls: too high to jump over, easy with one kick
  twoKickHeights: [215, 250], // two-kick walls: clearly need a second kick
  twoKickChance: 0, // how often a tall wall is a two-kick wall
  // Tall buildings: sometimes the next roof is much higher, and you wall-jump up its side.
  tallBuildingChance: 0, // how often (levels 2 and 3 turn this on)
  tallBuildingRise: [160, 240], // how much higher (a normal jump reaches 144; two kicks are plenty)
  tallBuildingGap: [60, 100], // a short gap in front, so you hit the wall high up
  tallBuildingHighest: 200, // never higher than this on the screen (the next roofs come back down)
  tallBuildingFrom: 3000, // no wall-jumps (tall buildings or walls) in the first stretch of a level

  // Data chips (version 2): a few collectibles in tricky spots.
  chipsOnRoute: 7,
  chipSpacing: 1500, // at least this far apart
  chipsInSecretRoom: 3,
  secretRoom: true, // a secret hatch in this level? (not in the tutorial)

  // Tutorial (version 2): the first obstacles come one kind at a time, in this order,
  // each with extra room after it (introSpacingTime seconds). null = no tutorial.
  thingOrder: null,
  introSpacingTime: 2.5,

  // Rooftop hazards (version 2): electric puddles. They only go into empty stretches of roof.
  puddles: 0, // how many (levels 2 and 3 turn this on)
  puddleWidth: [50, 100],
  puddleSpacing: 1200, // at least this far apart
  hazardsFrom: 2500, // none in the first stretch of a level
  // Crumbling roofs (version 2):
  landingCracks: 0, // cracks just past a gap, where you land: they give way a moment after you touch them
  edgeCracks: 0, // roof edges that crumble away as you get close, making the gap wider
  crackSpacing: 1500, // at least this far apart
  crackBreakTime: 0.25, // seconds after you touch a landing crack before it breaks
  edgeShake: 1.8, // a crumbling edge starts shaking this many seconds before you'd reach it...
  edgeCollapse: 1.2, // ...and falls away this many seconds before
  crumbleBehind: false, // some roof edges crumble behind you as you leap off (just for show)
  // Big cinematic leaps (version 2): at the most dramatic gaps (a big drop to the next roof).
  leaps: 2, // how many per level (at most)
  // Slopes and stairs (version 2): down at step-down joins, and ramps up to a raised take-off.
  shapes: false, // levels 2 to 5 turn this on
  rampsUp: 3, // how many ramps up per level (at most)
  rampRise: [24, 44], // how much higher the raised take-off ledge is
  leapSpacing: 8000, // at least this far apart
  hopReactTime: 0.35, // after the quick hop off a landing crack, this long before anything else

  // The secret hatch (version 2): slide into it to find the secret room.
  hatchFrom: 2500, // not in the very first stretch
  hatchClearBefore: 0.7, // seconds of clear roof before it, after landing (to see it and slide)
  hatchClearAfter: 1.0, // seconds of clear roof after it (to pop back out safely)
};

// The kinds of obstacle and enemy, and how to get past each one.
//   move 'vault': jump when you're near it, and the runner vaults over automatically.
//   move 'slide': slide under it (it hangs or flies overhead).
//   move 'jump':  jump over it.
//   move 'walljump': a tall wall; press jump while touching it to kick up it (up to twice).
// Enemies move towards you at `speed`. For enemies, x is the place where you MEET
// them, not where they start, so the spacing rules still work even though they move.
const THING_TYPES = {
  lowWall: { move: 'vault', minWidth: 30, maxWidth: 46, height: 40 },
  acUnit: { move: 'vault', minWidth: 60, maxWidth: 78, height: 46 },
  pipe: { move: 'slide', minWidth: 90, maxWidth: 200 },
  sign: { move: 'slide', minWidth: 110, maxWidth: 170 },
  robot: { move: 'jump', minWidth: 30, maxWidth: 30, height: 42, enemy: true, speed: 60 },
  drone: { move: 'slide', minWidth: 44, maxWidth: 44, height: 22, enemy: true, speed: 80 },
  tallWall: { move: 'walljump', minWidth: 32, maxWidth: 32, solid: true }, // height from the level's rules
};

// How high above the roof the bottom of an overhead obstacle hangs.
// Standing (56) hits it; sliding (28) fits underneath with room to spare.
const OVERHEAD_CLEARANCE = 38;

// The runner's physics, needed to check that every jump is possible.
// These match TUNING in config.js (they're passed in from there by the game).
const DEFAULT_PHYSICS = {
  gravity: 2000,
  jumpSpeed: 760,
  playerWidth: 32,
  safety: 8, // extra pixels of clearance, so "just made it" jumps aren't counted
  wallKickSpeed: 900, // matches TUNING.wallKickSpeed
};

// How long a wall-jump over a tall rooftop wall keeps the runner in the air, in seconds:
// going up once per kick, then falling back down from the top.
function kickAirTime(thing, rules, physics) {
  const kicks = thing.height > rules.tallWallHeights[1] ? 2 : 1;
  const upTime = physics.wallKickSpeed / physics.gravity; // one kick, from push to the top
  return (kicks + Math.sqrt(kicks)) * upTime; // up (each kick), then down from the highest point
}

// ---------------------------------------------------------------------------
// Can the runner get from rooftop `from` to rooftop `to`, and when must they jump?
//
// We work out the range of places where pressing jump works. We measure the
// position of the FRONT of the runner at the moment they press jump.
// Returns { needsJump, start, end } (start/end are x positions in the world),
// or null if the jump is impossible.
function jumpWindow(from, to, speed, physics) {
  const p = physics;
  const edge = from.x + from.width; // where the first roof ends
  const rise = from.top - to.top; // how much higher the next roof is (negative = lower)
  const lastTakeoff = edge + p.playerWidth; // the runner's front, when its back foot leaves the roof

  // Without jumping: the runner runs off the edge and falls.
  // That's fine only if the next roof is lower and close enough to land on.
  if (rise <= 0) {
    const timeToReach = Math.max(0, (to.x - lastTakeoff) / speed);
    const fallen = (p.gravity * timeToReach * timeToReach) / 2;
    if (fallen + p.safety <= -rise) return { needsJump: false, start: null, end: null };
  }

  // With a jump: height gained after t seconds is  jumpSpeed*t - gravity*t*t/2.
  // We need that to be at least `rise` (+ safety) when the runner reaches the next roof.
  // Solving that gives the earliest (t1) and latest (t2) arrival times that work.
  const need = rise + p.safety;
  const J = p.jumpSpeed;
  const g = p.gravity;
  const inside = J * J - 2 * g * need;
  if (inside < 0) return null; // too high to ever reach
  const t1 = (J - Math.sqrt(inside)) / g;
  const t2 = (J + Math.sqrt(inside)) / g;

  // Pressing jump with the front at position f means reaching the next roof
  // after (to.x - f) / speed seconds. That must be between t1 and t2.
  const start = to.x - speed * t2;
  const end = Math.min(to.x - speed * t1, lastTakeoff);
  if (end <= start) return null;
  return { needsJump: true, start, end };
}

// ---------------------------------------------------------------------------
// Build a level. Returns plain data:
//   { rules, buildings: [ { x, width, top, jump } ... ], end }
// Each building's `jump` describes how to get onto it from the one before.
function generateLevel(rulesIn, physicsIn) {
  const rules = Object.assign({}, DEFAULT_RULES, rulesIn);
  const physics = Object.assign({}, DEFAULT_PHYSICS, physicsIn);
  const random = makeRandom(rules.seed);
  const speed = rules.runSpeed;
  const minWindow = rules.minJumpWindow * speed; // in pixels

  // The first roof: a flat runway (Endless sections start level with the roof before them).
  const buildings = [{ x: 0, width: rules.startWidth, top: rules.startTop || 420, jump: null }];
  const stops = [];

  while (stops.length < rules.stops.length) {
    const from = buildings[buildings.length - 1];
    const edge = from.x + from.width;
    // Time for the next stop?
    const nextStopAt = (stops.length + 1) * rules.sectionLength;
    const isStop = edge >= nextStopAt;

    // Pick how much higher or lower the next roof is, staying on screen.
    // A gentle pull towards the middle stops roofs getting stuck at the top or bottom.
    const middle = (rules.roofHighest + rules.roofLowest) / 2;
    const pull = Math.round((middle - from.top) * 0.3);
    let top = from.top + random.between(-rules.stepUpMax, rules.dropMax) + pull;
    top = Math.max(from.top - rules.stepUpMax, Math.min(from.top + rules.dropMax, top));
    top = Math.max(rules.roofHighest, Math.min(rules.roofLowest, top));
    const width = isStop ? rules.stopWidth : random.between(rules.buildingMin, rules.buildingMax);

    // Sometimes (in levels with wall-jumps) make a tall building instead: much higher,
    // with a short gap in front. You jump across, hit its wall, and kick up it.
    // Rules: there must be room for it on the screen, and it's never a stop.
    const maxRise = Math.min(rules.tallBuildingRise[1], from.top - rules.tallBuildingHighest);
    const tallAllowed = rules.wallJumps && !isStop && !from.tall && edge >= rules.tallBuildingFrom;
    if (tallAllowed && maxRise >= rules.tallBuildingRise[0] && random.chance(rules.tallBuildingChance)) {
      const rise = random.between(rules.tallBuildingRise[0], maxRise);
      const tallGap = random.between(rules.tallBuildingGap[0], rules.tallBuildingGap[1]);
      // "When to jump" for a tall building: any time near the edge works, because
      // you'll hit the wall and kick up it (or, if you miss, be helped up).
      const tallWindow = { needsJump: true, wall: true, start: edge - 120, end: edge + physics.playerWidth };
      buildings.push({ x: edge + tallGap, width, top: from.top - rise, jump: tallWindow, tall: true });
      continue;
    }

    // Pick the gap. A lower roof sometimes joins straight on (a step down).
    let gap = random.between(rules.gapMin, rules.gapMax);
    if (top - from.top >= 40 && random.chance(rules.dropNoGapChance)) gap = 0;

    // Rule: every jump must be possible, with time to react.
    // If it isn't, make the gap narrower; if that's not enough, make the roof lower.
    let window = jumpWindow(from, { x: edge + gap, top }, speed, physics);
    let tries = 0;
    while (!isFair(window, minWindow)) {
      tries++;
      if (gap > rules.gapMin) gap = Math.max(rules.gapMin, gap - 10);
      else top = Math.min(rules.roofLowest, top + 10);
      window = jumpWindow(from, { x: edge + gap, top }, speed, physics);
      if (tries > 100) throw new Error('Could not make a fair jump (seed ' + rules.seed + ')');
    }

    const building = { x: edge + gap, width, top, jump: window };
    if (isStop) {
      const stop = { type: rules.stops[stops.length], index: stops.length, x: building.x + rules.stopMarkerAt, top };
      building.stop = stop;
      stops.push(stop);
    }
    buildings.push(building);
  }

  const last = buildings[buildings.length - 1];
  const level = { rules, physics, buildings, stops, end: last.x + last.width };
  // Obstacles use their own random numbers, so adding new kinds of obstacle
  // later doesn't change the shape of the rooftops.
  level.things = placeThings(level, makeRandom(rules.seed * 7919 + 17));
  // The secret hatch has its own random numbers too (it can clear a few obstacles out of its way).
  level.hatch = rules.secretRoom ? placeHatch(level, makeRandom(rules.seed * 31337 + 5)) : null;
  // Electric puddles: their own random numbers, and their own list, so nothing else changes.
  level.puddles = placePuddles(level, makeRandom(rules.seed * 92821 + 7));
  // Chips have their own random numbers too, so they don't change anything else.
  level.chips = placeChips(level, makeRandom(rules.seed * 104729 + 3));
  // Crumbling roofs come last, with their own random numbers, so nothing else changes.
  level.cracks = placeCracks(level, makeRandom(rules.seed * 15485863 + 11));
  // Big leaps go last of all: they only change how a jump looks, so nothing else is affected.
  level.leaps = placeLeaps(level);
  // Slopes and stairs, very last: they only reshape joins and edges where nothing else is.
  if (rules.shapes) placeShapes(level, makeRandom(rules.seed * 49157 + 13));
  level.secretChips = [];
  const roomChips = level.hatch ? rules.chipsInSecretRoom : 0;
  for (let i = 0; i < roomChips; i++) level.secretChips.push({ id: level.chips.length + i });
  return level;
}

// Put obstacles on the rooftops, following the rules:
//  - not too near where you land, or where the roof ends
//  - always enough running time between two obstacles to react
// The furthest along the next roof the runner could land: jumping at the very last
// moment (even using the coyote-time trick). Obstacles must be well past this point.
function latestLanding(from, to, speed, physics) {
  const rise = from.top - to.top;
  const J = physics.jumpSpeed;
  const g = physics.gravity;
  const lastTakeoff = from.x + from.width + physics.playerWidth + 0.1 * speed; // 0.1 s of coyote time
  const timeInAir = (J + Math.sqrt(J * J - 2 * g * Math.min(rise, (J * J) / (2 * g)))) / g;
  return lastTakeoff + speed * timeInAir;
}

// ---------------------------------------------------------------------------
// Data chips: a few collectibles, each in a tricky spot that needs the right move.
//   'gap':   high above a gap, at the top of a jump: jump at the right moment
//   'vault': just above a low wall or air-conditioning unit: the vault catches it
//   'slide': under a pipe or sign: slide to grab it
//   'wall':  just above a tall wall (levels with wall-jumps): kick up to get it
// x and y are the middle of the chip.
const CHIP_RADIUS = 14;

function placeChips(level, random) {
  const rules = level.rules;
  const physics = level.physics;
  const speed = rules.runSpeed;
  const candidates = [];

  // High above gaps: where the runner is at the top of a jump made in the middle of
  // the "when to jump" window. (Jumping a bit early or late still catches it.)
  level.buildings.forEach((b, i) => {
    if (i === 0 || b.tall || b.stop || !b.jump || !b.jump.needsJump) return;
    const from = level.buildings[i - 1];
    const takeoff = (b.jump.start + b.jump.end) / 2; // the runner's front, pressing jump
    const timeToTop = physics.jumpSpeed / physics.gravity;
    const topHeight = (physics.jumpSpeed * physics.jumpSpeed) / (2 * physics.gravity);
    candidates.push({ kind: 'gap', x: takeoff + speed * timeToTop - physics.playerWidth / 2, y: from.top - topHeight - 20, building: i });
  });

  level.things.forEach((t, of) => {
    // `of`: which obstacle the chip goes with.
    if (t.move === 'vault') candidates.push({ kind: 'vault', x: t.x + t.width / 2, y: t.top - t.height - 26, building: t.building, of });
    if (!t.enemy && t.move === 'slide') candidates.push({ kind: 'slide', x: t.x + t.width / 2, y: t.top - 14, building: t.building, of });
    if (t.type === 'tallWall') candidates.push({ kind: 'wall', x: t.x + t.width / 2, y: t.top - t.height - 36, building: t.building, of });
  });

  // Pick 7, spread out along the level, with a mix of kinds.
  const shuffled = candidates.map((c) => ({ c, r: random() })).sort((a, b) => a.r - b.r).map((e) => e.c);
  const chosen = [];
  const kindCount = {};
  for (const pass of [1, 2, 99]) {
    for (const c of shuffled) {
      if (chosen.length >= rules.chipsOnRoute) break;
      if (chosen.includes(c) || (kindCount[c.kind] || 0) >= pass) continue;
      if (chosen.some((o) => Math.abs(o.x - c.x) < rules.chipSpacing)) continue;
      chosen.push(c);
      kindCount[c.kind] = (kindCount[c.kind] || 0) + 1;
    }
  }
  chosen.sort((a, b) => a.x - b.x);
  // Each chip gets a number (its id), used to remember which ones you've found.
  return chosen.map((c, id) => Object.assign({ id, width: CHIP_RADIUS * 2 }, c, { x: Math.round(c.x), y: Math.round(c.y) }));
}

// How many chips a level has altogether: on the route, plus in the secret room.
function chipTotal(level) {
  return level.chips.length + level.secretChips.length;
}

// ---------------------------------------------------------------------------
// The secret hatch: a glowing hatch in a rooftop. Slide into it to find the secret room.
// Rules:
//  - on an ordinary roof (not a stop, not a tall building), away from the stops
//  - a clear stretch before it, from the latest landing (time to see it and slide)
//  - a clear stretch after it, so you pop back out safely and have time to react
// x is the hatch's left side; it's `width` wide, set into the roof at height `top`.
const HATCH_WIDTH = 70;

function placeHatch(level, random) {
  const rules = level.rules;
  const speed = rules.runSpeed;
  const before = rules.hatchClearBefore * speed;
  const after = rules.hatchClearAfter * speed;
  // Is obstacle t out of the way of a hatch at x? (After a tall wall you land well past it;
  // robots and drones walk towards you, so give them extra room.)
  function hatchClearOf(t, x) {
    const landing = t.type === 'tallWall' ? kickAirTime(t, rules, level.physics) * speed : 0;
    const extra = t.enemy ? 250 : 0;
    return t.x + t.width + landing < x - before || t.x - extra > x + HATCH_WIDTH + after;
  }
  const spots = [];
  const roomy = []; // roofs long enough, if obstacles weren't in the way
  level.buildings.forEach((b, i) => {
    if (i === 0 || b.stop || b.tall) return;
    const landing = latestLanding(level.buildings[i - 1], b, speed, level.physics);
    const first = landing + before;
    const last = b.x + b.width - after - HATCH_WIDTH;
    for (let x = first; x <= last; x += 40) {
      if (x < rules.hatchFrom || x > level.end - rules.sectionLength) continue;
      if (level.stops.some((s) => Math.abs(s.x - x) < rules.stopWidth)) continue;
      roomy.push({ x: Math.round(x), top: b.top, building: i, width: HATCH_WIDTH });
      // Nothing on the roof from `before` it to `after` it (robots walk, so give them extra room).
      const clear = level.things.every((t) => t.building !== i || hatchClearOf(t, x));
      if (clear) spots.push({ x: Math.round(x), top: b.top, building: i, width: HATCH_WIDTH });
    }
  });
  if (spots.length) return spots[Math.floor(random() * spots.length)];
  // Nowhere clear? Pick a long enough roof and take the obstacles off that stretch.
  if (!roomy.length) return null;
  const hatch = roomy[Math.floor(random() * roomy.length)];
  level.things = level.things.filter((t) => t.building !== hatch.building || hatchClearOf(t, hatch.x));
  return hatch;
}

// ---------------------------------------------------------------------------
// Electric puddles: a glowing patch on the roof that hurts if you run into it. Jump over it.
// They only go where the roof is empty: away from obstacles (the usual time to react, on
// both sides), from where you land, from the roof's end, from the stops and from the hatch.
function placePuddles(level, random) {
  const rules = level.rules;
  if (!rules.puddles) return [];
  const speed = rules.runSpeed;
  const spacing = rules.thingSpacingTime * speed;
  const spots = [];
  level.buildings.forEach((b, i) => {
    if (i === 0 || b.stop || b.tall) return;
    const landing = latestLanding(level.buildings[i - 1], b, speed, level.physics);
    const first = Math.max(landing + rules.landingReactTime * speed, b.x + rules.landingClearTime * speed, rules.hazardsFrom);
    const last = b.x + b.width - rules.edgeClearTime * speed;
    // Stretches of this roof that are taken.
    const taken = level.things
      .filter((t) => t.building === i)
      .map((t) => {
        const after = t.type === 'tallWall' ? kickAirTime(t, rules, level.physics) * speed + rules.landingReactTime * speed : spacing;
        return [t.x - spacing, t.x + t.width + after];
      });
    const h = level.hatch;
    if (h && h.building === i) taken.push([h.x - rules.hatchClearBefore * speed - spacing, h.x + h.width + rules.hatchClearAfter * speed + spacing]);
    for (let x = first; x <= last; x += 40) {
      const width = random.between(rules.puddleWidth[0], rules.puddleWidth[1]);
      if (x + width > last) break;
      if (taken.some(([from, to]) => x + width > from && x < to)) continue;
      spots.push({ type: 'puddle', move: 'jump', x, width, top: b.top, building: i });
    }
  });
  // Pick some, spread out along the level.
  const shuffled = spots.map((s) => ({ s, r: random() })).sort((a, b) => a.r - b.r).map((e) => e.s);
  const chosen = [];
  for (const s of shuffled) {
    if (chosen.length >= rules.puddles) break;
    if (chosen.some((o) => Math.abs(o.x - s.x) < rules.puddleSpacing)) continue;
    chosen.push(s);
  }
  return chosen.sort((a, b) => a.x - b.x);
}

// ---------------------------------------------------------------------------
// Crumbling roofs.
//   'landing': cracks at the start of a roof, just past a gap, where you'd normally land.
//              They break a moment (crackBreakTime) after you touch them, so land and jump
//              again straight away (a quick double hop). That's fair: you can press jump a
//              little before landing (the jump buffer), any time before they break, or just
//              after (coyote time), which is longer than the shortest "when to jump" moment.
//              Jumping late can also carry you past them. The roof after them is clear, so
//              the hop always lands safely.
//   'edge':    cracks at the end of a roof, just before a gap. They shake as you get close,
//              then fall away, making the gap wider, so you jump a little earlier. Fair because
//              the wider gap is still a fair jump, with time to react after anything before it.
// x is where the cracks start; they're `width` wide. A roof only gets one.
function placeCracks(level, random) {
  const rules = level.rules;
  if (!rules.landingCracks && !rules.edgeCracks) return [];
  const speed = rules.runSpeed;
  const physics = level.physics;
  const minWindow = rules.minJumpWindow * speed;
  const J = physics.jumpSpeed;
  const g = physics.gravity;
  const landingSpots = [];
  const aheadSpots = [];

  level.buildings.forEach((b, i) => {
    if (i === 0 || b.stop || b.tall || b.x < rules.hazardsFrom) return;
    const from = level.buildings[i - 1];
    const w = b.jump;

    // Landing cracks: only after a real gap, and never where a chip floats above the gap.
    if (w && w.needsJump && !w.wall && !level.chips.some((c) => c.kind === 'gap' && c.building === i)) {
      const width = random.between(80, 140);
      // Where a hop from the far end of the cracks comes down, plus time to react: nothing before that.
      const hopClear = b.x + width + (2 * J / g + rules.hopReactTime) * speed;
      const inTheWay = [...level.things, ...level.puddles].some((t) => t.building === i && t.x < hopClear);
      const h = level.hatch;
      if (!inTheWay && hopClear < b.x + b.width - rules.edgeClearTime * speed && !(h && h.building === i)) {
        landingSpots.push({ kind: 'landing', building: i, x: b.x, width, top: b.top });
      }
    }

    // Collapsing edges: the end of this roof crumbles away as you get close, making the
    // gap to the next roof wider. Only before a real gap (not a tall building or a stop),
    // never where a chip floats above that gap, and the wider gap must still be fair, with
    // time to react after the last obstacle on this roof.
    const next = level.buildings[i + 1];
    const nw = next && next.jump;
    if (next && !next.stop && !next.tall && nw && nw.needsJump && !nw.wall && !level.chips.some((c) => c.kind === 'gap' && c.building === i + 1)) {
      const edge = b.x + b.width;
      const lastEnd = Math.max(b.x, ...[...level.things, ...level.puddles].filter((t) => t.building === i).map((t) => t.x + t.width));
      for (let width = 110; width >= 60; width -= 10) {
        const window = jumpWindow({ x: b.x, width: b.width - width, top: b.top }, next, speed, physics);
        if (!isFair(window, minWindow) || window.start - lastEnd < rules.landingReactTime * speed) continue;
        aheadSpots.push({ kind: 'edge', building: i, x: Math.round(edge - width), width, top: b.top, jump: { needsJump: true, start: Math.round(window.start), end: Math.round(window.end) } });
        break;
      }
    }
  });

  // Pick some of each, spread out, one per roof.
  const shuffle = (list) => list.map((s) => ({ s, r: random() })).sort((a, b) => a.r - b.r).map((e) => e.s);
  const chosen = [];
  const pick = (list, count) => {
    let n = 0;
    for (const s of shuffle(list)) {
      if (n >= count) break;
      if (chosen.some((o) => Math.abs(o.building - s.building) <= 1 || Math.abs(o.x - s.x) < rules.crackSpacing)) continue;
      chosen.push(s);
      n++;
    }
  };
  pick(landingSpots, rules.landingCracks);
  pick(aheadSpots, rules.edgeCracks);
  return chosen.sort((a, b) => a.x - b.x);
}

// ---------------------------------------------------------------------------
// Big cinematic leaps: the most dramatic gaps (big drops down to the next roof, and wide gaps).
// Jumping from the marked edge plays the leap in slow motion with cinema bars and a flip.
// The jump itself is exactly the same as any other (same gap, same "when to jump" window),
// so it's still fair. Not at a tall building, a stop, a crumbling roof or the secret hatch.
// Each leap: { building (the roof you land on), start, end (the "when to jump" window) }.
function placeLeaps(level) {
  const rules = level.rules;
  if (!rules.leaps) return [];
  const firstX = Math.max(rules.hazardsFrom, rules.thingOrder ? level.stops[0].x : 0); // the tutorial: after its checkpoint
  const spots = [];
  level.buildings.forEach((b, i) => {
    if (i === 0) return;
    const from = level.buildings[i - 1];
    const w = b.jump;
    const drop = b.top - from.top;
    if (!w || !w.needsJump || w.wall || b.stop || b.tall || from.stop || from.tall || b.x < firstX) return;
    if (level.cracks.some((c) => c.building === i || c.building === i - 1)) return;
    if (level.hatch && Math.abs(level.hatch.building - i) <= 1) return;
    // How dramatic: a big drop counts most, then a wide gap.
    const gap = b.x - (from.x + from.width);
    spots.push({ building: i, start: w.start, end: w.end, drama: drop + gap / 2 });
  });
  // The most dramatic first, spread out along the level.
  spots.sort((a, b) => b.drama - a.drama);
  const chosen = [];
  for (const s of spots) {
    if (chosen.length >= rules.leaps) break;
    if (chosen.length && s.drama < 120) break; // only properly dramatic ones (but always at least one)
    const x = level.buildings[s.building].x;
    if (chosen.some((o) => Math.abs(level.buildings[o.building].x - x) < rules.leapSpacing)) continue;
    chosen.push(s);
  }
  return chosen.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------------------
// Slopes and stairs. A building can have a `shape`: between x0 and x1 its roof slopes (or
// steps, `steps` of them) from height y0 to y1, and from x1 to xEnd it stays at y1. Everywhere
// else the roof is at b.top as usual.
//   Down: at a join where a roof steps straight down onto this one (no gap), the start of this
//         roof slopes or steps down from the higher roof to its own height.
//   Up:   the end of a roof rises (a ramp or stairs) to a raised ledge, edgeTop, and you jump
//         the gap from there. The jump to the next roof is worked out again from the ledge
//         (b.jump), and must still be fair, with time to react after landing.
function surfaceTop(b, x) {
  const s = b.shape;
  if (!s || x < s.x0 || x > s.xEnd) return b.top;
  if (x >= s.x1) return s.y1;
  const t = (x - s.x0) / (s.x1 - s.x0);
  if (s.kind === 'stairs') return s.y0 + (s.y1 - s.y0) * Math.min(1, (Math.floor(t * s.steps) + 1) / s.steps);
  return s.y0 + (s.y1 - s.y0) * t;
}

function placeShapes(level, random) {
  const rules = level.rules;
  const speed = rules.runSpeed;
  const physics = level.physics;
  const react = rules.landingReactTime * speed;
  const onRoof = (i) => [
    ...level.things.filter((t) => t.building === i).map((t) => [t.x, t.x + t.width + (t.type === 'tallWall' ? kickAirTime(t, rules, physics) * speed : 0)]),
    ...level.puddles.filter((p) => p.building === i).map((p) => [p.x, p.x + p.width]),
    ...level.chips.filter((c) => c.building === i).map((c) => [c.x - CHIP_RADIUS, c.x + CHIP_RADIUS]),
  ];
  const busy = (i) => level.cracks.some((c) => c.building === i) || (level.hatch && level.hatch.building === i);

  // Down: slopes or stairs at step-down joins.
  level.buildings.forEach((b, i) => {
    if (i === 0 || b.tall || b.stop || busy(i)) return;
    const from = level.buildings[i - 1];
    const drop = b.top - from.top;
    if (from.x + from.width !== b.x || drop < 40 || from.tall) return;
    const stairs = drop >= 50 && random() < 0.5;
    const length = Math.round(Math.min(200, Math.max(100, drop * 2.2)));
    // Nothing on the slope, and time to react after reaching the bottom.
    const firstThing = Math.min(Infinity, ...onRoof(i).map(([a]) => a));
    if (b.x + length + react > firstThing || b.x + length > b.x + b.width - 100) return;
    b.shape = { dir: 'down', kind: stairs ? 'stairs' : 'slope', steps: Math.min(3, Math.max(2, Math.round(drop / 30))), x0: b.x, x1: b.x + length, xEnd: b.x + length, y0: from.top, y1: b.top };
  });

  // Up: ramps or stairs up to a raised take-off ledge before a gap.
  let ramps = 0;
  let lastRamp = -Infinity;
  for (let i = 0; i < level.buildings.length - 1 && ramps < rules.rampsUp; i++) {
    const a = level.buildings[i];
    const b = level.buildings[i + 1];
    const w = b.jump;
    if (i === 0 || a.shape || a.tall || a.stop || b.tall || b.stop || !w || !w.needsJump || w.wall) continue;
    if (busy(i) || busy(i + 1) || level.leaps.some((l) => l.building === i + 1)) continue;
    if (level.chips.some((c) => c.kind === 'gap' && c.building === i + 1)) continue;
    if (a.x - lastRamp < 3000) continue;
    const rise = Math.round(rules.rampRise[0] + random() * (rules.rampRise[1] - rules.rampRise[0]));
    const ledge = { x: a.x, width: a.width, top: a.top - rise };
    if (ledge.top < rules.roofHighest - 40) continue;
    const window = jumpWindow(ledge, b, speed, physics);
    if (!isFair(window, rules.minJumpWindow * speed)) continue;
    // The ledge starts a little before the earliest moment to jump; the ramp leads up to it.
    const stairs = random() < 0.5;
    const rampLength = stairs ? 60 : rise * 3;
    const ledgeStart = Math.min(window.start, a.x + a.width - 60) - 10;
    const x0 = ledgeStart - rampLength;
    if (x0 < a.x + 200) continue;
    // Nothing on the ramp or ledge (with room to react before it).
    if (onRoof(i).some(([s, e]) => e > x0 - react && s < a.x + a.width)) continue;
    // Landing on the next roof: still time to react before anything on it.
    const landing = latestLanding(ledge, b, speed, physics);
    const next = Math.min(Infinity, ...onRoof(i + 1).map(([s]) => s));
    if (landing + react > next) continue;
    if (level.hatch && level.hatch.building === i + 1 && level.hatch.x - rules.hatchClearBefore * speed < landing) continue;
    a.shape = { dir: 'up', kind: stairs ? 'stairs' : 'slope', steps: 2, x0, x1: ledgeStart, xEnd: a.x + a.width, y0: a.top, y1: ledge.top };
    a.edgeTop = ledge.top;
    b.jump = { needsJump: true, start: window.start, end: window.end };
    ramps++;
    lastRamp = a.x;
  }
}

function placeThings(level, random) {
  const rules = level.rules;
  const speed = rules.runSpeed;
  const things = [];
  const types = Object.keys(rules.thingWeights);
  const totalWeight = types.reduce((sum, t) => sum + rules.thingWeights[t], 0);

  function pickType() {
    let roll = random() * totalWeight;
    for (const t of types) {
      roll -= rules.thingWeights[t];
      if (roll < 0) return t;
    }
    return types[types.length - 1];
  }
  // The tutorial's first obstacles: one of each kind, in order (see thingOrder).
  const intro = (rules.thingOrder || []).slice();
  let introRoomUntil = 0; // after a new kind, nothing else until here (even on the next roof)

  level.buildings.forEach((b, i) => {
    if (b.stop) return; // stop rooftops are kept clear
    let x = i === 0 ? rules.firstThingAt : b.x + rules.landingClearTime * speed;
    if (i > 0) {
      const landing = latestLanding(level.buildings[i - 1], b, speed, level.physics);
      x = Math.max(x, landing + rules.landingReactTime * speed);
    }
    if (b.tall) {
      // After kicking up a tall building, the runner flies up and lands a little way in:
      // keep that clear (a kick's time up and down), plus time to react.
      const kickTime = (2 * level.physics.wallKickSpeed) / level.physics.gravity;
      x = Math.max(x, b.x + (kickTime + rules.landingReactTime) * speed);
    }
    const limit = b.x + b.width - rules.edgeClearTime * speed;
    x = Math.max(x, introRoomUntil);
    while (true) {
      let type = intro.length ? intro[0] : pickType();
      // No wall-jumps in the first stretch of a level, while you're getting going.
      while (type === 'tallWall' && x < rules.tallBuildingFrom) type = pickType();
      const kind = THING_TYPES[type];
      const width = random.between(kind.minWidth, kind.maxWidth);
      if (x + width > limit) break;
      if (intro.length || random.chance(rules.thingChance)) {
        let height = kind.height || 0;
        if (type === 'tallWall') {
          const range = random.chance(rules.twoKickChance) ? rules.twoKickHeights : rules.tallWallHeights;
          height = random.between(range[0], range[1]);
        }
        const thing = { type, move: kind.move, x, width, height, top: b.top, building: i };
        if (kind.solid) thing.solid = true;
        if (kind.enemy) {
          thing.enemy = true;
          thing.speed = kind.speed;
        }
        // After a tall wall, leave room for the whole wall-jump (it keeps you in the air
        // much longer than a jump) plus time to react, and make sure you land before the roof ends.
        let after = rules.thingSpacingTime * speed;
        if (type === 'tallWall') {
          let landing = kickAirTime(thing, rules, level.physics) * speed;
          if (x + width + landing > limit && thing.height > rules.tallWallHeights[1]) {
            // A two-kick wall doesn't fit here: make it a one-kick wall instead.
            thing.height = random.between(rules.tallWallHeights[0], rules.tallWallHeights[1]);
            landing = kickAirTime(thing, rules, level.physics) * speed;
          }
          if (x + width + landing > limit) {
            x += (rules.thingSpacingTime * speed) / 2; // not enough roof left here: try further on
            continue;
          }
          after = Math.max(after, landing + rules.landingReactTime * speed);
        }
        things.push(thing);
        if (intro.length) {
          intro.shift();
          after = Math.max(after, rules.introSpacingTime * speed); // plenty of room after each new kind
          introRoomUntil = x + width + after;
        }
        x += width + after;
      } else {
        x += (rules.thingSpacingTime * speed) / 2; // skip ahead a little and maybe try again
      }
    }
  });
  return things;
}

// A jump is fair if no jump is needed, or the window to press jump is long enough.
function isFair(window, minWindow) {
  if (!window) return false;
  if (!window.needsJump) return true;
  return window.end - window.start >= minWindow;
}

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') {
  module.exports = { surfaceTop, chipTotal, HATCH_WIDTH, makeRandom, generateLevel, jumpWindow, latestLanding, kickAirTime, CHIP_RADIUS, DEFAULT_RULES, DEFAULT_PHYSICS, THING_TYPES, OVERHEAD_CLEARANCE };
}
