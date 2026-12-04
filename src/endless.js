// Neon Rooftops: Endless mode — building the rooftops a section at a time.
// Each section is made by the level generator with that section's rules (see endlessRules in
// levels.js): a short runway, then running, then a checkpoint. Sections are joined end to end:
// each starts level with the checkpoint roof before it, so there's no jump between them.
// The same fairness rules apply as in the levels, so every jump, wall and hazard is possible.

// Make Endless section k, starting at x = startX on a roof at height startTop.
// A section with hardly any obstacles would be dull, so those are made again (with the next
// seed along): every section has at least ENDLESS_FEWEST_THINGS.
const ENDLESS_FEWEST_THINGS = 3;

function makeEndlessSection(k, runSeed, startX, startTop, physics) {
  const rules = endlessRules(k, runSeed, startTop);
  let section = generateLevel(rules, physics);
  for (let tries = 1; tries < 10 && section.things.length < ENDLESS_FEWEST_THINGS; tries++) {
    section = generateLevel(Object.assign({}, rules, { seed: rules.seed + tries * 7919 }), physics);
  }
  section.k = k;
  section.startX = startX;
  return section;
}

// Start an Endless run: section 0 (and 1, so there's always plenty ahead).
function startEndless(runSeed, physics) {
  const level = makeEndlessSection(0, runSeed, 0, 420, physics);
  level.chips.forEach((c) => (c.gold = true)); // Endless chips are gold
  level.endless = true;
  level.runSeed = runSeed;
  level.sections = [{ k: 0, startX: 0, speed: level.rules.runSpeed }];
  addEndlessSection(level, physics);
  return level;
}

// Add the next section onto the end of an Endless level. Everything in it moves along to
// where it goes (x, which building it's on, which stop it is), and it's added to the level's
// lists. Returns what was added, so the running screen can add it to what it's drawing.
function addEndlessSection(level, physics) {
  const k = level.sections.length;
  const lastStop = level.stops[level.stops.length - 1];
  const section = makeEndlessSection(k, level.runSeed, level.end, lastStop.top, physics);
  const dx = level.end;
  const firstBuilding = level.buildings.length;
  const firstThing = level.things.length;
  const firstChip = level.chips.length;
  const move = (item) => Object.assign({}, item, { x: item.x + dx });
  const window = (w) => w && Object.assign({}, w, { start: w.start === null ? null : w.start + dx, end: w.end === null ? null : w.end + dx });

  const added = { buildings: [], things: [], chips: [], puddles: [], cracks: [], leaps: [], stops: [] };
  section.buildings.forEach((b) => {
    const moved = Object.assign(move(b), { jump: window(b.jump) });
    if (b.shape) moved.shape = Object.assign({}, b.shape, { x0: b.shape.x0 + dx, x1: b.shape.x1 + dx, xEnd: b.shape.xEnd + dx });
    if (b.stop) {
      moved.stop = Object.assign({}, b.stop, { x: b.stop.x + dx, index: level.stops.length });
      level.stops.push(moved.stop);
      added.stops.push(moved.stop);
    }
    level.buildings.push(moved);
    added.buildings.push(moved);
  });
  section.things.forEach((t) => {
    const moved = Object.assign(move(t), { building: t.building + firstBuilding });
    level.things.push(moved);
    added.things.push(moved);
  });
  section.chips.forEach((c) => {
    // Endless chips are gold: they only count towards the Endless runner colour.
    const moved = Object.assign(move(c), { id: c.id + firstChip, building: c.building + firstBuilding, gold: true });
    if (c.of !== undefined) moved.of = c.of + firstThing;
    level.chips.push(moved);
    added.chips.push(moved);
  });
  section.puddles.forEach((p) => {
    const moved = Object.assign(move(p), { building: p.building + firstBuilding });
    level.puddles.push(moved);
    added.puddles.push(moved);
  });
  section.cracks.forEach((c) => {
    const moved = Object.assign(move(c), { building: c.building + firstBuilding, jump: window(c.jump) });
    level.cracks.push(moved);
    added.cracks.push(moved);
  });
  section.leaps.forEach((l) => {
    const moved = Object.assign({}, l, { building: l.building + firstBuilding, start: l.start + dx, end: l.end + dx });
    level.leaps.push(moved);
    added.leaps.push(moved);
  });
  level.end = dx + section.end;
  level.sections.push({ k, startX: dx, speed: section.rules.runSpeed });
  return added;
}

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') module.exports = { startEndless, addEndlessSection, ENDLESS_FEWEST_THINGS };
