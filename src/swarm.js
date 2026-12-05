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
  screenLeft: -40, // where it's drawn when it's as far back as it gets (just off the left edge)
  screenNear: 32, // where it's drawn when it catches you: this far behind the runner, on the screen
  glide: 110, // how fast (pixels per second) the swarm you see moves to where it really is
  height: 70, // how high above the rooftops it flies
  rise: 3, // how quickly it follows the rooftops up and down (bigger = quicker)
  drones: 9, // how many little drones in the swarm
};

class Swarm {
  // distance: how far behind it is (kept when you go back to a checkpoint).
  // start: how far back it starts (more with more hearts, see RunScene).
  constructor(scene, distance, start = SWARM.start) {
    this.scene = scene;
    this.start = start;
    this.distance = distance === undefined ? start : distance;
    // Where you see it: it glides towards `distance` instead of jumping there.
    this.shown = this.distance;
    this.flyY = null; // its height on the screen (follows the rooftops smoothly)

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
    this.distance = this.start;
  }

  // Has it caught up at all? (Only then is "Distract swarm" any use.)
  get gained() {
    return this.distance < this.start;
  }

  // Every frame.
  // runnerX: where the runner is in the world. cameraX: how far the camera has scrolled.
  // roofTopAt(x): the height of the rooftop at x (or null over a gap).
  update(dt, time, runnerX, cameraX, roofTopAt) {
    // Glide towards where it really is (after a mistake it closes in over a second or so).
    const step = SWARM.glide * dt;
    this.shown += Phaser.Math.Clamp(this.distance - this.shown, -step, step);

    // How close it is: 0 when as far back as it gets, 1 when it catches you.
    const near = Phaser.Math.Clamp((this.start - this.shown) / (this.start - SWARM.catchAt), 0, 1);
    // The red glow: nothing when far away, strongest when it's about to catch you.
    this.glow.setAlpha(near * (0.75 + 0.25 * Math.sin(time / 120)));

    // Where it's drawn: the runner stands near the left of the screen, so its real distance
    // behind would be off the screen until it's nearly caught you. Instead, how close it is is
    // spread across the space to the left of the runner: just off the left edge when it's as far
    // back as it gets, right behind the runner when it catches you. So after your first mistake
    // you can see it, and see it get closer with each one.
    const screenX = SWARM.screenLeft + (TUNING.playerScreenX - SWARM.screenNear - SWARM.screenLeft) * near;
    // Fly a steady height above the rooftop below it (not jumping when you jump), moving
    // up and down smoothly as the rooftops change. Over a gap, it keeps its height.
    const worldX = cameraX + screenX;
    const roof = roofTopAt(worldX);
    if (this.flyY === null) this.flyY = (roof === null ? GAME_HEIGHT - 120 : roof) - SWARM.height;
    if (roof !== null) this.flyY += (roof - SWARM.height - this.flyY) * Math.min(1, dt * SWARM.rise);

    // The drones, buzzing around that point.
    const cx = screenX;
    const visible = this.shown < this.start - 1; // (hidden until it starts to catch up)
    this.drones.forEach((d) => {
      const x = cx + d.dx + Math.sin(time / 170 + d.phase) * 10;
      const y = this.flyY + d.dy * 0.6 + Math.cos(time / 130 + d.phase) * 8;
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
