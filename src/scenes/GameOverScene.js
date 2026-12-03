// Neon Rooftops: the "Caught!" screen.
// Shown when the drone swarm catches you (levels 2 to 5). Try the level again from the
// start, or go back to the level select. Chips you found still count: they're saved as
// soon as you find them.

class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  // data: { levelIndex, distance (metres run) }
  init(data) {
    this.levelIndex = data.levelIndex || 0;
    this.metres = data.metres || 0;
  }

  create() {
    setMusicMood(this, 'calm');
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.65).setOrigin(0, 0).setInteractive();
    drawPanel(this, 190, 70, GAME_WIDTH - 380, GAME_HEIGHT - 140, 0xff3b5c);

    const title = this.add
      .text(GAME_WIDTH / 2, 140, 'Caught!', uiFont(64, '#ff3b5c'))
      .setOrigin(0.5)
      .setShadow(0, 0, '#ff3b5c', 16, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add.text(GAME_WIDTH / 2, 205, 'The drone swarm caught up with you.', uiFont(24, COLORS.white, false)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 245, `You ran ${this.metres} m. Any chips you found are saved.`, uiFont(20, '#c8d8e0', false)).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, 290, 'Tip: every hit lets the swarm catch up. Run cleanly to get away!', uiFont(18, '#ff9be9', false)).setOrigin(0.5);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH / 2 - 120, 385, 200, 66, 'Try again', () => this.tryAgain());
    this.buttons.add(GAME_WIDTH / 2 + 120, 385, 200, 66, 'Levels', () => this.toLevels());
  }

  tryAgain() {
    this.scene.stop();
    this.scene.get('RunScene').scene.restart({ levelIndex: this.levelIndex });
  }

  toLevels() {
    this.scene.stop('RunScene');
    this.scene.start('LevelSelectScene');
  }
}
