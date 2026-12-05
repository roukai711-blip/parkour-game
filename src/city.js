// Neon Rooftops: the city.
// Draws the rooftops from the level data, and gives each one a solid body to run on.

// One repeating piece of building front (used by the city, and the title screen).
function makeFacadeTexture(scene) {
  if (scene.textures.exists('facade')) return;
  const g = scene.make.graphics({ add: false });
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

class City {
  // isStopReached(index): has the runner already reached this stop? (Its beacon is lit.)
  constructor(scene, level, isStopReached) {
    this.scene = scene;
    this.level = level;
    this.isStopReached = isStopReached;
    this.beacons = {}; // the checkpoint lights near the screen, by stop number
    this.gates = {}; // the break-in gates near the screen, by stop number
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
    makeFacadeTexture(this.scene);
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
    if (b.shape) return this.makeShapedBuilding(b);
    const scene = this.scene;
    const height = GAME_HEIGHT - b.top + 60; // reach below the bottom of the screen
    const parts = [];

    // What you see: the building, a glowing yellow roof edge, and lit-up side edges.
    const facadePicture = scene.add.tileSprite(b.x, b.top, b.width, height, 'facade').setOrigin(0, 0).setDepth(DEPTH.buildings);
    if (scene.lava) facadePicture.setTint(LAVA_TINT); // (the lava level: lit red-hot from below)
    parts.push(facadePicture);
    // A darker band just under the roof edge, like a ledge.
    parts.push(scene.add.rectangle(b.x, b.top, b.width, 10, COLORS.roofDetail, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top - 3, b.width, 6, COLORS.roofEdge, 0.25).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top, b.width, 3, COLORS.roofEdge, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x, b.top, 2, height, COLORS.roofSide, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));
    parts.push(scene.add.rectangle(b.x + b.width - 2, b.top, 2, height, COLORS.roofSide, 1).setOrigin(0, 0).setDepth(DEPTH.buildings));

    if (b.stop) parts.push(...this.makeStopMarker(b.stop));

    // A tall building (wall-jump up it): yellow arrows up its side, like the tall rooftop walls.
    if (b.tall) {
      const arrows = scene.add.graphics().setDepth(DEPTH.buildings);
      arrows.fillStyle(COLORS.roofEdge, 0.9);
      for (let y = b.top + 30; y < GAME_HEIGHT; y += 34) arrows.fillTriangle(b.x + 14, y - 12, b.x + 23, y, b.x + 5, y);
      parts.push(arrows);
    }

    // What you stand on: an invisible solid block the same shape as the building.
    // A cracked stretch (see crumble.js) is left out: it's a separate piece that can break.
    const crack = (this.level.cracks || []).find((c) => c.x >= b.x && c.x < b.x + b.width);
    const pieces = crack ? [[b.x, crack.x], [crack.x + crack.width, b.x + b.width]] : [[b.x, b.x + b.width]];
    pieces.forEach(([from, to]) => {
      if (to - from < 1) return;
      const solid = scene.add.rectangle(from, b.top, to - from, height).setOrigin(0, 0);
      this.roofs.add(solid);
      parts.push(solid);
    });
    return parts;
  }

  // A building with a slope, stairs or a ramp (see placeShapes in levelgen.js). The facade is
  // cut to the shape of the roof, with the glowing edge following it. Only the flat part is a
  // solid block; the runner follows the shaped part by itself (see RunScene.followSurface).
  makeShapedBuilding(b) {
    const scene = this.scene;
    const s = b.shape;
    const parts = [];
    const bottom = GAME_HEIGHT + 60;
    const highest = Math.min(b.top, s.y0, s.y1);
    // The outline of the roof, left to right.
    // (Every 4 pixels, plus both sides of each step, so stair edges are straight up and down.)
    const xs = [];
    for (let x = b.x; x < b.x + b.width; x += 4) xs.push(x);
    if (s.kind === 'stairs') {
      for (let k = 1; k <= s.steps; k++) {
        const edgeX = s.x0 + ((s.x1 - s.x0) * k) / s.steps;
        xs.push(edgeX - 0.01, edgeX);
      }
      xs.push(s.x0 - 0.01, s.x0);
    }
    xs.push(b.x + b.width - 0.01);
    const outline = xs.sort((p, q) => p - q).map((x) => [x, surfaceTop(b, x)]);
    // The facade, cut to that outline (a mask), and its lit side edges.
    const facade = scene.add.tileSprite(b.x, highest, b.width, bottom - highest, 'facade').setOrigin(0, 0).setDepth(DEPTH.buildings);
    if (scene.lava) facade.setTint(LAVA_TINT);
    const cut = scene.make.graphics({ add: false });
    cut.fillStyle(0xffffff).beginPath().moveTo(b.x, bottom);
    outline.forEach(([x, y]) => cut.lineTo(x, y));
    cut.lineTo(b.x + b.width, bottom).closePath().fillPath();
    facade.setMask(cut.createGeometryMask());
    parts.push(facade, cut);
    // The ledge band and the glowing roof edge, following the outline.
    const edge = scene.add.graphics().setDepth(DEPTH.buildings);
    edge.fillStyle(COLORS.roofDetail, 1);
    outline.forEach(([x, y], k) => k && edge.fillRect(outline[k - 1][0], Math.min(y, outline[k - 1][1]), x - outline[k - 1][0] + 0.5, 10));
    edge.lineStyle(6, COLORS.roofEdge, 0.25).strokePoints(outline.map(([x, y]) => ({ x, y: y - 1 })));
    edge.lineStyle(3, COLORS.roofEdge, 1).strokePoints(outline.map(([x, y]) => ({ x, y: y + 1 })));
    edge.fillStyle(COLORS.roofSide, 1).fillRect(b.x, outline[0][1], 2, bottom).fillRect(b.x + b.width - 2, surfaceTop(b, b.x + b.width - 0.01), 2, bottom);
    parts.push(edge);
    // The solid block: the flat part only.
    const flat = s.dir === 'down' ? [s.xEnd, b.x + b.width] : [b.x, s.x0];
    if (flat[1] - flat[0] > 1) {
      const solid = scene.add.rectangle(flat[0], b.top, flat[1] - flat[0], bottom - b.top).setOrigin(0, 0);
      this.roofs.add(solid);
      parts.push(solid);
    }
    return parts;
  }

  // A checkpoint: a pole with a light on top (cyan, turning green when reached)
  // and a glowing sign. The end of the level gets an "END" sign for now.
  makeStopMarker(stop) {
    if (stop.type === 'breakin') return this.makeGate(stop);
    if (stop.type === 'safehouse') return this.makeSafehouse(stop);
    const scene = this.scene;
    const x = stop.x + 50;
    const top = stop.top;
    const parts = [];
    parts.push(scene.add.rectangle(x, top, 6, 110, 0x9a8fb8).setOrigin(0.5, 1).setDepth(DEPTH.props));
    const glow = scene.add.circle(x, top - 116, 26, 0x4ff3ff, 0.25).setDepth(DEPTH.props);
    const light = scene.add.circle(x, top - 116, 12, 0x4ff3ff, 1).setDepth(DEPTH.props);
    scene.tweens.add({ targets: glow, scale: 1.4, alpha: 0.1, duration: 700, yoyo: true, repeat: -1 });
    const words = 'CHECKPOINT';
    const sign = scene.add
      .text(x, top - 160, words, { fontFamily: 'Arial, sans-serif', fontSize: '20px', fontStyle: 'bold', color: COLORS.neonCyan })
      .setOrigin(0.5)
      .setDepth(DEPTH.props)
      .setShadow(0, 0, COLORS.neonCyan, 8, true, true);
    parts.push(glow, light, sign);
    const beacon = { glow, light, sign };
    this.beacons[stop.index] = beacon;
    light.once('destroy', () => delete this.beacons[stop.index]);
    if (this.isStopReached(stop.index)) this.colourBeacon(beacon);
    return parts;
  }

  // A break-in: a tall metal wall with a locked door at the bottom, and a lock
  // panel with a red light. When unlocked, the light turns green and the door slides up.
  makeGate(stop) {
    const scene = this.scene;
    const x = stop.x + 46; // the middle of the wall
    const top = stop.top;
    const g = scene.add.graphics().setDepth(DEPTH.props);
    g.fillStyle(0x2b3350, 1).fillRect(x - 17, top - 240, 34, 240); // the wall
    g.fillStyle(0x3b4566, 1).fillRect(x - 17, top - 240, 34, 8);
    g.lineStyle(2, 0x4ff3ff, 0.6).strokeRect(x - 17, top - 240, 34, 240);
    // The door, in the doorway at the bottom of the wall.
    const door = scene.add.graphics().setDepth(DEPTH.props);
    door.fillStyle(0x1a1f2e, 1).fillRect(x - 15, top - 92, 30, 92);
    door.fillStyle(COLORS.pipeStripe, 1);
    for (let y = top - 86; y < top - 6; y += 16) door.fillRect(x - 15, y, 30, 7);
    // The lock panel on the front of the wall, where the runner works.
    const panel = scene.add.rectangle(x - 22, top - 52, 10, 22, 0x10131f).setStrokeStyle(2, 0x9aa6c4).setDepth(DEPTH.props);
    const light = scene.add.circle(x - 22, top - 58, 4, 0xff3b5c).setDepth(DEPTH.props);
    const sign = scene.add
      .text(x, top - 268, 'LOCKED', { fontFamily: 'Arial, sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#ff4f6b' })
      .setOrigin(0.5)
      .setDepth(DEPTH.props)
      .setShadow(0, 0, '#ff4f6b', 8, true, true);
    const gate = { door, light, sign, lockX: x - 22, lockY: top - 52 };
    this.gates[stop.index] = gate;
    light.once('destroy', () => delete this.gates[stop.index]);
    if (this.isStopReached(stop.index)) this.openGate(stop.index, true);
    return [g, door, panel, light, sign];
  }

  // The safehouse at the end of the level: a little rooftop hideout with a
  // glowing doorway and a neon sign.
  makeSafehouse(stop) {
    const scene = this.scene;
    const left = stop.x + 22; // the front wall, just ahead of where the runner stops
    const top = stop.top;
    const g = scene.add.graphics().setDepth(DEPTH.props);
    g.fillStyle(0x2a1450, 1).fillRect(left, top - 130, 220, 130); // the walls
    g.fillStyle(0x3a1d5e, 1).fillTriangle(left - 14, top - 128, left + 234, top - 128, left + 110, top - 178); // the roof
    g.lineStyle(3, 0xff4fd8, 1).strokeTriangle(left - 14, top - 128, left + 234, top - 128, left + 110, top - 178);
    g.fillStyle(0x9a8fb8, 1).fillRect(left + 190, top - 180, 4, 40); // an antenna
    g.fillStyle(0xff4fd8, 1).fillCircle(left + 192, top - 182, 5);
    // A warm, glowing doorway (the runner goes in here).
    g.fillStyle(0xffe14f, 0.25).fillRect(left - 6, top - 84, 54, 84);
    g.fillStyle(0xffd36b, 1).fillRect(left + 4, top - 76, 36, 76);
    // A lit window.
    g.fillStyle(0x4ff3ff, 0.6).fillRect(left + 120, top - 100, 50, 34);
    const sign = scene.add
      .text(left + 110, top - 200, 'SAFEHOUSE', { fontFamily: 'Arial, sans-serif', fontSize: '22px', fontStyle: 'bold', color: COLORS.neonYellow })
      .setOrigin(0.5)
      .setDepth(DEPTH.props)
      .setShadow(0, 0, COLORS.neonYellow, 10, true, true);
    scene.tweens.add({ targets: sign, alpha: 0.6, duration: 600, yoyo: true, repeat: -1 });
    return [g, sign];
  }

  // Unlock a gate: green light, and the door slides up into the wall.
  openGate(index, instantly) {
    const gate = this.gates[index];
    if (!gate) return;
    gate.light.setFillStyle(0x4fff8a);
    gate.sign.setText('OPEN').setColor('#4fff8a').setShadow(0, 0, '#4fff8a', 8, true, true);
    if (instantly) gate.door.y = -90;
    else this.scene.tweens.add({ targets: gate.door, y: -90, duration: 600, ease: 'Quad.easeIn' });
  }

  // Turn a checkpoint's light green when you reach it.
  lightBeacon(index) {
    const beacon = this.beacons[index];
    if (beacon) this.colourBeacon(beacon);
  }

  colourBeacon(beacon) {
    const green = 0x4fff8a;
    beacon.light.setFillStyle(green, 1);
    beacon.glow.setFillStyle(green, 0.25);
    beacon.sign.setColor('#4fff8a').setShadow(0, 0, '#4fff8a', 8, true, true);
  }

  // Make the buildings near the screen, and remove the ones far behind.
  update(cameraLeft) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 400);
  }
}
