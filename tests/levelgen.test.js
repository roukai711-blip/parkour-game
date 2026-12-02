// Checks the level generator follows its rules.
// Run it from the project folder with:   node tests/levelgen.test.js

const assert = require('assert');
const { generateLevel, jumpWindow, latestLanding, kickAirTime, THING_TYPES } = require('../src/levelgen.js');

let checks = 0;
function check(condition, message) {
  assert.ok(condition, message);
  checks++;
}

// The game's real levels (from levels.js), plus an extra-hard rule set to be safe.
const { LEVELS, levelRules } = require('../src/levels.js');
const ruleSets = LEVELS.map((level, i) => {
  const rules = levelRules(i);
  delete rules.seed; // each test below tries many seeds with these rules
  return rules;
});
ruleSets.push({ runSpeed: 380, gapMax: 230, stepUpMax: 95, buildingMin: 450, minJumpWindow: 0.25, sectionLength: 380 * 60 });

for (const extra of ruleSets) {
  for (let seed = 1; seed <= 300; seed++) {
    const rules = Object.assign({ seed }, extra);
    const level = generateLevel(rules);
    const r = level.rules;
    const speed = r.runSpeed;

    // 1. The same seed always gives exactly the same level.
    const again = generateLevel(rules);
    check(JSON.stringify(again.buildings) === JSON.stringify(level.buildings), `seed ${seed}: not the same twice`);

    // 2. It has all its stops in order, about one section apart, and starts on a flat runway.
    check(level.stops.length === r.stops.length, `seed ${seed}: missing stops`);
    level.stops.forEach((stop, i) => {
      check(stop.type === r.stops[i] && stop.index === i, `seed ${seed}: stop ${i} wrong`);
      const b = level.buildings.find((x) => x.stop === stop);
      check(b && b.width === r.stopWidth && stop.x === b.x + r.stopMarkerAt, `seed ${seed}: stop ${i} not on its rooftop`);
      check(b.x + b.width - stop.x >= 500, `seed ${seed}: not enough runway after stop ${i}`);
      check(Math.abs(b.x - (i + 1) * r.sectionLength) <= r.buildingMax + 2 * r.gapMax, `seed ${seed}: stop ${i} in the wrong place`);
      check(!level.things.some((t) => t.building === level.buildings.indexOf(b)), `seed ${seed}: obstacle on stop ${i}`);
    });
    check(level.buildings[level.buildings.length - 1].stop === level.stops[level.stops.length - 1], `seed ${seed}: level doesn't end at the last stop`);
    check(level.buildings[0].x === 0 && level.buildings[0].width === r.startWidth, `seed ${seed}: bad start`);

    for (let i = 1; i < level.buildings.length; i++) {
      const a = level.buildings[i - 1];
      const b = level.buildings[i];
      const gap = b.x - (a.x + a.width);
      // Tall buildings (wall-jumps) have their own rules.
      if (b.tall) {
        const tallRise = a.top - b.top;
        check(r.wallJumps, `seed ${seed}: tall building in a level without wall-jumps`);
        check(tallRise >= r.tallBuildingRise[0] && tallRise <= r.tallBuildingRise[1], `seed ${seed}: tall building rise ${tallRise}`);
        check(tallRise > 150, `seed ${seed}: a tall building must be too high for a normal jump`);
        check(tallRise <= 2 * 200 - 80, `seed ${seed}: two kicks must always be enough`);
        check(gap >= r.tallBuildingGap[0] && gap <= r.tallBuildingGap[1], `seed ${seed}: tall building gap ${gap}`);
        check(b.top >= r.tallBuildingHighest, `seed ${seed}: tall building off the top of the screen`);
        check(!b.stop && !a.tall, `seed ${seed}: tall building next to a stop or another tall building`);
        check(b.x >= r.tallBuildingFrom, `seed ${seed}: tall building too near the start`);
        // Room to land after kicking up it, and time to react, before any obstacle on it.
        const firstOnIt = level.things.find((th) => th.building === i);
        const kickTime = (2 * level.physics.wallKickSpeed) / level.physics.gravity;
        if (firstOnIt) check(firstOnIt.x - b.x >= (kickTime + r.landingReactTime) * r.runSpeed - 1e-9, `seed ${seed}: obstacle too soon after a tall building`);
        continue;
      }
      const rise = a.top - b.top;

      // 3. Roofs stay on screen, and steps up/down are within the limits.
      check(b.top >= r.roofHighest && b.top <= r.roofLowest, `seed ${seed}: roof off screen`);
      check(rise <= r.stepUpMax, `seed ${seed}: step up too big (${rise})`);
      check(-rise <= r.dropMax, `seed ${seed}: drop too big (${-rise})`);
      check(gap >= 0 && b.width >= r.buildingMin, `seed ${seed}: bad gap or width`);
      // A higher roof always has a gap in front (so you can't get stuck against its wall).
      if (rise > 0) check(gap >= r.gapMin, `seed ${seed}: higher roof with no gap`);

      // 4. Every jump is possible, with enough time to react.
      const w = jumpWindow(a, b, speed, level.physics);
      check(w !== null, `seed ${seed}: impossible jump at building ${i}`);
      if (w.needsJump) {
        const seconds = (w.end - w.start) / speed;
        check(seconds >= r.minJumpWindow - 1e-9, `seed ${seed}: jump window only ${seconds.toFixed(2)}s`);
      }
    }
  }
}

