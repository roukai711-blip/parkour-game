// Neon Rooftops: the secret room.
// Slide into a level's glowing hatch and break in, and you drop into this short,
// safe room: a hidden data vault with the level's last 3 chips. Nothing here can
// hurt you and there are no gaps. At the far end, a door takes you back up to the
// rooftops, just past the hatch.
//
// The three chips:
//   1. up in the air: jump at the glowing arrow
//   2. very high up: jump while on the bounce pad for a super jump
//   3. up in the air again: jump at the second arrow

const ROOM = {
  width: 2500, // how long the room is
  floor: 440, // the floor's height on the screen
  speed: 280, // a calm running speed
  padSpeed: 1150, // a super jump from the bounce pad (a normal jump is 760)
  doorAt: 2330, // where the way out is
};

class SecretRoomScene extends Phaser.Scene {
  constructor() {
    super('SecretRoomScene');
  }

  // data: { chips: the room's 3 chips ({ id }), skip: ids already collected this run,
  //         onCollect(chip): returns a new runner style's name, if one unlocked,
  //         onDone(): back to the rooftops }
  init(data) {
    this.roomChips = data.chips;
    this.skip = data.skip || [];
    this.onCollect = data.onCollect;
    this.onDone = data.onDone;
  }

  create() {
    setMusicMood(this, 'calm');
    this.leaving = false;
    this.drawRoom();

    // The floor: one long solid strip.
    this.floor = this.physics.add.staticGroup();
    const floor = this.add.rectangle(0, ROOM.floor, ROOM.width, 60, 0x000000, 0).setOrigin(0, 0);
    this.floor.add(floor);

    // The chips, and where they are (see the top of this file).
    const jumpTop = (TUNING.jumpSpeed * TUNING.jumpSpeed) / (2 * TUNING.gravity); // how high a jump goes (144)
    const standingTop = ROOM.floor - TUNING.playerHeight;
    this.pad = { x: 1180, width: 100 };
    const places = [
      { x: 700, y: standingTop - jumpTop + 40, arrowAt: 590 },
      { x: this.pad.x + 210, y: standingTop - 270 },
      { x: 1900, y: standingTop - jumpTop + 40, arrowAt: 1790 },
    ];
    const chips = this.roomChips.map((chip, i) => Object.assign({ width: CHIP_RADIUS * 2 }, chip, places[i]));
    this.chips = new Chips(this, { chips }, this.skip, (chip) => this.collect(chip));
    this.found = this.roomChips.filter((c) => this.skip.includes(c.id)).length;
    places.forEach((p) => p.arrowAt && this.drawArrow(p.arrowAt));
    this.drawPad();

    // The runner, with a super jump on the bounce pad.
    this.runner = new Runner(this, 140, ROOM.floor);
    this.physics.add.collider(this.runner.box, this.floor);
    const jump = this.runner.doJump.bind(this.runner);
    this.runner.doJump = () => {
      const onPad = this.onPad();
      jump();
      if (onPad) {
        this.runner.body.setVelocityY(-ROOM.padSpeed);
        playSound(this, 'kick', 0.7);
        this.tweens.add({ targets: this.padGlow, alpha: 1, duration: 80, yoyo: true });
      }
    };
    this.controls = new Controls(this, {
      jump: () => this.runner.requestJump(),
      slide: () => this.runner.requestSlide(),
    });

    this.createHud();
    this.cameras.main.setBounds(0, 0, ROOM.width, GAME_HEIGHT);
    this.cameras.main.fadeIn(400, 7, 3, 15);
  }

  onPad() {
    const r = this.runner;
    return r.isOnGround() && r.body.right > this.pad.x && r.body.left < this.pad.x + this.pad.width;
  }

  collect(chip) {
    this.found++;
    this.chipText.setText(`${this.found} / ${this.roomChips.length}`);
    const unlocked = this.onCollect(chip);
    if (unlocked) this.tip(`New colour unlocked: ${unlocked}!`, '#ff9be9');
    else if (this.found === this.roomChips.length) this.tip('All 3 secret chips!', '#4fff8a');
  }

  // ---------- Drawing ----------

