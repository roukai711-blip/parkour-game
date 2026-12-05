// Neon Rooftops: electric puddles (levels 2 and 3).
// A glowing puddle on the roof, crackling with electricity. Running into it is a hit;
// jump over it. Each puddle has a thin invisible danger zone along the roof.

const PUDDLE_ZONE_HEIGHT = 10; // only your feet touch it

class Puddles {
  // dangerZones: the obstacles' group, so a puddle is a hit just like an obstacle.
  constructor(scene, level, dangerZones) {
    this.scene = scene;
    this.dangerZones = dangerZones;
    this.spawner = new Spawner(
      level.puddles,
      (puddle) => this.make(puddle),
      (parts) => parts.forEach((part) => part.destroy())
    );
  }

  make(puddle) {
    if (this.scene.lava) return this.makeLavaPool(puddle);
    const scene = this.scene;
    const { x, width: w, top } = puddle;
    const g = scene.add.graphics().setDepth(DEPTH.props);
    const glow = scene.add.ellipse(x + w / 2, top - 4, w + 40, 34, 0x4ff3ff, 0.3).setDepth(DEPTH.props);
    scene.tweens.add({ targets: glow, alpha: 0.12, duration: 180, yoyo: true, repeat: -1, repeatDelay: Phaser.Math.Between(100, 600) });
    g.fillStyle(0x2a8fd0, 1).fillEllipse(x + w / 2, top - 3, w + 6, 11);
    g.lineStyle(2, 0x4ff3ff, 1).strokeEllipse(x + w / 2, top - 3, w + 6, 11);
    g.fillStyle(0xd9ffff, 0.9).fillEllipse(x + w / 2 - w * 0.12, top - 4, w * 0.45, 3); // shine

    // Little sparks that crackle above it.
    const sparks = scene.add.graphics().setDepth(DEPTH.props + 1);
    const crackle = scene.time.addEvent({
      delay: 90,
      loop: true,
      callback: () => {
        sparks.clear();
        for (let k = 0; k < 3; k++) {
          if (Math.random() < 0.3) continue;
          let px = x + 6 + Math.random() * (w - 12);
          let py = top - 4;
          sparks.lineStyle(2, Math.random() < 0.5 ? 0xffffff : 0x4ff3ff, 1).beginPath().moveTo(px, py);
          for (let s = 0; s < 4; s++) {
            px += Phaser.Math.Between(-7, 7);
            py -= Phaser.Math.Between(5, 10);
            sparks.lineTo(px, py);
          }
          sparks.strokePath();
        }
      },
    });

    const zone = scene.add.rectangle(x + 4, top - PUDDLE_ZONE_HEIGHT, w - 8, PUDDLE_ZONE_HEIGHT).setOrigin(0, 0);
    zone.thing = puddle;
    this.dangerZones.add(zone);
    return [glow, g, sparks, zone, { destroy: () => crackle.remove() }];
  }

  // The lava level: a glowing pool of lava, with bubbles popping, instead of an electric puddle.
  // (The same size and the same danger zone: jump over it.)
  makeLavaPool(puddle) {
    const scene = this.scene;
    const { x, width: w, top } = puddle;
    const glow = scene.add.ellipse(x + w / 2, top - 4, w + 40, 34, 0xff7a1f, 0.35).setDepth(DEPTH.props);
    scene.tweens.add({ targets: glow, alpha: 0.15, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const g = scene.add.graphics().setDepth(DEPTH.props);
    g.fillStyle(0xd8341a, 1).fillEllipse(x + w / 2, top - 3, w + 6, 11);
    g.lineStyle(2, 0xffd34f, 1).strokeEllipse(x + w / 2, top - 3, w + 6, 11);
    g.fillStyle(0xffb347, 0.9).fillEllipse(x + w / 2 - w * 0.12, top - 4, w * 0.45, 3); // the hot shine
    // Bubbles that rise and pop.
    const bubbles = scene.time.addEvent({
      delay: 260,
      loop: true,
      callback: () => {
        const bubble = scene.add.circle(x + 6 + Math.random() * (w - 12), top - 4, Phaser.Math.Between(2, 4), 0xffd34f).setDepth(DEPTH.props + 1);
        scene.tweens.add({ targets: bubble, y: bubble.y - Phaser.Math.Between(6, 14), scale: 1.6, alpha: 0, duration: 450, onComplete: () => bubble.destroy() });
      },
    });
    const zone = scene.add.rectangle(x + 4, top - PUDDLE_ZONE_HEIGHT, w - 8, PUDDLE_ZONE_HEIGHT).setOrigin(0, 0);
    zone.thing = puddle;
    this.dangerZones.add(zone);
    return [glow, g, zone, { destroy: () => bubbles.remove() }];
  }

  update(cameraLeft) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 300);
  }
}
