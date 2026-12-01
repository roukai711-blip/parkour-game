// Neon Rooftops: the running screen.
// A box (our stand-in runner for now) runs along an endless flat rooftop on its own.
// You make it jump and slide.

class RunScene extends Phaser.Scene {
  constructor() {
    super('RunScene');
  }

  // create() runs once when the screen starts. We set everything up here.
  create() {
    drawNightSky(this);
    this.makeTextures();
    this.createRoof();
    this.createRunner();
    this.createHud();

    // Timers for the "coyote time" and "jump buffer" tricks (see config.js).
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.wasOnGround = true;
    this.jumpCount = 0;

    // Sliding: how long is left of the current slide (0 = not sliding),
    // and whether to slide as soon as we land (if you swiped down in the air).
    this.slideTimer = 0;
    this.slideOnLanding = false;
    this.slideCount = 0;

    // Connect the controls (keys and swipes) to what the runner does.
    this.controls = new Controls(this, {
      jump: () => this.requestJump(),
      slide: () => this.requestSlide(),
    });
  }

  // Draw simple shapes once and save them as pictures ("textures") we can reuse.
  makeTextures() {
    const g = this.make.graphics({ add: false });

    // The runner: a cyan box with a lighter "visor" so you can see which way it faces.
    const w = TUNING.playerWidth;
    const h = TUNING.playerHeight;
    g.clear();
    g.fillStyle(COLORS.runner, 1).fillRoundedRect(0, 0, w, h, 6);
    g.fillStyle(0xffffff, 0.9).fillRect(w - 12, 10, 10, 6);
    g.generateTexture('runner-box', w, h);

    // The sliding runner: a low, long box, leaning back with the visor at the front.
    const sw = 48;
    const sh = TUNING.slideHeight;
    g.clear();
    g.fillStyle(COLORS.runner, 1).fillRoundedRect(0, 0, sw, sh, 6);
    g.fillStyle(0xffffff, 0.9).fillRect(sw - 12, 6, 10, 6);
    g.generateTexture('runner-slide', sw, sh);

    // One repeating piece of rooftop, with vents and panel lines,
    // so you can see the ground rushing past.
    const tileW = 192;
    const tileH = GAME_HEIGHT - TUNING.roofY;
    g.clear();
    g.fillStyle(COLORS.roof, 1).fillRect(0, 0, tileW, tileH);
    g.fillStyle(COLORS.roofDetail, 1);
    g.fillRect(0, 18, tileW, 3); // a long panel line
    g.fillRect(60, 18, 3, tileH); // a seam
    g.fillRect(150, 40, 26, 16); // a little vent
    g.fillRect(20, 70, 18, 30); // a hatch
    g.generateTexture('roof-tile', tileW, tileH);

    g.destroy();
  }

  createRoof() {
    // What you SEE: a strip of rooftop that stays on screen,
    // with its pattern sliding along as you run.
    const roofHeight = GAME_HEIGHT - TUNING.roofY;
    this.roofPicture = this.add
      .tileSprite(0, TUNING.roofY, GAME_WIDTH, roofHeight, 'roof-tile')
      .setOrigin(0, 0)
      .setScrollFactor(0);

    // The glowing yellow edge: a bright line with a softer glow above it.
    this.add.rectangle(0, TUNING.roofY - 3, GAME_WIDTH, 6, COLORS.roofEdge, 0.25)
      .setOrigin(0, 0).setScrollFactor(0);
    this.add.rectangle(0, TUNING.roofY, GAME_WIDTH, 3, COLORS.roofEdge, 1)
      .setOrigin(0, 0).setScrollFactor(0);

    // What you STAND ON: an invisible solid block. We keep moving it along
    // under the runner, so the rooftop never ends.
    this.ground = this.add.rectangle(0, TUNING.roofY, GAME_WIDTH * 3, 200).setOrigin(0.5, 0);
    this.physics.add.existing(this.ground, true); // true = it never moves by itself
  }

