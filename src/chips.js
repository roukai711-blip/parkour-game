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

  // A little computer chip, glowing cyan and pink (and a gold one, for Endless).
  makeTexture() {
    makeChipTexture(this.scene, 'chip', 0x4ff3ff, 0xff4fd8);
    makeChipTexture(this.scene, 'chip-gold', 0xffd34f, 0xfff2a8);
  }


  make(chip) {
    const picture = this.scene.add.image(chip.x, chip.y, chip.gold ? 'chip-gold' : 'chip').setDepth(DEPTH.props + 1);
    // Bob gently and twinkle, so they catch the eye.
    this.scene.tweens.add({ targets: picture, y: chip.y - 5, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.scene.tweens.add({ targets: picture, scale: 1.12, duration: 400, yoyo: true, repeat: -1 });
    picture.chip = chip;
    return picture;
  }

  // Check for chips touching the runner's body.
  // magnetReach: with the magnet reward, chips this close fly to the runner (0 = no magnet).
  // dt: seconds since the last frame.
  update(cameraLeft, body, magnetReach = 0, dt = 0) {
    this.spawner.update(cameraLeft - 200, cameraLeft + GAME_WIDTH + 200);
    const r = CHIP_RADIUS;
    const cx = body.center.x;
    const cy = body.center.y;
    for (const entry of this.spawner.live) {
      const c = entry.item;
      if (entry.collected) continue;
      const picture = entry.made;
      if (magnetReach && Phaser.Math.Distance.Between(picture.x, picture.y, cx, cy) < magnetReach) {
        // Pulled in: stop bobbing, and fly towards the runner.
        if (!entry.pulled) {
          entry.pulled = true;
          this.scene.tweens.killTweensOf(picture);
        }
        const step = Math.min(1, dt * 9);
        picture.x += (cx - picture.x) * step;
        picture.y += (cy - picture.y) * step;
      }
      // Where the chip is now (it may have been pulled by the magnet).
      const x = entry.pulled ? picture.x : c.x;
      const y = entry.pulled ? picture.y : c.y;
      if (body.right > x - r && body.left < x + r && body.bottom > y - r && body.top < y + r) {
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

// Draw a chip picture: `edge` for the legs and outline, `middle` for the glow and the centre.
function makeChipTexture(scene, key, edge, middle) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ add: false });
  const s = 36;
  g.fillStyle(middle, 0.25).fillCircle(s / 2, s / 2, 17); // glow
  g.fillStyle(edge, 1);
  for (let i = 0; i < 3; i++) {
    // the chip's little metal legs
    g.fillRect(9 + i * 7, 4, 3, 6).fillRect(9 + i * 7, 26, 3, 6).fillRect(4, 9 + i * 7, 6, 3).fillRect(26, 9 + i * 7, 6, 3);
  }
  g.fillStyle(0x1a0d33, 1).fillRoundedRect(9, 9, 18, 18, 3);
  g.lineStyle(2, edge, 1).strokeRoundedRect(9, 9, 18, 18, 3);
  g.fillStyle(middle, 1).fillRect(14, 14, 8, 8);
  g.generateTexture(key, s, s);
  g.destroy();
}
