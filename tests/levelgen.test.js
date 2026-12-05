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

// Endless mode: sections from the start (like level 5) to the hardest (and beyond), starting
// from roofs at different heights (each section starts level with the checkpoint before it).
const { endlessRules } = require('../src/levels.js');
const ENDLESS_SECTIONS = [0, 5, 9, 14, 30];
const endlessRulesFor = (k) => endlessRules(k, 1, [420, 300, 460][k % 3]);
ENDLESS_SECTIONS.forEach((k) => {
  const rules = endlessRulesFor(k);
  delete rules.seed;
  ruleSets.push(rules);
});
// Every set of rules with a name, for the checks further down.
const { TEST_LEVELS } = require('../src/levels.js');
Object.keys(TEST_LEVELS).forEach((key) => {
  const rules = levelRules(key);
  delete rules.seed;
  ruleSets.push(rules);
});
const NAMED_RULES = LEVELS.map((level, i) => ({ name: level.name, rules: () => levelRules(i) })).concat(
  Object.keys(TEST_LEVELS).map((key) => ({ name: TEST_LEVELS[key].name, rules: () => levelRules(key) })),
  ENDLESS_SECTIONS.map((k) => ({ name: `Endless section ${k}`, rules: () => endlessRulesFor(k) }))
);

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
    // Enough obstacles (Endless sections are checked below: they make a quiet section again).
    if (r.stops.length > 1) check(level.things.length >= Math.min(10, level.end / 8000), `seed ${seed}: too few obstacles`);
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
      // Enough time to react between two obstacles (and more after each new kind, in the tutorial).
      if (i > 0) {
        const prev = level.things[i - 1];
        const intro = r.thingOrder && i <= r.thingOrder.length;
        const spacing = intro ? Math.max(r.thingSpacingTime, r.introSpacingTime) : r.thingSpacingTime;
        check(t.x - (prev.x + prev.width) >= spacing * speed - 1e-9, `seed ${seed}: obstacles too close`);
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
  NAMED_RULES.forEach((level) => {
    for (let seed = 1; seed <= 100; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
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

// Data chips: 7 per level, spread out, and every one can be reached with the right move.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  const { CHIP_RADIUS: R } = require('../src/levelgen.js');
  // Does the runner's body (front edge x, feet y; 32 wide, 56 tall) touch the chip?
  const touches = (front, feet, chip, height = 56) =>
    front > chip.x - R && front - 32 < chip.x + R && feet > chip.y - R && feet - height < chip.y + R;
  // Fly from (front, feet) with upward speed vy, forward at `speed`. Did we touch the chip?
  function flight(front, feet, vy, speed, g, chip, landY) {
    const dt = 1 / 60;
    for (let i = 0; i < 300; i++) {
      vy += g * dt;
      front += speed * dt;
      feet += vy * dt;
      if (touches(front, feet, chip)) return true;
      if (vy > 0 && feet >= landY) return false;
    }
    return false;
  }
  let chips = 0;
  NAMED_RULES.forEach((level) => {
    for (let seed = 1; seed <= 100; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
      const r = lv.rules;
      const p = lv.physics;
      assert.ok(lv.chips.length === r.chipsOnRoute, `${level.name} seed ${seed}: ${lv.chips.length} chips`);
      lv.chips.forEach((c, k) => {
        chips++;
        assert.strictEqual(c.id, k);
        if (k > 0) assert.ok(c.x - lv.chips[k - 1].x >= r.chipSpacing, `${level.name} seed ${seed}: chips too close`);
        const b = lv.buildings[c.building];
        if (c.kind === 'gap') {
          const a = lv.buildings[c.building - 1];
          const w = b.jump;
          // A jump in the middle of the window catches it; so do jumps a bit early or late.
          for (const f of [0.35, 0.5, 0.65]) {
            assert.ok(flight(w.start + (w.end - w.start) * f, a.top, -p.jumpSpeed, r.runSpeed, p.gravity, c, Math.min(a.top, b.top)),
              `${level.name} seed ${seed}: gap chip ${k} missed by a jump at ${f * 100}% of the window`);
          }
        } else if (c.kind === 'vault') {
          const t = lv.things[c.of];
          // The vault hop, pressing jump from half the vault reach away.
          assert.ok(flight(t.x - 85, t.top, -560, r.runSpeed, p.gravity, c, t.top), `${level.name} seed ${seed}: vault chip ${k} missed`);
        } else if (c.kind === 'slide') {
          assert.ok(touches(c.x + 10, b.top, c, 28), `${level.name} seed ${seed}: slide chip ${k} missed by a slide`);
        } else if (c.kind === 'wall') {
          const t = lv.things[c.of];
          // Kick up the wall (twice for a two-kick wall), then over the top.
          const dt = 1 / 60;
          let front = t.x;
          let feet = t.top;
          let vy = -p.wallKickSpeed;
          let kicks = t.height > r.tallWallHeights[1] ? 1 : 0;
          let got = false;
          for (let s = 0; s < 400 && !got; s++) {
            vy += p.gravity * dt;
            feet += vy * dt;
            if (feet < t.top - t.height) front += r.runSpeed * dt; // above the wall: moving forward again
            if (vy > 0 && kicks > 0 && front <= t.x) { vy = -p.wallKickSpeed; kicks--; }
            got = touches(front, feet, c);
            if (vy > 0 && feet >= t.top) break;
          }
          assert.ok(got, `${level.name} seed ${seed}: wall chip ${k} missed`);
        }
      });
    }
  });
  console.log(`Chips: ${chips} checked, all reachable.`);
}

// The secret hatch: one in every level (except the tutorial), on an ordinary roof away from the stops, with clear
// roof before it (to see it and slide in) and after it (to pop back out safely).
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  const { latestLanding: landingOf, kickAirTime: airOf, chipTotal } = require('../src/levelgen.js');
  let hatches = 0;
  NAMED_RULES.forEach((level) => {
    if (level.rules().secretRoom === false) return; // the tutorial has none (checked below)
    for (let seed = 1; seed <= 300; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
      const r = lv.rules;
      const h = lv.hatch;
      const where = `${level.name} seed ${seed}`;
      assert.ok(h, `${where}: no hatch`);
      hatches++;
      const b = lv.buildings[h.building];
      assert.ok(!b.stop && !b.tall, `${where}: hatch on a stop or tall building`);
      const before = r.hatchClearBefore * r.runSpeed;
      const after = r.hatchClearAfter * r.runSpeed;
      // On the roof: you've landed well before it, and the roof carries on well after it.
      assert.ok(h.x - before >= landingOf(lv.buildings[h.building - 1], b, r.runSpeed, lv.physics) - 1, `${where}: hatch too near the landing`);
      assert.ok(h.x + h.width + after <= b.x + b.width, `${where}: hatch too near the roof's end`);
      assert.ok(lv.stops.every((s) => Math.abs(s.x - h.x) >= r.stopWidth), `${where}: hatch too near a stop`);
      // Nothing in the way (after a tall wall you land well past it).
      lv.things.forEach((t) => {
        if (t.building !== h.building) return;
        const end = t.x + t.width + (t.type === 'tallWall' ? airOf(t, r, lv.physics) * r.runSpeed : 0);
        assert.ok(end < h.x - before || t.x > h.x + h.width + after, `${where}: ${t.type} in the way of the hatch`);
      });
      // The secret room's chips come after the route's chips.
      assert.deepStrictEqual(lv.secretChips.map((c) => c.id), [7, 8, 9], `${where}: secret chip ids`);
      assert.strictEqual(chipTotal(lv), 10);
    }
  });
  console.log(`Secret hatches: ${hatches} checked, all clear.`);
}

// The tutorial (level 1): shorter, 3 chips, no secret room, and the first obstacles
// come one kind at a time, in order, after the first gap.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  const { chipTotal } = require('../src/levelgen.js');
  for (let seed = 1; seed <= 300; seed++) {
    const lv = generateLevel(Object.assign(rulesFor(0), { seed }));
    const r = lv.rules;
    const where = `Tutorial seed ${seed}`;
    assert.deepStrictEqual(lv.stops.map((s) => s.type), ['checkpoint', 'breakin', 'safehouse'], `${where}: stops`);
    assert.ok(lv.hatch === null && lv.secretChips.length === 0, `${where}: has a secret room`);
    assert.ok(lv.chips.length === 3 && chipTotal(lv) === 3, `${where}: chips`);
    assert.deepStrictEqual(lv.things.slice(0, r.thingOrder.length).map((t) => t.type), r.thingOrder, `${where}: obstacles out of order`);
    assert.ok(lv.things.every((t) => t.building > 0), `${where}: obstacle on the first roof`);
  }
  const real = generateLevel(rulesFor(0));
  const minutes = real.end / real.rules.runSpeed / 60;
  assert.ok(minutes > 1 && minutes < 1.6, `Tutorial: ${minutes.toFixed(2)} minutes of running`);
  assert.ok(real.things[3].x < real.stops[0].x, 'Tutorial: the new obstacles should all come before the checkpoint');
  console.log(`Tutorial: 300 checked; level 1 has ${minutes.toFixed(2)} minutes of running.`);
}

// Electric puddles (levels 2 and 3): only in empty stretches, and always fair to jump.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  const { latestLanding: landingOf, kickAirTime: airOf } = require('../src/levelgen.js');
  // Jump with the front of the runner at `takeoff`: do the feet stay clear of the puddle?
  // (Its danger zone is 10 pixels high; the body is 32 wide.)
  function clears(p, takeoff, speed, phys) {
    let front = takeoff;
    let height = 0;
    let vy = phys.jumpSpeed;
    for (let s = 0; s < 200; s++) {
      if (front > p.x + 4 && front - 32 < p.x + p.width - 4 && height < 10) return false;
      if (s > 0 && height <= 0) return front - 32 > p.x + p.width; // landed: past it?
      vy -= phys.gravity / 60;
      height += vy / 60;
      front += speed / 60;
    }
    return false;
  }
  let puddles = 0;
  let narrowest = Infinity;
  NAMED_RULES.forEach((level) => {
    const base = level.rules();
    for (let seed = 1; seed <= 300; seed++) {
      const lv = generateLevel(Object.assign({}, base, { seed }));
      const r = lv.rules;
      const speed = r.runSpeed;
      const where = `${level.name} seed ${seed}`;
      if (!r.puddles) {
        assert.strictEqual(lv.puddles.length, 0, `${where}: puddles in a level without them`);
        continue;
      }
      lv.puddles.forEach((p, k) => {
        puddles++;
        const b = lv.buildings[p.building];
        assert.ok(!b.stop && !b.tall && p.x >= r.hazardsFrom, `${where}: puddle ${k} in a bad place`);
        assert.ok(p.x >= landingOf(lv.buildings[p.building - 1], b, speed, lv.physics) + r.landingReactTime * speed - 1, `${where}: puddle too near a landing`);
        assert.ok(p.x + p.width <= b.x + b.width - r.edgeClearTime * speed, `${where}: puddle too near the roof's end`);
        lv.things.forEach((t) => {
          if (t.building !== p.building) return;
          const after = t.type === 'tallWall' ? (airOf(t, r, lv.physics) + r.landingReactTime) * speed : r.thingSpacingTime * speed;
          assert.ok(p.x + p.width <= t.x - r.thingSpacingTime * speed || p.x >= t.x + t.width + after, `${where}: puddle too near a ${t.type}`);
        });
        if (k > 0) assert.ok(p.x - lv.puddles[k - 1].x >= r.puddleSpacing, `${where}: puddles too close`);
        // The moment to jump: every takeoff that clears it, at least as long as a gap's.
        let ok = 0;
        for (let t = p.x - 300; t <= p.x + 10; t += 2) if (clears(p, t, speed, lv.physics)) ok += 2;
        narrowest = Math.min(narrowest, ok / speed);
        assert.ok(ok / speed >= r.minJumpWindow, `${where}: puddle ${k} only gives ${(ok / speed).toFixed(2)}s to jump`);
      });
    }
  });
  console.log(`Puddles: ${puddles} checked, the shortest moment to jump is ${narrowest.toFixed(2)}s.`);
}

