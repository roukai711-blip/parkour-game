// Neon Rooftops: the break-in screen.
// A locked security gate blocks the way. A puzzle appears on the right of the
// screen, while the runner is shown hacking the lock on the left.
// Solving the puzzle opens the gate. There's no way to fail: take your time.
//
// The puzzle is picked at random from the list below, and the same type is
// never picked twice in a row.

const PUZZLES = {
  memory: { make: (scene, area, solved) => new MemoryPuzzle(scene, area, solved), title: 'Match the pairs to hack the lock' },
};

// Pick a puzzle type at random, but not the same as last time (if there's a choice).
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

class BreakInScene extends Phaser.Scene {
  constructor() {
    super('BreakInScene');
  }

  // data: { type (optional: a puzzle type to use), onDone() }
  init(data) {
    this.onDone = data.onDone;
    this.type = data.type || pickPuzzle(Object.keys(PUZZLES), lastPuzzleType());
    rememberPuzzleType(this.type);
  }

  create() {
    // The panel sits on the right, leaving the runner and the gate visible on the left.
    const panel = { x: 330, y: 40, width: GAME_WIDTH - 360, height: GAME_HEIGHT - 70 };
    this.add.rectangle(panel.x - 20, 0, GAME_WIDTH - panel.x + 20, GAME_HEIGHT, 0x07030f, 0.45).setOrigin(0, 0).setInteractive();
    const g = this.add.graphics();
    g.fillStyle(0x0d1a33, 0.95).fillRoundedRect(panel.x, panel.y, panel.width, panel.height, 20);
    g.lineStyle(4, 0x4fff8a, 0.3).strokeRoundedRect(panel.x - 4, panel.y - 4, panel.width + 8, panel.height + 8, 22);
    g.lineStyle(2, 0x4fff8a, 1).strokeRoundedRect(panel.x, panel.y, panel.width, panel.height, 20);

    const font = (size, color) => ({ fontFamily: 'Arial, sans-serif', fontSize: size + 'px', fontStyle: 'bold', color, align: 'center' });
    this.add.text(panel.x + panel.width / 2, panel.y + 34, 'BREAK IN!', font(34, '#4fff8a')).setOrigin(0.5).setShadow(0, 0, '#4fff8a', 10, true, true);
    this.add.text(panel.x + panel.width / 2, panel.y + 74, PUZZLES[this.type].title, font(22, COLORS.white)).setOrigin(0.5);

    const area = { x: panel.x + 20, y: panel.y + 100, width: panel.width - 40, height: panel.height - 120 };
    this.puzzle = PUZZLES[this.type].make(this, area, () => this.solved());

    // Keyboard: passed on to the puzzle.
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown', (event) => {
        if (!event.repeat && this.puzzle.key) this.puzzle.key(event.key);
      });
    }
  }

  solved() {
    const cx = 330 + (GAME_WIDTH - 360) / 2;
    const text = this.add
      .text(cx, GAME_HEIGHT / 2, 'UNLOCKED!', { fontFamily: 'Arial, sans-serif', fontSize: '64px', fontStyle: 'bold', color: '#4fff8a' })
      .setOrigin(0.5)
      .setShadow(0, 0, '#4fff8a', 16, true, true)
      .setScale(0.3);
    this.tweens.add({ targets: text, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(1100, () => {
      this.scene.stop();
      this.onDone();
    });
  }
}