  createRunner() {
    // The runner's physics body: an invisible box that gravity and the ground act on.
    const startX = TUNING.playerScreenX;
    const startY = TUNING.roofY - TUNING.playerHeight / 2;
    this.runner = this.add.rectangle(startX, startY, TUNING.playerWidth, TUNING.playerHeight);
    this.physics.add.existing(this.runner);
    this.runner.body.setGravityY(TUNING.gravity);
    this.physics.add.collider(this.runner, this.ground);

    // What you see: a picture that follows the body. Keeping it separate means
    // we can squash and stretch it for fun without changing the real body size.
    this.runnerPicture = this.add.image(startX, TUNING.roofY, 'runner-box').setOrigin(0.5, 1);
  }

  createHud() {
    // "HUD" = the information drawn on top of the game (it doesn't scroll).
    const style = { fontFamily: 'Arial, sans-serif', fontSize: '22px', color: COLORS.neonCyan };
    this.distanceText = this.add.text(20, 16, '0 m', style).setScrollFactor(0);

    this.hintText = this.add
      .text(GAME_WIDTH / 2, 140, 'Jump: swipe up  or  Space / ↑ / W\nSlide: swipe down  or  ↓ / S', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
        color: COLORS.neonPink,
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setShadow(0, 0, COLORS.neonPink, 10, true, true);
  }

  // Called by the controls. We don't jump right here: we remember the request
  // for a short moment (the "jump buffer"), and update() does the jump if it can.
  requestJump() {
    this.jumpBufferTimer = TUNING.jumpBuffer;
  }

  // Called by the controls when you swipe down or press Down / S.
  requestSlide() {
    if (this.isOnGround()) {
      this.startSlide();
    } else {
      // In the air: drop fast, and slide as soon as we land.
      const body = this.runner.body;
      body.setVelocityY(Math.max(body.velocity.y, TUNING.fastFallSpeed));
      this.slideOnLanding = true;
      this.jumpBufferTimer = 0; // a slide cancels an early jump press
    }
  }

  startSlide() {
    this.slideOnLanding = false;
    this.slideCount++;
    if (this.slideTimer <= 0) {
      // Make the body half as tall. The offset keeps its feet in the same place.
      const body = this.runner.body;
      body.setSize(TUNING.playerWidth, TUNING.slideHeight, false);
      body.setOffset(0, TUNING.playerHeight - TUNING.slideHeight);
      this.runnerPicture.setTexture('runner-slide');
      this.squash(1.15, 0.85, 120);
      this.puffOfDust(5);
    }
    this.slideTimer = TUNING.slideTime;
    this.hideHintSoon();
  }

  stopSlide() {
    this.slideTimer = 0;
    const body = this.runner.body;
    body.setSize(TUNING.playerWidth, TUNING.playerHeight, false);
    body.setOffset(0, 0);
    this.runnerPicture.setTexture('runner-box');
    this.squash(0.9, 1.1, 120);
  }

  isSliding() {
    return this.slideTimer > 0;
  }

  isOnGround() {
    return this.runner.body.blocked.down || this.runner.body.touching.down;
  }

  // update() runs about 60 times a second. dt is the time since last time, in seconds.
  update(time, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    const body = this.runner.body;

    // Always run forward.
    body.setVelocityX(TUNING.runSpeed);

    // Keep the endless ground under the runner.
    if (Math.abs(this.ground.x - body.center.x) > GAME_WIDTH) {
      this.ground.x = body.center.x;
      this.ground.body.updateFromGameObject();
    }

    // Jumping, with coyote time and the jump buffer.
    const onGround = this.isOnGround();
    if (onGround) this.coyoteTimer = TUNING.coyoteTime;
    else this.coyoteTimer -= dt;
    this.jumpBufferTimer -= dt;

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.doJump();
    } else if (onGround && !this.wasOnGround) {
      this.onLand();
    }
    this.wasOnGround = onGround;

    // Count down the slide, then stand back up.
    if (this.isSliding()) {
      this.slideTimer -= dt;
      if (Math.random() < 0.5) this.sparkTrail();
      if (this.slideTimer <= 0) this.stopSlide();
    }

    this.moveCamera();
    this.updatePicture(time, onGround);
    this.distanceText.setText(Math.floor((body.center.x - TUNING.playerScreenX) / 50) + ' m');
  }

