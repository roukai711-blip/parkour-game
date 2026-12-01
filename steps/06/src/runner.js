// Neon Rooftops: the runner.
// Everything about the runner lives here: its body, its picture, and its moves
// (running, jumping, sliding and vaulting).

class Runner {
  // scene: the running screen. x, feetY: where to start (feetY = where its feet are).
  constructor(scene, x, feetY) {
    this.scene = scene;
    this.makeTextures();

    // The runner's physics body: an invisible box that gravity and rooftops act on.
    this.body = null;
    this.box = scene.add.rectangle(x, feetY - TUNING.playerHeight / 2, TUNING.playerWidth, TUNING.playerHeight);
    scene.physics.add.existing(this.box);
    this.body = this.box.body;
    this.body.setGravityY(TUNING.gravity);

    // What you see: a picture that follows the body. Keeping it separate means
    // we can squash and stretch it for fun without changing the real body size.
    this.picture = scene.add.image(x, feetY, 'runner-box').setOrigin(0.5, 1).setDepth(DEPTH.runner);

    // Timers for the "coyote time" and "jump buffer" tricks (see config.js).
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.wasOnGround = true;

    // Sliding: how long is left of the current slide (0 = not sliding),
    // and whether to slide as soon as we land (if you swiped down in the air).
    this.slideTimer = 0;
    this.slideOnLanding = false;

    // Counting moves, so the screen can hide the hint once you've got the idea.
    this.jumpCount = 0;
    this.slideCount = 0;

    this.vaultCount = 0;

    // When false, the runner ignores the controls (for example while falling).
    this.inControl = true;

    // Vaulting: when it started (or null when not vaulting).
    this.vaultStartedAt = null;

    // After a hit, the runner flashes and can't be hit again until this time (ms).
    this.safeUntil = 0;

    // Questions the runner asks about the world around it. The running screen
    // fills these in (the runner itself doesn't know where the obstacles are).
    this.findVaultTarget = () => null; // is there a low wall just ahead?
    this.isCeilingAbove = () => false; // is something hanging overhead?
  }

  // Draw the box shapes once and save them as pictures ("textures") we can reuse.
  makeTextures() {
    if (this.scene.textures.exists('runner-box')) return;
    const g = this.scene.make.graphics({ add: false });

    // Standing: a cyan box with a lighter "visor" so you can see which way it faces.
    const w = TUNING.playerWidth;
    const h = TUNING.playerHeight;
    g.fillStyle(COLORS.runner, 1).fillRoundedRect(0, 0, w, h, 6);
    g.fillStyle(0xffffff, 0.9).fillRect(w - 12, 10, 10, 6);
    g.generateTexture('runner-box', w, h);

    // Sliding: a low, long box with the visor at the front.
    const sw = 48;
    const sh = TUNING.slideHeight;
    g.clear();
    g.fillStyle(COLORS.runner, 1).fillRoundedRect(0, 0, sw, sh, 6);
    g.fillStyle(0xffffff, 0.9).fillRect(sw - 12, 6, 10, 6);
    g.generateTexture('runner-slide', sw, sh);

    g.destroy();
  }

  // ----- Where the runner is -----
  get x() {
    return this.box.x;
  }
  get front() {
    return this.body.right;
  }
  // The runner's feet are always half a standing height below its middle
  // (sliding only shrinks the body from the top).
  get feetY() {
    return this.box.y + TUNING.playerHeight / 2;
  }
  isOnGround() {
    return this.body.blocked.down || this.body.touching.down;
  }
  isSliding() {
    return this.slideTimer > 0;
  }

  // ----- The moves -----

  // We don't jump right away: we remember the request for a short moment
  // (the "jump buffer"), and update() does the jump as soon as it can.
  requestJump() {
    if (!this.inControl) return;
    this.jumpBufferTimer = TUNING.jumpBuffer;
  }

  requestSlide() {
    if (!this.inControl) return;
    if (this.isOnGround()) {
      this.startSlide();
    } else {
      // In the air: drop fast, and slide as soon as we land.
      this.body.setVelocityY(Math.max(this.body.velocity.y, TUNING.fastFallSpeed));
      this.slideOnLanding = true;
      this.jumpBufferTimer = 0; // a slide cancels an early jump press
    }
  }

  doJump() {
    if (this.isSliding()) {
      // Can't stand up under a pipe or sign: ignore the jump and keep sliding.
      if (this.headBlocked()) {
        this.jumpBufferTimer = 0;
        return;
      }
      this.stopSlide(); // jumping cancels a slide
    }
    this.slideOnLanding = false;

    // The smart move: jumping close to a low wall turns into a vault.
    const wall = this.isOnGround() ? this.findVaultTarget(this.front) : null;
    if (wall) {
      this.doVault(wall);
      return;
    }

    this.body.setVelocityY(-TUNING.jumpSpeed);
    this.coyoteTimer = 0; // used up: no double jumps
    this.jumpBufferTimer = 0;
    this.jumpCount++;

    // Stretch the picture tall and thin for a moment: it makes the jump feel springy.
    this.squash(0.85, 1.18, 140);
    this.puffOfDust(4);
  }

  // A quick, low hop over a low wall. The wall can't hurt you while you vault it.
  doVault(wall) {
    wall.vaulted = true;
    this.body.setVelocityY(-TUNING.vaultSpeed);
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpCount++;
    this.vaultCount++;
    this.vaultStartedAt = this.scene.time.now;
    this.squash(1.1, 0.9, 120);
    this.puffOfDust(4);
  }

