// Neon Rooftops: the drone swarm that chases you (levels 2 to 5).
//
// The swarm is a number of pixels behind you (`distance`). Mistakes let it catch up:
//   - a hit that costs a heart:  it gets `hit` pixels closer
//   - going down (a fall, or out of hearts): `down` pixels closer
// It never drops back on its own, not even at checkpoints (or when you go back to one).
// The only way to send it back to the start is the "Distract swarm" reward at a checkpoint.
// If it gets to `catchAt` or closer, it's caught you: game over.
//
// For example: running out of hearts (3 hits and going down: 3 × 90 + 120 = 390) leaves it
// just behind you (60 of 450 pixels), and one more mistake after that catches you, unless
// you distract it. Falls count more than hits.

const SWARM = {
  start: 450, // how far behind you it starts (and the furthest it drops back)
  hit: 90, // a hit that costs a heart brings it this much closer
  down: 120, // going down brings it this much closer
  catchAt: 30, // this close and it's caught you
  closeAt: 260, // this close (or closer), "Distract swarm" is always one of the checkpoint rewards
  visibleFrom: 300, // closer than this, you can see it at the left of the screen
  drones: 9, // how many little drones in the swarm
};

class Swarm {
  // distance: how far behind it is (kept when you go back to a checkpoint).
  constructor(scene, distance = SWARM.start) {
    this.scene = scene;
    this.distance = distance;

    // The warning: a red glow on the left of the screen, stronger as the swarm gets closer.
    // (A left-to-right fade, drawn once on a little canvas.)
    if (!scene.textures.exists('swarm-glow')) {
      const canvas = scene.textures.createCanvas('swarm-glow', 180, GAME_HEIGHT);
      const ctx = canvas.getContext();
      const fade = ctx.createLinearGradient(0, 0, 180, 0);
      fade.addColorStop(0, 'rgba(255, 59, 92, 0.6)');
      fade.addColorStop(1, 'rgba(255, 59, 92, 0)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, 180, GAME_HEIGHT);
      canvas.refresh();
    }
    this.glow = scene.add.image(0, 0, 'swarm-glow').setOrigin(0, 0).setScrollFactor(0).setDepth(DEPTH.hud - 2).setAlpha(0);

    // The swarm: little drones with red eyes, buzzing around a point behind you.
    this.drones = [];
    for (let i = 0; i < SWARM.drones; i++) {
      const drone = scene.add.sprite(0, 0, 'drone', 0).setScale(0.55).setTint(0xff9aa8).setScrollFactor(0).setDepth(DEPTH.enemies);
      const eye = scene.add.circle(0, 0, 2.5, 0xff3b5c).setScrollFactor(0).setDepth(DEPTH.enemies);
      this.drones.push({ drone, eye, phase: Math.random() * Math.PI * 2, dx: (Math.random() - 0.5) * 90, dy: (Math.random() - 0.5) * 110 });
    }
    this.lastBuzz = 0;
  }

  get caught() {
    return this.distance <= SWARM.catchAt;
  }

  // A mistake: it catches up. Returns true if that caught you.
  gain(pixels) {
    this.distance -= pixels;
    playSound(this.scene, 'drone', 0.6);
    return this.caught;
  }

  // The "Distract swarm" reward: back to where it started.
  distract() {
    this.distance = SWARM.start;
  }

  // Has it caught up at all? (Only then is "Distract swarm" any use.)
  get gained() {
    return this.distance < SWARM.start;
  }

  // Every frame. runnerScreenY: where the runner is on the screen (the swarm flies at about that height).
  update(dt, time, runnerScreenY) {
    // The red glow: nothing when far away, strongest when it's about to catch you.
    const near = Phaser.Math.Clamp((SWARM.start - this.distance) / (SWARM.start - SWARM.catchAt), 0, 1);
    this.glow.setAlpha(near * (0.75 + 0.25 * Math.sin(time / 120)));

    // The drones: their middle is `distance` pixels behind the runner, on the screen.
    const cx = TUNING.playerScreenX - this.distance;
    const visible = this.distance < SWARM.visibleFrom;
    this.drones.forEach((d) => {
      const x = cx + d.dx + Math.sin(time / 170 + d.phase) * 10;
      const y = runnerScreenY - 30 + d.dy + Math.cos(time / 130 + d.phase) * 8;
      d.drone.setPosition(x, y).setVisible(visible).setFrame(Math.floor(time / 90 + d.phase) % 4);
      d.eye.setPosition(x + 6, y - 2).setVisible(visible);
    });
    // A quiet buzz now and then while it's close.
    if (visible && time - this.lastBuzz > 1500) {
      this.lastBuzz = time;
      playSound(this.scene, 'drone', 0.25 + 0.4 * near);
    }
  }
}
