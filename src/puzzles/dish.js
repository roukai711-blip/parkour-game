// Neon Rooftops: the satellite dish puzzle.
// A satellite drifts slowly across the sky. Turn the dish to point at it and keep it
// there: the signal bar fills while you're on target (and slowly drains when you're not).
// Fill the bar to break in.
//
// Turn the dish by dragging left and right (finger or mouse), or holding ← → (or A / D).

const DISH = {
  min: -65, // the dish can turn from -65 degrees (left)...
  max: 65, // ...to +65 degrees (right). 0 is straight up.
  dragSpeed: 0.35, // degrees per pixel dragged
  keySpeed: 60, // degrees per second while holding an arrow key
  onTarget: 8, // how close (in degrees) counts as "pointing at it"
  fillTime: 1.6, // seconds on target to fill the signal bar
  drainTime: 4, // seconds for a full bar to drain away when off target
  satSpeed: 9, // how fast the satellite drifts (degrees per second)
};

class DishPuzzle {
  constructor(scene, area, onSolved) {
    this.scene = scene;
    this.onSolved = onSolved;
    this.cx = area.x + area.width / 2 - 30;
    this.base = area.y + area.height - 40; // where the dish stands
    this.radius = 230; // how far away the satellite is drawn

    this.angle = Phaser.Math.Between(0, 1) ? DISH.min + 10 : DISH.max - 10; // start pointing off to one side
    this.satAngle = Phaser.Math.Between(-30, 30);
    this.satDirection = Phaser.Math.Between(0, 1) ? 1 : -1;
    this.signal = 0;
    this.solved = false;

    // The beam (drawn each frame) and the sky arc the satellite moves along.
    this.beam = scene.add.graphics();
    const arc = scene.add.graphics();
    arc.lineStyle(2, 0x4ff3ff, 0.18).beginPath();
    arc.arc(this.cx, this.base, this.radius, Phaser.Math.DegToRad(-90 + DISH.min), Phaser.Math.DegToRad(-90 + DISH.max)).strokePath();

    // The satellite: a little body with two solar panels, blinking.
    this.sat = scene.add.container(0, 0);
    const panels = scene.add.graphics();
    panels.fillStyle(0x4f7fff, 1).fillRect(-30, -6, 20, 12).fillRect(10, -6, 20, 12);
    panels.fillStyle(0xdfe6f0, 1).fillRect(-9, -8, 18, 16);
    this.satLight = scene.add.circle(0, -12, 3, 0xff3b5c);
    this.sat.add([panels, this.satLight]);
    scene.tweens.add({ targets: this.satLight, alpha: 0.2, duration: 400, yoyo: true, repeat: -1 });

    // The dish: a stand and a bowl that turns.
    const stand = scene.add.graphics();
    stand.fillStyle(0x3b3458, 1).fillRect(this.cx - 8, this.base - 10, 16, 40).fillRect(this.cx - 40, this.base + 26, 80, 10);
    this.dish = scene.add.container(this.cx, this.base - 10);
    // A ∪-shaped bowl opening towards the sky, with an arm in the middle pointing the way.
    const bowl = scene.add.graphics();
    bowl.lineStyle(12, 0xc8d0e0, 1).beginPath();
    bowl.arc(0, -46, 50, Phaser.Math.DegToRad(25), Phaser.Math.DegToRad(155), false).strokePath();
    bowl.fillStyle(0x9aa6c4, 1).fillRect(-3, -50, 6, 46).fillCircle(0, -52, 7);
    this.dish.add(bowl);

    // The signal bar, on the right.
    this.barBox = { x: area.x + area.width - 50, y: area.y + 20, w: 28, h: area.height - 70 };
    this.bar = scene.add.graphics();
    scene.add
      .text(this.barBox.x + this.barBox.w / 2, this.barBox.y + this.barBox.h + 8, 'SIGNAL', { fontFamily: 'Arial, sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#4fff8a' })
      .setOrigin(0.5, 0);
    this.hint = scene.add
      .text(this.cx, area.y + 4, 'Keep the dish pointed at the satellite!', { fontFamily: 'Arial, sans-serif', fontSize: '20px', color: '#c8d8e0' })
      .setOrigin(0.5, 0);

    this.setUpControls();
    this.draw();
  }

