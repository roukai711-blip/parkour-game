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
  }

  create() {
    setMusicMood(this, 'calm');
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.65).setOrigin(0, 0).setInteractive();
    drawPanel(this, 190, 70, GAME_WIDTH - 380, GAME_HEIGHT - 140, 0xff3b5c);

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

  // Endless: how far you got.
  showEndless() {
    const title = this.add
      .text(GAME_WIDTH / 2, 130, this.caught ? 'Caught!' : 'Run over!', uiFont(60, '#ff3b5c'))
      .setOrigin(0.5)
      .setShadow(0, 0, '#ff3b5c', 16, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add
      .text(GAME_WIDTH / 2, 185, this.caught ? 'The drone swarm caught up with you.' : 'You went down with no revive left.', uiFont(22, COLORS.white, false))
      .setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 240, `${this.metres} m`, uiFont(52, COLORS.neonCyan)).setOrigin(0.5).setShadow(0, 0, COLORS.neonCyan, 10, true, true);
    const best = this.newBest ? '★ New best! ★' : `Best: ${this.best} m`;
    this.add.text(GAME_WIDTH / 2, 288, best, uiFont(24, this.newBest ? COLORS.neonYellow : '#c8d8e0')).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 322, `Checkpoints reached: ${this.checkpoints}   ·   Gold chips: ${this.gold}`, uiFont(20, '#c8d8e0', false)).setOrigin(0.5);
    if (this.newBest) playSound(this, 'reward', 0.7);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2 - 120, 395, 200, 66, 'Try again', () => this.tryAgain());
    this.buttons.add(GAME_WIDTH / 2 + 120, 395, 200, 66, 'Levels', () => this.toLevels());
  }

  tryAgain() {
    this.scene.stop();
    // (Endless: a fresh run, with a new layout.)
    this.scene.get('RunScene').scene.restart(this.endless ? { endless: true } : { levelIndex: this.levelIndex });
  }

  toLevels() {
    this.scene.stop('RunScene');
    this.scene.start('LevelSelectScene');
  }
}
