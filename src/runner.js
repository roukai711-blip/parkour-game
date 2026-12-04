// Neon Rooftops: the runner.
// Everything about the runner lives here: its body, its picture, and its moves
// (running, jumping, sliding, vaulting and wall-jumping).
//
// The picture comes from the runner sprite sheet (assets/sprites/runner.png),
// a strip of 20 frames, each 80 x 80 pixels. Which frame shows when:
const RUNNER_FRAMES = {
  run: [0, 1, 2, 3, 4, 5, 6, 7], // the running cycle
  flip: [8, 9, 10, 11], // a forward flip, used for vaulting
  rise: 12, // jumping, going up
  fall: 13, // jumping, coming down
  duckStart: 15, // starting to slide
  slide: 17, // sliding, low down
  hurt: 19, // just got hit
};
const RUNNER_SCALE = 1.1; // draw the runner a little bigger than the art
const RUN_STRIDE = 22; // pixels run per frame of the running cycle

class Runner {
  // scene: the running screen. x, feetY: where to start (feetY = where its feet are).
  constructor(scene, x, feetY) {
    this.scene = scene;

    // The runner's physics body: an invisible box that gravity and rooftops act on.
    this.body = null;
    this.box = scene.add.rectangle(x, feetY - TUNING.playerHeight / 2, TUNING.playerWidth, TUNING.playerHeight);
    scene.physics.add.existing(this.box);
    this.body = this.box.body;
    this.body.setGravityY(TUNING.gravity);

    // What you see: a picture that follows the body. Keeping it separate means
    // we can squash and stretch it for fun without changing the real body size.
    // (The bottom-middle of each frame is where the feet are.)
    this.picture = scene.add
      .sprite(x, feetY, currentRunnerTexture(), RUNNER_FRAMES.run[0]) // in the chosen colour style
      .setOrigin(0.5, 1)
      .setScale(RUNNER_SCALE)
      .setDepth(DEPTH.runner);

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

    // The shield (a reward): a glowing bubble that blocks the next hit.
    this.hasShield = false;
    this.bubble = scene.add.circle(x, feetY, 40, 0x4ff3ff, 0.14).setStrokeStyle(3, 0x4ff3ff, 0.9);
    this.bubble.setDepth(DEPTH.effects).setVisible(false);

    // Questions the runner asks about the world around it. The running screen
    // fills these in (the runner itself doesn't know where the obstacles are).
    this.findVaultTarget = () => null; // is there a low wall just ahead?
    this.isCeilingAbove = () => false; // is something hanging overhead?
    this.onMissWall = () => {}; // called when you stay at a wall too long without kicking
    this.onWallKick = () => {}; // called after each wall kick

    // Wall-jumps (only in levels that have them).
    this.canWallJump = false;
    this.kicksLeft = TUNING.wallKicks;
    this.wallTime = 0; // how long we've been at a wall without kicking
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
    // (onSurface: standing on a slope or stairs, which the running screen looks after.)
    return this.body.blocked.down || this.body.touching.down || !!this.onSurface;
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
    this.squash(0.92, 1.08, 140);
    this.puffOfDust(4);
    playSound(this.scene, 'jump', 0.6);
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
    playSound(this.scene, 'vault', 0.6);
    this.squash(1.1, 0.9, 120);
    this.puffOfDust(4);
  }

  // ----- Wall-jumps -----
  // Pressing against a wall (a building's side, or a tall rooftop wall)?
  isTouchingWall() {
    return this.canWallJump && this.body.blocked.right;
  }

  // A kick up the wall. You get up to two on one wall; landing gives them back.
  doWallKick() {
    if (this.isSliding()) this.stopSlide();
    this.kicksLeft--;
    this.body.setVelocityY(-TUNING.wallKickSpeed);
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.wallTime = 0;
    this.jumpCount++;
    this.kickCount = (this.kickCount || 0) + 1;
    this.squash(0.9, 1.1, 120);
    this.wallDust();
    playSound(this.scene, 'kick', 0.7);
    this.onWallKick();
  }

