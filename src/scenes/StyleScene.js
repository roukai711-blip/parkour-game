// Neon Rooftops: the Style screen.
// Choose the runner's colours. New styles unlock as you find more data chips
// (every chip counts once, ever, from any level). Your choice is saved.

class StyleScene extends Phaser.Scene {
  constructor() {
    super('StyleScene');
  }

  // data: { onClose() } — called when you press Back.
  init(data) {
    this.onClose = data.onClose;
  }

  create() {
    this.scene.bringToTop();
    const total = totalChipsFound();
    const chosen = currentRunnerTexture();

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.7).setOrigin(0, 0).setInteractive();
    drawPanel(this, 110, 18, GAME_WIDTH - 220, GAME_HEIGHT - 36, 0xff4fd8);
    this.add.text(GAME_WIDTH / 2, 56, 'Runner style', uiFont(40, COLORS.neonPink)).setOrigin(0.5).setShadow(0, 0, COLORS.neonPink, 10, true, true);
    const allOpen = RUNNER_STYLES.every((s) => styleUnlocked(s, total));
    const more = allOpen ? 'Every colour unlocked!' : 'More chips unlock more colours!';
    this.add.text(GAME_WIDTH / 2, 96, `◆ You've found ${total} data chip${total === 1 ? '' : 's'}. ${more}`, uiFont(18, '#ff9be9', false)).setOrigin(0.5);

    // The cards, in two rows of six.
    this.buttons = new ButtonGroup(this);
    this.previews = [];
    RUNNER_STYLES.forEach((style, i) => {
      const x = GAME_WIDTH / 2 + ((i % 6) - 2.5) * 122;
      const y = 200 + Math.floor(i / 6) * 160;
      const open = styleUnlocked(style, total);
      const key = runnerTextureFor(style);
      const selected = key === chosen;

      this.buttons.add(x, y, 114, 148, '', () => this.choose(style), { enabled: open, color: selected ? 0x4fff8a : 0x4ff3ff });
      const runner = this.add.sprite(x, y + 34, key, 0).setOrigin(0.5, 1).setScale(1.25);
      const name = this.add.text(x, y + 50, (selected ? '✓ ' : '') + style.name, uiFont(16, selected ? '#4fff8a' : COLORS.white)).setOrigin(0.5);
      if (!open) {
        // Locked: a dark shape of the runner, and how many chips you need.
        runner.setTintFill(0x0b0618).setAlpha(0.85);
        name.setAlpha(0.6);
        const need = style.endless ? `🔒 ${ENDLESS.goldForColour}` : `🔒 ${style.chips} ◆`;
        this.add.text(x, y - 18, need, uiFont(20, style.endless ? COLORS.neonYellow : '#ff9be9')).setOrigin(0.5);
        if (style.endless) this.add.text(x, y + 8, 'gold, one run', uiFont(12, COLORS.neonYellow, false)).setOrigin(0.5);
      }
      if (selected) this.previews.push(runner); // the chosen one runs on the spot
    });

    this.buttons.add(GAME_WIDTH / 2, 474, 200, 54, 'Back', () => this.close());
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.close());
    if (this.keepFocus !== undefined) {
      this.buttons.focus = this.keepFocus;
      this.buttons.buttons.forEach((b, i) => this.buttons.draw(b, i === this.keepFocus));
    }
    this.step = 0;
  }

  choose(style) {
    changeSetting(this.game, 'runnerStyle', style.id);
    this.keepFocus = this.buttons.focus >= 0 ? this.buttons.focus : undefined;
    this.scene.restart({ onClose: this.onClose }); // redraw with the new choice
  }

  close() {
    this.scene.stop();
    if (this.onClose) this.onClose();
  }

  update(time, deltaMs) {
    this.step += deltaMs / 1000;
    this.previews.forEach((runner) => runner.setFrame(Math.floor(this.step * 12) % 8));
  }
}
