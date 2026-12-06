// Neon Rooftops: the lava test level's scenery.
//   - every gap between buildings is filled with lava, up to the LOWER of the two rooftops
//     either side, so each jump is clearly OVER the lava (its surface rolls, and glows)
//   - touching the lava is the same as falling into a gap: you're down
//   - when a crumbling roof breaks, the hole shows lava too
//   - embers drift up, and the city behind is lit red-hot (the skyline and buildings are tinted)

const LAVA_TINT = 0xffb08a; // the building fronts, lit by the lava
const LAVA_SKYLINE_TINT = 0xff9070; // the city behind
const LAVA_DEEP = 0x5a0a08; // the lava further down
const LAVA_SINK = 24; // how far your feet can dip below the surface before you're down
const LAVA_SINK_AT_WALL = 70; // ...or while you're against a wall (time to wall-kick out, as in the other levels)

// Where the lava is: one stretch for each gap, { x0, x1, top }. `top` is the lower of the two
// rooftops either side (on the screen, lower means a bigger number). A stretch also covers a
// crumbling roof next to its gap, so when that breaks the hole fills with lava at the same height.
function lavaStretches(level) {
  const stretches = [];
  for (let i = 1; i < level.buildings.length; i++) {
    const a = level.buildings[i - 1];
    const b = level.buildings[i];
    const edge = a.x + a.width;
    if (b.x - edge < 1) continue; // no gap
    const aTop = a.edgeTop !== undefined ? a.edgeTop : surfaceTop(a, edge - 1);
    const bTop = surfaceTop(b, b.x);
    const stretch = { x0: edge, x1: b.x, top: Math.max(aTop, bTop) };
    (level.cracks || []).forEach((c) => {
      if (c.building === i - 1 && c.kind === 'edge') stretch.x0 = Math.min(stretch.x0, c.x);
      if (c.building === i && c.kind === 'landing') stretch.x1 = Math.max(stretch.x1, c.x + c.width);
    });
    stretches.push(stretch);
  }
  return stretches;
}

// The lava stretch at x, or null.
function lavaAt(stretches, x) {
  return stretches.find((s) => x >= s.x0 && x <= s.x1) || null;
}

function makeLavaTextures(scene) {
  // The lava's surface: a strip of rolling orange and yellow, drawn once and scrolled.
  if (!scene.textures.exists('lava-sea')) {
    const canvas = scene.textures.createCanvas('lava-sea', 256, 60);
    const ctx = canvas.getContext();
    const fill = ctx.createLinearGradient(0, 0, 0, 60);
    fill.addColorStop(0, '#ffd34f');
    fill.addColorStop(0.25, '#ff7a1f');
    fill.addColorStop(0.7, '#c42a12');
    fill.addColorStop(1, '#5a0a08');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 60);
    for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 8 + Math.sin((x / 256) * Math.PI * 4) * 5);
    ctx.lineTo(256, 60);
    ctx.closePath();
    ctx.fill();
    // Brighter blobs of hot lava.
    ctx.fillStyle = 'rgba(255, 230, 120, 0.55)';
    [[40, 24, 16], [140, 34, 20], [210, 20, 12], [96, 44, 14]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r / 3, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    canvas.refresh();
  }
  // The glow rising from it.
  if (!scene.textures.exists('lava-glow')) {
    const canvas = scene.textures.createCanvas('lava-glow', 8, 120);
    const ctx = canvas.getContext();
    const glow = ctx.createLinearGradient(0, 0, 0, 120);
    glow.addColorStop(0, 'rgba(255, 90, 30, 0)');
    glow.addColorStop(1, 'rgba(255, 110, 40, 0.7)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 8, 120);
    canvas.refresh();
  }
  if (!scene.textures.exists('ember')) {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffd34f, 1).fillCircle(3, 3, 3);
    g.generateTexture('ember', 6, 6);
    g.destroy();
  }
}