// Crumbling roofs (levels 2 and 3): cracked landings leave room for the quick hop, and
// crumbling edges always leave a fair jump.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  let counts = { landing: 0, edge: 0 };
  NAMED_RULES.forEach((level) => {
    for (let seed = 1; seed <= 300; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
      const r = lv.rules;
      const speed = r.runSpeed;
      const p = lv.physics;
      const where = `${level.name} seed ${seed}`;
      if (!r.landingCracks && !r.edgeCracks) {
        assert.strictEqual(lv.cracks.length, 0, `${where}: cracks in a level without them`);
        continue;
      }
      lv.cracks.forEach((c, k) => {
        counts[c.kind]++;
        const b = lv.buildings[c.building];
        assert.ok(!b.stop && !b.tall && c.x >= r.hazardsFrom, `${where}: crack ${k} in a bad place`);
        if (k > 0) assert.ok(c.x - lv.cracks[k - 1].x >= r.crackSpacing && c.building - lv.cracks[k - 1].building >= 2, `${where}: cracks too close`);
        const others = [...lv.things, ...lv.puddles].filter((t) => t.building === c.building);
        if (c.kind === 'landing') {
          assert.strictEqual(c.x, b.x, `${where}: landing cracks start the roof`);
          assert.ok(b.jump.needsJump && !lv.chips.some((ch) => ch.kind === 'gap' && ch.building === c.building), `${where}: landing cracks after no gap, or under a chip`);
          // A hop from anywhere on the cracks lands, with time to react, before anything else.
          const hopClear = c.x + c.width + (2 * p.jumpSpeed / p.gravity + r.hopReactTime) * speed;
          assert.ok(others.every((t) => t.x >= hopClear), `${where}: something in the way of the hop`);
          assert.ok(hopClear <= b.x + b.width - r.edgeClearTime * speed, `${where}: hop lands too near the roof's end`);
          // The hop is a fair moment: the jump buffer + the time before it breaks + coyote time.
          assert.ok(0.15 + r.crackBreakTime + 0.1 >= r.minJumpWindow, `${where}: the hop is too quick`);
        } else {
          assert.strictEqual(c.x + c.width, b.x + b.width, `${where}: edge cracks end the roof`);
          const next = lv.buildings[c.building + 1];
          assert.ok(!next.stop && !next.tall && !lv.chips.some((ch) => ch.kind === 'gap' && ch.building === c.building + 1), `${where}: edge cracks before a stop, tall building or chip`);
          // The wider gap is still a fair jump...
          const w = jumpWindow({ x: b.x, width: b.width - c.width, top: b.top }, next, speed, p);
          assert.ok(w && w.needsJump && (w.end - w.start) / speed >= r.minJumpWindow - 1e-9, `${where}: crumbling edge makes an unfair jump`);
          // ...with time to react after the last thing before it, and it falls away well before you get there.
          assert.ok(others.every((t) => w.start - (t.x + t.width) >= r.landingReactTime * speed - 1), `${where}: no time to react before a crumbling edge`);
          assert.ok(r.edgeCollapse * speed > c.x - w.start + r.landingReactTime * speed, `${where}: the edge falls too late to react`);
        }
      });
    }
  });
  console.log(`Crumbling roofs: ${counts.landing} cracked landings and ${counts.edge} crumbling edges checked.`);
}

