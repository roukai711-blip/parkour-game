// Neon Rooftops: the vibrating-lockpick puzzle.
// Slowly turn the lockpick. Near the hidden "sweet spot" the lock shakes more,
// a humming sound gets louder and higher, and (on Android phones) the phone vibrates.
// Hold the pick still in the right spot for a moment to open the lock.
//
// iPhones don't let web pages vibrate, and computers can't vibrate at all, so the
// shaking and the sound are always enough to find the spot on their own.
//
// Turn the pick by dragging left and right (finger or mouse), or holding ← → (or A / D).

const PICK = {
  min: -80, // the pick can turn from -80 degrees (left)...
  max: 80, // ...to +80 degrees (right). 0 is straight up.
  dragSpeed: 0.3, // degrees per pixel dragged (slow, so you can feel your way)
  keySpeed: 45, // degrees per second while holding an arrow key
  sweetSpot: 7, // how close (in degrees) counts as "in the right spot"
  feelRange: 55, // how far away you can start to feel the shaking
  holdTime: 0.8, // seconds to hold still in the right spot
};

class LockpickPuzzle {
  constructor(scene, area, onSolved) {
    this.scene = scene;
    this.onSolved = onSolved;
    this.cx = area.x + area.width / 2;
    this.cy = area.y + area.height / 2 + 20;

    // The hidden sweet spot, somewhere away from where the pick starts.
    this.target = Phaser.Math.Between(-40, 70);
    this.angle = PICK.min;
    this.held = 0; // how long the pick has been held in the right spot
    this.vibrateTimer = 0;

    this.drawLock();
    this.hint = scene.add
      .text(this.cx, area.y + area.height - 4, 'Turn slowly. Stop where it shakes the most!', {
        fontFamily: 'Arial, sans-serif',
        fontSize: '20px',
        color: '#c8d8e0',
      })
      .setOrigin(0.5, 1);
    this.setUpControls();
    this.startHum();
    scene.events.once('shutdown', () => this.destroy());
  }

  drawLock() {
    const scene = this.scene;
    const { cx, cy } = this;
    // The lock: a metal ring, with a core that turns when it opens.
    this.body = scene.add.container(cx, cy);
    const ring = scene.add.circle(0, 0, 105, 0x6f7f99).setStrokeStyle(6, 0x9aa6c4);
    this.core = scene.add.container(0, 0);
    const coreDisc = scene.add.circle(0, 0, 70, 0x3b4566).setStrokeStyle(4, 0x2b3350);
    const keyhole = scene.add.graphics();
    keyhole.fillStyle(0x0b0618, 1).fillCircle(0, -12, 14).fillTriangle(-10, -6, 10, -6, 0, 30);
    this.glow = scene.add.circle(0, 0, 70, 0x4fff8a, 0);
    this.core.add([coreDisc, this.glow, keyhole]);
    this.body.add([ring, this.core]);

    // How long you've held still in the right spot: a ring that fills up.
    this.progressRing = scene.add.graphics();

    // The pick: a thin bar from the keyhole, with a handle at the end.
    this.pick = scene.add.container(cx, cy);
    const bar = scene.add.rectangle(0, -70, 6, 140, 0xd9e2ff).setOrigin(0.5, 0.5);
    const handle = scene.add.rectangle(0, -150, 22, 34, 0xff4fd8).setStrokeStyle(2, 0xffffff);
    this.pick.add([bar, handle]);
  }

  setUpControls() {
    const input = this.scene.input;
    input.on('pointerdown', (pointer) => {
      this.dragX = pointer.x;
      this.unlockSound();
    });
    input.on('pointermove', (pointer) => {
      if (this.dragX === null || this.dragX === undefined || !pointer.isDown) return;
      this.turnBy((pointer.x - this.dragX) * PICK.dragSpeed);
      this.dragX = pointer.x;
    });
    input.on('pointerup', () => (this.dragX = null));
    if (input.keyboard) {
      this.keys = input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D' });
    }
  }