// Lava from y = top down off the bottom of the screen, between x0 and x1 (world positions).
// Returns the parts made, and the rolling surface.
function makeLavaPool(scene, x0, x1, top, depth) {
  const width = x1 - x0;
  const bottom = GAME_HEIGHT + 80;
  const glow = scene.add.image(x0, top - 110, 'lava-glow').setOrigin(0, 0).setDisplaySize(width, 116).setDepth(depth);
  const deep = scene.add.rectangle(x0, top + 40, width, Math.max(0, bottom - top - 40), LAVA_DEEP).setOrigin(0, 0).setDepth(depth);
  const surface = scene.add.tileSprite(x0, top - 8, width, 60, 'lava-sea').setOrigin(0, 0).setDepth(depth);
  surface.tilePositionX = x0; // (so neighbouring pools don't all look the same)
  return { parts: [glow, deep, surface], surface, glow };
}

function drawLava(scene, skyline) {
  skyline.forEach((layer) => layer.picture.setTint(LAVA_SKYLINE_TINT));
  makeLavaTextures(scene);
  scene.lavaStretches = lavaStretches(scene.level);

  // A pool of lava in every gap (behind the buildings, so their walls frame it).
  const surfaces = [];
  const glows = [];
  scene.lavaStretches.forEach((s) => {
    const pool = makeLavaPool(scene, s.x0, s.x1, s.top, DEPTH.abyss + 1);
    surfaces.push(pool.surface);
    glows.push(pool.glow);
  });
  scene.tweens.add({ targets: glows, alpha: 0.6, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  scene.lavaSurfaces = surfaces;

  // Embers drifting up (behind the buildings, so they show in the gaps and the sky).
  const embers = scene.add.particles(0, 0, 'ember', {
    x: { min: 0, max: GAME_WIDTH },
    y: GAME_HEIGHT - 20,
    speedY: { min: -90, max: -40 },
    speedX: { min: -20, max: 20 },
    scale: { start: 1, end: 0.2 },
    alpha: { start: 0.9, end: 0 },
    tint: [0xffd34f, 0xff7a1f, 0xff4f2a],
    lifespan: { min: 2500, max: 5000 },
    frequency: 140,
  });
  embers.setScrollFactor(0).setDepth(DEPTH.abyss);

  // The lava rolls along slowly.
  scene.events.on('update', () => {
    const roll = scene.time.now * 0.03;
    scene.lavaSurfaces.forEach((surface) => (surface.tilePositionX = surface.x + roll));
  });
}

// Has the runner dipped into the lava? (A little deeper is allowed against a wall, so you can
// still wall-kick out after falling just short. Not at all while sliding down a tall building or
// a tall wall: a missed wall-jump gets help up the wall, as in the other levels.)
function inLava(scene) {
  const r = scene.runner;
  const stretch = lavaAt(scene.lavaStretches || [], r.x);
  const sink = r.body.blocked.right ? LAVA_SINK_AT_WALL : LAVA_SINK;
  if (!stretch || r.feetY < stretch.top + sink) return false;
  const front = r.front;
  const atTallWall = r.body.blocked.right && (scene.level.buildings.some((b) => b.tall && Math.abs(b.x - front) < 8) || scene.obstacles.tallWallAt(front));
  return !atTallWall;
}

// A sizzle of sparks where the runner fell in.
function lavaSplash(scene, x, y) {
  playSound(scene, 'hit', 0.6);
  for (let i = 0; i < 12; i++) {
    const spark = scene.add.circle(x, y, Phaser.Math.Between(2, 4), Phaser.Utils.Array.GetRandom([0xffd34f, 0xff7a1f])).setDepth(DEPTH.effects);
    scene.tweens.add({
      targets: spark,
      x: x + Phaser.Math.Between(-40, 40),
      y: y - Phaser.Math.Between(20, 70),
      alpha: 0,
      duration: Phaser.Math.Between(400, 700),
      ease: 'Quad.easeOut',
      onComplete: () => spark.destroy(),
    });
  }
}
