// Neon Rooftops: the ending.
// Shown after finishing the last level. The sun comes up over the city, fireworks go off
// (gently: small bursts, no flashing), the runner runs along the rooftop in your chosen
// colours, and your totals for the whole game are shown.

class EndingScene extends Phaser.Scene {
  constructor() {
    super('EndingScene');
  }

  create() {
    setMusicMood(this, 'calm');
    playSound(this, 'complete', 0.8);

    // Sunrise over the city, after the storm.
    const sky = { top: 0x2a1650, bottom: 0xff9a5c, sun: 0xffd36b, moonY: 330, stars: 12 };
    drawNightSky(this, sky);
    this.skyline = drawSkyline(this, sky);
    this.skyline.forEach((layer) => layer.picture.setDepth(0));

    // The rooftop, with the runner running on the spot while the city drifts past.
    const roofY = 470;
    makeFacadeTexture(this);
    this.roof = this.add.tileSprite(0, roofY, GAME_WIDTH, GAME_HEIGHT - roofY, 'facade').setOrigin(0, 0);
    this.add.rectangle(0, roofY, GAME_WIDTH, 3, COLORS.roofEdge, 1).setOrigin(0, 0);
    this.runner = this.add.sprite(150, roofY, currentRunnerTexture(), 0).setOrigin(0.5, 1).setScale(1.4);
    this.scroll = 0;

    // The words.
    const title = this.add
      .text(GAME_WIDTH / 2, 70, 'You beat Neon Rooftops!', uiFont(50, COLORS.neonYellow))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonYellow, 16, true, true)
      .setScale(0.3);
    this.tweens.add({ targets: title, scale: 1, duration: 600, ease: 'Back.easeOut' });
    this.add
      .text(GAME_WIDTH / 2, 122, 'From dusk to the storm, every rooftop is yours.', uiFont(22, COLORS.white, false))
      .setOrigin(0.5)
      .setShadow(0, 2, '#000000', 6, true, true);

    // Totals for the whole game.
    const progress = loadProgress();
    const chipsTotal = LEVELS.reduce((sum, level, i) => sum + chipTotal(generateLevel(levelRules(i), runnerPhysics())), 0);
    const found = totalChipsFound();
    const colours = RUNNER_STYLES.filter((s) => styleUnlocked(s, found)).length;
    const times = LEVELS.map((level, i) => progress.bestTimes[i]);
    const allTimes = times.every((t) => t !== undefined);
    const lines = [
      ['Data chips found', `${found} / ${chipsTotal}`],
      ['Runner colours unlocked', `${colours} / ${RUNNER_STYLES.length}`],
      ['All levels, best times added up', allTimes ? formatTime(times.reduce((a, b) => a + b, 0)) : '–'],
    ];
    const panel = this.add.graphics();
    panel.fillStyle(0x1a0d33, 0.85).fillRoundedRect(GAME_WIDTH / 2 - 270, 160, 540, 135, 18);
    panel.lineStyle(2, 0xffe14f, 0.8).strokeRoundedRect(GAME_WIDTH / 2 - 270, 160, 540, 135, 18);
    lines.forEach(([label, value], i) => {
      const y = 192 + i * 36;
      this.add.text(GAME_WIDTH / 2 + 40, y, label, uiFont(22, COLORS.white, false)).setOrigin(1, 0.5);
      this.add.text(GAME_WIDTH / 2 + 70, y, value, uiFont(24, COLORS.neonCyan)).setOrigin(0, 0.5);
    });
    const more = found < chipsTotal ? 'Can you find every data chip?' : 'Every data chip found. Legendary!';
    this.add.text(GAME_WIDTH / 2, 318, more, uiFont(20, '#ff9be9')).setOrigin(0.5).setShadow(0, 2, '#000000', 6, true, true);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2 - 120, 375, 200, 58, 'Credits', () => this.openCredits());
    this.buttons.add(GAME_WIDTH / 2 + 120, 375, 200, 58, 'Title screen', () => this.scene.start('TitleScene'));

    // Fireworks every so often.
    this.time.addEvent({ delay: 700, loop: true, callback: () => this.firework() });
    this.firework();
  }

  // A small burst of neon sparks somewhere in the sky.
  firework() {
    const x = Phaser.Math.Between(80, GAME_WIDTH - 80);
    const y = Phaser.Math.Between(60, 250);
    const color = Phaser.Utils.Array.GetRandom([0xff4fd8, 0x4ff3ff, 0xffe14f, 0x4fff8a]);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const spark = this.add.circle(x, y, 3, color).setDepth(1);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * Phaser.Math.Between(40, 70),
        y: y + Math.sin(angle) * Phaser.Math.Between(40, 70) + 20,
        alpha: 0,
        duration: 900,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }
    if (Math.random() < 0.5) playSound(this, 'shieldPop', 0.25);
  }

  openCredits() {
    this.buttons.enabled = false;
    this.scene.launch('CreditsScene', { onClose: () => (this.buttons.enabled = true) });
  }

  update(time, deltaMs) {
    this.scroll += (deltaMs / 1000) * 120;
    scrollSkyline(this.skyline, this.scroll * 3);
    this.roof.tilePositionX = this.scroll * 3;
    this.runner.setFrame(Math.floor(this.scroll / 8) % 8);
  }
}
