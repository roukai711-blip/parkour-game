// Neon Rooftops: picks which puzzle each break-in uses.
// It's random, but never the same type twice in a row (when there's a choice).

function pickPuzzle(types, last, random = Math.random) {
  const choices = types.length > 1 ? types.filter((t) => t !== last) : types;
  return choices[Math.floor(random() * choices.length)];
}

// The last puzzle type is remembered in the browser, so it isn't repeated even
// after closing the game. (If the browser won't let us save, that's fine too.)
function lastPuzzleType() {
  try {
    return localStorage.getItem('neonRooftops.lastPuzzle');
  } catch (e) {
    return null;
  }
}

function rememberPuzzleType(type) {
  try {
    localStorage.setItem('neonRooftops.lastPuzzle', type);
  } catch (e) {
    // Not saved: the game still works.
  }
}

// Let Node.js (used for the tests) load this file too. Browsers ignore this.
if (typeof module !== 'undefined') {
  module.exports = { pickPuzzle };
}