  // Is something overhead stopping us from standing up?
  headBlocked() {
    return this.isCeilingAbove(this.body.left - 4, this.body.right + 4);
  }

  startSlide() {
    this.slideOnLanding = false;
    this.slideCount++;
    if (this.slideTimer <= 0) {
      // Make the body half as tall. The offset keeps its feet in the same place.
      this.body.setSize(TUNING.playerWidth, TUNING.slideHeight, false);
      this.body.setOffset(0, TUNING.playerHeight - TUNING.slideHeight);
      this.picture.setTexture('runner-slide');
      this.squash(1.15, 0.85, 120);
      this.puffOfDust(5);
    }
    this.slideTimer = TUNING.slideTime;
  }

  stopSlide() {
    this.slideTimer = 0;
    this.body.setSize(TUNING.playerWidth, TUNING.playerHeight, false);
    this.body.setOffset(0, 0);
    this.picture.setTexture('runner-box');
    this.squash(0.9, 1.1, 120);
  }

  onLand() {
    this.vaultStartedAt = null;
    if (this.slideOnLanding) {
      this.startSlide();
      return;
    }
    // Squash the picture short and wide, like landing on soft knees.
    this.squash(1.2, 0.8, 120);
    this.puffOfDust(6);
  }

  // ----- Getting hit -----
  // Flash for a moment, and can't be hit again straight away.
  makeSafe() {
    this.safeUntil = this.scene.time.now + TUNING.safeTimeAfterHit * 1000;
    this.picture.setTint(0xff5a7a);
    this.scene.time.delayedCall(180, () => this.picture.clearTint());
    // A little hop, so you can feel the bump.
    if (this.isOnGround() && !this.isSliding()) this.body.setVelocityY(-260);
  }

  isSafe() {
    return this.scene.time.now < this.safeUntil;
  }

  // Stop responding to the controls (used when falling).
  loseControl() {
    this.inControl = false;
    this.jumpBufferTimer = 0;
    this.slideOnLanding = false;
  }

  // ----- Every frame -----
  // speed: how fast to run. dt: seconds since the last frame. time: the clock, in ms.
  update(speed, dt, time) {
    const body = this.body;

    // Always run forward.
    body.setVelocityX(speed);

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

    // Count down the slide, then stand back up (unless something is overhead).
    if (this.isSliding()) {
      this.slideTimer -= dt;
      if (Math.random() < 0.5) this.sparkTrail();
      if (this.slideTimer <= 0) {
        if (this.headBlocked()) this.slideTimer = 0.05; // keep sliding a little longer
        else this.stopSlide();
      }
    }

    this.updatePicture(time, onGround);
  }

  // Put the runner's picture where the body is, with a little running bounce.
  updatePicture(time, onGround) {
    const running = onGround && !this.isSliding();
    const bounce = running ? Math.abs(Math.sin(time / 70)) * 3 : 0;
    this.picture.setPosition(this.box.x, this.feetY - bounce);
    // Lean forward while running, tilt with the jump while in the air, flat while sliding.
    let angle = Phaser.Math.Clamp(this.body.velocity.y / 60, -8, 12);
    if (running) angle = 4;
    if (this.isSliding()) angle = 0;
    if (this.vaultStartedAt !== null) {
      // Tip forward over the wall and back up again, like a real vault.
      const vaultTime = (2 * TUNING.vaultSpeed) / TUNING.gravity; // seconds in the air
      const progress = Phaser.Math.Clamp((time - this.vaultStartedAt) / 1000 / vaultTime, 0, 1);
      angle = Math.sin(progress * Math.PI) * 70;
    }
    this.picture.setAngle(angle);

    // Flash on and off while safe after a hit.
    this.picture.setAlpha(this.isSafe() && Math.floor(time / 90) % 2 === 0 ? 0.25 : 1);
  }

  // ----- Little effects -----
  squash(scaleX, scaleY, duration) {
    const tweens = this.scene.tweens;
    tweens.killTweensOf(this.picture);
    this.picture.setScale(scaleX, scaleY);
    tweens.add({ targets: this.picture, scaleX: 1, scaleY: 1, duration, ease: 'Quad.easeOut' });
  }

  // A few small dots that spread out and fade, at the runner's feet.
  puffOfDust(count) {
    const scene = this.scene;
    const x = this.box.x;
    const y = this.feetY;
    for (let i = 0; i < count; i++) {
      const dot = scene.add.circle(x, y - 2, Phaser.Math.Between(2, 4), 0xffffff, 0.6).setDepth(DEPTH.effects);
      scene.tweens.add({
        targets: dot,
        x: x + Phaser.Math.Between(-30, 10),
        y: y - Phaser.Math.Between(4, 16),
        alpha: 0,
        duration: Phaser.Math.Between(250, 400),
        onComplete: () => dot.destroy(),
      });
    }
  }

  // Little sparks flying off behind the runner while sliding.
  sparkTrail() {
    const scene = this.scene;
    const x = this.body.left;
    const y = this.feetY;
    const spark = scene.add.circle(x, y - 2, 2, COLORS.roofEdge, 0.9).setDepth(DEPTH.effects);
    scene.tweens.add({
      targets: spark,
      x: x - Phaser.Math.Between(10, 40),
      y: y - Phaser.Math.Between(4, 18),
      alpha: 0,
      duration: 250,
      onComplete: () => spark.destroy(),
    });
  }
}
