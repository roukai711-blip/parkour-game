// Neon Rooftops: the Settings screen.
// Opens on top of the title screen or the pause menu.
//   Controls: swipe (the default) or two on-screen buttons on the right.
//   Sound: on or off, and the volume.
// Changes are saved straight away.

class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  // data: { onClose() } — called when you press Back.
  init(data) {
    this.onClose = data.onClose;
  }

  create() {
    this.scene.bringToTop(); // always in front (redrawing after a change could put it behind the pause menu)
    const settings = loadSettings();
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.7).setOrigin(0, 0).setInteractive();
    drawPanel(this, 130, 30, GAME_WIDTH - 260, GAME_HEIGHT - 60);
    this.add.text(GAME_WIDTH / 2, 76, 'Settings', uiFont(42, COLORS.neonCyan)).setOrigin(0.5).setShadow(0, 0, COLORS.neonCyan, 10, true, true);

    const label = (y, words) => this.add.text(200, y, words, uiFont(26, COLORS.white)).setOrigin(0, 0.5);
    const tick = (on, words) => (on ? '✓ ' : '') + words;
    this.buttons = new ButtonGroup(this);

    // Controls
    label(160, 'Controls');
    this.buttons.add(500, 160, 180, 64, tick(settings.controls === 'swipe', 'Swipe'), () => this.set('controls', 'swipe'), {
      color: settings.controls === 'swipe' ? 0x4fff8a : 0x4ff3ff,
    });
    this.buttons.add(700, 160, 180, 64, tick(settings.controls === 'buttons', 'Buttons'), () => this.set('controls', 'buttons'), {
      color: settings.controls === 'buttons' ? 0x4fff8a : 0x4ff3ff,
    });
    const note =
      settings.controls === 'swipe'
        ? 'Swipe up to jump, swipe down to slide.'
        : 'Two buttons on the right: jump (top), slide (bottom).';
    this.add.text(600, 210, note, uiFont(17, '#c8d8e0', false)).setOrigin(0.5);

    // Sound
    label(280, 'Sound');
    this.buttons.add(500, 280, 180, 64, settings.muted ? '🔇 Off' : '🔊 On', () => this.set('muted', !settings.muted), {
      color: settings.muted ? 0xff4f6b : 0x4fff8a,
    });

    // Volume: − and + buttons, with a bar of 10 blocks between them.
    label(370, 'Volume');
    const level = Math.round(settings.volume * 10);
    this.buttons.add(440, 370, 64, 64, '−', () => this.set('volume', Math.max(0, level - 1) / 10), { size: 36 });
    this.buttons.add(760, 370, 64, 64, '+', () => this.set('volume', Math.min(10, level + 1) / 10), { size: 36 });
    for (let i = 0; i < 10; i++) {
      const on = i < level;
      this.add.rectangle(498 + i * 21, 370, 16, 18 + i * 3, on ? 0x4ff3ff : 0xffffff, on ? (settings.muted ? 0.35 : 1) : 0.15);
    }

    this.buttons.add(GAME_WIDTH / 2, 460, 220, 60, 'Back', () => this.close());

    // Keep the keyboard choice where it was after a change.
    if (this.keepFocus !== undefined) {
      this.buttons.focus = this.keepFocus;
      this.buttons.buttons.forEach((b, i) => this.buttons.draw(b, i === this.keepFocus));
    }
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.close());
  }

  set(name, value) {
    changeSetting(this.game, name, value);
    this.keepFocus = this.buttons.focus >= 0 ? this.buttons.focus : undefined;
    this.scene.restart({ onClose: this.onClose }); // redraw with the new settings
  }

  close() {
    this.scene.stop();
    if (this.onClose) this.onClose();
  }
}
