// Neon Rooftops: the running screen.
// The runner runs across rooftops made by the level generator.
// You jump the gaps, vault low walls, slide under pipes and signs, and dodge
// robots (jump) and drones (slide). Hitting something costs a heart.
//
// Every minute or so there's a calm checkpoint rooftop: the runner stops and a
// question appears. A right answer earns a reward (+1 Heart or a Shield).
//
// Falling into a gap, or losing all 3 hearts, means you're "down". Once per section
// (the part between two checkpoints) you can answer a question to get back up
// with full hearts ("revive").
//
// Each level also has a secret hatch: slide into it to break in to a secret room
// with 3 more data chips (see SecretRoomScene.js). A wrong answer, or going down again in the same
// section, sends you back to the last checkpoint (or the start).

// How far before a stop the runner starts braking, in pixels.
const BRAKE_DISTANCE = 160;
// How long it takes to get back up to full speed after a stop, in seconds.
const SPEED_UP_TIME = 0.6;
// The on-screen jump and slide buttons (chosen in Settings), on the right where your thumb is.
// size: how big they're drawn. hit: the area you can tap (in the middle of the button, or a
// little off it). The jump button's tap area reaches well above it (thumbs often land high),
// and the two tap areas don't overlap, so one tap never does both.
const JUMP_SLIDE_BUTTONS = {
  jump: { x: GAME_WIDTH - 66, y: 330, size: 84, label: '▲', hit: { x: GAME_WIDTH - 66, y: 300, w: 132, h: 200 } }, // y 200 to 400
  slide: { x: GAME_WIDTH - 66, y: 458, size: 84, label: '▼', hit: { x: GAME_WIDTH - 66, y: 470, w: 132, h: 140 } }, // y 400 to 540
};

function makeJumpSlideButton(scene, which, onPress) {
  const b = JUMP_SLIDE_BUTTONS[which];
  return RunScene.prototype.makeHudButton.call(scene, b.x, b.y, b.size, b.label, onPress, 0, b.hit);
}

// The slow-mo reward: how slow, and for how many seconds.
const SLOWMO_SPEED = 0.5;
const SLOWMO_TIME = 5;
// The magnet reward: chips this close (in pixels) fly to you.
const MAGNET_REACH = 230;

class RunScene extends Phaser.Scene {
  constructor() {
    super('RunScene');
  }

  // create() runs when the screen starts (and again on every restart).
  // `data` is information passed in: how many tries you've had, and which
  // checkpoint to start from (-1 = the start of the level).
  create(data) {
    data = data || {};
    this.tries = data.tries || 1;
    // Endless mode (see endless.js): checkpoint after checkpoint, getting harder, until you fail.
    this.endless = !!data.endless;
    this.levelIndex = this.endless ? -1 : data.levelIndex || 0;
    this.info = this.endless ? ENDLESS : levelInfo(this.levelIndex); // name, subtitle and sky
    this.lava = this.info.theme === 'lava'; // the lava test level (see lava.js)
    // Difficulty: how fast the whole game runs, and how many hearts you have.
    this.difficulty = currentDifficulty();
    this.maxHearts = this.difficulty.hearts;
    this.playerName = data.name || ''; // (Endless: the name for the leaderboard)
    this.lastCheckpoint = data.checkpoint === undefined ? -1 : data.checkpoint;
    // How the whole run is going (kept when going back to a checkpoint), for the
    // "Level complete!" screen.
    this.stats = data.stats || { startTime: Date.now(), questionsRight: 0, questionsAsked: 0, timesDown: 0, chips: [] };

    // Build the level from its seed and rules (see levelgen.js and levels.js).
    // (Endless: a new layout every run, built a section at a time as you go.)
    this.level = this.endless
      ? startEndless(Math.floor(Math.random() * 1000000), runnerPhysics())
      : generateLevel(levelRules(this.levelIndex), runnerPhysics());
    this.speed = this.level.rules.runSpeed; // full running speed
    this.currentSpeed = this.speed; // speed right now (lower while braking or speeding up)

    // The questions are kept between restarts, so recent ones aren't repeated.
    if (!this.registry.get('questionBank')) this.registry.set('questionBank', new QuestionBank());

    const sky = this.info.sky;
    drawNightSky(this, sky);
    this.skyline = drawSkyline(this, sky);
    if (sky.storm) this.storm = new Storm(this); // rain and lightning (level 5)
    if (this.lava) drawLava(this, this.skyline); // lava in every gap, embers, a red-hot city (the lava test level)
    this.city = new City(this, this.level, (index) => index <= this.lastCheckpoint);

    // Start at the beginning, or at the last checkpoint reached.
    const checkpoint = this.level.stops[this.lastCheckpoint];
    const startX = checkpoint ? checkpoint.x : TUNING.playerScreenX + 60;
    const startTop = checkpoint ? checkpoint.top : this.level.buildings[0].top;
    this.nextStop = this.lastCheckpoint + 1; // the next stop to reach
    if (checkpoint) this.currentSpeed = 0; // start from standing still

    this.runner = new Runner(this, startX, startTop);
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
    // Electric puddles (levels 2 and 3): touching one is a hit, like an obstacle.
    this.puddles = new Puddles(this, this.level, this.obstacles.dangerZones);
    this.puddleTipShown = false;
    // Crumbling roofs (levels 2 and 3): cracked stretches are separate pieces of roof that can break.
    this.crumble = new Crumble(this, this.level);
    this.physics.add.collider(this.runner.box, this.crumble.solids);
    this.fellThrough = null;
    // The drone swarm that chases you (levels 2 to 5).
    // It never drops back on its own, so how close it is is kept in the stats (going back to a
    // checkpoint doesn't reset it). Only the "Distract swarm" reward sends it back.
    // (It starts further back with more hearts, so running out of hearts always leaves it just behind you.)
    const swarmStart = SWARM.start + SWARM.hit * (this.maxHearts - 3);
    this.swarm = this.level.rules.chaser ? new Swarm(this, this.stats.swarmDistance, swarmStart) : null;
    if (this.swarm && this.levelIndex === 1 && this.tries === 1 && this.lastCheckpoint < 0) {
      this.time.delayedCall(2500, () => this.floatingTip("A drone swarm is chasing you! Don't get hit!", '#ff3b5c'));
    }
    if (this.endless) this.time.delayedCall(1500, () => this.floatingTip('Endless: how far can you go?', COLORS.neonCyan));
    // Data chips: the ones already collected this run don't come back after a restart.
    this.chips = new Chips(this, this.level, this.stats.chips, (chip) => this.collectChip(chip));
    // The secret hatch (closed for good once you've been in, this run).
    this.hatch = this.level.hatch ? new Hatch(this, this.level.hatch, !!this.stats.secretDone) : null;
    this.hatchTipShown = false;
    // Tall rooftop walls are solid: the runner bumps into them (and can wall-jump up them).
    this.physics.add.collider(this.runner.box, this.obstacles.solids);
    this.runner.canWallJump = !!this.level.rules.wallJumps;
    this.runner.onMissWall = () => this.missedWall();
    this.runner.onWallKick = () => countWallKick();
    // Where the wall-jumps are (tall rooftop walls and tall buildings), for the teaching tip.
    this.wallJumpSpots = this.level.rules.wallJumps
      ? this.level.things.filter((t) => t.type === 'tallWall').map((t) => t.x)
          .concat(this.level.buildings.filter((b) => b.tall).map((b) => b.x))
          .sort((a, b) => a - b)
      : [];

    // Answer the runner's questions about the world around it.
    this.runner.findVaultTarget = (front) => this.obstacles.vaultTarget(front);
    this.runner.isCeilingAbove = (left, right) =>
      this.obstacles.ceilingAbove(left, right) || this.enemies.droneAbove(left, right);

    this.hearts = this.maxHearts;
    this.reviveUsed = false; // one revive per section
    this.helpTarget = null; // a tall wall to help the runner over after a revive
    // (The same screen is reused for every level and restart, so reset these each time.)
    this.hintFading = false;
    this.currentTip = null;
    this.roofIndex = 0; // which building the runner last stood on

    this.createHud();
    // The tutorial's slow-motion lessons (only level 1 has any).
    this.lessons = new Lessons(this, this.level);
    this.lessons.skipBehind(startX);
    // Big cinematic leaps at the most dramatic gaps.
    this.leaps = new Leaps(this, this.level);
    this.gameSpeed = null; // (set on the first frame)
    this.startedAt = null; // set on the first frame (the clock isn't up to date yet during a restart)
    // 'running', 'braking' (slowing down for a stop), 'question', 'fallen' or 'finished'
    this.state = 'running';

    // Connect the controls (keys and swipes) to what the runner does.
    this.controls = new Controls(this, {
      jump: () => this.runner.requestJump(),
      slide: () => this.runner.requestSlide(),
    });

    setMusicMood(this, 'run');
    this.moveCamera();
    this.updateWorld();
    if (checkpoint) this.floatingTip('Back to the checkpoint. Go!', COLORS.neonCyan);
  }