// Big cinematic leaps: every level has at least one, each at a normal, fair gap (its "when to
// jump" window is exactly the gap's own), away from stops, tall buildings, crumbling roofs and
// the secret hatch.
{
  const { LEVELS: L, levelRules: rulesFor } = require('../src/levels.js');
  let leaps = 0;
  NAMED_RULES.forEach((level) => {
    for (let seed = 1; seed <= 300; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
      const r = lv.rules;
      const where = `${level.name} seed ${seed}`;
      const fewest = r.stops.length > 1 ? 1 : 0; // (a short Endless section may not have one)
      assert.ok(lv.leaps.length >= fewest && lv.leaps.length <= r.leaps, `${where}: ${lv.leaps.length} big leaps`);
      lv.leaps.forEach((leap, k) => {
        leaps++;
        const b = lv.buildings[leap.building];
        const from = lv.buildings[leap.building - 1];
        assert.ok(b.jump.needsJump && leap.start === b.jump.start && leap.end === b.jump.end, `${where}: leap ${k} isn't an ordinary gap`);
        assert.ok((leap.end - leap.start) / r.runSpeed >= r.minJumpWindow - 1e-9, `${where}: leap ${k} isn't fair`);
        assert.ok(!b.stop && !b.tall && !from.stop && !from.tall && !b.jump.wall, `${where}: leap ${k} at a stop or tall building`);
        assert.ok(!lv.cracks.some((c) => c.building === leap.building || c.building === leap.building - 1), `${where}: leap ${k} next to a crumbling roof`);
        if (r.thingOrder) assert.ok(b.x > lv.stops[0].x, `${where}: the tutorial's leap comes before its checkpoint`);
        if (k > 0) assert.ok(b.x - lv.buildings[lv.leaps[k - 1].building].x >= r.leapSpacing, `${where}: leaps too close`);
      });
    }
  });
  console.log(`Big leaps: ${leaps} checked, all at fair gaps.`);
}

