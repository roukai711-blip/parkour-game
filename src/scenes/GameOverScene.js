// Neon Rooftops: the "Caught!" and "Run over!" screens.
// Levels 2 to 5: shown when the drone swarm catches you. Try the level again from the
// start, or go back to the level select. Chips you found still count: they're saved as
// soon as you find them.
// Endless: shown when the run ends (caught, or down with no revive left), with how far you
// ran, your best distance and how many checkpoints you reached.

class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  // data: { levelIndex, metres (how far you ran), caught (by the swarm),
  //         endless, best, newBest, checkpoints (Endless only) }
  init(data) {
    this.levelIndex = data.levelIndex || 0;
    this.metres = data.metres || 0;
    this.caught = data.caught !== false;
    this.endless = !!data.endless;
    this.best = data.best || 0;
    this.newBest = !!data.newBest;
    this.checkpoints = data.checkpoints || 0;
    this.gold = data.gold || 0;
    this.name = data.name || '';
    this.place = data.place || 0; // where this run came on the leaderboard (0 = not in the top 10)
    this.difficulty = data.difficulty || currentDifficulty();
  }

  create() {
    setMusicMood(this, 'calm');
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.65).setOrigin(0, 0).setInteractive();
    // (Endless: a wider panel, with room for the leaderboard.)
    if (this.endless) drawPanel(this, 90, 60, GAME_WIDTH - 180, GAME_HEIGHT - 120, 0xff3b5c);
    else drawPanel(this, 190, 70, GAME_WIDTH - 380, GAME_HEIGHT - 140, 0xff3b5c);

    if (this.endless) {
      this.showEndless();
      return;
    }
    const title = this.add
      .text(GAME_WIDTH / 2, 140, 'Caught!', uiFont(64, '#ff3b5c'))
      .setOrigin(0.5)
      .setShadow(0, 0, '#ff3b5c', 16, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add.text(GAME_WIDTH / 2, 205, 'The drone swarm caught up with you.', uiFont(24, COLORS.white, false)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 245, `You ran ${this.metres} m. Any chips you found are saved.`, uiFont(20, '#c8d8e0', false)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 290, 'Tip: choose "Distract swarm" at a checkpoint to send it back!', uiFont(18, '#ff9be9', false)).setOrigin(0.5);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2 - 120, 385, 200, 66, 'Try again', () => this.tryAgain());
    this.buttons.add(GAME_WIDTH / 2 + 120, 385, 200, 66, 'Levels', () => this.toLevels());
  }

  // Endless: how far you got, and the leaderboard.
  showEndless() {
    const left = 300; // the run on the left, the leaderboard on the right
    const title = this.add
      .text(left, 125, this.caught ? 'Caught!' : 'Run over!', uiFont(52, '#ff3b5c'))
      .setOrigin(0.5)
      .setShadow(0, 0, '#ff3b5c', 16, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add.text(left, 172, this.caught ? 'The drone swarm caught you.' : 'No revive left.', uiFont(20, COLORS.white, false)).setOrigin(0.5);
    this.add.text(left, 225, `${this.metres} m`, uiFont(52, COLORS.neonCyan)).setOrigin(0.5).setShadow(0, 0, COLORS.neonCyan, 10, true, true);
    const best = this.newBest ? '★ New best! ★' : `Best: ${this.best} m`;
    this.add.text(left, 272, best, uiFont(22, this.newBest ? COLORS.neonYellow : '#c8d8e0')).setOrigin(0.5);
    this.add.text(left, 304, `Checkpoints: ${this.checkpoints}   ·   Gold chips: ${this.gold}`, uiFont(17, '#c8d8e0', false)).setOrigin(0.5);
    if (this.newBest) playSound(this, 'reward', 0.7);
    drawLeaderboard(this, 655, 105, this.difficulty, this.place);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2 - 120, 400, 200, 62, 'Try again', () => this.tryAgain());
    this.buttons.add(GAME_WIDTH / 2 + 120, 400, 200, 62, 'Levels', () => this.toLevels());
  }

  tryAgain() {
    this.scene.stop();
    // (Endless: a fresh run, with a new layout.)
    this.scene.get('RunScene').scene.restart(this.endless ? { endless: true, name: this.name } : { levelIndex: this.levelIndex });
  }

  toLevels() {
    this.scene.stop('RunScene');
    this.scene.start('LevelSelectScene');
  }
}

// The Endless leaderboard for a difficulty (top 10 on this device), drawn with its top-middle
// at x, y. highlight: the place (1 = top) to light up, for the run just finished.
function drawLeaderboard(scene, x, y, difficulty, highlight = 0, scale = 1) {
  const board = endlessLeaderboard(difficulty.key);
  const px = (n) => Math.round(n * scale); // (bigger on the Top runs screen)
  scene.add.text(x, y, `Top runs · ${difficulty.name}`, uiFont(px(22), COLORS.neonYellow)).setOrigin(0.5);
  if (!board.length) {
    scene.add.text(x, y + px(60), 'No runs yet.\nBe the first!', uiFont(px(18), '#c8d8e0', false)).setOrigin(0.5);
    return;
  }
  board.forEach((run, i) => {
    const rowY = y + px(32) + i * px(22);
    const lit = i + 1 === highlight;
    const colour = lit ? COLORS.neonYellow : i === 0 ? COLORS.neonCyan : COLORS.white;
    scene.add.text(x - px(150), rowY, `${i + 1}.`, uiFont(px(16), colour, lit)).setOrigin(0, 0.5);
    scene.add.text(x - px(122), rowY, run.name, uiFont(px(16), colour, lit)).setOrigin(0, 0.5);
    scene.add.text(x + px(82), rowY, `${run.metres} m`, uiFont(px(16), colour, lit)).setOrigin(1, 0.5);
    scene.add.text(x + px(94), rowY, shortDate(run.date), uiFont(px(13), lit ? COLORS.neonYellow : '#8f7fb8', false)).setOrigin(0, 0.5);
  });
}

// "2026-12-04" -> "4 Dec" (and nothing for runs saved before dates were kept).
function shortDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
  if (!m) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${+m[3]} ${months[+m[2] - 1]}`;
}