  setUpControls() {
    const input = this.scene.input;
    input.on('pointerdown', (pointer) => (this.dragX = pointer.x));
    input.on('pointermove', (pointer) => {
      if (this.dragX === null || this.dragX === undefined || !pointer.isDown) return;
      this.turnBy((pointer.x - this.dragX) * DISH.dragSpeed);
      this.dragX = pointer.x;
    });
    input.on('pointerup', () => (this.dragX = null));
    if (input.keyboard) this.keys = input.keyboard.addKeys({ left: 'LEFT', right: 'RIGHT', a: 'A', d: 'D' });
  }

  turnBy(degrees) {
    if (this.solved) return;
    this.angle = Phaser.Math.Clamp(this.angle + degrees, DISH.min, DISH.max);
  }

  onTarget() {
    return Math.abs(this.angle - this.satAngle) <= DISH.onTarget;
  }

  // Called every frame by the break-in screen.
  update(dt) {
    if (this.solved) return;
    if (this.keys) {
      const direction = (this.keys.right.isDown || this.keys.d.isDown ? 1 : 0) - (this.keys.left.isDown || this.keys.a.isDown ? 1 : 0);
      if (direction) this.turnBy(direction * DISH.keySpeed * dt);
    }
    // The satellite drifts, turning back at the edges (and now and then on its own).
    this.satAngle += this.satDirection * DISH.satSpeed * dt;
    if (this.satAngle > DISH.max - 12 || this.satAngle < DISH.min + 12 || Math.random() < dt * 0.15) {
      this.satDirection *= -1;
      this.satAngle = Phaser.Math.Clamp(this.satAngle, DISH.min + 12, DISH.max - 12);
    }
    // The signal fills while on target, and drains slowly when not.
    const before = this.signal;
    this.signal = this.onTarget() ? Math.min(1, this.signal + dt / DISH.fillTime) : Math.max(0, this.signal - dt / DISH.drainTime);
    if (Math.floor(before * 8) !== Math.floor(this.signal * 8) && this.signal > before) playSound(this.scene, 'beep', 0.3);
    this.draw();
    if (this.signal >= 1) {
      this.solved = true;
      this.hint.setText('Signal locked!').setColor('#4fff8a');
      this.onSolved();
    }
  }

  draw() {
    const rad = Phaser.Math.DegToRad(this.satAngle - 90);
    this.sat.setPosition(this.cx + Math.cos(rad) * this.radius, this.base + Math.sin(rad) * this.radius);
    this.dish.setAngle(this.angle);

    // The beam: a dotted line from the dish, green when it's on the satellite.
    const on = this.onTarget();
    const beamRad = Phaser.Math.DegToRad(this.angle - 90);
    this.beam.clear();
    this.beam.fillStyle(on ? 0x4fff8a : 0x4ff3ff, on ? 0.9 : 0.4);
    for (let d = 70; d < this.radius - 20; d += 16) {
      this.beam.fillCircle(this.cx + Math.cos(beamRad) * d, this.base - 10 + Math.sin(beamRad) * d, 3);
    }

    const { x, y, w, h } = this.barBox;
    this.bar.clear();
    this.bar.fillStyle(0x07130c, 1).fillRoundedRect(x, y, w, h, 6);
    this.bar.fillStyle(0x4fff8a, 1).fillRoundedRect(x + 3, y + 3 + (h - 6) * (1 - this.signal), w - 6, (h - 6) * this.signal, 4);
    this.bar.lineStyle(2, 0x4fff8a, 1).strokeRoundedRect(x, y, w, h, 6);
  }
}