  doJump() {
    if (this.isSliding()) this.stopSlide(); // jumping cancels a slide
    this.slideOnLanding = false;
    this.runner.body.setVelocityY(-TUNING.jumpSpeed);
    this.coyoteTimer = 0; // used up: no double jumps
    this.jumpBufferTimer = 0;
    this.jumpCount++;

    // Stretch the picture tall and thin for a moment: it makes the jump feel springy.
    this.squash(0.85, 1.18, 140);
    this.puffOfDust(4);

    this.hideHintSoon();
  }

  // Fade the hint away once the player has tried both moves a couple of times.
  hideHintSoon() {
    if (this.hintHidden || this.jumpCount < 2 || this.slideCount < 2) return;
    this.hintHidden = true;
    this.tweens.add({ targets: this.hintText, alpha: 0, duration: 600 });
  }

  onLand() {
    if (this.slideOnLanding) {
      this.startSlide();
      return;
    }
    // Squash the picture short and wide, like landing on soft knees.
    this.squash(1.2, 0.8, 120);
    this.puffOfDust(6);
  }

  // Little sparks flying off behind the runner while sliding.
  sparkTrail() {
    const x = this.runner.body.left;
    const y = this.runner.body.bottom;
    const spark = this.add.circle(x, y - 2, 2, COLORS.roofEdge, 0.9);
    this.tweens.add({
      targets: spark,
      x: x - Phaser.Math.Between(10, 40),
      y: y - Phaser.Math.Between(4, 18),
      alpha: 0,
      duration: 250,
      onComplete: () => spark.destroy(),
    });
  }

  squash(scaleX, scaleY, duration) {
    this.tweens.killTweensOf(this.runnerPicture);
    this.runnerPicture.setScale(scaleX, scaleY);
    this.tweens.add({ targets: this.runnerPicture, scaleX: 1, scaleY: 1, duration, ease: 'Quad.easeOut' });
  }

  // A few small dots that spread out and fade, at the runner's feet.
  puffOfDust(count) {
    const x = this.runner.body.center.x;
    const y = this.runner.body.bottom;
    for (let i = 0; i < count; i++) {
      const dot = this.add.circle(x, y - 2, Phaser.Math.Between(2, 4), 0xffffff, 0.6);
      this.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-30, 10),
        y: y - Phaser.Math.Between(4, 16),
        alpha: 0,
        duration: Phaser.Math.Between(250, 400),
        onComplete: () => dot.destroy(),
      });
    }
  }

  // The camera slides along with the runner, so the runner stays near the left
  // of the screen and the world scrolls past.
  moveCamera() {
    const camera = this.cameras.main;
    camera.scrollX = this.runner.body.center.x - TUNING.playerScreenX;
    this.roofPicture.tilePositionX = camera.scrollX;
  }

  // Put the runner's picture where the body is, with a little running bounce.
  updatePicture(time, onGround) {
    const body = this.runner.body;
    const running = onGround && !this.isSliding();
    const bounce = running ? Math.abs(Math.sin(time / 70)) * 3 : 0;
    // The runner's feet are always half a standing height below its middle
    // (sliding only shrinks the body from the top), so the picture goes there.
    const feetY = this.runner.y + TUNING.playerHeight / 2;
    this.runnerPicture.setPosition(this.runner.x, feetY - bounce);
    // Lean forward while running, tilt with the jump while in the air, flat while sliding.
    let angle = Phaser.Math.Clamp(body.velocity.y / 60, -8, 12);
    if (running) angle = 4;
    if (this.isSliding()) angle = 0;
    this.runnerPicture.setAngle(angle);
  }
}