// Endless runs: sections join end to end (no overlaps, checkpoints numbered in order, each
// section starting level with the checkpoint roof before it), the speed goes up to the top
// speed and stays there, and every section has at least a few obstacles.
{
  const L2 = require('../src/levels.js');
  global.generateLevel = generateLevel;
  global.endlessRules = L2.endlessRules;
  global.LEVELS = L2.LEVELS;
  const { startEndless, addEndlessSection, ENDLESS_FEWEST_THINGS } = require('../src/endless.js');
  let sections = 0;
  for (let run = 1; run <= 40; run++) {
    const level = startEndless(run * 7777);
    while (level.sections.length < 25) addEndlessSection(level);
    sections += level.sections.length;
    const where = `Endless run ${run}`;
    for (let i = 1; i < level.buildings.length; i++) {
      const a = level.buildings[i - 1];
      const b = level.buildings[i];
      assert.ok(b.x >= a.x + a.width - 1e-6, `${where}: rooftops overlap`);
    }
    level.stops.forEach((stop, i) => assert.ok(stop.index === i && stop.type === 'checkpoint', `${where}: checkpoint ${i} is wrong`));
    // Slopes, stairs and ramps moved along with their roofs.
    level.buildings.forEach((b) => {
      if (b.shape) assert.ok(b.shape.x0 >= b.x && b.shape.xEnd <= b.x + b.width, `${where}: a slope or ramp not on its roof`);
    });
    level.sections.forEach((sec, k) => {
      assert.strictEqual(sec.speed, Math.min(L2.ENDLESS.topSpeed, L2.ENDLESS.startSpeed + L2.ENDLESS.speedStep * k), `${where}: section ${k} speed`);
      const next = level.sections[k + 1];
      const end = next ? next.startX : level.end;
      const things = level.things.filter((t) => t.x >= sec.startX && t.x < end).length;
      assert.ok(things >= ENDLESS_FEWEST_THINGS, `${where}: section ${k} has only ${things} obstacles`);
      if (k > 0) {
        // Starts level with the checkpoint roof before it, right where that roof ends.
        const first = level.buildings.find((b) => b.x === sec.startX);
        const before = level.buildings[level.buildings.indexOf(first) - 1];
        assert.ok(first && before.stop && first.top === before.top && before.x + before.width === first.x, `${where}: section ${k} doesn't follow on from its checkpoint`);
      }
    });
  }
  console.log(`Endless: ${sections} sections in 40 runs checked: joined up, speeds right, never empty, slopes and ramps in place.`);
}

