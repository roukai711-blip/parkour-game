// Neon Rooftops: the city.
// Draws the rooftops from the level data, and gives each one a solid body to run on.

class City {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.makeTextures();
    this.drawDepths();

    // All the solid rooftops go in one "static group" (static = never moves),
    // so the runner can collide with all of them at once.
    this.roofs = scene.physics.add.staticGroup();

    this.spawner = new Spawner(
      level.buildings,
      (building) => this.makeBuilding(building),
      (parts) => parts.forEach((part) => part.destroy())
    );
  }

  makeTextures() {
    if (this.scene.textures.exists('facade')) return;
    const g = this.scene.make.graphics({ add: false });
    // Fixed random numbers, so the buildings look the same every time.
    const random = new Phaser.Math.RandomDataGenerator(['facade']);

    // One repeating piece of building front: dark teal with rows of windows,
    // some of them lit up in yellow or cyan.
    const w = 256;
    const h = 128;
    g.fillStyle(COLORS.roof, 1).fillRect(0, 0, w, h);
    for (let y = 22; y < h; y += 40) {
      for (let x = 10; x < w; x += 32) {
        const roll = random.frac();
        if (roll < 0.28) g.fillStyle(COLORS.roofEdge, random.realInRange(0.35, 0.6));
        else if (roll < 0.38) g.fillStyle(0x4ff3ff, random.realInRange(0.3, 0.5));
        else g.fillStyle(COLORS.roofDetail, 1);
        g.fillRect(x, y, 16, 20);
      }
    }
    g.generateTexture('facade', w, h);
    g.destroy();
  }

  // A dark fade at the bottom of the screen, so gaps between buildings look deep.
  drawDepths() {
    const scene = this.scene;
    makeGradientTexture(scene, 'depths', GAME_WIDTH, 120, [
      [0, 0x0b0618, 0],
      [1, 0x0b0618, 1],
    ]);
    scene.add.image(0, GAME_HEIGHT - 120, 'depths').setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.abyss);
  }

  makeBuilding(b) {
    const scene = this.scene;
    const height = GAME_HEIGHT - b.top + 60; // reach below the bottom of the screen
    const parts = [];

    // What you see: the building, a glowing yellow roof edge, and lit-up side edges.
    parts.push(scene.add.tileSprite(b.x, b.top, b.width, height, 'facade').setOrigin(0, 0).setDepth(DEPTH.buildings));
    // A darker band just under the roof edge, like a ledge.
    parts.push(scene.add.rectangle(b.x, b.top, b.width, 10, COLORS.roofDetail, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top - 3, b.width, 6, COLORS.roofEdge, 0.25).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top, b.width, 3, COLORS.roofEdge, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top, 2, height, COLORS.roofSide, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x + b.width - 2, b.top, 2, height, COLORS.roofSide, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));

    // What you stand on: an invisible solid block the same shape as the building.
    const solid = scene.add.rectangle(b.x, b.top, b.width, height).setOrigin(0, 0);
    this.roofs.add(solid);
    parts.push(solid);
    return parts;
  }

  // Make the buildings near the screen, and remove the ones far behind.
  update(cameraLeft) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 400);
  }
}