  // Make the buildings and obstacles near the screen, and remove ones far behind.
  updateWorld() {
    const left = this.cameras.main.scrollX;
    this.city.update(left);
    this.obstacles.update(left);
    this.puddles.update(left);
    if (this.state === 'running' || this.state === 'braking') this.crumble.update(left, this.runner, this.time.now);
    if (this.state === 'running' || this.state === 'braking') this.chips.update(left, this.runner.body, this.magnetOn() ? MAGNET_REACH : 0, this.game.loop.delta / 1000);
    if (this.magnetRing.visible) this.magnetRing.setPosition(this.runner.x, this.runner.body.center.y);
    const touching = this.enemies.update(left, this.time.now, this.runner.body);
    if (touching && this.state === 'running' && !this.runner.isSafe()) this.hitSomething(touching);
  }

  createHud() {
    // "HUD" = the information drawn on top of the game (it doesn't scroll).
    // Hearts, top left.
    this.makeHeartTextures();
    this.heartIcons = [];
    for (let i = 0; i < this.maxHearts; i++) {
      this.heartIcons.push(this.add.image(36 + i * 36, 30, 'heart').setScrollFactor(0).setDepth(DEPTH.hud));
    }

    const style = { fontFamily: 'Arial, sans-serif', fontSize: '20px', color: COLORS.neonCyan };
    this.distanceText = this.add.text(20, 52, '0 m', style).setScrollFactor(0).setDepth(DEPTH.hud);

    // Whether you can still revive in this section.
    this.reviveText = this.add
      .text(20, 78, '', { fontFamily: 'Arial, sans-serif', fontSize: '16px' })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.updateReviveText();

    // Data chips collected this run, out of how many are in the level.
    this.chipIcon = this.add.image(30, 112, 'chip').setScale(0.6).setScrollFactor(0).setDepth(DEPTH.hud);
    this.chipText = this.add
      .text(46, 102, '', { fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#ff9be9' })
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.updateChipText();
    if (this.endless) {
      this.chipIcon.setTexture('chip-gold'); // (Endless: gold chips)
      this.chipText.setColor(COLORS.neonYellow);
    }

    // Which seed made this level, and how many tries so far.
    const small = { fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#c8b6e8' };
    this.add
      .text(
        GAME_WIDTH - 130,
        12,
        this.endless
          ? `${this.info.name} (${this.difficulty.name}): ${this.playerName}\nBest: ${endlessBest()} m`
          : `${this.info.name}: ${this.info.subtitle}\n${this.difficulty.key !== 'normal' ? this.difficulty.name + '   ·   ' : ''}${this.testingSeed() ? `Seed ${this.level.rules.seed}   ·   ` : ''}Try ${this.tries}`,
        Object.assign({ align: 'right', lineSpacing: 4 }, small)
      )
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);

    // A progress bar along the top: how far through the level you are,
    // with a little marker for each stop.
    const barWidth = 320;
    const barX = (GAME_WIDTH - barWidth) / 2;
    this.add.rectangle(barX, 24, barWidth, 6, 0xffffff, 0.15).setOrigin(0, 0.5).setScrollFactor(0).setDepth(DEPTH.hud);
    this.progressBar = this.add
      .rectangle(barX, 24, 1, 6, COLORS.roofEdge, 1)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud);
    this.progressBarWidth = barWidth;
    this.stopMarks = this.level.stops.map((stop) =>
      this.add
        .rectangle(barX + (barWidth * stop.x) / this.level.end, 24, 8, 8, 0x4ff3ff, 1)
        .setAngle(45)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud)
    );
    this.updateStopMarks();
    // Endless has no end, so no progress bar: just checkpoint after checkpoint.
    if (this.endless) {
      [this.progressBar, ...this.stopMarks].forEach((part) => part.setVisible(false));
      this.children.list.filter((c) => c.type === 'Rectangle' && c.y === 24 && c.width === barWidth).forEach((c) => c.setVisible(false));
    }

    // Rewards you're holding: the slow-mo button (tap it, or press E) and the magnet icon.
    // The slow-mo button is where your thumbs are: next to the ▲ ▼ buttons if you use them,
    // otherwise at the bottom left (out of the way of swipes, which can start anywhere else).
    this.slowmoButton = this.makeHudButton(0, 0, 64, '⏳', () => this.useSlowmo(), 96);
    this.placeSlowmoButton();
    this.magnetIcon = drawRewardIcon(this, 'magnet', 30, 142, 0.38).setScrollFactor(0).setDepth(DEPTH.hud);
    this.magnetText = this.add.text(46, 132, 'Magnet', { fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#ff9be9' }).setScrollFactor(0).setDepth(DEPTH.hud);
    this.magnetRing = this.add.circle(0, 0, MAGNET_REACH, 0xff3b5c, 0.05).setStrokeStyle(2, 0xff3b5c, 0.3).setDepth(DEPTH.effects);
    // While slow-mo is on: a faint blue tint and a glowing border around the screen.
    this.slowmoTint = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x4ff3ff, 0.1).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.hud - 1).setVisible(false);
    this.slowmoTint.setStrokeStyle(10, 0x4ff3ff, 0.6);
    this.slowmoLeft = 0;
    if (this.input.keyboard) this.input.keyboard.on('keydown-E', () => this.useSlowmo());
    this.updateRewardHud();

    // Pause and sound buttons, always available (top right).
    this.makeHudButton(GAME_WIDTH - 36, 32, 46, 'II', () => this.pause());
    this.soundButton = this.makeHudButton(GAME_WIDTH - 92, 32, 46, '', () => this.toggleSound());
    this.updateSoundButton();
    if (this.input.keyboard) {
      this.input.keyboard.on('keydown-ESC', () => this.pause());
      this.input.keyboard.on('keydown-P', () => this.pause());
    }

    // The optional on-screen buttons (chosen in Settings): jump on top, slide below,
    // on the right where your thumb is. Their tap areas are bigger than the drawn buttons.
    this.jumpButton = makeJumpSlideButton(this, 'jump', () => this.runner.requestJump());
    this.slideButton = makeJumpSlideButton(this, 'slide', () => this.runner.requestSlide());
    this.updateControlButtons();
    // Settings can change while paused: check them again when the game carries on.
    this.events.on('resume', () => {
      this.updateControlButtons();
      this.updateSoundButton();
      this.placeSlowmoButton();
    });

    // The controls hint, only at the very start.
    this.hintText = this.add
      .text(GAME_WIDTH / 2, 130, this.hintWords(), {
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
      .setVisible(this.tries === 1 && this.lastCheckpoint < 0 && !this.level.rules.thingOrder); // (the tutorial teaches as you go)
  }

  // The seed is only shown when testing a different seed (with ?seed= in the address).
  testingSeed() {
    return new URLSearchParams(window.location.search).has('seed');
  }

  // The controls hint matches the controls chosen in Settings.
  hintWords() {
    const buttons = loadSettings().controls === 'buttons';
    const jump = buttons ? 'Jump: ▲ button' : 'Jump: swipe up';
    const slide = buttons ? 'Slide: ▼ button' : 'Slide: swipe down';
    const extra = this.level.rules.wallJumps ? '\nTall walls: jump when you touch them!' : '';
    return `${jump}  or  Space / ↑ / W\n${slide}  or  ↓ / S\nJump over robots, slide under drones${extra}`;
  }

  // A round, see-through button that stays on the screen.
  // size: how big it's drawn. hitSize: how big the area you can tap is.
  // hitArea (optional): { x, y, w, h } for a tap area of a different shape (see JUMP_SLIDE_BUTTONS).
  makeHudButton(x, y, size, label, onPress, hitSize = size + 16, hitArea = null) {
    const circle = this.add.circle(x, y, size / 2, 0x1a0d33, 0.55).setStrokeStyle(2, 0x4ff3ff, 0.8);
    const text = this.add.text(x, y, label, uiFont(Math.round(size * 0.42), COLORS.white)).setOrigin(0.5);
    const area = hitArea || { x, y, w: hitSize, h: hitSize };
    const hit = this.add.zone(area.x, area.y, area.w, area.h).setInteractive();
    hit.isHudButton = true;
    hit.on('pointerdown', () => {
      circle.setFillStyle(0x4ff3ff, 0.5);
      this.time.delayedCall(120, () => circle.setFillStyle(0x1a0d33, 0.55));
      onPress();
    });
    const parts = [circle, text, hit];
    parts.forEach((p) => p.setScrollFactor(0).setDepth(DEPTH.hud));
    return { circle, text, hit, parts, setVisible: (on) => parts.forEach((p) => p.setVisible(on)) };
  }

  updateControlButtons() {
    const show = loadSettings().controls === 'buttons';
    this.jumpButton.setVisible(show);
    this.slideButton.setVisible(show);
    this.jumpButton.hit.input.enabled = show;
    this.slideButton.hit.input.enabled = show;
  }

  updateSoundButton() {
    this.soundButton.text.setText(loadSettings().muted ? '🔇' : '🔊');
  }

  toggleSound() {
    changeSetting(this.game, 'muted', !loadSettings().muted);
    this.updateSoundButton();
  }

  // Pause: everything stops until you press Resume. (Not while a question or puzzle is open.)
  pause() {
    if (this.state !== 'running' && this.state !== 'braking') return;
    const pausedAt = Date.now();
    this.events.once('resume', () => {
      this.stats.startTime += Date.now() - pausedAt; // paused time doesn't count
      setMusicMood(this, 'run');
    });
    setMusicMood(this, 'calm');
    this.scene.launch('PauseScene');
    this.scene.pause();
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

  updateChipText() {
    // (Endless: gold chips this run, out of how many the Endless colour needs.)
    if (this.endless) this.chipText.setText(`${this.stats.gold || 0} / ${ENDLESS.goldForColour}`);
    else this.chipText.setText(`${this.stats.chips.length} / ${chipTotal(this.level)}`);
  }

  // Endless: a gold chip. Collect enough in one run for the Endless runner colour.
  collectGold() {
    this.stats.gold = (this.stats.gold || 0) + 1;
    this.updateChipText();
    playSound(this, 'chip', 0.9);
    this.tweens.add({ targets: this.chipIcon, scale: 1.1, duration: 120, yoyo: true });
    // (The secret colour needs Normal or Hard: Easy is slower, so it would be easier.)
    const canUnlock = this.difficulty.key !== 'easy';
    if (this.stats.gold === 1 && !endlessColourUnlocked()) {
      this.floatingTip(canUnlock ? `Gold chip! Get ${ENDLESS.goldForColour} in one run for a secret colour!` : 'Gold chip! (The secret colour needs Normal or Hard.)', COLORS.neonYellow);
    }
    if (canUnlock && this.stats.gold === ENDLESS.goldForColour && !endlessColourUnlocked()) {
      unlockEndlessColour();
      playSound(this, 'unlock', 0.8);
      this.floatingTip('Endless colour unlocked! Choose it in Style.', COLORS.neonYellow);
    }
  }

  // Touched a chip: count it for this run, and remember it forever (each chip counts once).
  // Collect a chip (on the rooftops, or in the secret room: then `quietly`, with no
  // message here, because the room shows its own). Returns the name of a newly
  // unlocked runner colour, if this chip unlocked one.
  collectChip(chip, quietly) {
    if (chip.gold) {
      this.collectGold();
      return null;
    }
    this.stats.chips.push(chip.id);
    const before = totalChipsFound();
    const firstTime = rememberChip(this.levelIndex, this.level.rules.seed, chip.id);
    this.updateChipText();
    playSound(quietly ? this.scene.get('SecretRoomScene') : this, 'chip', 0.8);
    // Enough chips for a new runner colour?
    const unlocked = firstTime && RUNNER_STYLES.find((s) => s.chips > before && s.chips <= before + 1);
    if (quietly) return unlocked ? unlocked.name : null;
    this.tweens.add({ targets: this.chipIcon, scale: 1, duration: 120, yoyo: true });
    if (firstTime && totalChipsFound() === 1) this.floatingTip('You found a data chip!', '#ff9be9');
    if (unlocked) this.floatingTip(`New colour unlocked: ${unlocked.name}! Choose it in Style.`, '#ff9be9');
    return unlocked ? unlocked.name : null;
  }

  // ---------- The secret hatch ----------

  // Slide into the hatch to find the secret room. (Until you've found one, a tip
  // points it out as you get near.)
  checkHatch() {
    const spot = this.level.hatch;
    if (!spot || this.stats.secretDone) return;
    const r = this.runner;
    const distance = spot.x - r.front;
    if (!this.hatchTipShown && distance > 0 && distance < 520) {
      this.hatchTipShown = true;
      if (!secretRoomFound()) this.floatingTip('⬇ A secret hatch! Slide into it!', COLORS.neonCyan);
    }
    if (r.isSliding() && r.isOnGround() && r.x > spot.x - 6 && r.x < spot.x + spot.width + 6) this.enterHatch(spot);
  }

  // Stop at the hatch and break in (the same puzzles as a locked gate).
  enterHatch(spot) {
    this.state = 'secret';
    this.stats.secretDone = true; // one visit per run
    rememberSecretRoom();
    this.currentSpeed = 0;
    this.runner.loseControl();
    this.runner.respawnAt(spot.x + spot.width / 2, spot.top);
    this.runner.hacking = true;
    setMusicMood(this, 'calm');
    this.floatingTip('Secret hatch! Break in!', '#4fff8a');
    this.time.delayedCall(500, () => {
      this.scene.launch('BreakInScene', { onDone: () => this.dropIntoRoom(spot) });
    });
  }

  // Unlocked: the lid flips open and the runner drops in.
  dropIntoRoom(spot) {
    this.runner.hacking = false;
    this.hatch.open();
    playSound(this, 'unlock', 0.7);
    const picture = this.runner.picture;
    this.tweens.add({ targets: picture, y: picture.y + 50, alpha: 0, duration: 400, ease: 'Quad.easeIn' });
    this.time.delayedCall(500, () => {
      this.scene.launch('SecretRoomScene', {
        chips: this.level.secretChips,
        skip: this.stats.chips,
        onCollect: (chip) => this.collectChip(chip, true),
        onDone: () => this.backFromRoom(spot),
      });
      this.scene.sleep(); // this screen waits (hidden) until you come back out
    });
  }

  // Out of the secret room: pop back up just past the hatch, and carry on.
  backFromRoom(spot) {
    this.scene.wake();
    setMusicMood(this, 'run');
    const runner = this.runner;
    runner.respawnAt(spot.x + spot.width + 40, spot.top);
    runner.picture.setAlpha(1);
    runner.puffOfDust(6);
    runner.makeSafe(1.5, false);
    runner.regainControl();
    this.moveCamera();
    this.state = 'running'; // currentSpeed is 0: checkStops() speeds us back up
    this.floatingTip('Back on the rooftops. Go!', COLORS.neonCyan);
  }

  updateReviveText() {
    const extra = this.stats.extraRevive ? '  + extra' : '';
    if (this.reviveUsed) this.reviveText.setText((extra ? '♥ Extra revive ready' : 'Revive used')).setColor(extra ? '#4fff8a' : '#8f7fb8');
    else this.reviveText.setText('♥ Revive ready' + extra).setColor(COLORS.neonCyan);
  }

  // ---------- Rewards you hold: slow-mo and the magnet ----------

  // Is the magnet on? (It lasts until you reach the stop after the checkpoint where you chose it.)
  magnetOn() {
    return this.stats.magnetUntil !== undefined && this.nextStop <= this.stats.magnetUntil;
  }

  placeSlowmoButton() {
    const [x, y] = loadSettings().controls === 'buttons' ? [GAME_WIDTH - 182, 400] : [62, 452];
    this.slowmoButton.parts.forEach((part) => part.setPosition(x, y));
  }

  updateRewardHud() {
    const ready = !!this.stats.slowmoReady;
    this.slowmoButton.setVisible(ready);
    this.slowmoButton.hit.input.enabled = ready;
    const magnet = this.magnetOn();
    [this.magnetIcon, this.magnetText, this.magnetRing].forEach((p) => p.setVisible(magnet));
  }

  // Slow-mo: half speed for a few seconds (real seconds, not slowed ones).
  useSlowmo() {
    if (!this.stats.slowmoReady || this.state !== 'running') return;
    this.stats.slowmoReady = false;
    this.slowmoLeft = SLOWMO_TIME;
    this.slowmoTint.setVisible(true);
    playSound(this, 'shieldOn', 0.6);
    this.updateRewardHud();
    this.floatingTip('Slow-mo!', COLORS.neonCyan);
  }

  updateSlowmo(realDt) {
    if (this.slowmoLeft <= 0) return 1;
    this.slowmoLeft -= realDt;
    if (this.slowmoLeft <= 0) {
      this.slowmoTint.setVisible(false);
      return 1;
    }
    // The tint fades in the last second, as a warning that it's ending.
    this.slowmoTint.setAlpha(Math.min(1, this.slowmoLeft));
    return SLOWMO_SPEED;
  }

  updateHearts() {
    this.heartIcons.forEach((icon, i) => icon.setTexture(i < this.hearts ? 'heart' : 'heart-empty'));
  }

  updateStopMarks() {
    this.stopMarks.forEach((mark, i) => {
      const reached = i <= this.lastCheckpoint;
      const colors = { checkpoint: 0x4ff3ff, breakin: 0xff4fd8, safehouse: 0xffe14f };
      mark.setFillStyle(reached ? 0x4fff8a : colors[this.level.stops[i].type]);
    });
  }

  // update() runs about 60 times a second.
  update(time, deltaMs) {
    const realDt = Math.min(deltaMs, 50) / 1000;
    if (this.state === 'finished' || this.state === 'caught' || this.state === 'over') return;

    // Tutorial lessons can slow the game right down.
    // So can the slow-mo reward, and big cinematic leaps.
    const lesson = this.state === 'running' ? this.lessons.update(this.runner, realDt) : 1;
    const slowmo = this.state === 'running' || this.state === 'braking' ? this.updateSlowmo(realDt) : 1;
    const leap = this.leaps.update(this.runner, realDt, this.state === 'running');
    const slow = Math.min(lesson, slowmo, leap) * this.difficulty.speed; // (Easy runs slower, Hard faster)
    this.setGameSpeed(slow);
    const dt = realDt * slow;

    if (this.state === 'running' || this.state === 'braking') this.checkStops(dt);
    if (this.state === 'running') this.checkHatch();
    if (this.state !== 'fallen') this.followSurface();
    this.runner.update(this.currentSpeed, dt, time);
    if (this.swarm) {
      this.swarm.update(dt, time, this.runner.x, this.cameras.main.scrollX, (x) => {
        return this.groundAt(x);
      });
    }

    if (this.state !== 'fallen') {
      this.wallJumpTip();
      this.puddleTip();
      this.rememberRoof();
      this.moveCamera();
      this.updateHud();
      // Fell below the bottom of the screen? (Or, in the lava level, into the lava.)
      if (this.runner.feetY > GAME_HEIGHT + 60) this.fall();
      else if (this.lava && (this.state === 'running' || this.state === 'braking') && inLava(this)) {
        lavaSplash(this, this.runner.x, lavaAt(this.lavaStretches, this.runner.x).top);
        this.fall();
      }
    }
    this.updateWorld();
  }

  // Until you've done a few wall-jumps, a tip pops up just before each one.
  wallJumpTip() {
    const next = this.wallJumpSpots[0];
    if (next === undefined) return;
    const distance = next - this.runner.front;
    if (distance < 0) {
      this.wallJumpSpots.shift(); // passed it
    } else if (distance < 450 && this.state === 'running') {
      this.wallJumpSpots.shift();
      if (!wallJumpsLearned()) this.floatingTip('⬆ Tall wall! Jump when you touch it!', COLORS.neonYellow);
    }
  }

  // The height of the roof at x (following slopes and stairs), or null over a gap.
  groundAt(x) {
    const roof = this.roofUnder(x);
    return roof ? surfaceTop(roof, x) : null;
  }

  // Slopes and stairs: Arcade physics only does flat, square blocks, so on the shaped part of a
  // roof (where there's no solid block) the runner is kept on the surface here:
  //   - landing on it (falling through it this frame): put the feet on the surface
  //   - walking into a step up (up to STEP_UP high): climb onto it
  //   - walking down a slope (the surface drops a little): follow it down
  // Stepping off a stair (a bigger drop) is a short fall, caught by the first rule.
  followSurface() {
    const STEP_UP = 36;
    const FOLLOW_DOWN = 14;
    const r = this.runner;
    const body = r.body;
    const xs = [body.left + 1, body.center.x, body.right - 1];
    const shaped = xs.some((x) => {
      const b = this.roofUnder(x);
      return b && b.shape && x >= b.shape.x0 && x <= b.shape.xEnd;
    });
    // (Read from the physics body: it has already moved this frame; the picture hasn't yet.)
    const feet = body.bottom;
    const prevFeet = r.prevFeetY === undefined ? feet : r.prevFeetY;
    r.prevFeetY = feet;
    if (!shaped) {
      r.onSurface = false;
      return;
    }
    // The ground under the runner: the highest point under its feet.
    const tops = xs.map((x) => this.groundAt(x)).filter((y) => y !== null);
    if (!tops.length) {
      r.onSurface = false;
      return;
    }
    const ground = Math.min(...tops);
    const vy = body.velocity.y;
    let snap = false;
    if (vy >= 0) {
      if (feet >= ground && prevFeet <= ground + 1) snap = true; // landed on it
      else if (feet > ground && feet - ground <= STEP_UP && r.isOnGround()) snap = true; // a step up
      else if (r.onSurface && ground > feet && ground - feet <= FOLLOW_DOWN) snap = true; // down a slope
    }
    if (snap) {
      // Move the body (and its picture) so the feet are on the surface, keeping the forward speed.
      const vx = body.velocity.x;
      body.reset(body.position.x + TUNING.playerWidth / 2, body.position.y - body.offset.y + TUNING.playerHeight / 2 + (ground - feet));
      body.setVelocityX(vx);
      r.prevFeetY = ground;
    }
    r.onSurface = snap || (vy >= 0 && Math.abs(feet - ground) < 0.5);
  }

  // Slow motion: each physics step moves the world on by less time (speed 0.5 = half speed).
  // (Phaser's own slow-motion setting skips frames, which looks jerky; this stays smooth.)
  setGameSpeed(speed) {
    if (speed === this.gameSpeed) return;
    this.gameSpeed = speed;
    this.physics.world._frameTime = speed / this.physics.world.fps;
  }

  // The first electric puddle in level 2 gets a tip.
  puddleTip() {
    if (this.puddleTipShown || (this.levelIndex !== 1 && !this.lava) || this.state !== 'running') return;
    const first = this.level.puddles.find((p) => p.x > this.runner.front);
    if (first && first.x - this.runner.front < 450) {
      this.puddleTipShown = true;
      this.floatingTip(this.lava ? '🔥 A lava pool! Jump over it!' : '⚡ Electric puddle! Jump over it!', this.lava ? COLORS.neonYellow : COLORS.neonCyan);
    }
  }

  // Keep track of which building the runner is standing on (for reviving after a fall).
  rememberRoof() {
    if (!this.runner.isOnGround()) return;
    const buildings = this.level.buildings;
    while (this.roofIndex < buildings.length - 1 && buildings[this.roofIndex + 1].x <= this.runner.x) this.roofIndex++;
  }

  // Is there a roof under x? Returns the building, or null over a gap.
  roofUnder(x) {
    return this.level.buildings.find((b) => b.x <= x && x <= b.x + b.width) || null;
  }

  // Slow down smoothly for the next stop, and speed back up afterwards.
  checkStops(dt) {
    if (this.state === 'running' && this.currentSpeed < this.speed) {
      this.currentSpeed = Math.min(this.speed, this.currentSpeed + (this.speed / SPEED_UP_TIME) * dt);
    }
    const stop = this.level.stops[this.nextStop];
    if (!stop) return;
    const remaining = stop.x - this.runner.x;

    // Close to a stop, the controls switch off, so a last-moment jump can't carry
    // the runner past the stop (stop rooftops have no obstacles anyway).
    if (this.state === 'running' && remaining <= 450) this.runner.loseControl();
    if (this.state === 'running' && remaining <= BRAKE_DISTANCE && this.runner.isOnGround()) {
      this.state = 'braking';
      this.runner.loseControl();
    }
    if (this.state === 'braking') {
      // The speed that stops us exactly at the marker, slowing down evenly.
      const braking = (this.speed * this.speed) / (2 * BRAKE_DISTANCE);
      this.currentSpeed = Math.sqrt(2 * braking * Math.max(0, remaining));
      if (remaining <= 3 || this.currentSpeed < 20) this.arriveAtStop(stop);
    }
  }

  arriveAtStop(stop) {
    this.currentSpeed = 0;
    this.nextStop++;
    this.updateRewardHud(); // (the magnet ends at the stop after the one where you chose it)
    if (stop.type === 'safehouse') {
      this.finish();
      return;
    }
    if (stop.type === 'breakin') {
      this.startBreakIn(stop);
      return;
    }
    // Endless: the next stretch is faster and busier, and more is built further ahead.
    if (this.endless) this.nextEndlessSection(stop);
    // A checkpoint: remember it, light it up, and ask a question.
    this.state = 'question';
    this.lastCheckpoint = stop.index;
    this.reviveUsed = false; // a new section: a new revive
    this.updateReviveText();
    this.city.lightBeacon(stop.index);
    this.updateStopMarks();
    this.time.delayedCall(500, () => this.askQuestion());
  }

  // A locked gate: kneel at the lock and solve a puzzle to open it.
  startBreakIn(stop) {
    this.state = 'puzzle';
    setMusicMood(this, 'calm');
    this.runner.hacking = true;
    // Little sparks fly from the lock while the runner works on it.
    const gate = this.city.gates[stop.index];
    this.hackSparks = this.time.addEvent({
      delay: 140,
      loop: true,
      callback: () => {
        if (!gate) return;
        const color = Phaser.Utils.Array.GetRandom([0x4ff3ff, 0xffe14f, 0x4fff8a]);
        const spark = this.add.circle(gate.lockX, gate.lockY, 2, color).setDepth(DEPTH.effects);
        this.tweens.add({
          targets: spark,
          x: gate.lockX - Phaser.Math.Between(4, 26),
          y: gate.lockY + Phaser.Math.Between(-18, 10),
          alpha: 0,
          duration: 300,
          onComplete: () => spark.destroy(),
        });
      },
    });
    this.time.delayedCall(400, () => {
      this.scene.launch('BreakInScene', { onDone: () => this.afterBreakIn(stop) });
    });
  }

  afterBreakIn(stop) {
    this.hackSparks.remove();
    this.runner.hacking = false;
    this.city.openGate(stop.index);
    playSound(this, 'unlock', 0.7);
    setMusicMood(this, 'run');
    // The break-in also saves your place, like a checkpoint.
    this.lastCheckpoint = stop.index;
    this.reviveUsed = false;
    this.updateReviveText();
    this.updateStopMarks();
    this.floatingTip('Unlocked! Go!', '#4fff8a');
    this.time.delayedCall(600, () => {
      this.state = 'running'; // currentSpeed is 0: checkStops() speeds us back up
      this.runner.regainControl();
    });
  }

  askQuestion() {
    setMusicMood(this, 'calm');
    this.scene.launch('QuestionScene', {
      mode: 'checkpoint',
      bank: this.registry.get('questionBank'),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      hasShield: this.runner.hasShield,
      has: { slowmo: this.stats.slowmoReady || this.slowmoLeft > 0, magnet: this.magnetOn(), revive: this.stats.extraRevive },
      swarm: this.swarm ? { gained: this.swarm.gained, close: this.swarm.distance <= SWARM.closeAt } : null,
      onDone: (result) => this.afterQuestion(result),
    });
  }

  countAnswer(result) {
    // Count every question shown: at a checkpoint, a wrong answer then a right one is "1 of 2".
    this.stats.questionsAsked += result.asked;
    this.stats.questionsRight += result.right;
  }

  afterQuestion(result) {
    this.countAnswer(result);
    setMusicMood(this, 'run');
    if (result.reward === 'heart') {
      playSound(this, 'reward', 0.7);
      this.hearts = Math.min(this.maxHearts, this.hearts + 1);
      this.updateHearts();
      this.tweens.add({ targets: this.heartIcons[this.hearts - 1], scale: 1.6, duration: 150, yoyo: true });
    } else if (result.reward === 'shield') {
      this.runner.setShield(true);
    } else if (result.reward === 'slowmo') {
      playSound(this, 'reward', 0.7);
      this.stats.slowmoReady = true; // saved for later: the hourglass button
      this.updateRewardHud();
      this.floatingTip('Slow-mo saved! Tap ⏳ (or press E) when you need it.', COLORS.neonCyan);
    } else if (result.reward === 'magnet') {
      playSound(this, 'reward', 0.7);
      this.stats.magnetUntil = this.nextStop; // on until you reach the next stop
      this.updateRewardHud();
      this.floatingTip('Magnet on until the next stop!', '#ff9be9');
    } else if (result.reward === 'distract') {
      playSound(this, 'reward', 0.7);
      this.swarm.distract();
      this.stats.swarmDistance = this.swarm.distance;
      this.floatingTip('The swarm is distracted: it’s gone back!', '#4fff8a');
    } else if (result.reward === 'revive') {
      playSound(this, 'reward', 0.7);
      this.stats.extraRevive = true; // kept until the end of the level
      this.updateReviveText();
    }
    this.state = 'running'; // currentSpeed is 0: checkStops() speeds us back up
    this.runner.regainControl();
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
    if (!this.endless) this.progressBar.width = Math.max(1, this.progressBarWidth * Phaser.Math.Clamp(this.runner.x / this.level.end, 0, 1));

    // Fade the hint away once the player has tried both moves a couple of times,
    // or after 15 seconds, or at the first stop.
    const r = this.runner;
    const tried = r.jumpCount >= 2 && r.slideCount >= 2;
    if (this.startedAt === null) this.startedAt = this.time.now;
    const late = this.time.now - this.startedAt > 15000 || this.state !== 'running';
    if (this.hintText.visible && !this.hintFading && (tried || late)) {
      this.hintFading = true;
      this.tweens.add({ targets: this.hintText, alpha: 0, duration: 600 });
    }
  }

  // Fell into a gap (or through a crumbling roof).
  fall() {
    this.fellThrough = this.crumble.brokenAt(this.runner.x);
    const crack = this.fellThrough;
    const tip = !crack
      ? this.lava
        ? "Don't fall in the lava!"
        : 'Jump the gaps between buildings'
      : crack.kind === 'landing'
        ? 'Cracked roofs break: jump again quickly!'
        : 'Crumbling edge: jump a little earlier!';
    this.crash('Oops!', tip);
  }

  // Hit an obstacle or enemy: lose a heart (unless a shield blocks it).
  // The tip reminds you which move gets past it.
  hitSomething(thing) {
    const tips = {
      lowWall: 'Jump near a wall to vault over it',
      acUnit: 'Jump near an air-conditioning unit to vault it',
      pipe: 'Slide under pipes',
      sign: 'Slide under signs',
      robot: 'Jump over robots',
      drone: 'Slide under drones',
      tallWall: 'Jump when you touch the wall!',
      puddle: this.lava ? 'Jump over lava pools' : 'Jump over electric puddles',
    };
    const tip = isLaser(thing, this.level.rules) ? 'Slide under lasers' : tips[thing.type];

    if (this.runner.hasShield) {
      this.runner.popShield();
      this.runner.makeSafe();
      this.floatingTip('Your shield blocked it!', COLORS.neonCyan);
      return;
    }

    playSound(this, 'hit', 0.7);
    this.hearts--;
    this.updateHearts();
    this.tweens.add({ targets: this.heartIcons[this.hearts], scale: 1.6, duration: 120, yoyo: true });
    // The swarm catches up (and if that catches you, it's game over).
    if (this.swarm && this.swarmGains(SWARM.hit)) {
      this.caughtBySwarm();
      return;
    }

    if (this.hearts <= 0) {
      this.crash('Out of hearts!', tip);
      return;
    }
    this.cameras.main.shake(150, 0.005);
    this.runner.makeSafe();
    this.floatingTip(tip);
  }

  // A short message that floats up and fades.
  // Only one at a time: a new one replaces the last, and the start hint gets out of the way.
  floatingTip(words, color = COLORS.neonPink) {
    if (this.currentTip && this.currentTip.active) this.currentTip.destroy();
    if (this.hintText && this.hintText.visible && !this.hintFading) {
      this.hintFading = true;
      this.tweens.add({ targets: this.hintText, alpha: 0, duration: 200 });
    }
    const text = this.add
      .text(GAME_WIDTH / 2, 150, words, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, color, 10, true, true);
    this.tweens.add({ targets: text, y: 120, alpha: 0, delay: 1200, duration: 500, onComplete: () => text.destroy() });
    this.currentTip = text;
  }

  // Down (fell, or out of hearts). Answer a question to get back up, if this
  // section's revive hasn't been used yet. Otherwise go back to the last checkpoint.
  crash(words, tip) {
    // Going down lets the swarm catch up a lot (and if that catches you, it's game over).
    if (this.swarm && this.swarmGains(SWARM.down)) {
      this.caughtBySwarm();
      return;
    }
    this.state = 'fallen';
    this.stats.timesDown++;
    if (this.hintText) this.hintText.setVisible(false); // (so the start hint never overlaps the messages)
    this.runner.loseControl();
    this.currentSpeed = 0;
    // Freeze the runner where it is while you answer (unless it's already fallen off the screen).
    this.runner.body.setVelocity(0, 0);
    this.runner.body.setAllowGravity(false);
    this.cameras.main.shake(200, 0.006);
    this.downMessages = [this.bigMessage(words, COLORS.neonPink), this.smallMessage(tip)];

    if (!this.reviveUsed || this.stats.extraRevive) {
      const words = this.reviveUsed ? 'Extra revive! Answer a question to get back up!' : 'Answer a question to get back up!';
      this.downMessages.push(this.smallMessage(words, 85, this.reviveUsed ? '#4fff8a' : COLORS.neonCyan));
      this.time.delayedCall(1300, () => this.askRevive());
    } else {
      this.downMessages.push(this.smallMessage(this.backToText(), 85, '#c8b6e8'));
      this.time.delayedCall(1600, () => this.backToCheckpoint());
    }
  }

  backToText() {
    if (this.endless) return 'No revive left: the run is over!';
    return this.lastCheckpoint >= 0 ? 'Back to the last checkpoint…' : 'Back to the start…';
  }

  askRevive() {
    setMusicMood(this, 'calm');
    this.downMessages.forEach((text) => text.setVisible(false));
    this.scene.launch('QuestionScene', {
      mode: 'revive',
      bank: this.registry.get('questionBank'),
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      hasShield: this.runner.hasShield,
      onDone: (result) => {
        this.countAnswer(result);
        if (result.correct) this.revive();
        else {
          if (this.reviveUsed) this.stats.extraRevive = false; // the extra revive is used up, right or wrong
          this.backToCheckpoint();
        }
      },
    });
  }

  // Right answer: back up with full hearts, right where you went down.
  revive() {
    setMusicMood(this, 'run');
    if (this.reviveUsed) this.stats.extraRevive = false; // that was the extra one
    this.reviveUsed = true;
    this.updateReviveText();
    this.downMessages.forEach((text) => text.destroy());
    this.hearts = this.maxHearts;
    this.updateHearts();

    const runner = this.runner;
    runner.body.setAllowGravity(true);
    if (this.helpTarget) {
      // Went down at a tall wall: get back up on the far side of it.
      this.helpOver(this.helpTarget);
    }
    // Fell, or went down over a gap? Land safely on the far side of the gap.
    // (The start of every rooftop is kept clear of obstacles.)
    // Through a cracked landing? Back up just past the cracks.
    const fellOff = runner.feetY > this.roofUnderTop(runner.x) + 2;
    const crack = this.fellThrough;
    this.fellThrough = null;
    if (crack && crack.kind === 'landing') {
      runner.respawnAt(crack.x + crack.width + 40, crack.top);
      this.roofIndex = crack.building;
    } else if (fellOff || !this.roofUnder(runner.x)) {
      const next = this.level.buildings[Math.min(this.roofIndex + 1, this.level.buildings.length - 1)];
      runner.respawnAt(next.x + 90, surfaceTop(next, next.x + 90));
      this.roofIndex = this.level.buildings.indexOf(next);
    }
    runner.makeSafe(2.5, false); // a moment to get going without being hit
    runner.regainControl();
    this.state = 'running'; // currentSpeed is 0: checkStops() speeds us back up
    this.floatingTip("You're back up!", COLORS.neonCyan);
  }

  // Stayed at a tall wall without kicking (or ran out of kicks): lose a heart,
  // then scramble up and over it. (Pressing against an ordinary building's side
  // isn't a miss: if you don't kick, you just slide down into the gap.)
  missedWall() {
    if (this.state !== 'running') return;
    const wall = this.obstacles.tallWallAt(this.runner.front) || this.tallBuildingAt(this.runner.front);
    if (!wall) return;
    this.helpTarget = wall;
    this.hitSomething(wall); // costs a heart, or pops the shield (or you're down)
    if (this.state === 'running') this.helpOver(wall);
  }

  // The tall building whose side the runner is pressed against, if any
  // (treated like a tall wall with no thickness: you're helped up onto its roof).
  tallBuildingAt(front) {
    const b = this.level.buildings.find((bb) => bb.tall && Math.abs(bb.x - front) < 8);
    if (!b) return null;
    this.roofIndex = this.level.buildings.indexOf(b);
    return { type: 'tallWall', x: b.x, width: 0, top: b.top };
  }

  // Put the runner on the far side of a tall wall, as if it scrambled over.
  helpOver(wall) {
    this.helpTarget = null;
    this.runner.respawnAt(wall.x + wall.width + 30, wall.top);
    this.runner.puffOfDust(6);
  }

  // The height of the roof under x (or below the screen, over a gap).
  roofUnderTop(x) {
    const ground = this.groundAt(x); // (following slopes and stairs)
    return ground === null ? GAME_HEIGHT * 2 : ground;
  }

  backToCheckpoint() {
    // Endless: there's no going back. The run is over.
    if (this.endless) {
      this.runOver();
      return;
    }
    this.scene.restart({
      tries: this.tries + 1,
      levelIndex: this.levelIndex,
      checkpoint: this.lastCheckpoint,
      stats: this.stats,
    });
  }

  // Endless: after checkpoint `stop`, run at the next section's speed, and build another
  // section ahead (so there are always two ready), adding it to everything that's drawn.
  nextEndlessSection(stop) {
    const next = this.level.sections[stop.index + 1];
    this.speed = next.speed;
    this.enemies.speed = next.speed;
    while (this.level.sections.length < stop.index + 3) {
      const added = addEndlessSection(this.level, runnerPhysics());
      this.obstacles.spawner.items.push(...added.things.filter((t) => !t.enemy));
      this.enemies.spawner.items.push(...added.things.filter((t) => t.enemy));
      added.leaps.forEach((leap) => this.leaps.drawChevrons(leap));
      // (Rooftops, puddles and crumbling roofs are read straight from the level's lists.)
    }
  }

  // The swarm catches up (and remembers it, even if you go back to a checkpoint).
  // Returns true if that caught you.
  swarmGains(pixels) {
    const caught = this.swarm.gain(pixels);
    this.stats.swarmDistance = this.swarm.distance;
    return caught;
  }

  // The swarm caught you: it swarms around the runner, then it's game over.
  caughtBySwarm() {
    this.state = 'caught';
    this.stats.timesDown++;
    this.runner.loseControl();
    this.currentSpeed = 0;
    this.runner.body.setVelocity(0, 0);
    this.runner.body.setAllowGravity(false);
    playSound(this, 'hit', 0.8);
    setMusicMood(this, 'calm');
    // The swarm rushes in from where it is on the screen and surrounds the runner.
    const screenX = this.runner.x - this.cameras.main.scrollX;
    const screenY = Math.min(this.runner.picture.y, GAME_HEIGHT - 40) - 30;
    playSound(this, 'drone', 0.9);
    this.swarm.glow.setAlpha(1);
    this.swarm.drones.forEach((d, i) => {
      const tx = screenX + Math.cos(i) * 34;
      const ty = screenY + Math.sin(i) * 34;
      this.tweens.add({ targets: d.drone, x: tx, y: ty, duration: 800, delay: i * 40, ease: 'Quad.easeIn', onStart: () => d.drone.setVisible(true) });
      this.tweens.add({ targets: d.eye, x: tx + 6, y: ty - 2, duration: 800, delay: i * 40, ease: 'Quad.easeIn', onStart: () => d.eye.setVisible(true) });
    });
    this.time.delayedCall(1500, () => this.showGameOver(true));
  }

  // How far you've run, in metres (as shown at the top left).
  metresRun() {
    return Math.max(0, Math.floor((this.runner.x - TUNING.playerScreenX) / 50));
  }

  // Endless: you went down and couldn't get back up. The run is over.
  runOver() {
    this.state = 'over';
    setMusicMood(this, 'calm');
    (this.downMessages || []).forEach((text) => text.destroy());
    this.showGameOver(false);
  }

  // The "Caught!" or "Run over!" screen. (Endless: saves your best distance first.)
  showGameOver(caught) {
    const metres = this.metresRun();
    const data = { levelIndex: this.levelIndex, metres, caught };
    if (this.endless) {
      const best = endlessBest();
      const place = addToLeaderboard(this.playerName, metres);
      Object.assign(data, {
        endless: true,
        best: Math.max(best, metres),
        newBest: metres > best,
        checkpoints: this.lastCheckpoint + 1,
        gold: this.stats.gold || 0,
        name: this.playerName,
        place,
        difficulty: this.difficulty,
      });
    }
    this.scene.launch('GameOverScene', data);
  }

  // Reached the safehouse: walk inside, then show the "Level complete!" screen.
  finish() {
    this.state = 'finished';
    playSound(this, 'complete', 0.7);
    setMusicMood(this, 'calm');
    this.runner.body.setVelocity(0, 0);
    this.runner.body.setAllowGravity(false);
    this.runner.bubble.setVisible(false);
    const picture = this.runner.picture;
    this.tweens.add({ targets: picture, x: picture.x + 44, duration: 500 });
    this.tweens.add({ targets: picture, alpha: 0, delay: 250, duration: 350 });
    this.time.delayedCall(900, () => {
      this.scene.launch('LevelCompleteScene', {
        levelIndex: this.levelIndex,
        stats: this.stats,
        chipsInLevel: chipTotal(this.level),
        seed: this.level.rules.seed,
      });
    });
  }

  smallMessage(words, y = 40, color = COLORS.white) {
    return this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + y, words, {
        fontFamily: 'Arial, sans-serif',
        fontSize: '26px',
        color,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 2, '#000000', 6, true, true);
  }

  // Big glowing words in the middle of the screen.
  bigMessage(words, color) {
    return this.add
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
