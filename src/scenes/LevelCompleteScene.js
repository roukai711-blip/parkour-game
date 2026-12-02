// Neon Rooftops: the "Level complete!" screen.
// Shows how the run went, with buttons for what to do next.

class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelCompleteScene');
  }

  // data: { levelIndex, stats: { startTime, questionsRight, questionsAsked, timesDown } }
  init(data) {
    this.levelIndex = data.levelIndex || 0;
    this.stats = data.stats;
  }

  create() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.6).setOrigin(0, 0).setInteractive();
    drawPanel(this, 150, 50, GAME_WIDTH - 300, GAME_HEIGHT - 100, 0xffe14f);

    const title = this.add
      .text(GAME_WIDTH / 2, 110, 'Level complete!', uiFont(54, COLORS.neonYellow))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonYellow, 14, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add.text(GAME_WIDTH / 2, 160, LEVELS[this.levelIndex].name + ': you reached the safehouse', uiFont(22, '#c8d8e0', false)).setOrigin(0.5);

    // How the run went.
    const s = this.stats;
    const seconds = Math.round((Date.now() - s.startTime) / 1000);
    const time = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    const lines = [
      ['Time', time],
      ['Questions answered right', `${s.questionsRight} of ${s.questionsAsked}`],
      ['Times down', String(s.timesDown)],
    ];
    lines.forEach(([label, value], i) => {
      const y = 220 + i * 44;
      this.add.text(GAME_WIDTH / 2 - 20, y, label, uiFont(24, COLORS.white, false)).setOrigin(1, 0.5);
      this.add.text(GAME_WIDTH / 2 + 20, y, value, uiFont(26, COLORS.neonCyan)).setOrigin(0, 0.5);
    });

    // What next?
    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2, 420, 260, 70, 'Play again', () => this.playAgain());
  }

  playAgain() {
    this.scene.stop();
    this.scene.get('RunScene').scene.restart({ levelIndex: this.levelIndex });
  }
}