// 5. Obstacles follow their rules.
for (const extra of ruleSets) {
  for (let seed = 1; seed <= 300; seed++) {
    const level = generateLevel(Object.assign({ seed }, extra));
    const r = level.rules;
    const speed = r.runSpeed;
    check(level.things.length > 10, `seed ${seed}: too few obstacles`);
    level.things.forEach((t, i) => {
      const b = level.buildings[t.building];
      check(THING_TYPES[t.type] && t.move === THING_TYPES[t.type].move, `seed ${seed}: bad obstacle type`);
      // On its rooftop, clear of where you land and where the roof ends.
      check(t.top === b.top, `seed ${seed}: obstacle not on its roof`);
      const fromStart = t.building === 0 ? r.firstThingAt : b.x + r.landingClearTime * speed;
      check(t.x >= fromStart - 1e-9, `seed ${seed}: obstacle too near a landing`);
      if (t.building > 0) {
        // Even after the latest possible jump, there's time to react before the obstacle.
        const landing = latestLanding(level.buildings[t.building - 1], b, speed, level.physics);
        check(t.x - landing >= r.landingReactTime * speed - 1e-9, `seed ${seed}: obstacle too soon after a late landing`);
      }
      check(t.x + t.width <= b.x + b.width - r.edgeClearTime * speed + 1e-9, `seed ${seed}: obstacle too near an edge`);
      // Enough time to react between two obstacles.
      if (i > 0) {
        const prev = level.things[i - 1];
        check(t.x - (prev.x + prev.width) >= r.thingSpacingTime * speed - 1e-9, `seed ${seed}: obstacles too close`);
      }
    });
    const again = generateLevel(Object.assign({ seed }, extra));
    check(JSON.stringify(again.things) === JSON.stringify(level.things), `seed ${seed}: obstacles not the same twice`);
  }
}

// 6. Different seeds give different levels.
const one = JSON.stringify(generateLevel({ seed: 1 }).buildings);
const two = JSON.stringify(generateLevel({ seed: 2 }).buildings);
check(one !== two, 'seeds 1 and 2 gave the same level');

// 7. Check the jump maths against a step-by-step simulation, like the game's physics.
// For a few jumps, press jump at the start, middle and end of the window and check we land.
function simulate(a, b, takeoffFront, speed, p) {
  const dt = 1 / 60;
  let x = takeoffFront; // front of the runner
  let y = a.top; // feet
  let vy = -p.jumpSpeed;
  for (let i = 0; i < 600; i++) {
    vy += p.gravity * dt;
    x += speed * dt;
    y += vy * dt;
    const overB = x > b.x && x - p.playerWidth < b.x + b.width;
    const overA = x - p.playerWidth < a.x + a.width;
    if (vy > 0 && overB && y >= b.top) return y - vy * dt <= b.top + 2 ? 'landed' : 'hit wall';
    if (vy > 0 && overA && y >= a.top) return 'landed back';
    if (x >= b.x && y > b.top + 2) return 'hit wall';
    if (y > 700) return 'fell';
  }
  return 'timeout';
}
let simulated = 0;
for (let seed = 1; seed <= 40; seed++) {
  const level = generateLevel({ seed });
  for (let i = 1; i < level.buildings.length; i++) {
    const a = level.buildings[i - 1];
    const b = level.buildings[i];
    const w = b.jump;
    if (!w.needsJump || b.tall) continue;
    for (const f of [0.02, 0.5, 0.98]) {
      const at = w.start + (w.end - w.start) * f;
      const result = simulate(a, b, at, level.rules.runSpeed, level.physics);
      check(result === 'landed', `seed ${seed} building ${i}: jump at ${Math.round(f * 100)}% of window -> ${result}`);
      simulated++;
    }
  }
}

console.log(`All ${checks} checks passed (${simulated} simulated jumps).`);

// Wall-jump walls: only in levels that have wall-jumps, and clearly one-kick or two-kick.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  let walls = 0;
  L.forEach((level, i) => {
    for (let seed = 1; seed <= 100; seed++) {
      const lv = generateLevel(Object.assign(rulesFor(i), { seed }));
      for (const t of lv.things.filter((x) => x.type === 'tallWall')) {
        walls++;
        assert.ok(lv.rules.wallJumps, `${level.name}: tall wall but no wall-jumps`);
        const one = t.height >= lv.rules.tallWallHeights[0] && t.height <= lv.rules.tallWallHeights[1];
        const two = t.height >= lv.rules.twoKickHeights[0] && t.height <= lv.rules.twoKickHeights[1];
        assert.ok(one || two, `${level.name}: wall height ${t.height} in between`);
        assert.ok(t.height > 150, 'tall walls must be too high for a normal jump');
        assert.ok(t.x >= lv.rules.tallBuildingFrom, `${level.name} seed ${seed}: tall wall too near the start`);
        // Room for the whole wall-jump: land before the roof ends, and time to react before the next obstacle.
        const landing = kickAirTime(t, lv.rules, lv.physics) * lv.rules.runSpeed;
        const b = lv.buildings[t.building];
        assert.ok(t.x + t.width + landing <= b.x + b.width - lv.rules.edgeClearTime * lv.rules.runSpeed + 1e-9, `${level.name} seed ${seed}: wall-jump lands too near the roof's end`);
        const next = lv.things[lv.things.indexOf(t) + 1];
        if (next && next.building === t.building) {
          assert.ok(next.x - (t.x + t.width) >= landing + lv.rules.landingReactTime * lv.rules.runSpeed - 1e-9, `${level.name} seed ${seed}: obstacle too soon after a tall wall`);
        }
      }
    }
  });
  console.log(`Tall walls: ${walls} checked across all levels.`);
}
