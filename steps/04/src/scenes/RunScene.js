// Neon Rooftops: the running screen.
// The runner (a box, for now) runs across rooftops made by the level generator.
// You jump the gaps and slide. Falling into a gap restarts the run.

class RunScene extends Phaser.Scene {
  constructor() {
    super('RunScene');
  }

  // create() runs when the screen starts (and again on every restart).
  // `data` is information passed in, like how many tries you've had.
  create(data) {
    this.tries = (data && data.tries) || 1;
    this.levelIndex = (data && data.levelIndex) || 0;

    // Build the level from its seed and rules (see levelgen.js and levels.js).
    this.level = generateLevel(levelRules(this.levelIndex), runnerPhysics());
    this.speed = this.level.rules.runSpeed;

    drawNightSky(this);
    this.city = new City(this, this.level);

    const firstRoof = this.level.buildings[0];
    this.runner = new Runner(this, TUNING.playerScreenX + 60, firstRoof.top);
    this.physics.add.collider(this.runner.box, this.city.roofs);

    this.createHud();
    this.state = 'running'; // 'running', 'fallen' or 'finished'

    // Connect the controls (keys and swipes) to what the runner does.
    this.controls = new Controls(this, {
      jump: () => this.runner.requestJump(),
      slide: () => this.runner.requestSlide(),
    });

    this.moveCamera();
    this.city.update(this.cameras.main.scrollX);
  }

  createHud() {
    // "HUD" = the information drawn on top of the game (it doesn't scroll).
    const style = { fontFamily: 'Arial, sans-serif', fontSize: '22px', color: COLORS.neonCyan };
    this.distanceText = this.add.text(20, 16, '0 m', style).setScrollFactor(0).setDepth(DEPTH.hud);

    // Which seed made this level, and how many tries so far.
    const small = { fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#c8b6e8' };
    this.add
      .text(GAME_WIDTH - 20, 18, `Seed ${this.level.rules.seed}   ·   Try ${this.tries}`, small)
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    // A progress bar along the top: how far through the level you are.
    const barWidth = 320;
    const barX = (GAME_WIDTH - barWidth) / 2;
    this.add.rectangle(barX, 24, barWidth, 6, 0xffffff, 0.15).setOrigin(0, 0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.progressBar = this.add
      .rectangle(barX, 24, 1, 6, COLORS.roofEdge, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.progressBarWidth = barWidth;

    // The controls hint, only on the first try.
    this.hintText = this.add
      .text(GAME_WIDTH / 2, 130, 'Jump: swipe up  or  Space / ↑ / W\nSlide: swipe down  or  ↓ / S', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
        color: COLORS.neonPink,
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setShadow(0, 0, COLORS.neonPink, 10, true, true)
      .setVisible(this.tries === 1);
  }

  // update() runs about 60 times a second.
  update(time, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    if (this.state === 'finished') return;

    this.runner.update(this.speed, dt, time);

    if (this.state === 'running') {
      this.moveCamera();
      this.updateHud();

      // Fell below the bottom of the screen?
      if (this.runner.feetY > GAME_HEIGHT + 60) this.fall();
      // Reached the end of the level?
      else if (this.runner.x > this.level.end - 300) this.finish();
    }
    this.city.update(this.cameras.main.scrollX);
  }

  // The camera slides along with the runner, so the runner stays near the left
  // of the screen and the world scrolls past.
  moveCamera() {
    this.cameras.main.scrollX = this.runner.x - TUNING.playerScreenX;
  }

  updateHud() {
    const distance = this.runner.x - TUNING.playerScreenX;
    this.distanceText.setText(Math.max(0, Math.floor(distance / 50)) + ' m');
    this.progressBar.width = Math.max(1, this.progressBarWidth * Phaser.Math.Clamp(this.runner.x / this.level.end, 0, 1));

    // Fade the hint away once the player has tried both moves a couple of times.
    const r = this.runner;
    if (this.hintText.visible && !this.hintFading && r.jumpCount >= 2 && r.slideCount >= 2) {
      this.hintFading = true;
      this.tweens.add({ targets: this.hintText, alpha: 0, duration: 600 });
    }
  }

  // Fell into a gap: show a message, then start the run again.
  fall() {
    this.state = 'fallen';
    this.runner.loseControl();
    this.cameras.main.shake(200, 0.006);
    this.bigMessage('Oops! Try again', COLORS.neonPink);
    this.time.delayedCall(1100, () => {
      this.scene.restart({ tries: this.tries + 1, levelIndex: this.levelIndex });
    });
  }

  // Reached the end. (Later this becomes the safehouse and a "Level complete!" screen.)
  finish() {
    this.state = 'finished';
    this.runner.body.setVelocity(0, 0);
    this.runner.body.setAllowGravity(false);
    this.bigMessage('You made it to the end!', COLORS.neonYellow);
    this.time.delayedCall(3000, () => this.scene.restart({ tries: 1, levelIndex: this.levelIndex }));
  }

  // Big glowing words in the middle of the screen.
  bigMessage(words, color) {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 60, words, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '52px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, color, 16, true, true);
  }
}
