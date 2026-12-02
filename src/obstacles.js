// Neon Rooftops: obstacles.
// Draws the obstacles from the level data and gives each one an invisible
// "danger zone". Touching a danger zone is a hit.
//
//   Low walls and air-conditioning units: jump when you're near and the runner vaults over.
//   Overhead pipes and neon signs: slide under. They hang down from above, so the
//   danger zone goes all the way up: you can't jump over them.

// Words for the neon signs.
const SIGN_WORDS = ['OPEN', 'NOODLES', '24/7', 'ARCADE', 'PIZZA', 'HOTEL', 'TACOS', 'CAFE', 'RADIO', 'GAMES'];

class Obstacles {
  constructor(scene, level) {
    this.scene = scene;
    this.dangerZones = scene.physics.add.staticGroup();
    // Tall walls are solid: you can't run through them, you have to wall-jump up them.
    this.solids = scene.physics.add.staticGroup();
    this.spawner = new Spawner(
      level.things.filter((t) => !t.enemy), // enemies are handled in enemies.js
      (thing) => this.make(thing),
      (parts) => parts.forEach((part) => part.destroy())
    );
  }

  make(thing) {
    const parts = [];
    const draw = this.scene.add.graphics().setDepth(thing.move === 'slide' ? DEPTH.overhead : DEPTH.props);
    parts.push(draw);
    const { x, width: w, top } = thing;

    if (thing.type === 'lowWall') {
      const h = thing.height;
      draw.fillStyle(COLORS.wall, 1).fillRect(x, top - h, w, h);
      draw.fillStyle(COLORS.wallTop, 1).fillRect(x - 2, top - h - 4, w + 4, 5);
      draw.lineStyle(2, COLORS.roofDetail, 1);
      for (let row = 1; row < 4; row++) draw.lineBetween(x, top - h + row * 10, x + w, top - h + row * 10);
      draw.lineBetween(x + w / 2, top - h, x + w / 2, top - h + 10);
      draw.lineBetween(x + w / 2, top - h + 20, x + w / 2, top - h + 30);
    } else if (thing.type === 'acUnit') {
      const h = thing.height;
      draw.fillStyle(COLORS.acUnit, 1).fillRoundedRect(x, top - h, w, h, 4);
      draw.fillStyle(0x5d6886, 1).fillCircle(x + w * 0.35, top - h / 2, h * 0.32);
      draw.lineStyle(3, COLORS.acUnit, 1);
      draw.lineBetween(x + w * 0.35 - 10, top - h / 2, x + w * 0.35 + 10, top - h / 2);
      draw.lineBetween(x + w * 0.35, top - h / 2 - 10, x + w * 0.35, top - h / 2 + 10);
      draw.lineStyle(2, 0x5d6886, 1);
      for (let i = 0; i < 4; i++) draw.lineBetween(x + w * 0.68, top - h + 10 + i * 8, x + w - 8, top - h + 10 + i * 8);
    } else if (thing.type === 'pipe') {
      const bottom = top - OVERHEAD_CLEARANCE;
      draw.fillStyle(COLORS.pipe, 1);
      draw.fillRect(x + 6, -10, 10, bottom - 6); // support going up off the screen
      draw.fillRect(x + w - 16, -10, 10, bottom - 6);
      draw.fillRoundedRect(x, bottom - 18, w, 18, 6);
      // Orange and dark warning stripes along the pipe.
      draw.fillStyle(COLORS.pipeStripe, 1);
      for (let sx = x + 10; sx < x + w - 10; sx += 24) draw.fillRect(sx, bottom - 14, 10, 10);
    } else if (thing.type === 'sign') {
      const bottom = top - OVERHEAD_CLEARANCE;
      const signH = 46;
      draw.lineStyle(2, 0x9a8fb8, 1);
      draw.lineBetween(x + 14, -10, x + 14, bottom - signH);
      draw.lineBetween(x + w - 14, -10, x + w - 14, bottom - signH);
      draw.fillStyle(0x1a0b2e, 1).fillRoundedRect(x, bottom - signH, w, signH, 8);
      draw.lineStyle(4, 0xff4fd8, 0.35).strokeRoundedRect(x - 2, bottom - signH - 2, w + 4, signH + 4, 10);
      draw.lineStyle(2, 0xff4fd8, 1).strokeRoundedRect(x, bottom - signH, w, signH, 8);
      const word = SIGN_WORDS[Math.floor(x) % SIGN_WORDS.length];
      const text = this.scene.add
        .text(x + w / 2, bottom - signH / 2, word, {
          fontFamily: 'Arial, sans-serif',
          fontSize: '22px',
          fontStyle: 'bold',
          color: COLORS.neonCyan,
        })
        .setOrigin(0.5)
        .setDepth(DEPTH.overhead)
        .setShadow(0, 0, COLORS.neonCyan, 8, true, true);
      parts.push(text);
    }

    if (thing.type === 'tallWall') {
      // A tall concrete wall with yellow arrows pointing up ("climb me!") and a glowing top.
      const h = thing.height;
      draw.fillStyle(0x34405e, 1).fillRect(x, top - h, w, h);
      draw.fillStyle(0x2a3350, 1).fillRect(x + w - 8, top - h, 8, h); // shading on one side
      draw.fillStyle(COLORS.roofEdge, 0.9);
      for (let y = top - 20; y > top - h + 18; y -= 34) draw.fillTriangle(x + w / 2, y - 12, x + w / 2 + 9, y, x + w / 2 - 9, y);
      draw.fillStyle(0x4ff3ff, 0.3).fillRect(x - 3, top - h - 5, w + 6, 8);
      draw.fillStyle(0x4ff3ff, 1).fillRect(x - 2, top - h - 3, w + 4, 4);
      const solid = this.scene.add.rectangle(x, top - h, w, h).setOrigin(0, 0);
      solid.thing = thing;
      this.solids.add(solid);
      parts.push(solid);
      return parts;
    }

    // The invisible danger zone.
    let zone;
    if (thing.move === 'vault') {
      zone = this.scene.add.rectangle(x, top - thing.height, w, thing.height).setOrigin(0, 0);
    } else {
      const bottom = top - OVERHEAD_CLEARANCE;
      zone = this.scene.add.rectangle(x, bottom - 600, w, 600).setOrigin(0, 0);
    }
    zone.thing = thing; // remember which obstacle this zone belongs to
    this.dangerZones.add(zone);
    parts.push(zone);
    return parts;
  }

  // Is there a wall or air-conditioning unit close ahead, ready to vault?
  vaultTarget(front) {
    for (const { item } of this.spawner.live) {
      if (item.move !== 'vault' || item.vaulted) continue;
      const distance = item.x - front;
      if (distance >= -8 && distance <= TUNING.vaultReach) return item;
    }
    return null;
  }

  // Is something hanging overhead between left and right? (Then you can't stand up.)
  ceilingAbove(left, right) {
    return this.spawner.live.some(({ item }) => item.move === 'slide' && item.x < right && item.x + item.width > left);
  }

  // The tall rooftop wall the runner's front is pressed against, if any.
  tallWallAt(front) {
    const found = this.spawner.live.find(({ item }) => item.type === 'tallWall' && Math.abs(item.x - front) < 8);
    return found ? found.item : null;
  }

  update(cameraLeft) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 300);
  }
}
