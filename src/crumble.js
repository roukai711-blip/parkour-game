// Neon Rooftops: crumbling roofs (levels 2 and 3).
//
//   Cracked landings ('landing'): cracks at the start of a roof, just past a gap. A moment
//     after you land on them they break, so land and jump again straight away (or jump late
//     and sail past them).
//   Crumbling edges ('edge'): cracks at the end of a roof, before a gap. They shake as you
//     get close, then fall away, so the gap is wider: jump a little earlier.
//   Crumbling behind you: as you leap off some roofs, the edge breaks off behind you.
//     It can't catch you (you never slow down); it's just for drama.
//
// Each cracked stretch is its own solid piece of roof (the rest of the building is solid
// as usual, see city.js). When it breaks, it stops being solid and a dark hole appears.
// Falling through is like falling into a gap: you're down.

const HOLE_COLOR = 0x0b0618;

class Crumble {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.rules = level.rules;
    this.solids = scene.physics.add.staticGroup();
    this.broken = []; // the cracks that have broken this run (for the "you fell" tip and reviving)
    this.behindDone = new Set();
    this.tipped = {};
    this.spawner = new Spawner(
      level.cracks,
      (crack) => this.make(crack),
      (made) => made.parts.forEach((part) => part.destroy())
    );
  }

  make(crack) {
    const scene = this.scene;
    const { x, width: w, top } = crack;
    // The cracks: dark zigzags across the roof edge and down the wall a little,
    // with the glowing roof edge broken into pieces.
    const g = scene.add.graphics().setDepth(DEPTH.buildings + 1);
    g.fillStyle(0x7a6a2a, 1).fillRect(x, top, w, 3); // a duller, broken roof edge
    g.lineStyle(2, HOLE_COLOR, 1);
    for (let cx = x + 10; cx < x + w - 6; cx += 26) {
      g.beginPath().moveTo(cx, top);
      let px = cx;
      let py = top;
      for (let s = 0; s < 4; s++) {
        px += ((cx * 7 + s * 13) % 11) - 5;
        py += 6 + ((cx + s) % 5);
        g.lineTo(px, py);
      }
      g.strokePath();
    }
    // A pulsing orange warning glow along the cracked edge, so it stands out.
    const warn = scene.add.rectangle(x, top - 3, w, 6, 0xff8a3d, 0.9).setOrigin(0, 0).setDepth(DEPTH.buildings + 1);
    scene.tweens.add({ targets: warn, alpha: 0.25, duration: 350, yoyo: true, repeat: -1 });
    const solid = scene.add.rectangle(x, top, w, GAME_HEIGHT - top + 60).setOrigin(0, 0);
    this.solids.add(solid);
    return { parts: [g, warn, solid], g, warn, solid, broken: false, touchedAt: null, shaking: null };
  }

  // Every frame. runner: the Runner. time: the clock, in ms.
  update(cameraLeft, runner, time) {
    this.spawner.update(cameraLeft - 300, cameraLeft + GAME_WIDTH + 300);
    const speed = this.scene.speed || this.rules.runSpeed; // (Endless gets faster as you go)
    const body = runner.body;
    for (const { item: c, made: m } of this.spawner.live) {
      if (m.broken) continue;
      if (c.kind === 'landing') {
        const onIt = runner.isOnGround() && body.right > c.x && body.left < c.x + c.width && Math.abs(body.bottom - c.top) < 4;
        if (onIt && m.touchedAt === null) {
          m.touchedAt = time;
          this.shake(m);
          runner.puffOfDust(4);
          playSound(this.scene, 'land', 0.9);
        }
        if (m.touchedAt !== null && time - m.touchedAt >= this.rules.crackBreakTime * 1000) this.collapse(c, m);
        else if (m.touchedAt === null && c.x - runner.front < 450 && c.x > runner.front) this.firstTip(c, 'Cracked roof! Land, then jump again quickly!');
      } else {
        const distance = c.x - runner.front;
        if (distance < this.rules.edgeShake * speed && !m.shaking) {
          this.shake(m);
          this.firstTip(c, 'The roof edge is crumbling! Jump early!');
        }
        if (distance < this.rules.edgeCollapse * speed) this.collapse(c, m);
      }
    }
    if (this.rules.crumbleBehind) this.crumbleBehind(cameraLeft, runner);
  }

  // The first of each kind in level 2 gets a tip.
  firstTip(crack, words) {
    if (this.scene.levelIndex !== 1 || this.tipped[crack.kind]) return;
    this.tipped[crack.kind] = true;
    this.scene.floatingTip(words, COLORS.neonYellow);
  }

  shake(m) {
    m.shaking = this.scene.tweens.add({ targets: [m.g, m.warn], x: '+=2', duration: 50, yoyo: true, repeat: -1 });
  }

  // It breaks: no longer solid, a dark hole, and chunks tumbling down.
  collapse(c, m) {
    m.broken = true;
    this.broken.push(c);
    if (m.shaking) m.shaking.stop();
    m.solid.body.enable = false;
    m.g.setVisible(false);
    m.warn.setVisible(false);
    const scene = this.scene;
    const hole = scene.add.rectangle(c.x, c.top - 4, c.width, GAME_HEIGHT - c.top + 70, HOLE_COLOR).setOrigin(0, 0).setDepth(DEPTH.buildings + 1);
    m.parts.push(hole);
    // (The lava level: the hole fills with lava, level with the gap's lava next to it.)
    const stretch = scene.lava ? lavaAt(scene.lavaStretches || [], c.x + c.width / 2) : null;
    if (stretch) {
      const pool = makeLavaPool(scene, c.x, c.x + c.width, stretch.top, DEPTH.buildings + 1);
      m.parts.push(...pool.parts);
      scene.lavaSurfaces.push(pool.surface);
    }
    this.debris(c.x, c.width, c.top);
    playSound(scene, 'hit', 0.35);
    if (c.kind === 'landing') scene.cameras.main.shake(120, 0.004);
  }

  // A few chunks of roof that tumble down and fade.
  debris(x, w, top) {
    const scene = this.scene;
    for (let k = 0; k < 7; k++) {
      const size = Phaser.Math.Between(6, 14);
      const chunk = scene.add
        .rectangle(x + Math.random() * w, top + Math.random() * 10, size, size * 0.7, k % 3 === 0 ? COLORS.roofEdge : COLORS.roofDetail)
        .setDepth(DEPTH.effects);
      scene.tweens.add({
        targets: chunk,
        y: chunk.y + Phaser.Math.Between(120, 220),
        x: chunk.x + Phaser.Math.Between(-20, 20),
        angle: Phaser.Math.Between(-200, 200),
        alpha: 0,
        duration: Phaser.Math.Between(500, 800),
        ease: 'Quad.easeIn',
        onComplete: () => chunk.destroy(),
      });
    }
  }

  // Just for show: as you leap off some roofs (about one in three), its edge breaks off behind you.
  crumbleBehind(cameraLeft, runner) {
    const buildings = this.level.buildings;
    for (let i = 1; i < buildings.length - 1; i++) {
      const b = buildings[i];
      const edge = b.x + b.width;
      if (edge < cameraLeft) continue;
      if (b.x > runner.x) break;
      if (i % 3 !== 2 || b.stop || b.tall || b.shape || this.behindDone.has(i)) continue;
      if (this.level.cracks.some((c) => c.building === i)) continue;
      if (runner.body.left > edge + 20) {
        this.behindDone.add(i);
        const notch = this.scene.add.rectangle(edge - 34, b.top - 4, 36, 46, HOLE_COLOR).setOrigin(0, 0).setDepth(DEPTH.buildings + 1);
        this.scene.time.delayedCall(4000, () => notch.destroy());
        this.debris(edge - 34, 34, b.top);
      }
    }
  }

  // The crack that broke under (or just in front of) x, if any.
  brokenAt(x) {
    return this.broken.find((c) => x > c.x - 40 && x < c.x + c.width + 40) || null;
  }
}