  // A little puff of dust against the wall, where the foot pushes off.
  wallDust(count = 5) {
    const scene = this.scene;
    const x = this.body.right;
    const y = this.feetY - 10;
    for (let i = 0; i < count; i++) {
      const dot = scene.add.circle(x, y, Phaser.Math.Between(2, 4), 0xffffff, 0.6).setDepth(DEPTH.effects);
      scene.tweens.add({
        targets: dot,
        x: x - Phaser.Math.Between(4, 20),
        y: y + Phaser.Math.Between(-12, 12),
        alpha: 0,
        duration: Phaser.Math.Between(250, 400),
        onComplete: () => dot.destroy(),
      });
    }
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
      this.slideStartedAt = this.scene.time.now;
      playSound(this.scene, 'slide', 0.5);
      this.squash(1.1, 0.9, 120);
      this.puffOfDust(5);
    }
    this.slideTimer = TUNING.slideTime;
  }

  stopSlide() {
    this.slideTimer = 0;
    this.body.setSize(TUNING.playerWidth, TUNING.playerHeight, false);
    this.body.setOffset(0, 0);
    this.squash(0.95, 1.05, 120);
  }

  onLand() {
    this.vaultStartedAt = null;
    if (this.slideOnLanding) {
      this.startSlide();
      return;
    }
    // Just stepping down a stair (no jump, a small drop)? No thump.
    const drop = this.feetY - (this.groundY === undefined ? this.feetY : this.groundY);
    if (!this.jumpedSinceGround && drop < 45) return;
    // Squash the picture short and wide, like landing on soft knees.
    playSound(this.scene, 'land', 0.5);
    this.squash(1.1, 0.9, 120);
    this.puffOfDust(6);
  }

  // ----- Getting hit -----
  // Flash for a moment, and can't be hit again straight away.
  // seconds: how long to stay safe (normally the time in config.js).
  // hurt: show the hurt pose and flash red (not when getting back up after a revive).
  makeSafe(seconds = TUNING.safeTimeAfterHit, hurt = true) {
    this.safeUntil = this.scene.time.now + seconds * 1000;
    if (!hurt) return;
    this.hitAt = this.scene.time.now;
    this.picture.setTint(0xff5a7a);
    this.scene.time.delayedCall(180, () => this.picture.clearTint());
    // A little hop, so you can feel the bump.
    if (this.isOnGround() && !this.isSliding()) this.body.setVelocityY(-260);
  }

  isSafe() {
    return this.scene.time.now < this.safeUntil;
  }

  // ----- The shield -----
  setShield(on) {
    this.hasShield = on;
    this.bubble.setVisible(on);
    if (on) {
      playSound(this.scene, 'shieldOn', 0.6);
      this.bubble.setScale(0.2);
      this.scene.tweens.add({ targets: this.bubble, scale: 1, duration: 300, ease: 'Back.easeOut' });
    }
  }

  // The shield bursts into little sparks.
  popShield() {
    this.setShield(false);
    playSound(this.scene, 'shieldPop', 0.7);
    const scene = this.scene;
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const spark = scene.add.circle(this.bubble.x, this.bubble.y, 3, 0x4ff3ff, 1).setDepth(DEPTH.effects);
      scene.tweens.add({
        targets: spark,
        x: this.bubble.x + Math.cos(angle) * 60,
        y: this.bubble.y + Math.sin(angle) * 60,
        alpha: 0,
        duration: 350,
        onComplete: () => spark.destroy(),
      });
    }
  }

  // Stop responding to the controls (used when falling, and at stops).
  loseControl() {
    this.inControl = false;
    this.jumpBufferTimer = 0;
    this.slideOnLanding = false;
  }

  regainControl() {
    this.inControl = true;
  }

  // Put the runner back on its feet at x, standing on a roof at height feetY
  // (used when reviving after a fall).
  respawnAt(x, feetY) {
    if (this.isSliding()) this.stopSlide();
    this.body.reset(x, feetY - TUNING.playerHeight / 2);
    this.body.setVelocity(0, 0);
    this.vaultStartedAt = null;
    this.slideOnLanding = false;
    this.wasOnGround = true;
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

    // Wall-jumps: against a wall, slide down slowly, and pressing jump kicks up it.
    const touchingWall = this.isTouchingWall();
    if (onGround) this.kicksLeft = TUNING.wallKicks;
    if (touchingWall && !onGround && body.velocity.y > TUNING.wallSlideSpeed) body.setVelocityY(TUNING.wallSlideSpeed);
    // Sliding down a wall: a few specks of dust where the hands and feet scrape.
    if (touchingWall && !onGround && body.velocity.y > 0 && Math.random() < 0.3) this.wallDust(1);

    if (this.jumpBufferTimer > 0 && touchingWall && this.kicksLeft > 0 && this.inControl) {
      this.doWallKick();
    } else if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.doJump();
    } else if (onGround && !this.wasOnGround) {
      this.onLand();
    }
    // Remember the height of the ground, and whether we've jumped since leaving it.
    if (this.isOnGround()) {
      if (!this.wasOnGround || onGround) this.groundY = this.feetY;
      if (body.velocity.y >= 0) this.jumpedSinceGround = false;
    } else if (body.velocity.y < 0) {
      this.jumpedSinceGround = true;
    }
    this.wasOnGround = onGround;

    // Stuck at a wall (standing at its foot, or sliding down it) without kicking? That's a miss.
    if (touchingWall && this.inControl && body.velocity.y >= 0) {
      this.wallTime += dt;
      if (this.wallTime > TUNING.wallMissTime) {
        this.wallTime = 0;
        this.onMissWall();
      }
    } else {
      this.wallTime = 0;
    }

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

  // Put the runner's picture where the body is, and pick the right frame.
  updatePicture(time, onGround) {
    // While flipping (a big leap), the picture turns around its middle instead of its feet.
    const lift = this.spinning ? 40 * RUNNER_SCALE : 0;
    this.picture.setPosition(this.box.x, this.feetY - lift);
    this.picture.setFrame(this.pickFrame(time, onGround));

    // The shield bubble goes around the runner, gently pulsing.
    if (this.hasShield) {
      this.bubble.setPosition(this.box.x, this.feetY - 30);
      this.bubble.setFillStyle(0x4ff3ff, 0.1 + Math.abs(Math.sin(time / 300)) * 0.1);
    }

    // Flash on and off while safe after a hit.
    this.picture.setAlpha(this.isSafe() && Math.floor(time / 90) % 2 === 0 ? 0.25 : 1);
  }

  pickFrame(time, onGround) {
    const F = RUNNER_FRAMES;
    // Just hit: the hurt pose for a moment.
    if (this.hitAt !== undefined && time - this.hitAt < 250) return F.hurt;
    // Vaulting: play the forward flip, timed to last exactly as long as the hop.
    if (this.vaultStartedAt !== null) {
      const vaultTime = (2 * TUNING.vaultSpeed) / TUNING.gravity; // seconds in the air
      const progress = Phaser.Math.Clamp((time - this.vaultStartedAt) / 1000 / vaultTime, 0, 0.999);
      return F.flip[Math.floor(progress * F.flip.length)];
    }
    if (this.hacking) return F.duckStart; // kneeling at the lock
    if (this.isSliding()) return time - this.slideStartedAt < 70 ? F.duckStart : F.slide;
    if (!onGround) return this.body.velocity.y < 0 ? F.rise : F.fall;
    // Running: step through the cycle as the runner moves, so the legs match the speed.
    return F.run[Math.floor(this.box.x / RUN_STRIDE) % F.run.length];
  }

  // ----- Little effects -----
  // Stretch or squash the picture for a moment, then spring back to normal.
  squash(scaleX, scaleY, duration) {
    const tweens = this.scene.tweens;
    tweens.killTweensOf(this.picture);
    this.picture.setScale(scaleX * RUNNER_SCALE, scaleY * RUNNER_SCALE);
    tweens.add({
      targets: this.picture,
      scaleX: RUNNER_SCALE,
      scaleY: RUNNER_SCALE,
      duration,
      ease: 'Quad.easeOut',
    });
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
