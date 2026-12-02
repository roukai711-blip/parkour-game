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
  if (i > 0) assert(style.chips > RUNNER_STYLES[i - 1].chips, `${style.name} should need more chips than the one before`);
  Object.keys(RUNNER_PARTS).forEach((part) => {
    if (!style[part]) return;
    assert.strictEqual(style[part].length, RUNNER_PARTS[part].length, `${style.name}: wrong number of ${part} colours`);
    style[part].forEach((c) => assert(c.length === 3 && c.every((v) => v >= 0 && v <= 255), `${style.name}: bad colour`));
  });
});
// Every style can be unlocked: 7 chips on the route + 3 in the secret room, in each of 3 levels.
const mostChips = 3 * 10;
assert(RUNNER_STYLES[RUNNER_STYLES.length - 1].chips <= mostChips, 'the last style needs more chips than there are');
console.log(`Styles: ${RUNNER_STYLES.length} checked, unlocking at ${RUNNER_STYLES.map((s) => s.chips).join(', ')}.`);
