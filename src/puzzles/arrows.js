// Neon Rooftops: the arrow-code puzzle.
// A code of arrows (↑ ↓ ← →) appears. Enter the arrows in order to crack it.
// A mistake resets the code (back to its first arrow). Crack 3 codes to unlock the door:
// the first has 4 arrows, then 5, then 6.
//
// Enter arrows by swiping in that direction (or dragging the mouse), with the arrow
// keys (or W A S D), or by tapping/clicking the arrow pad.

const ARROW_ANGLES = { up: 0, right: 90, down: 180, left: 270 };
const ARROW_KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right',
};
const CODE_LENGTHS = [4, 5, 6];

class ArrowPuzzle {
  constructor(scene, area, onSolved) {
    this.scene = scene;
    this.area = area;
    this.onSolved = onSolved;
    this.makeTextures();

    this.round = 0; // which code we're on
    this.progress = 0; // how many arrows of this code are entered
    this.tiles = [];

    // Little lights showing how many codes are cracked.
    const cx = area.x + area.width / 2;
    this.roundLights = CODE_LENGTHS.map((_, i) =>
      scene.add.circle(cx + (i - 1) * 34, area.y + 10, 9, 0x26304d).setStrokeStyle(2, 0x4fff8a)
    );
    this.message = scene.add
      .text(cx, area.y + 160, '', { fontFamily: 'Arial, sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ff4f6b' })
      .setOrigin(0.5);

    this.makePad(cx, area.y + area.height - 95);
    this.setUpSwipes();
    this.newCode();
  }

  makeTextures() {
    if (this.scene.textures.exists('code-arrow')) return;
    const g = this.scene.make.graphics({ add: false });
    // An arrow pointing up. (It's turned to point other ways.)
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(30, 6, 54, 32, 6, 32);
    g.fillRect(21, 30, 18, 24);
    g.generateTexture('code-arrow', 60, 60);
    g.destroy();
  }

  // Show a new random code.
  newCode() {
    this.tiles.forEach((tile) => tile.parts.forEach((p) => p.destroy()));
    const length = CODE_LENGTHS[this.round];
    const directions = Object.keys(ARROW_ANGLES);
    this.code = [];
    for (let i = 0; i < length; i++) this.code.push(Phaser.Utils.Array.GetRandom(directions));

    const size = 66;
    const gap = 12;
    const left = this.area.x + (this.area.width - (length * size + (length - 1) * gap)) / 2 + size / 2;
    const y = this.area.y + 85;
    this.tiles = this.code.map((direction, i) => {
      const x = left + i * (size + gap);
      const box = this.scene.add.rectangle(x, y, size, size, 0x1d2b52).setStrokeStyle(3, 0x4ff3ff);
      const arrow = this.scene.add.image(x, y, 'code-arrow').setAngle(ARROW_ANGLES[direction]).setScale(0.8);
      return { box, arrow, parts: [box, arrow] };
    });
    this.progress = 0;
    this.drawTiles();
  }

  drawTiles() {
    this.tiles.forEach((tile, i) => {
      const done = i < this.progress;
      const current = i === this.progress;
      tile.box.setFillStyle(done ? 0x1f8a4c : 0x1d2b52);
      tile.box.setStrokeStyle(current ? 5 : 3, current ? 0xffe14f : done ? 0x4fff8a : 0x4ff3ff);
      tile.arrow.setTint(done ? 0xd8ffe6 : 0xffffff);
    });
  }

  // An arrow was entered (by swipe, key or pad).
  enter(direction) {
    if (this.solved || this.waiting) return;
    if (direction === this.code[this.progress]) {
      this.progress++;
      playSound(this.scene, 'beep', 0.6);
      this.message.setText('');
      this.drawTiles();
      if (this.progress === this.code.length) this.codeCracked();
    } else {
      // A mistake: flash red, and start this code again.
      playSound(this.scene, 'buzz', 0.6);
      this.message.setText('Wrong arrow! Start this code again.');
      this.tiles.forEach((tile) => tile.box.setFillStyle(0x9b1d3a));
      this.scene.cameras.main.shake(120, 0.004);
      this.waiting = true;
      this.scene.time.delayedCall(450, () => {
        this.waiting = false;
        this.progress = 0;
        this.drawTiles();
      });
    }
  }

  codeCracked() {
    this.roundLights[this.round].setFillStyle(0x4fff8a);
    this.round++;
    if (this.round === CODE_LENGTHS.length) {
      this.solved = true;
      this.scene.time.delayedCall(300, () => this.onSolved());
      return;
    }
    this.message.setText('Code cracked! Next one…').setColor('#4fff8a');
    this.waiting = true;
    this.scene.time.delayedCall(700, () => {
      this.waiting = false;
      this.message.setText('').setColor('#ff4f6b');
      this.newCode();
    });
  }

  // Four buttons in a cross, for tapping or clicking.
  makePad(cx, cy) {
    const spots = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
    const size = 58;
    Object.entries(spots).forEach(([direction, [dx, dy]]) => {
      const x = cx + dx * (size + 6);
      const y = cy + dy * (size + 6) * 0.85;
      const box = this.scene.add.rectangle(x, y, size, size * 0.8, 0x261447).setStrokeStyle(2, 0x9a8fb8);
      this.scene.add.image(x, y, 'code-arrow').setAngle(ARROW_ANGLES[direction]).setScale(0.55).setTint(0xc8b6e8);
      const hit = this.scene.add.zone(x, y, size + 6, size * 0.8 + 6).setInteractive({ useHandCursor: true });
      hit.isArrowPad = true;
      hit.on('pointerdown', () => {
        box.setFillStyle(0x4a2a80);
        this.scene.time.delayedCall(100, () => box.setFillStyle(0x261447));
        this.enter(direction);
      });
    });
  }

  // Swipes anywhere in the panel (but not starting on the arrow pad).
  setUpSwipes() {
    const input = this.scene.input;
    input.on('pointerdown', (pointer, under) => {
      // A touch that starts on the arrow pad is a button press, not a swipe.
      const onPad = under.some((thing) => thing.isArrowPad);
      this.swipe = onPad ? null : { x: pointer.x, y: pointer.y };
    });
    input.on('pointermove', (pointer) => {
      if (!this.swipe || !pointer.isDown) return;
      const dx = pointer.x - this.swipe.x;
      const dy = pointer.y - this.swipe.y;
      if (Math.hypot(dx, dy) < 28) return;
      // Whichever way it moved most is the direction.
      const direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      this.swipe = null; // one arrow per swipe
      this.enter(direction);
    });
    input.on('pointerup', () => (this.swipe = null));
  }

  key(name) {
    if (ARROW_KEYS[name]) this.enter(ARROW_KEYS[name]);
  }
}
