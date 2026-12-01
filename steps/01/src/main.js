// Neon Rooftops: step 1, "Hello, neon city".
// For now this just draws a purple night sky to prove everything works.

// The game is always drawn at this size, then stretched to fit the screen.
// 960 x 540 is a wide "landscape" shape, like a phone held sideways.
const GAME_WIDTH = 960;
const GAME_HEIGHT = 540;

// Our neon colours, written as hex numbers (0xRRGGBB).
const COLORS = {
  skyTop: 0x140a2e, // deep purple at the top of the sky
  skyBottom: 0x6b2a7a, // pinkish purple near the horizon
  star: 0xffffff,
  neonPink: '#ff4fd8',
  neonCyan: '#4ff3ff',
};

// A "scene" is one screen of the game (later: title screen, level, and so on).
class SkyScene extends Phaser.Scene {
  constructor() {
    super('SkyScene');
  }

  // create() runs once when the scene starts. We draw everything here.
  create() {
    this.drawSky();
    this.drawStars();
    this.drawTitle();
  }

  // A smooth colour fade from dark purple (top) to pink-purple (bottom).
  drawSky() {
    const sky = this.add.graphics();
    sky.fillGradientStyle(
      COLORS.skyTop, COLORS.skyTop, // top-left, top-right
      COLORS.skyBottom, COLORS.skyBottom // bottom-left, bottom-right
    );
    sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  }

  // Little dots of light that gently twinkle.
  drawStars() {
    for (let i = 0; i < 80; i++) {
      const x = Phaser.Math.Between(0, GAME_WIDTH);
      const y = Phaser.Math.Between(0, GAME_HEIGHT * 0.7); // keep stars high up
      const size = Phaser.Math.FloatBetween(0.5, 1.8);
      const star = this.add.circle(x, y, size, COLORS.star);
      star.setAlpha(Phaser.Math.FloatBetween(0.3, 1));

      // A "tween" smoothly changes a value over time. Here it fades
      // each star in and out forever, at its own speed.
      this.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: Phaser.Math.Between(800, 2500),
        yoyo: true,
        repeat: -1,
        delay: Phaser.Math.Between(0, 2000),
      });
    }
  }

  // Glowing text in the middle, so we know the game code is running.
  drawTitle() {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, 'Hello, neon city!', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '56px',
        fontStyle: 'bold',
        color: COLORS.neonPink,
      })
      .setOrigin(0.5) // position the text by its centre
      .setShadow(0, 0, COLORS.neonPink, 18, true, true); // the neon glow

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, 'Step 1 works', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '24px',
        color: COLORS.neonCyan,
      })
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonCyan, 10, true, true);
  }
}

// The game's settings. Phaser reads these and starts the game.
const config = {
  type: Phaser.AUTO, // use the fastest drawing method the device supports
  parent: 'game', // draw inside <div id="game"> in index.html
  backgroundColor: '#0b0618',
  scale: {
    mode: Phaser.Scale.FIT, // grow or shrink to fit the screen, keeping the shape
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  scene: [SkyScene],
};

new Phaser.Game(config);
