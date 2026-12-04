// Checks the runner colour styles: each one is different, unlocks at a sensible total,
// and only swaps colours that are really in the runner's picture.
// Run it from the project folder with:   node tests/styles.test.js

const assert = require('assert');
const { RUNNER_STYLES, RUNNER_PARTS } = require('../src/styles.js');

assert.strictEqual(RUNNER_STYLES[0].chips, 0, 'the first style is free');
const ids = new Set();
RUNNER_STYLES.forEach((style, i) => {
  assert(!ids.has(style.id), `two styles called ${style.id}`);
  ids.add(style.id);
  // (The Endless colour is unlocked by gold chips in Endless instead, checked below.)
  if (i > 0 && !style.endless) assert(style.chips > RUNNER_STYLES[i - 1].chips, `${style.name} should need more chips than the one before`);
  Object.keys(RUNNER_PARTS).forEach((part) => {
    if (!style[part]) return;
    assert.strictEqual(style[part].length, RUNNER_PARTS[part].length, `${style.name}: wrong number of ${part} colours`);
    style[part].forEach((c) => assert(c.length === 3 && c.every((v) => v >= 0 && v <= 255), `${style.name}: bad colour`));
  });
});
// Every style can be unlocked with the chips in all the levels.
const { generateLevel, chipTotal } = require('../src/levelgen.js');
const { LEVELS, levelRules } = require('../src/levels.js');
const mostChips = LEVELS.reduce((sum, level, i) => sum + chipTotal(generateLevel(levelRules(i))), 0);
const chipStyles = RUNNER_STYLES.filter((s) => !s.endless);
assert(chipStyles[chipStyles.length - 1].chips <= mostChips, 'the last style needs more chips than there are');
// The Endless colour: exactly one, last, and it needs more gold chips than there are sections
// before the hardest settings (so you have to keep going after the run stops getting harder).
const { ENDLESS } = require('../src/levels.js');
const endless = RUNNER_STYLES.filter((s) => s.endless);
assert(endless.length === 1 && RUNNER_STYLES[RUNNER_STYLES.length - 1] === endless[0], 'one Endless colour, at the end');
assert(ENDLESS.goldForColour > ENDLESS.hardestAt + 1, 'the Endless colour should need you to go past the hardest section');
console.log(`Styles: ${RUNNER_STYLES.length} checked, unlocking at ${chipStyles.map((s) => s.chips).join(', ')} (of ${mostChips} chips), plus Endless at ${ENDLESS.goldForColour} gold chips in one run.`);
