// Neon Rooftops: the intro ("The heist call"), about 30 seconds, before the title screen.
//
//   0–6 s    Black screen, rain. Typewriter text: "Neon City. 11:58 PM."
//   6–14 s   The camera rises from a dark street, past lit windows and neon signs, to the rooftops.
//   14–20 s  A security drone sweeps a red searchlight across a rooftop; a robot rolls past.
//            "The data vaults are locked tight."
//   20–26 s  The runner lands on the edge, looks out and sprints; cinema bars slide in for one
//            slow-motion leap across a gap.
//   26–30 s  NEON ROOFTOPS flickers on like a neon sign, letter by letter. Then the title screen.
//
// It plays every time the game opens. The very first time it can't be skipped; after that, a
// tap, click or key press skips it. Everything is drawn from the game's own art and code.

const INTRO_SEEN_KEY = 'neonRooftops.introSeen';
const INTRO = {
  streetY: 1500, // how far down the street is (the camera starts there and rises to 0)
  roofY: 420, // the rooftops' height on the screen at the end
  gapX: 1120, // the gap the runner leaps across
};

function introSeen() {
  try {
    return localStorage.getItem(INTRO_SEEN_KEY) === 'yes';
  } catch (e) {
    return false;
  }
}

function rememberIntroSeen() {
  try {
    localStorage.setItem(INTRO_SEEN_KEY, 'yes');
  } catch (e) {
    // Not saved: it just can't be skipped next time either.
  }
}

class IntroScene extends Phaser.Scene {
  constructor() {
    super('IntroScene');
  }

  create() {
    this.done = false;
    this.startAt = this.time.now; // (when the intro started, for the timeline)
    this.skippable = introSeen();
    this.runnerAnim = null; // { from, to, fps } while the runner's legs are moving
    setMusicMood(this, 'calm');

    this.buildWorld();
    this.cameras.main.setScroll(0, INTRO.streetY);
    this.blackout = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000).setOrigin(0, 0).setScrollFactor(0).setDepth(150);
    this.startRain();
    this.makeCinemaBars();

    // The timeline (in milliseconds).
    const at = (ms, fn) => this.time.delayedCall(ms, fn);
    at(600, () => this.typewriter('Neon City. 11:58 PM.', 2600));
    at(1500, () => playSound(this, 'thunder', 0.35));
    at(5200, () => this.tweens.add({ targets: this.caption, alpha: 0, duration: 500 }));
    // The camera rises from the street to the rooftops.
    at(5600, () => {
      this.tweens.add({ targets: this.blackout, alpha: 0, duration: 1500 });
      this.tweens.add({ targets: this.cameras.main, scrollY: 0, duration: 8200, ease: 'Sine.easeInOut' });
    });
    // The drone and the robot.
    at(13600, () => this.droneAndRobot());
    at(14600, () => this.typewriter('The data vaults are locked tight.', 1800));
    at(19200, () => this.tweens.add({ targets: this.caption, alpha: 0, duration: 400 }));
    // The runner.
    at(19800, () => this.runnerArrives());
    // The title.
    at(26000, () => this.neonTitle());
    at(30500, () => this.finish());

