// Neon Rooftops: the night sky behind everything.
// It's "fixed to the camera" (scroll factor 0), so it stays still while the world moves.

// Make a picture that fades from top to bottom.
// stops: a list of [position from 0 (top) to 1 (bottom), colour, opacity].
function makeGradientTexture(scene, key, width, height, stops) {
  if (scene.textures.exists(key)) return;
  const canvas = scene.textures.createCanvas(key, width, height);
  const ctx = canvas.getContext();
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  stops.forEach(([at, color, alpha]) => {
    const c = Phaser.Display.Color.IntegerToColor(color);
    gradient.addColorStop(at, `rgba(${c.red}, ${c.green}, ${c.blue}, ${alpha})`);
  });
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  canvas.refresh();
}

// sky: the level's sky settings (colours, moon, number of stars) from levels.js.
function drawNightSky(scene, sky = { top: COLORS.skyTop, bottom: COLORS.skyBottom, stars: 70 }) {
  // A smooth colour fade from the top colour to the bottom colour.
  // It's drawn once into a picture and reused, which is quicker than redrawing it every frame.
  const key = `sky-${sky.top}-${sky.bottom}`;
  makeGradientTexture(scene, key, GAME_WIDTH, GAME_HEIGHT, [
    [0, sky.top, 1],
    [1, sky.bottom, 1],
  ]);
  scene.add.image(0, 0, key).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.sky);

  // Little dots of light that gently twinkle.
  for (let i = 0; i < sky.stars; i++) {
    const x = Phaser.Math.Between(0, GAME_WIDTH);
    const y = Phaser.Math.Between(0, GAME_HEIGHT * 0.6); // keep stars high up
    const star = scene.add.circle(x, y, Phaser.Math.FloatBetween(0.5, 1.8), COLORS.star);
    star.setScrollFactor(0).setDepth(DEPTH.sky).setAlpha(Phaser.Math.FloatBetween(0.3, 1));

    // A "tween" smoothly changes a value over time. Here it fades
    // each star in and out forever, at its own speed.
    scene.tweens.add({
      targets: star,
      alpha: 0.15,
      duration: Phaser.Math.Between(800, 2500),
      yoyo: true,
      repeat: -1,
      delay: Phaser.Math.Between(0, 2000),
    });
  }
}

// ---------------------------------------------------------------------------
// The neon skyline: three layers of city silhouettes behind the rooftops.
// Far layers scroll more slowly than near ones ("parallax"), which makes the
// flat screen feel deep. Everything is drawn by code, in our neon colours.

const SKYLINE_LAYERS = [
  // speed: how fast the layer scrolls compared with the rooftops (1 = same speed).
  { key: 'skyline-far', speed: 0.12, color: 0x3a1d5e, minH: 150, maxH: 300, windows: [0xff7fe0], lit: 0.12, depth: 1 },
  { key: 'skyline-mid', speed: 0.25, color: 0x2a1248, minH: 100, maxH: 240, windows: [0xffe14f, 0x4ff3ff], lit: 0.18, depth: 2 },
  { key: 'skyline-near', speed: 0.45, color: 0x1c0b35, minH: 70, maxH: 180, windows: [0xffe14f, 0xff4fd8, 0x4ff3ff], lit: 0.22, depth: 3, signs: true },
];
const SKYLINE_WIDTH = 1536; // each layer repeats after this many pixels

function drawSkyline(scene, sky = { moon: 0xff9be9, moonY: 110 }) {
  if (sky.sun) drawSun(scene, sky);
  else if (sky.moon) drawMoon(scene, sky); // (a stormy sky has neither)
  return SKYLINE_LAYERS.map((layer, index) => {
    if (!scene.textures.exists(layer.key)) makeSkylineTexture(scene, layer, index);
    const height = layer.maxH + 40;
    const picture = scene.add
      .tileSprite(0, GAME_HEIGHT - height, GAME_WIDTH, height, layer.key)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(layer.depth);
    return { picture, speed: layer.speed };
  });
}

