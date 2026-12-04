// Neon Rooftops: big cinematic leaps.
// At the most dramatic gaps (see placeLeaps in levelgen.js) the take-off edge is marked with
// glowing yellow chevrons ›››. Jump from them and the leap plays in slow motion: black cinema
// bars slide in, the runner does a front flip, and "BIG LEAP!" flashes up in the bottom bar. On landing,
// everything snaps back to normal speed.
//
// It's the same jump as always (same gap, same moment to jump), so it's just as fair: it
// only changes how it looks and feels.

const LEAP = {
  slow: 0.35, // the game runs at 35% speed during the leap
  bars: 56, // how tall the cinema bars are
  longest: 4, // seconds (real ones): never stay in slow motion longer than this
};

class Leaps {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.list = level.leaps || [];
    this.active = null;
    this.speed = 1;
    this.jumps = 0;

    this.list.forEach((leap) => this.drawChevrons(leap));

    // The cinema bars (hidden until a leap).
    this.top = scene.add.rectangle(0, 0, GAME_WIDTH, LEAP.bars, 0x000000).setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.hud - 1);
    this.bottom = scene.add.rectangle(0, GAME_HEIGHT, GAME_WIDTH, LEAP.bars, 0x000000).setOrigin(0, 1).setScrollFactor(0).setDepth(DEPTH.hud - 1);
    this.top.setScale(1, 0);
    this.bottom.setScale(1, 0);
  }

  // The chevrons on a big leap's take-off edge (painted on the roof, from the start of the
  // "when to jump" moment to the edge).
  drawChevrons(leap) {
    const scene = this.scene;
    const from = this.level.buildings[leap.building - 1];
    const edge = from.x + from.width;
    const g = scene.add.graphics().setDepth(DEPTH.props);
    for (let x = Math.max(from.x, leap.start - 20); x < edge - 14; x += 26) {
      g.fillStyle(COLORS.roofEdge, 0.9).fillTriangle(x, from.top - 2, x + 12, from.top - 9, x, from.top - 16);
      g.fillStyle(COLORS.roofEdge, 0.35).fillTriangle(x - 4, from.top, x + 14, from.top - 9, x - 4, from.top - 18);
    }
    scene.tweens.add({ targets: g, alpha: 0.45, duration: 380, yoyo: true, repeat: -1 });
  }

  // Every frame. Returns how fast the game should run (1 = normal).
  update(runner, realDt, running) {
    if (this.active) {
      this.active.time += realDt;
      const landed = runner.isOnGround() && this.active.time > 0.15;
      if (landed || !running || this.active.time > LEAP.longest) this.finish(runner, landed);
    } else if (running && runner.jumpCount > this.jumps) {
      // Just jumped: from the chevrons of a big leap?
      const leap = this.list.find((l) => !l.done && runner.front >= l.start - 6 && runner.front <= l.end + 6);
      if (leap) this.begin(leap, runner);
    }
    this.jumps = runner.jumpCount;
    if (!this.active && this.speed < 1) this.speed = Math.min(1, this.speed + realDt * 4);
    return this.speed;
  }

  begin(leap, runner) {
    const scene = this.scene;
    leap.done = true;
    this.active = { leap, time: 0 };
    this.speed = LEAP.slow;
    playSound(scene, 'kick', 0.8);
    scene.tweens.add({ targets: [this.top, this.bottom], scaleY: 1, duration: 250, ease: 'Quad.easeOut' });
    // A front flip (turning around the runner's middle), over about how long the leap takes.
    runner.spinning = true;
    runner.picture.setOrigin(0.5, 0.5);
    this.flip = scene.tweens.add({ targets: runner.picture, angle: 360, duration: 1700, ease: 'Sine.easeInOut' });
    const words = scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - LEAP.bars / 2, 'BIG LEAP!', uiFont(40, COLORS.neonYellow)) // in the bottom bar, like a film caption
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.overlay)
      .setShadow(0, 0, COLORS.neonYellow, 14, true, true)
      .setScale(0.5);
    scene.tweens.add({ targets: words, scale: 1, duration: 300, ease: 'Back.easeOut' });
    scene.tweens.add({ targets: words, alpha: 0, delay: 1100, duration: 400, onComplete: () => words.destroy() });
  }

  finish(runner, landed) {
    const scene = this.scene;
    this.active = null;
    if (this.flip) this.flip.stop();
    runner.spinning = false;
    runner.picture.setAngle(0).setOrigin(0.5, 1);
    scene.tweens.add({ targets: [this.top, this.bottom], scaleY: 0, duration: 300, ease: 'Quad.easeIn' });
    if (landed) {
      playSound(scene, 'land', 1);
      runner.puffOfDust(10);
      scene.cameras.main.shake(120, 0.004);
    }
  }
}