  turnBy(degrees) {
    if (this.solved) return;
    const before = this.angle;
    this.angle = Phaser.Math.Clamp(this.angle + degrees, PICK.min, PICK.max);
    if (Math.abs(degrees) > 0.05) this.lastMoved = this.scene.time.now;
    // A little tick every few degrees, like the pins clicking inside the lock.
    if (Math.floor(before / 4) !== Math.floor(this.angle / 4)) playSound(this.scene, 'tick', 0.35);
  }

  // 0 when far from the sweet spot, up to 1 right on it.
  closeness() {
    const away = Math.abs(this.angle - this.target);
    return Math.max(0, 1 - away / PICK.feelRange);
  }

  key(name) {
    this.unlockSound();
  }

  // Called every frame by the break-in screen.
  update(dt) {
    if (this.solved) return;
    if (this.keys) {
      const direction = (this.keys.right.isDown || this.keys.d.isDown ? 1 : 0) - (this.keys.left.isDown || this.keys.a.isDown ? 1 : 0);
      if (direction) this.turnBy(direction * PICK.keySpeed * dt);
    }
    this.pick.setAngle(this.angle);

    // Feedback: the closer you are, the more it shakes, hums and buzzes.
    const c = this.closeness();
    const shake = c * c * 7;
    this.body.setPosition(this.cx + (Math.random() - 0.5) * shake, this.cy + (Math.random() - 0.5) * shake);
    this.setHum(c);
    this.vibrate(c, dt);

    // In the right spot and held still? Fill the ring; when it's full, the lock opens.
    const inSpot = Math.abs(this.angle - this.target) <= PICK.sweetSpot;
    const still = this.scene.time.now - (this.lastMoved || 0) > 150;
    this.held = inSpot ? (still ? this.held + dt : this.held) : 0;
    this.drawProgress(this.held / PICK.holdTime);
    if (this.held >= PICK.holdTime) this.open();
  }

  drawProgress(fraction) {
    const g = this.progressRing;
    g.clear();
    if (fraction <= 0) return;
    g.lineStyle(8, 0x4fff8a, 1);
    g.beginPath();
    g.arc(this.cx, this.cy, 118, -Math.PI / 2, -Math.PI / 2 + Math.min(1, fraction) * Math.PI * 2);
    g.strokePath();
  }

  open() {
    this.solved = true;
    this.setHum(0);
    this.body.setPosition(this.cx, this.cy);
    this.glow.setFillStyle(0x4fff8a, 0.5);
    this.scene.tweens.add({ targets: [this.core], angle: 90, duration: 400, ease: 'Back.easeOut' });
    this.scene.tweens.add({ targets: this.pick, angle: this.angle + 90, duration: 400, ease: 'Back.easeOut' });
    this.scene.time.delayedCall(500, () => this.onSolved());
  }

  // ----- The humming sound -----
  // A simple tone made by the browser: louder and higher the closer you are.
  startHum() {
    const context = this.scene.sound.context; // only there when the browser supports Web Audio
    if (!context) return;
    this.osc = context.createOscillator();
    this.gain = context.createGain();
    this.osc.type = 'triangle';
    this.gain.gain.value = 0;
    this.osc.connect(this.gain).connect(context.destination);
    this.osc.start();
  }

  // Phones only allow sound after a touch, so wake the sound up when the player touches.
  unlockSound() {
    const context = this.scene.sound.context;
    if (context && context.state === 'suspended') context.resume();
  }

  setHum(c) {
    if (!this.osc) return;
    const context = this.scene.sound.context;
    const volume = this.scene.sound.mute ? 0 : this.scene.sound.volume;
    this.gain.gain.setTargetAtTime(c * c * 0.18 * volume, context.currentTime, 0.03);
    this.osc.frequency.setTargetAtTime(180 + c * 420, context.currentTime, 0.03);
  }

  // ----- Vibration (Android phones only) -----
  vibrate(c, dt) {
    if (!navigator.vibrate || c < 0.35) return;
    this.vibrateTimer -= dt;
    if (this.vibrateTimer > 0) return;
    this.vibrateTimer = 0.25;
    navigator.vibrate(Math.round(10 + c * c * 60)); // longer buzzes when closer
  }

  destroy() {
    if (this.osc) {
      this.osc.stop();
      this.osc.disconnect();
      this.osc = null;
    }
    if (navigator.vibrate) navigator.vibrate(0);
  }
}