// Move each layer at its own speed. cameraX: how far the camera has scrolled.
function scrollSkyline(layers, cameraX) {
  layers.forEach(({ picture, speed }) => (picture.tilePositionX = cameraX * speed));
}

// A big, soft pink moon, high in the sky. It doesn't move at all (it's very far away).
// Drawn once into a picture, like the sky.
// Drawn in white, then coloured to suit each level's sky.
function drawMoon(scene, sky) {
  if (!scene.textures.exists('moon')) {
    const moon = scene.make.graphics({ add: false });
    const c = 70; // the middle of the picture
    for (let r = 70; r > 40; r -= 6) moon.fillStyle(0xffffff, 0.05).fillCircle(c, c, r); // the glow
    moon.fillStyle(0xffffff, 1).fillCircle(c, c, 38);
    moon.fillStyle(0xffffff, 0.6).fillCircle(c - 10, c - 8, 12);
    moon.fillStyle(0xb0b0b0, 0.5).fillCircle(c + 12, c + 10, 7);
    moon.generateTexture('moon', 140, 140);
    moon.destroy();
  }
  scene.add.image(GAME_WIDTH * 0.78, sky.moonY, 'moon').setTint(sky.moon).setScrollFactor(0).setDepth(DEPTH.sky);
}

// The sun coming up: a big golden disc with a wide soft glow, low behind the city.
function drawSun(scene, sky) {
  if (!scene.textures.exists('sun')) {
    const sun = scene.make.graphics({ add: false });
    const c = 130;
    for (let r = 130; r > 60; r -= 7) sun.fillStyle(0xffffff, 0.045).fillCircle(c, c, r); // the glow
    sun.fillStyle(0xffffff, 1).fillCircle(c, c, 58);
    sun.generateTexture('sun', 260, 260);
    sun.destroy();
  }
  scene.add.image(GAME_WIDTH * 0.72, sky.moonY, 'sun').setTint(sky.sun).setScrollFactor(0).setDepth(DEPTH.sky);
}

function makeSkylineTexture(scene, layer, index) {
  // Fixed random numbers, so the skyline looks the same every time.
  const random = new Phaser.Math.RandomDataGenerator(['skyline-' + index]);
  const height = layer.maxH + 40;
  const g = scene.make.graphics({ add: false });

  let x = 0;
  while (x < SKYLINE_WIDTH) {
    const w = random.between(50, 130);
    const h = random.between(layer.minH, layer.maxH);
    const top = height - h;
    // Don't let the last building hang over the edge (the layer repeats seamlessly).
    const width = Math.min(w, SKYLINE_WIDTH - x);
    g.fillStyle(layer.color, 1).fillRect(x, top, width, h);
    // Some buildings get an antenna or a stepped top.
    if (random.frac() < 0.3) g.fillRect(x + width / 2 - 1, top - random.between(10, 30), 2, 30);
    if (random.frac() < 0.3) g.fillRect(x + 8, top - 12, width - 16, 12);

    // Rows of small windows, a few of them lit.
    for (let wy = top + 10; wy < height - 8; wy += 14) {
      for (let wx = x + 6; wx < x + width - 8; wx += 10) {
        if (random.frac() < layer.lit) {
          g.fillStyle(random.pick(layer.windows), random.realInRange(0.35, 0.8)).fillRect(wx, wy, 4, 6);
        }
      }
    }
    // Near buildings sometimes have a glowing neon strip.
    if (layer.signs && random.frac() < 0.35 && width > 50) {
      const color = random.pick([0xff4fd8, 0x4ff3ff, 0xffe14f]);
      const sy = top + random.between(16, 50);
      g.fillStyle(color, 0.25).fillRect(x + 6, sy - 3, width - 12, 10);
      g.fillStyle(color, 0.9).fillRect(x + 8, sy, width - 16, 4);
    }
    x += width + random.between(0, 14);
  }
  g.generateTexture(layer.key, SKYLINE_WIDTH, height);
  g.destroy();
}
