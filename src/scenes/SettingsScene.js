// Neon Rooftops: the Settings screen.
// Opens on top of the title screen or the pause menu.
//   Controls: swipe (the default) or two on-screen buttons on the right.
//   Sound: on or off, and the volume.
//   Progress: clear it (after asking "Are you sure?"), to start the game afresh.
// Changes are saved straight away.

class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  // data: { onClose() } — called when you press Back.
  //       confirmClear: show the "Are you sure?" question. cleared: progress was just cleared.
  init(data) {
    this.onClose = data.onClose;
    this.confirmClear = !!data.confirmClear;
    this.cleared = !!data.cleared;
  }

  create() {
    this.scene.bringToTop(); // always in front (redrawing after a change could put it behind the pause menu)
    const settings = loadSettings();
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.7).setOrigin(0, 0).setInteractive();
    drawPanel(this, 130, 16, GAME_WIDTH - 260, GAME_HEIGHT - 32);
    this.add.text(GAME_WIDTH / 2, 58, 'Settings', uiFont(42, COLORS.neonCyan)).setOrigin(0.5).setShadow(0, 0, COLORS.neonCyan, 10, true, true);

    if (this.confirmClear) {
      this.showConfirm();
      return;
    }

    const label = (y, words) => this.add.text(200, y, words, uiFont(26, COLORS.white)).setOrigin(0, 0.5);
    const tick = (on, words) => (on ? '✓ ' : '') + words;
    this.buttons = new ButtonGroup(this);

    // Controls
    label(118, 'Controls');
    this.buttons.add(500, 118, 180, 56, tick(settings.controls === 'swipe', 'Swipe'), () => this.set('controls', 'swipe'), {
      color: settings.controls === 'swipe' ? 0x4fff8a : 0x4ff3ff,
    });
    this.buttons.add(700, 118, 180, 56, tick(settings.controls === 'buttons', 'Buttons'), () => this.set('controls', 'buttons'), {
      color: settings.controls === 'buttons' ? 0x4fff8a : 0x4ff3ff,
    });
    const note =
      settings.controls === 'swipe'
        ? 'Swipe up to jump, swipe down to slide.'
        : 'Two buttons on the right: jump (top), slide (bottom).';
    this.add.text(600, 160, note, uiFont(17, '#c8d8e0', false)).setOrigin(0.5);

    // Sound
    label(210, 'Sound');
    this.buttons.add(500, 210, 180, 56, settings.muted ? '🔇 Off' : '🔊 On', () => this.set('muted', !settings.muted), {
      color: settings.muted ? 0xff4f6b : 0x4fff8a,
    });

    // Volume: − and + buttons, with a bar of 10 blocks between them.
    label(280, 'Volume');
    const level = Math.round(settings.volume * 10);
    this.buttons.add(440, 280, 56, 56, '−', () => this.set('volume', Math.max(0, level - 1) / 10), { size: 36 });
    this.buttons.add(760, 280, 56, 56, '+', () => this.set('volume', Math.min(10, level + 1) / 10), { size: 36 });
    for (let i = 0; i < 10; i++) {
      const on = i < level;
      this.add.rectangle(498 + i * 21, 280, 16, 18 + i * 3, on ? 0x4ff3ff : 0xffffff, on ? (settings.muted ? 0.35 : 1) : 0.15);
    }

    // Progress: clear it (asks first).
    label(350, 'Progress');
    if (this.cleared) {
      this.add.text(600, 350, '✓ Progress cleared', uiFont(22, '#4fff8a')).setOrigin(0.5);
    } else {
      this.buttons.add(600, 350, 280, 52, 'Clear progress', () => this.restartWith({ confirmClear: true }), { color: 0xff4f6b, size: 22 });
    }

    // Testing (only while TESTING.showOption is on, in config.js): every level unlocked.
    if (TESTING.showOption) {
      label(420, 'Testing');
      const on = settings.unlockAllLevels;
      this.buttons.add(600, 420, 280, 52, (on ? '✓ ' : '') + 'Unlock all levels: ' + (on ? 'On' : 'Off'), () => this.set('unlockAllLevels', !on), {
        color: on ? 0x4fff8a : 0x4ff3ff,
        size: 20,
      });
    }

    this.buttons.add(GAME_WIDTH / 2, 485, 200, 46, 'Back', () => this.close(), { size: 22 });

    // Keep the keyboard choice where it was after a change.
    if (this.keepFocus !== undefined) {
      this.buttons.focus = this.keepFocus;
      this.buttons.buttons.forEach((b, i) => this.buttons.draw(b, i === this.keepFocus));
    }
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.close());
  }

  // "Are you sure?" before clearing progress.
  showConfirm() {
    this.add.text(GAME_WIDTH / 2, 150, 'Clear all your progress?', uiFont(32, COLORS.white)).setOrigin(0.5);
    this.add
      .text(GAME_WIDTH / 2, 235, 'Finished levels, best times and every data chip you\'ve found\nwill be forgotten (and runner colours locked again).\nYour settings are kept. This can\'t be undone.', uiFont(20, '#c8d8e0', false))
      .setOrigin(0.5)
      .setLineSpacing(8);
    this.buttons = new ButtonGroup(this);
    // "No" is added first, so pressing Enter straight away (with nothing chosen) keeps your progress.
    this.buttons.add(GAME_WIDTH / 2 + 130, 380, 220, 64, 'No, keep it', () => this.restartWith({}));
    this.buttons.add(GAME_WIDTH / 2 - 130, 380, 220, 64, 'Yes, clear it', () => this.clear(), { color: 0xff4f6b });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.restartWith({}));
  }

  clear() {
    clearProgress();
    this.restartWith({ cleared: true });
  }

  // Redraw this screen (keeping what to do when it closes).
  restartWith(data) {
    this.scene.restart(Object.assign({ onClose: this.onClose }, data));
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
