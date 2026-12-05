// Neon Rooftops: the lava test level's scenery.
//   - a glowing lava sea along the bottom of the screen, seen in the gaps between buildings
//     (it rolls slowly, and its glow pulses)
//   - embers drifting up from it
//   - the city behind lit red-hot (the skyline layers and building fronts are tinted)
// Falling in is the same as falling into a gap: you're down.

const LAVA_TINT = 0xffb08a; // the building fronts, lit by the lava
const LAVA_SKYLINE_TINT = 0xff9070; // the city behind

function drawLava(scene, skyline) {
  skyline.forEach((layer) => layer.picture.setTint(LAVA_SKYLINE_TINT));

  // The lava's surface: a strip of rolling orange and yellow, drawn once and scrolled.
  if (!scene.textures.exists('lava-sea')) {
    const canvas = scene.textures.createCanvas('lava-sea', 256, 90);
    const ctx = canvas.getContext();
    const fill = ctx.createLinearGradient(0, 0, 0, 90);
    fill.addColorStop(0, '#ffd34f');
    fill.addColorStop(0.18, '#ff7a1f');
    fill.addColorStop(0.6, '#c42a12');
    fill.addColorStop(1, '#5a0a08');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, 90);
    for (let x = 0; x <= 256; x += 8) ctx.lineTo(x, 10 + Math.sin((x / 256) * Math.PI * 4) * 6);
    ctx.lineTo(256, 90);
    ctx.closePath();
    ctx.fill();
    // Brighter blobs of hot lava.
    ctx.fillStyle = 'rgba(255, 230, 120, 0.55)';
    [[40, 34, 18], [140, 52, 24], [210, 30, 14], [96, 70, 16]].forEach(([x, y, r]) => {
      ctx.beginPath();
      ctx.ellipse(x, y, r, r / 3, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    canvas.refresh();
  }
  const seaTop = GAME_HEIGHT - 70;
  // The glow rising from it (behind the buildings), pulsing gently.
  if (!scene.textures.exists('lava-glow')) {
    const canvas = scene.textures.createCanvas('lava-glow', 8, 220);
    const ctx = canvas.getContext();
    const glow = ctx.createLinearGradient(0, 0, 0, 220);
    glow.addColorStop(0, 'rgba(255, 90, 30, 0)');
    glow.addColorStop(1, 'rgba(255, 90, 30, 0.75)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 8, 220);
    canvas.refresh();
  }
  const glow = scene.add.image(0, seaTop - 200, 'lava-glow').setOrigin(0, 0).setDisplaySize(GAME_WIDTH, 230).setScrollFactor(0).setDepth(DEPTH.abyss);
  scene.tweens.add({ targets: glow, alpha: 0.65, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  const sea = scene.add.tileSprite(0, seaTop, GAME_WIDTH, 90, 'lava-sea').setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.abyss + 1);

  // Embers drifting up from the lava (behind the buildings).
  if (!scene.textures.exists('ember')) {
    const g = scene.make.graphics({ add: false });
    g.fillStyle(0xffd34f, 1).fillCircle(3, 3, 3);
    g.generateTexture('ember', 6, 6);
    g.destroy();
  }
  const embers = scene.add.particles(0, 0, 'ember', {
    x: { min: 0, max: GAME_WIDTH },
    y: GAME_HEIGHT - 40,
    speedY: { min: -90, max: -40 },
    speedX: { min: -20, max: 20 },
    scale: { start: 1, end: 0.2 },
    alpha: { start: 0.9, end: 0 },
    tint: [0xffd34f, 0xff7a1f, 0xff4f2a],
    lifespan: { min: 2500, max: 5000 },
    frequency: 140,
  });
  embers.setScrollFactor(0).setDepth(DEPTH.abyss);

  // The lava rolls along slowly, and moves with the camera a little (it's far below).
  scene.events.on('update', () => {
    sea.tilePositionX = scene.cameras.main.scrollX * 0.6 + scene.time.now * 0.02;
  });
}
