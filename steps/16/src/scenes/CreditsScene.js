// Neon Rooftops: the Credits screen.
// Everyone whose free work is in the game. (The full details, with links, are in
// assets/CREDITS.md.) Opens on top of the title screen.

const CREDITS = [
  ['Runner and security robot', '“Warped City 2” by Luis Zuno (ansimuz) · CC0'],
  ['Hovering drone', '“Warped City” by Luis Zuno (ansimuz) · CC0'],
  ['Running music', '“Electric City” by Tsorthan Grove · “Cyber Runner” by ansimuz · CC0'],
  ['Calm music', '“Electric City” by Tsorthan Grove · “Calm Ambient 1” by The Cynic Project · CC0'],
  ['Sound effects', 'Made for this game, in the style of jsfxr'],
  ['City, rooftops and obstacles', 'Drawn by the game’s code'],
  ['Questions', 'Written for this game and checked for 8–10 year olds'],
  ['Game toolkit', 'Phaser 3 by Phaser Studio Inc. · MIT licence'],
];

class CreditsScene extends Phaser.Scene {
  constructor() {
    super('CreditsScene');
  }

  // data: { onClose() } — called when you press Back.
  init(data) {
    this.onClose = data.onClose;
  }

  create() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.75).setOrigin(0, 0).setInteractive();
    drawPanel(this, 70, 24, GAME_WIDTH - 140, GAME_HEIGHT - 48, 0xff4fd8);
    this.add.text(GAME_WIDTH / 2, 64, 'Credits', uiFont(40, COLORS.neonPink)).setOrigin(0.5).setShadow(0, 0, COLORS.neonPink, 10, true, true);

    CREDITS.forEach(([what, who], i) => {
      const y = 112 + i * 44;
      this.add.text(GAME_WIDTH / 2, y, what, uiFont(17, COLORS.neonCyan)).setOrigin(0.5);
      this.add.text(GAME_WIDTH / 2, y + 19, who, uiFont(17, COLORS.white, false)).setOrigin(0.5);
    });
    this.add
      .text(GAME_WIDTH / 2, 470, 'Thank you to everyone who shares their work for free!', uiFont(16, '#c8b6e8', false))
      .setOrigin(0.5);

    this.buttons = new ButtonGroup(this);
    this.buttons.add(GAME_WIDTH - 150, 64, 120, 46, 'Back', () => this.close(), { size: 20 });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.close());
  }

  close() {
    this.scene.stop();
    if (this.onClose) this.onClose();
  }
}