  drawRoom() {
    // A dark vault: back wall, glowing stripes, and rows of blinking server racks.
    this.add.rectangle(0, 0, ROOM.width, GAME_HEIGHT, 0x0b0820).setOrigin(0, 0);
    const g = this.add.graphics();
    g.fillStyle(0x140f33, 1).fillRect(0, 60, ROOM.width, ROOM.floor - 60);
    g.lineStyle(2, 0x4ff3ff, 0.25).lineBetween(0, 60, ROOM.width, 60);
    g.lineStyle(2, 0xff4fd8, 0.18).lineBetween(0, 90, ROOM.width, 90);
    for (let x = 60; x < ROOM.width; x += 260) {
      g.fillStyle(0x1d1640, 1).fillRect(x, 150, 120, ROOM.floor - 150);
      g.lineStyle(2, 0x4ff3ff, 0.35).strokeRect(x, 150, 120, ROOM.floor - 150);
      for (let y = 170; y < ROOM.floor - 20; y += 28) {
        g.fillStyle(0x2a2155, 1).fillRect(x + 10, y, 100, 18);
        const light = this.add.rectangle(x + 96, y + 9, 6, 6, Phaser.Utils.Array.GetRandom([0x4ff3ff, 0x4fff8a, 0xff4fd8]));
        this.tweens.add({ targets: light, alpha: 0.2, duration: Phaser.Math.Between(300, 1200), yoyo: true, repeat: -1 });
      }
    }
    // The floor: a glowing edge, with a dark floor below.
    g.fillStyle(0x07030f, 1).fillRect(0, ROOM.floor, ROOM.width, GAME_HEIGHT - ROOM.floor);
    g.fillStyle(0xff4fd8, 1).fillRect(0, ROOM.floor, ROOM.width, 3);

    this.add
      .text(400, 110, 'SECRET ROOM', uiFont(40, COLORS.neonPink))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonPink, 14, true, true);

    // The way out: a glowing door at the far end.
    g.fillStyle(0x07030f, 1).fillRect(ROOM.doorAt, ROOM.floor - 110, 70, 110);
    g.lineStyle(4, 0x4fff8a, 1).strokeRect(ROOM.doorAt, ROOM.floor - 110, 70, 110);
    this.add.text(ROOM.doorAt + 35, ROOM.floor - 135, 'EXIT', uiFont(22, '#4fff8a')).setOrigin(0.5).setShadow(0, 0, '#4fff8a', 8, true, true);
  }

  // A glowing up-arrow on the floor: "jump here".
  drawArrow(x) {
    const arrow = this.add.text(x, ROOM.floor - 4, '⬆', uiFont(30, COLORS.neonYellow)).setOrigin(0.5, 1);
    arrow.setShadow(0, 0, COLORS.neonYellow, 10, true, true);
    this.tweens.add({ targets: arrow, y: ROOM.floor - 14, duration: 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // The bounce pad: a springy glowing strip in the floor.
  drawPad() {
    const { x, width } = this.pad;
    this.add.rectangle(x, ROOM.floor - 8, width, 8, 0x4fff8a).setOrigin(0, 0);
    this.padGlow = this.add.rectangle(x - 6, ROOM.floor - 20, width + 12, 22, 0x4fff8a, 0.35).setOrigin(0, 0).setAlpha(0.4);
    this.tweens.add({ targets: this.padGlow, alpha: 0.15, duration: 500, yoyo: true, repeat: -1 });
    this.add.text(x + width / 2, ROOM.floor - 70, 'Jump on the pad!', uiFont(20, '#4fff8a')).setOrigin(0.5).setShadow(0, 0, '#4fff8a', 8, true, true);
  }

  createHud() {
    this.add.image(30, 30, 'chip').setScale(0.7).setScrollFactor(0).setDepth(DEPTH.hud);
    this.chipText = this.add
      .text(50, 18, `${this.found} / ${this.roomChips.length}`, { fontFamily: 'Arial, sans-serif', fontSize: '22px', color: '#ff9be9' })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    // The on-screen jump and slide buttons, if they're chosen in Settings
    // (made the same way as on the running screen).
    if (loadSettings().controls === 'buttons') {
      RunScene.prototype.makeHudButton.call(this, GAME_WIDTH - 62, 352, 64, '▲', () => this.runner.requestJump(), 96);
      RunScene.prototype.makeHudButton.call(this, GAME_WIDTH - 62, 452, 64, '▼', () => this.runner.requestSlide(), 96);
    }
    this.tip('Secret room! Grab the chips.', COLORS.neonCyan);
  }

  // A short message that floats up and fades.
  tip(words, color) {
    if (this.currentTip && this.currentTip.active) this.currentTip.destroy();
    const text = this.add
      .text(GAME_WIDTH / 2, 150, words, uiFont(28, color))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, color, 10, true, true);
    this.tweens.add({ targets: text, y: 120, alpha: 0, delay: 1400, duration: 500, onComplete: () => text.destroy() });
    this.currentTip = text;
  }

  // ---------- Every frame ----------

  update(time, deltaMs) {
    const dt = Math.min(deltaMs, 50) / 1000;
    const speed = this.leaving ? 0 : ROOM.speed;
    this.runner.update(speed, dt, time);
    this.cameras.main.scrollX = this.runner.x - TUNING.playerScreenX;
    this.chips.update(this.cameras.main.scrollX, this.runner.body);

    // Through the door: back up to the rooftops.
    if (!this.leaving && this.runner.x > ROOM.doorAt + 35) {
      this.leaving = true;
      this.runner.loseControl();
      this.runner.picture.setVisible(false);
      playSound(this, 'unlock', 0.6);
      this.cameras.main.fadeOut(400, 7, 3, 15);
      this.cameras.main.once('camerafadeoutcomplete', () => {
        this.scene.stop();
        this.onDone();
      });
    }
  }
}