    // Skipping (not the very first time). The first tap also lets phones play sound.
    this.input.on('pointerdown', () => this.trySkip());
    if (this.input.keyboard) this.input.keyboard.on('keydown', () => this.trySkip());
    if (this.skippable) {
      this.add
        .text(GAME_WIDTH - 16, GAME_HEIGHT - 14, 'Tap to skip ›', uiFont(18, '#c8b6e8', false))
        .setOrigin(1, 1)
        .setScrollFactor(0)
        .setDepth(160);
    }
  }

  // ---------- The world: the sky, the skyline, the street, the buildings and the rooftops ----------

  buildWorld() {
    const sky = LEVELS[0].sky;
    drawNightSky(this, sky);
    // The distant skyline: further layers move less as the camera rises (parallax).
    drawSkyline(this, sky).forEach((layer) => layer.picture.setScrollFactor(0, layer.speed + 0.1).setDepth(1));

    makeFacadeTexture(this);
    const bottom = INTRO.streetY + GAME_HEIGHT;
    // Two buildings with a gap between them (the runner leaps it), and a far one on the right.
    const buildings = [
      { x: -40, width: INTRO.gapX + 40, top: INTRO.roofY },
      { x: INTRO.gapX + 150, width: 900, top: INTRO.roofY + 30 },
    ];
    this.roofs = buildings;
    buildings.forEach((b) => {
      this.add.tileSprite(b.x, b.top, b.width, bottom - b.top, 'facade').setOrigin(0, 0).setDepth(10);
      this.add.rectangle(b.x, b.top, b.width, 10, COLORS.roofDetail).setOrigin(0, 0).setDepth(10);
      this.add.rectangle(b.x, b.top, b.width, 3, COLORS.roofEdge).setOrigin(0, 0).setDepth(10);
    });

    // Neon signs on the walls, at different heights (seen as the camera rises).
    const signs = [
      ['NOODLES', 160, 1250, 0xff4fd8],
      ['HOTEL', 640, 1020, 0x4ff3ff],
      ['24/7', 300, 760, 0xffe14f],
      ['ARCADE', 820, 1380, 0x4fff8a],
      ['PIZZA', 1450, 900, 0xff4fd8],
    ];
    signs.forEach(([word, x, y, color]) => {
      const hex = '#' + color.toString(16).padStart(6, '0');
      const box = this.add.rectangle(x, y, word.length * 22 + 30, 48, 0x1a0b2e).setStrokeStyle(3, color).setDepth(11);
      const text = this.add.text(x, y, word, uiFont(26, hex)).setOrigin(0.5).setShadow(0, 0, hex, 12, true, true).setDepth(12);
      // Neon flickers now and then.
      this.tweens.add({ targets: [box, text], alpha: 0.35, duration: 60, yoyo: true, repeat: -1, repeatDelay: Phaser.Math.Between(900, 2600) });
    });

    // The street: a dark road with a glowing kerb and a few street lights.
    const streetTop = INTRO.streetY + GAME_HEIGHT - 70;
    this.add.rectangle(-50, streetTop, 2400, 120, 0x07030f).setOrigin(0, 0).setDepth(13);
    this.add.rectangle(-50, streetTop, 2400, 3, 0xff4fd8, 0.8).setOrigin(0, 0).setDepth(13);
    [120, 520, 920].forEach((x) => {
      this.add.rectangle(x, streetTop - 110, 6, 110, 0x3b3458).setOrigin(0.5, 0).setDepth(13);
      this.add.circle(x, streetTop - 112, 8, 0xffe14f).setDepth(13);
      this.add.ellipse(x, streetTop - 30, 120, 70, 0xffe14f, 0.12).setDepth(13);
    });

    // The runner (in your colours), waiting above the screen until its moment.
    this.runner = this.add.sprite(-80, -200, currentRunnerTexture(), RUNNER_FRAMES.fall).setOrigin(0.5, 1).setScale(1.4).setDepth(30);
  }

  startRain() {
    if (!this.textures.exists('raindrop')) {
      const g = this.make.graphics({ add: false });
      g.fillStyle(0xcfe6ff, 1).fillRect(0, 0, 2, 16);
      g.generateTexture('raindrop', 2, 16);
      g.destroy();
    }
    this.rain = this.add.particles(0, 0, 'raindrop', {
      x: { min: 0, max: GAME_WIDTH + 200 },
      y: -20,
      speedY: { min: 900, max: 1100 },
      speedX: { min: -260, max: -200 },
      rotate: 13,
      lifespan: 700,
      alpha: { min: 0.15, max: 0.35 },
      quantity: 2,
      frequency: 16,
    });
    this.rain.setScrollFactor(0).setDepth(155);
  }

  makeCinemaBars() {
    this.barTop = this.add.rectangle(0, 0, GAME_WIDTH, 56, 0x000000).setOrigin(0, 0).setScrollFactor(0).setDepth(140).setScale(1, 0);
    this.barBottom = this.add.rectangle(0, GAME_HEIGHT, GAME_WIDTH, 56, 0x000000).setOrigin(0, 1).setScrollFactor(0).setDepth(140).setScale(1, 0);
  }

  // Words typed out one letter at a time, at the bottom of the screen.
  typewriter(words, duration) {
    if (this.caption) this.caption.destroy();
    this.caption = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 70, '', uiFont(30, COLORS.white))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(160)
      .setShadow(0, 2, '#000000', 6, true, true);
    let shown = 0;
    this.time.addEvent({
      delay: duration / words.length,
      repeat: words.length - 1,
      callback: () => {
        shown++;
        this.caption.setText(words.slice(0, shown));
        if (words[shown - 1] !== ' ') playSound(this, 'tick', 0.25);
      },
    });
  }

  // ---------- The drone and the robot ----------

  droneAndRobot() {
    const roof = this.roofs[0].top;
    // A drone hovering high on the right, sweeping a red searchlight across the rooftop.
    const drone = this.add.sprite(760, roof - 210, 'drone', 0).setScale(1.1).setDepth(25);
    this.tweens.add({ targets: drone, y: drone.y - 10, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.time.addEvent({ delay: 90, loop: true, callback: () => drone.setFrame((drone.frame.name + 1) % 4) });
    const beam = this.add.graphics().setDepth(24);
    const sweep = { angle: -30 };
    this.tweens.add({ targets: sweep, angle: 30, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.events.on('update', () => {
      beam.clear();
      const rad = Phaser.Math.DegToRad(90 + sweep.angle);
      const reach = (roof - drone.y) / Math.max(0.3, Math.sin(rad));
      const ex = drone.x + Math.cos(rad) * reach;
      beam.fillStyle(0xff3b5c, 0.22).fillTriangle(drone.x, drone.y + 12, ex - 50, roof, ex + 50, roof);
      beam.fillStyle(0xff3b5c, 0.5).fillEllipse(ex, roof - 2, 100, 10);
    });
    playSound(this, 'drone', 0.5);
    // A robot rolling along the rooftop.
    const robot = this.add.sprite(1100, roof, 'robot', 0).setOrigin(0.5, 1).setScale(0.9).setFlipX(true).setDepth(25);
    this.tweens.add({ targets: robot, x: 420, duration: 5500 });
    this.tweens.add({ targets: robot, y: roof - 3, duration: 110, yoyo: true, repeat: -1 });
    this.time.delayedCall(800, () => playSound(this, 'robot', 0.45));
    this.droneParts = [drone, beam, robot];
  }

  // ---------- The runner ----------

  runnerAnimate(frames, fps) {
    this.runnerAnim = { frames, fps, start: this.time.now };
  }

  runnerArrives() {
    const roof = this.roofs[0].top;
    const r = this.runner;
    // The drone and robot move off.
    const [drone, , robot] = this.droneParts;
    this.tweens.add({ targets: drone, x: 1100, y: drone.y - 120, duration: 1400, ease: 'Quad.easeIn' });
    this.tweens.add({ targets: robot, alpha: 0, duration: 800 });
    this.time.delayedCall(1400, () => this.droneParts.forEach((p) => p.setVisible(false)));

    // Drop in from above and land on the edge with a puff of dust.
    r.setPosition(220, roof - 400).setFrame(RUNNER_FRAMES.fall);
    this.tweens.add({
      targets: r,
      y: roof,
      duration: 500,
      ease: 'Quad.easeIn',
      onComplete: () => {
        r.setFrame(RUNNER_FRAMES.duckStart);
        playSound(this, 'land', 1);
        this.dust(r.x, roof);
        this.cameras.main.shake(120, 0.004);
      },
    });
    // Look out (stand), then sprint to the gap.
    this.time.delayedCall(1300, () => r.setFrame(RUNNER_FRAMES.run[0]));
    this.time.delayedCall(2200, () => {
      setMusicMood(this, 'run');
      this.runnerAnimate(RUNNER_FRAMES.run, 14);
      this.tweens.add({ targets: this.cameras.main, scrollX: 520, duration: 3600, ease: 'Sine.easeInOut' });
      this.tweens.add({
        targets: r,
        x: INTRO.gapX - 20,
        duration: 1500,
        ease: 'Quad.easeIn',
        onComplete: () => this.bigLeap(),
      });
    });
  }

  // One slow-motion leap across the gap, with cinema bars and a front flip.
  bigLeap() {
    const r = this.runner;
    const from = { x: r.x, y: r.y };
    const to = { x: INTRO.gapX + 260, y: this.roofs[1].top };
    this.runnerAnim = null;
    playSound(this, 'kick', 0.8);
    this.tweens.add({ targets: [this.barTop, this.barBottom], scaleY: 1, duration: 250 });
    r.setOrigin(0.5, 0.5).setFrame(RUNNER_FRAMES.rise);
    const leap = { t: 0 };
    this.tweens.add({
      targets: leap,
      t: 1,
      duration: 2000, // slow motion
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        const x = from.x + (to.x - from.x) * leap.t;
        const y = from.y + (to.y - from.y) * leap.t - Math.sin(leap.t * Math.PI) * 150;
        r.setPosition(x, y - 44).setAngle(leap.t * 360);
        r.setFrame(leap.t < 0.5 ? RUNNER_FRAMES.rise : RUNNER_FRAMES.fall);
      },
      onComplete: () => {
        r.setOrigin(0.5, 1).setAngle(0).setPosition(to.x, to.y);
        playSound(this, 'land', 1);
        this.dust(to.x, to.y);
        this.cameras.main.shake(140, 0.005);
        this.tweens.add({ targets: [this.barTop, this.barBottom], scaleY: 0, duration: 300 });
        this.runnerAnimate(RUNNER_FRAMES.run, 14);
        this.tweens.add({ targets: r, x: to.x + 900, duration: 2500 });
      },
    });
  }

  dust(x, y) {
    for (let i = 0; i < 8; i++) {
      const puff = this.add.circle(x, y - 3, Phaser.Math.Between(3, 6), 0xc8b6e8, 0.7).setDepth(31);
      this.tweens.add({ targets: puff, x: x + Phaser.Math.Between(-40, 40), y: y - Phaser.Math.Between(5, 25), alpha: 0, duration: 500, onComplete: () => puff.destroy() });
    }
  }

  // ---------- The title ----------

  // NEON ROOFTOPS flickers on like a neon sign, one letter at a time.
  neonTitle() {
    const words = 'NEON ROOFTOPS';
    const size = 76;
    const shade = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0).setOrigin(0, 0).setScrollFactor(0).setDepth(145);
    this.tweens.add({ targets: shade, fillAlpha: 0.45, duration: 800 });
    const measure = this.add.text(0, 0, words, uiFont(size, COLORS.neonPink)).setVisible(false);
    let x = GAME_WIDTH / 2 - measure.width / 2;
    measure.destroy();
    [...words].forEach((letter, i) => {
      const part = this.add
        .text(x, 200, letter, uiFont(size, COLORS.neonPink))
        .setOrigin(0, 0.5)
        .setScrollFactor(0)
        .setDepth(150)
        .setShadow(0, 0, COLORS.neonPink, 24, true, true)
        .setAlpha(0);
      const probe = this.add.text(0, 0, letter, uiFont(size)).setVisible(false);
      x += probe.width;
      probe.destroy();
      if (letter === ' ') return;
      // Each letter buzzes on: a couple of quick flickers, then stays lit.
      this.time.delayedCall(200 + i * 150, () => {
        this.tweens.add({ targets: part, alpha: { from: 0, to: 1 }, duration: 50, yoyo: true, repeat: 1, onComplete: () => part.setAlpha(1) });
        playSound(this, 'beep', 0.2);
      });
    });
    this.time.delayedCall(2400, () => {
      const sub = this.add
        .text(GAME_WIDTH / 2, 265, 'Run. Jump. Slide. Break in.', uiFont(26, COLORS.neonCyan, false))
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(150)
        .setShadow(0, 0, COLORS.neonCyan, 8, true, true)
        .setAlpha(0);
      this.tweens.add({ targets: sub, alpha: 1, duration: 500 });
    });
  }

  // ---------- Finishing and skipping ----------

  trySkip() {
    if (this.skippable) this.finish();
  }

  finish() {
    if (this.done) return;
    this.done = true;
    rememberIntroSeen(); // from now on, it can be skipped
    this.cameras.main.fadeOut(400, 7, 3, 15);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('TitleScene'));
  }

  update() {
    // The runner's legs (running cycle) while it's running.
    const anim = this.runnerAnim;
    if (anim) {
      const i = Math.floor(((this.time.now - anim.start) / 1000) * anim.fps) % anim.frames.length;
      this.runner.setFrame(anim.frames[i]);
    }
  }
}
