// Neon Rooftops: the pause menu.
// Opens when you press the pause button (or Esc / P) while running.
// The game stops completely until you choose Resume.

class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.6).setOrigin(0, 0).setInteractive();
    drawPanel(this, GAME_WIDTH / 2 - 200, 80, 400, 380);
    this.add.text(GAME_WIDTH / 2, 135, 'Paused', uiFont(44, COLORS.neonCyan)).setOrigin(0.5).setShadow(0, 0, COLORS.neonCyan, 10, true, true);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2, 225, 260, 64, 'Resume', () => this.resume());
    this.buttons.add(GAME_WIDTH / 2, 305, 260, 64, 'Settings', () => this.openSettings());
    this.buttons.add(GAME_WIDTH / 2, 385, 260, 64, 'Quit to levels', () => this.quit());
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ESC', () => this.buttons.enabled && this.resume());
      this.input.keyboard.on('keydown-P', () => this.buttons.enabled && this.resume());
    }
  }

  resume() {
    this.scene.stop();
    this.scene.resume('RunScene');
  }

  openSettings() {
    this.buttons.enabled = false;
    this.scene.launch('SettingsScene', { onClose: () => (this.buttons.enabled = true) });
  }

  quit() {
    this.scene.stop('RunScene');
    this.scene.start('LevelSelectScene'); // (this also closes the pause menu)
  }
}
