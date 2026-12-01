// Neon Rooftops: the running screen.
// The runner runs across rooftops made by the level generator.
// You jump the gaps, vault low walls, slide under pipes and signs, and dodge
// robots (jump) and drones (slide). Hitting something costs a heart.
// Falling into a gap, or losing all 3 hearts, restarts the run.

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
    this.skyline = drawSkyline(this);
    this.city = new City(this, this.level);

    const firstRoof = this.level.buildings[0];
    this.runner = new Runner(this, TUNING.playerScreenX + 60, firstRoof.top);
    this.physics.add.collider(this.runner.box, this.city.roofs);

    // Obstacles: touching a danger zone is a hit (unless you're vaulting that wall,
    // or still flashing from the last hit).
    this.obstacles = new Obstacles(this, this.level);
    this.physics.add.overlap(
      this.runner.box,
      this.obstacles.dangerZones,
      (box, zone) => this.hitSomething(zone.thing),
      (box, zone) => this.state === 'running' && !zone.thing.vaulted && !this.runner.isSafe()
    );
    this.enemies = new Enemies(this, this.level);

    // Answer the runner's questions about the world around it.
    this.runner.findVaultTarget = (front) => this.obstacles.vaultTarget(front);
    this.runner.isCeilingAbove = (left, right) =>
      this.obstacles.ceilingAbove(left, right) || this.enemies.droneAbove(left, right);

    this.hearts = TUNING.hearts;

    this.createHud();
    this.state = 'running'; // 'running', 'fallen' or 'finished'

    // Connect the controls (keys and swipes) to what the runner does.
    this.controls = new Controls(this, {
      jump: () => this.runner.requestJump(),
      slide: () => this.runner.requestSlide(),
    });

    this.moveCamera();
    this.updateWorld();
  }

  // Make the buildings and obstacles near the screen, and remove ones far behind.
  updateWorld() {
    const left = this.cameras.main.scrollX;
    this.city.update(left);
    this.obstacles.update(left);
    const touching = this.enemies.update(left, this.time.now, this.runner.body);
    if (touching && this.state === 'running' && !this.runner.isSafe()) this.hitSomething(touching);
  }

  createHud() {
    // "HUD" = the information drawn on top of the game (it doesn't scroll).
    // Hearts, top left.
    this.makeHeartTextures();
    this.heartIcons = [];
    for (let i = 0; i < TUNING.hearts; i++) {
      this.heartIcons.push(this.add.image(36 + i * 36, 30, 'heart').setScrollFactor(0).setDepth(DEPTH.hud));
    }

    const style = { fontFamily: 'Arial, sans-serif', fontSize: '20px', color: COLORS.neonCyan };
    this.distanceText = this.add.text(20, 52, '0 m', style).setScrollFactor(0).setDepth(DEPTH.hud);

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
      .text(GAME_WIDTH / 2, 130, 'Jump: swipe up  or  Space / ↑ / W\nSlide: swipe down  or  ↓ / S\nJump over robots, slide under drones', {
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

  // A full heart and an empty one, drawn once.
  makeHeartTextures() {
    if (this.textures.exists('heart')) return;
    const g = this.make.graphics({ add: false });
    const drawHeart = (color, alpha) => {
      g.fillStyle(color, alpha);
      g.fillCircle(8, 9, 8).fillCircle(20, 9, 8);
      g.fillTriangle(0.5, 12, 27.5, 12, 14, 26);
    };
    drawHeart(COLORS.heart, 1);
    g.fillStyle(0xffffff, 0.5).fillCircle(7, 7, 3);
    g.generateTexture('heart', 28, 28);
    g.clear();
    drawHeart(0xffffff, 0.18);
    g.generateTexture('heart-empty', 28, 28);
    g.destroy();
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
    this.updateWorld();
  }

  // The camera slides along with the runner, so the runner stays near the left
  // of the screen and the world scrolls past.
  moveCamera() {
    this.cameras.main.scrollX = this.runner.x - TUNING.playerScreenX;
    scrollSkyline(this.skyline, this.cameras.main.scrollX);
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
    this.crash('Oops! Try again', 'Jump the gaps between buildings');
  }

  // Hit an obstacle or enemy: lose a heart. The tip reminds you which move gets past it.
  hitSomething(thing) {
    const tips = {
      lowWall: 'Jump near a wall to vault over it',
      acUnit: 'Jump near an air-conditioning unit to vault it',
      pipe: 'Slide under pipes',
      sign: 'Slide under signs',
      robot: 'Jump over robots',
      drone: 'Slide under drones',
    };
    const tip = tips[thing.type];

    this.hearts--;
    this.heartIcons.forEach((icon, i) => icon.setTexture(i < this.hearts ? 'heart' : 'heart-empty'));
    const lost = this.heartIcons[this.hearts];
    this.tweens.add({ targets: lost, scale: 1.6, duration: 120, yoyo: true });

    if (this.hearts <= 0) {
      this.crash('Out of hearts!', tip);
      return;
    }
    this.cameras.main.shake(150, 0.005);
    this.runner.makeSafe();
    this.floatingTip(tip);
  }

  // A short reminder that floats up and fades.
  floatingTip(words) {
    const text = this.add
      .text(GAME_WIDTH / 2, 150, words, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: COLORS.neonPink,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, COLORS.neonPink, 10, true, true);
    this.tweens.add({ targets: text, y: 120, alpha: 0, delay: 1200, duration: 500, onComplete: () => text.destroy() });
  }

  crash(words, tip) {
    this.state = 'fallen';
    this.runner.loseControl();
    this.cameras.main.shake(200, 0.006);
    this.bigMessage(words, COLORS.neonPink);
    this.smallMessage(tip);
    this.time.delayedCall(1500, () => {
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

  smallMessage(words) {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 40, words, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
        color: COLORS.white,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 2, '#000000', 6, true, true);
  }

  // Big glowing words in the middle of the screen.
  bigMessage(words, color) {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 20, words, {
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
