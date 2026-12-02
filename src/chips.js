// Neon Rooftops: data chips (collectibles).
// A few glowing chips per level, each in a tricky spot (see placeChips in levelgen.js).
// Touch one to collect it. Each chip counts once, ever: it's saved in the browser.

class Chips {
  // skip: ids of chips already collected in this run (they don't come back after a restart).
  // onCollect(chip): called when the runner touches one.
  constructor(scene, level, skip, onCollect) {
    this.scene = scene;
    this.onCollect = onCollect;
    this.makeTexture();
    this.spawner = new Spawner(
      level.chips.filter((c) => !skip.includes(c.id)),
      (chip) => this.make(chip),
      (made) => made.destroy()
    );
  }

  // A little computer chip, glowing cyan and pink.
  makeTexture() {
    if (this.scene.textures.exists('chip')) return;
    const g = this.scene.make.graphics({ add: false });
    const s = 36;
    g.fillStyle(0xff4fd8, 0.25).fillCircle(s / 2, s / 2, 17); // glow
    g.fillStyle(0x4ff3ff, 1);
    for (let i = 0; i < 3; i++) {
      // the chip's little metal legs
      g.fillRect(9 + i * 7, 4, 3, 6).fillRect(9 + i * 7, 26, 3, 6).fillRect(4, 9 + i * 7, 6, 3).fillRect(26, 9 + i * 7, 6, 3);
    }
    g.fillStyle(0x1a0d33, 1).fillRoundedRect(9, 9, 18, 18, 3);
    g.lineStyle(2, 0x4ff3ff, 1).strokeRoundedRect(9, 9, 18, 18, 3);
    g.fillStyle(0xff4fd8, 1).fillRect(14, 14, 8, 8);
    g.generateTexture('chip', s, s);
    g.destroy();
  }

  make(chip) {
    const picture = this.scene.add.image(chip.x, chip.y, 'chip').setDepth(DEPTH.props + 1);
    // Bob gently and twinkle, so they catch the eye.
    this.scene.tweens.add({ targets: picture, y: chip.y - 5, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: picture, scale: 1.12, duration: 400, yoyo: true, repeat: -1 });
    picture.chip = chip;
    return picture;
  }

  // Check for chips touching the runner's body.
  update(cameraLeft, body) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 200);
    const r = CHIP_RADIUS;
    for (const entry of this.spawner.live) {
      const c = entry.item;
      if (entry.collected) continue;
      if (body.right > c.x - r && body.left < c.x + r && body.bottom > c.y - r && body.top < c.y + r) {
        entry.collected = true;
        this.sparkle(entry.made);
        this.onCollect(c);
      }
    }
  }

  // The chip zooms up and fades, with a burst of sparks.
  sparkle(picture) {
    const scene = this.scene;
    scene.tweens.killTweensOf(picture);
    scene.tweens.add({ targets: picture, y: picture.y - 40, scale: 1.6, alpha: 0, duration: 350, onComplete: () => picture.setVisible(false) });
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const spark = scene.add.circle(picture.x, picture.y, 3, i % 2 ? 0x4ff3ff : 0xff4fd8).setDepth(DEPTH.effects);
      scene.tweens.add({
        targets: spark,
        x: picture.x + Math.cos(angle) * 40,
        y: picture.y + Math.sin(angle) * 40,
        alpha: 0,
        duration: 400,
        onComplete: () => spark.destroy(),
      });
    }
  }
}
