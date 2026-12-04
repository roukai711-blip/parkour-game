// Neon Rooftops: the title screen.
// The game's name in neon, the runner running across a rooftop, and the main buttons.

class TitleScene extends Phaser.Scene {
  constructor() {
    super('TitleScene');
  }

  create() {
    setMusicMood(this, 'calm');
    // Level 1's sky, with the moon low down, rising behind the city.
    const sky = Object.assign({}, LEVELS[0].sky, { moonY: 330 });
    drawNightSky(this, sky);
    this.skyline = drawSkyline(this, sky);
    this.skyline.forEach((layer) => layer.picture.setDepth(0));

    // A rooftop strip along the bottom, with the runner running on the spot
    // while the city drifts past.
    const roofY = 470;
    makeFacadeTexture(this);
    this.roof = this.add.tileSprite(0, roofY, GAME_WIDTH, GAME_HEIGHT - roofY, 'facade').setOrigin(0, 0);
    this.add.rectangle(0, roofY - 3, GAME_WIDTH, 6, COLORS.roofEdge, 0.25).setOrigin(0, 0);
    this.add.rectangle(0, roofY, GAME_WIDTH, 3, COLORS.roofEdge, 1).setOrigin(0, 0);
    this.runner = this.add.sprite(150, roofY, currentRunnerTexture(), 0).setOrigin(0.5, 1).setScale(1.4);
    this.scroll = 0;

    // The name, in glowing neon letters.
    const title = this.add
      .text(GAME_WIDTH / 2, 120, 'NEON ROOFTOPS', uiFont(76, COLORS.neonPink))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonPink, 24, true, true);
    this.tweens.add({ targets: title, alpha: 0.82, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.add
      .text(GAME_WIDTH / 2, 185, 'Run. Jump. Slide. Break in.', uiFont(26, COLORS.neonCyan, false))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonCyan, 8, true, true);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2, 280, 280, 76, 'Play', () => this.scene.start('LevelSelectScene'), { size: 34 });
    this.buttons.add(GAME_WIDTH / 2 - 150, 368, 140, 58, 'Style', () => this.openStyle());
    this.buttons.add(GAME_WIDTH / 2, 368, 140, 58, 'Settings', () => this.openSettings());
    this.buttons.add(GAME_WIDTH / 2 + 150, 368, 140, 58, 'Credits', () => this.openCredits());

    // Just finished the last level? Say Endless is unlocked (once).
    const progress = loadProgress();
    if (progress.endlessUnlocked && !progress.endlessAnnounced) {
      progress.endlessAnnounced = true;
      saveProgress(progress);
      const news = this.add
        .text(GAME_WIDTH / 2, 226, '∞ Endless unlocked! ∞', uiFont(26, COLORS.neonYellow))
        .setOrigin(0.5)
        .setShadow(0, 0, COLORS.neonYellow, 12, true, true)
        .setDepth(5);
      this.tweens.add({ targets: news, scale: 1.08, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      playSound(this, 'unlock', 0.7);
    }

    this.add.text(GAME_WIDTH - 12, GAME_HEIGHT - 8, 'v2.0', uiFont(14, '#c8b6e8', false)).setOrigin(1, 1).setDepth(5);
  }

  openCredits() {
    this.buttons.enabled = false;
    this.scene.launch('CreditsScene', { onClose: () => (this.buttons.enabled = true) });
  }

  // Choose the runner's colours. The runner on the title screen changes to match.
  openStyle() {
    this.buttons.enabled = false;
    this.scene.launch('StyleScene', {
      onClose: () => {
        this.buttons.enabled = true;
        this.runner.setTexture(currentRunnerTexture());
      },
    });
  }

  openSettings() {
    this.buttons.enabled = false;
    this.scene.launch('SettingsScene', {
      onClose: () => {
        this.buttons.enabled = true;
        this.runner.setTexture(currentRunnerTexture()); // (clearing progress can lock your colour)
      },
    });
  }

  update(time, deltaMs) {
    // The city slides past behind the runner, and the runner's legs keep going.
    this.scroll += (deltaMs / 1000) * 120;
    scrollSkyline(this.skyline, this.scroll * 3);
    this.roof.tilePositionX = this.scroll * 3;
    this.runner.setFrame(Math.floor(this.scroll / 8) % 8);
  }
}
