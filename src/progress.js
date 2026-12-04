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

// Forget all progress: levels finished, best times, data chips, the tips you've already
// learned, and which questions have been asked. (Settings like controls and volume are kept: they're saved separately.)
function clearProgress() {
  try {
    localStorage.removeItem(PROGRESS_KEY);
    // The question history too (which questions have been asked), so they all come round again.
    localStorage.removeItem('neonRooftops.knowledgeAsked');
    localStorage.removeItem('neonRooftops.mathsAsked');
  } catch (e) {
    // Nothing saved anyway.
  }
}

// Endless mode: unlocked by finishing the last level. The title screen says
// "Endless unlocked!" once (endlessAnnounced), and your best distance (metres) is saved.
function endlessUnlocked() {
  return !!loadProgress().endlessUnlocked || testingUnlockAll();
}

// The Endless leaderboard: the top runs for each difficulty, on this device.
// Each run: { name, metres, date }. (A best saved before leaderboards existed counts as Normal.)
const LEADERBOARD_SIZE = 10;

function endlessLeaderboard(difficulty = currentDifficulty().key) {
  const progress = loadProgress();
  const boards = progress.endlessBoards || {};
  if (!boards.normal && progress.endlessBest) boards.normal = [{ name: 'You', metres: progress.endlessBest, date: '' }];
  return boards[difficulty] || [];
}

function endlessBest(difficulty = currentDifficulty().key) {
  const board = endlessLeaderboard(difficulty);
  return board.length ? board[0].metres : 0;
}

// Add a run to the leaderboard. Returns its place (1 = top), or 0 if it didn't make the top 10.
function addToLeaderboard(name, metres, difficulty = currentDifficulty().key) {
  const progress = loadProgress();
  progress.endlessBoards = progress.endlessBoards || {};
  const board = endlessLeaderboard(difficulty).slice();
  const run = { name, metres, date: new Date().toISOString().slice(0, 10) };
  board.push(run);
  board.sort((a, b) => b.metres - a.metres);
  const kept = board.slice(0, LEADERBOARD_SIZE);
  progress.endlessBoards[difficulty] = kept;
  saveProgress(progress);
  return kept.indexOf(run) + 1;
}

// The Endless runner colour: unlocked by collecting enough gold chips in one Endless run.
// (Gold chips don't count towards the other colours.)
function endlessColourUnlocked() {
  return !!loadProgress().endlessColour;
}

function unlockEndlessColour() {
  const progress = loadProgress();
  progress.endlessColour = true;
  saveProgress(progress);
}

// Call when a level is finished. Unlocks the next one and keeps the best time.
// Returns true if this was a new best time.
function completeLevel(levelIndex, seconds) {
  const progress = loadProgress();
  progress.unlocked = Math.max(progress.unlocked, Math.min(levelIndex + 2, LEVELS.length));
  if (levelIndex === LEVELS.length - 1) progress.endlessUnlocked = true; // the last level unlocks Endless
  if (!progress.completed.includes(levelIndex)) progress.completed.push(levelIndex);
  const best = progress.bestTimes[levelIndex];
  const newBest = best === undefined || seconds < best;
  if (newBest) progress.bestTimes[levelIndex] = seconds;
  saveProgress(progress);
  return newBest;
}

// Data chips: which ones you've ever found, for each level (and its seed, in case it
// changes). Each chip counts once, ever.
function chipKey(levelIndex, seed) {
  return `${levelIndex}:${seed}`;
}

function chipsFound(levelIndex, seed) {
  const found = loadProgress().chips || {};
  return found[chipKey(levelIndex, seed)] || [];
}

// Remember a chip. Returns true if it's the first time it's been found.
function rememberChip(levelIndex, seed, id) {
  const progress = loadProgress();
  progress.chips = progress.chips || {};
  const key = chipKey(levelIndex, seed);
  const list = progress.chips[key] || [];
  if (list.includes(id)) return false;
  progress.chips[key] = list.concat(id);
  saveProgress(progress);
  return true;
}

// All the chips you've ever found, in every level (this unlocks runner colours).
// Only the levels as they are now count (if a level changes, its old chips don't).
function totalChipsFound() {
  return LEVELS.reduce((sum, level, i) => sum + chipsFound(i, level.seed).length, 0);
}

// Secret rooms: the tip ("Slide into it!") shows until you've found one.
function rememberSecretRoom() {
  const progress = loadProgress();
  progress.secretRooms = (progress.secretRooms || 0) + 1;
  saveProgress(progress);
}

function secretRoomFound() {
  return (loadProgress().secretRooms || 0) > 0;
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
