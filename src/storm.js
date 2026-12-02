// Neon Rooftops: the storm in level 5 ("Neon Storm").
//
//   Rain: thin, see-through streaks blowing across the whole screen. (Faint, so it never
//     hides an obstacle.)
//   Lightning: every so often, a jagged bolt and a flash light up the sky, then thunder
//     rumbles. The flash is only in the sky, behind the city and the rooftops, so it never
//     hides anything you need to see. It's gentle, with several seconds between flashes
//     (never a quick flicker), to be kind to eyes that don't like flashing lights.

const STORM = {
  drops: 2, // raindrops started every frame (more looks heavier, but costs a little speed on phones)
  flashEvery: [6000, 11000], // milliseconds between lightning flashes
};

class Storm {
  constructor(scene) {
    this.scene = scene;
    this.makeTextures();

    // Dark clouds along the top of the sky.
    scene.add.image(0, 0, 'storm-clouds').setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.sky);

    // The flash: lights up the sky only (behind the skyline layers and the buildings).
    this.flash = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xbfd8ff, 0).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.sky);
    this.bolt = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.sky);

    // The rain: a particle emitter, fixed to the screen, in front of everything but the HUD.
    this.rain = scene.add.particles(0, 0, 'raindrop', {
      x: { min: 0, max: GAME_WIDTH + 200 },
      y: -20,
      speedY: { min: 900, max: 1100 },
      speedX: { min: -260, max: -200 },
      rotate: 13, // tilted, like the wind is blowing it
      lifespan: 700,
      alpha: { min: 0.15, max: 0.35 },
      quantity: STORM.drops,
      frequency: 16,
    });
    this.rain.setScrollFactor(0).setDepth(DEPTH.effects + 1);

    this.nextFlash();
  }

  makeTextures() {
    const scene = this.scene;
    if (!scene.textures.exists('raindrop')) {
      const g = scene.make.graphics({ add: false });
      g.fillStyle(0xcfe6ff, 1).fillRect(0, 0, 2, 16);
      g.generateTexture('raindrop', 2, 16);
      g.destroy();
    }
    makeGradientTexture(scene, 'storm-clouds', GAME_WIDTH, 220, [
      [0, 0x0a0c18, 0.95],
      [0.6, 0x141a2c, 0.6],
      [1, 0x141a2c, 0],
    ]);
  }

  nextFlash() {
    this.scene.time.delayedCall(Phaser.Math.Between(STORM.flashEvery[0], STORM.flashEvery[1]), () => this.lightning());
  }

  // A jagged bolt from the clouds down behind the city, a soft flash, then thunder.
  lightning() {
    const scene = this.scene;
    const bolt = this.bolt;
    bolt.clear();
    let x = Phaser.Math.Between(150, GAME_WIDTH - 150);
    let y = 0;
    bolt.lineStyle(3, 0xeaf4ff, 1).beginPath().moveTo(x, y);
    while (y < 330) {
      x += Phaser.Math.Between(-28, 28);
      y += Phaser.Math.Between(20, 40);
      bolt.lineTo(x, y);
    }
    bolt.strokePath();
    bolt.setAlpha(1);
    this.flash.setAlpha(0.35);
    scene.tweens.add({ targets: [this.flash, bolt], alpha: 0, duration: 450, ease: 'Quad.easeOut' });
    scene.time.delayedCall(Phaser.Math.Between(300, 900), () => playSound(scene, 'thunder', 0.5));
    this.nextFlash();
  }
}