// Slopes and stairs: down at step-down joins (nothing on them, time to react after), and ramps
// up to a raised ledge before a gap (the whole "when to jump" moment on the ledge, a fair jump
// from it, and time to react after landing).
{
  const { surfaceTop, latestLanding: landingOf, kickAirTime: airOf } = require('../src/levelgen.js');
  const counts = { down: 0, up: 0 };
  NAMED_RULES.forEach((level) => {
    for (let seed = 1; seed <= 300; seed++) {
      const lv = generateLevel(Object.assign(level.rules(), { seed }));
      const r = lv.rules;
      const speed = r.runSpeed;
      const react = r.landingReactTime * speed;
      const where = `${level.name} seed ${seed}`;
      if (!r.shapes) {
        assert.ok(lv.buildings.every((b) => !b.shape), `${where}: shapes in a level without them`);
        continue;
      }
      const onRoof = (i) => [...lv.things, ...lv.puddles].filter((t) => t.building === i);
      lv.buildings.forEach((b, i) => {
        const s = b.shape;
        if (!s) return;
        counts[s.dir]++;
        assert.ok(!b.stop && !b.tall, `${where}: a shape on a stop or tall building`);
        assert.ok(surfaceTop(b, s.x0) !== undefined && s.x0 >= b.x && s.xEnd <= b.x + b.width, `${where}: shape outside its roof`);
        if (s.dir === 'down') {
          const from = lv.buildings[i - 1];
          assert.ok(from.x + from.width === b.x && s.y0 === from.top && s.y1 === b.top && s.x0 === b.x, `${where}: a down slope not at a step-down join`);
          onRoof(i).forEach((t) => assert.ok(t.x >= s.xEnd + react - 1, `${where}: ${t.type} too soon after a slope`));
        } else {
          const next = lv.buildings[i + 1];
          const ledge = { x: b.x, width: b.width, top: s.y1 };
          assert.ok(b.edgeTop === s.y1 && s.xEnd === b.x + b.width && s.y1 < b.top, `${where}: a ramp that doesn't end in a raised ledge`);
          // The jump from the ledge is fair, and is the one the game uses.
          const w = jumpWindow(ledge, next, speed, lv.physics);
          assert.ok(w && w.needsJump && (w.end - w.start) / speed >= r.minJumpWindow - 1e-9, `${where}: unfair jump from a ledge`);
          assert.ok(next.jump.start === w.start && next.jump.end === w.end, `${where}: the jump from a ledge isn't the one stored`);
          // The whole moment to jump is on the raised ledge.
          assert.ok(s.x1 <= w.start, `${where}: you could jump before reaching the ledge`);
          // Nothing on the ramp or ledge, and time to react after landing on the next roof.
          onRoof(i).forEach((t) => {
            const end = t.x + t.width + (t.type === 'tallWall' ? airOf(t, r, lv.physics) * speed : 0);
            assert.ok(end <= s.x0 - react + 1, `${where}: ${t.type} too near a ramp`);
          });
          const landing = landingOf(ledge, next, speed, lv.physics);
          onRoof(i + 1).forEach((t) => assert.ok(t.x >= landing + react - 1, `${where}: ${t.type} too soon after jumping from a ledge`));
          assert.ok(!lv.chips.some((c) => c.kind === 'gap' && c.building === i + 1) && !lv.leaps.some((l) => l.building === i + 1), `${where}: a ramp before a chip gap or a big leap`);
        }
        assert.ok(!lv.cracks.some((c) => c.building === i), `${where}: a shape on a crumbling roof`);
      });
    }
  });
  console.log(`Slopes and stairs: ${counts.down} down and ${counts.up} ramps up checked.`);
}
