// Neon Rooftops: saved progress.
// Which levels are unlocked, which are finished, and your best times. It's saved in
// the browser ("localStorage"), so it's still there after closing and reopening the page.
// (If the browser won't let us save, for example in a private window, the game
// still works: it just forgets when you close it.)

const PROGRESS_KEY = 'neonRooftops.progress';

function loadProgress() {
  const fresh = { unlocked: 1, completed: [], bestTimes: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY));
    if (saved && typeof saved.unlocked === 'number') return Object.assign(fresh, saved);
  } catch (e) {
    // Nothing saved yet, or saving isn't allowed.
  }
  return fresh;
}

function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch (e) {
    // Not saved: the game still works.
  }
}

// Call when a level is finished. Unlocks the next one and keeps the best time.
// Returns true if this was a new best time.
function completeLevel(levelIndex, seconds) {
  const progress = loadProgress();
  progress.unlocked = Math.max(progress.unlocked, Math.min(levelIndex + 2, LEVELS.length));
  if (!progress.completed.includes(levelIndex)) progress.completed.push(levelIndex);
  const best = progress.bestTimes[levelIndex];
  const newBest = best === undefined || seconds < best;
  if (newBest) progress.bestTimes[levelIndex] = seconds;
  saveProgress(progress);
  return newBest;
}

// Wall-jumps: the teaching tip shows until you've kicked up a few walls.
const WALL_KICKS_TO_LEARN = 3;

function countWallKick() {
  const progress = loadProgress();
  progress.wallKicks = (progress.wallKicks || 0) + 1;
  saveProgress(progress);
}

function wallJumpsLearned() {
  return (loadProgress().wallKicks || 0) >= WALL_KICKS_TO_LEARN;
}

// 75 seconds -> "1:15"
function formatTime(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}
