// Neon Rooftops: the Endless leaderboards ("Top runs"): the top 10 runs on this device for
// each difficulty, with names, distances and dates. Tabs switch between Easy, Normal and Hard.

class TopRunsScene extends Phaser.Scene {
  constructor() {
    super('TopRunsScene');
  }

  // data: { difficulty } — which tab to show (the current difficulty to start with).
  init(data) {
    this.tab = (data && data.difficulty) || currentDifficulty().key;
  }

  create() {
    drawNightSky(this, ENDLESS.sky);
    drawSkyline(this, ENDLESS.sky).forEach((layer) => layer.picture.setDepth(0));
    drawPanel(this, 170, 20, GAME_WIDTH - 340, GAME_HEIGHT - 40, 0xffe14f);
    this.add
      .text(GAME_WIDTH / 2, 60, '🏆 Top runs', uiFont(40, COLORS.neonYellow))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonYellow, 12, true, true);

    this.buttons = new ButtonGroup(this);
    // The tabs.
    DIFFICULTY_ORDER.forEach((key, i) => {
      const on = key === this.tab;
      this.buttons.add(GAME_WIDTH / 2 + (i - 1) * 140, 112, 128, 44, (on ? '✓ ' : '') + DIFFICULTY[key].name, () => this.scene.restart({ difficulty: key }), {
        size: 20,
        color: on ? 0x4fff8a : 0x4ff3ff,
      });
    });
    drawLeaderboard(this, GAME_WIDTH / 2 - 20, 158, Object.assign({ key: this.tab }, DIFFICULTY[this.tab]), 0, 1.2);
    this.buttons.add(GAME_WIDTH / 2, 492, 180, 46, '‹ Back', () => this.scene.start('LevelSelectScene'), { size: 22 });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.scene.start('LevelSelectScene'));
  }
}
