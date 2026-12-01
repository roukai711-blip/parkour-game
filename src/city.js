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
    if (this.scene.textures.exists('roof-tile')) return;
    const g = this.scene.make.graphics({ add: false });

    // One repeating piece of building, with panel lines, vents and hatches,
    // so you can see the rooftops rushing past.
    const w = 192;
    const h = 96;
    g.fillStyle(COLORS.roof, 1).fillRect(0, 0, w, h);
    g.fillStyle(COLORS.roofDetail, 1);
    g.fillRect(0, 18, w, 3); // a long panel line
    g.fillRect(60, 18, 3, h); // a seam
    g.fillRect(150, 40, 26, 16); // a little vent
    g.fillRect(20, 60, 18, 26); // a hatch
    g.generateTexture('roof-tile', w, h);
    g.destroy();
  }

  // A dark fade at the bottom of the screen, so gaps between buildings look deep.
  drawDepths() {
    const fade = this.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.abyss);
    fade.fillGradientStyle(0x0b0618, 0x0b0618, 0x0b0618, 0x0b0618, 0, 0, 1, 1);
    fade.fillRect(0, GAME_HEIGHT - 120, GAME_WIDTH, 120);
  }

  makeBuilding(b) {
    const scene = this.scene;
    const height = GAME_HEIGHT - b.top + 60; // reach below the bottom of the screen
    const parts = [];

    // What you see: the building, a glowing yellow roof edge, and lit-up side edges.
    parts.push(scene.add.tileSprite(b.x, b.top, b.width, height, 'roof-tile').setOrigin(0, 0).setDepth(DEPTH.buildings));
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
