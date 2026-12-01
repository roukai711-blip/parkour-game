// Neon Rooftops: the levels.
// Each level is just a seed (the starting number for its randomness) plus a few
// rule changes. The level generator (levelgen.js) builds the rest.

const LEVELS = [
  {
    name: 'Level 1',
    seed: 1,
    rules: { runSpeed: TUNING.runSpeed },
  },
];

// Work out the rules for a level. For testing, you can try any seed by adding
// ?seed=123 to the end of the web address.
function levelRules(levelIndex) {
  const level = LEVELS[levelIndex];
  const rules = Object.assign({ seed: level.seed }, level.rules);
  const fromAddress = new URLSearchParams(window.location.search).get('seed');
  if (fromAddress && /^\d+$/.test(fromAddress)) rules.seed = Number(fromAddress);
  return rules;
}

// The runner's physics, for the generator's "is every jump possible?" checks.
function runnerPhysics() {
  return { gravity: TUNING.gravity, jumpSpeed: TUNING.jumpSpeed, playerWidth: TUNING.playerWidth };
}
