// Neon Rooftops: the tutorial's slow-motion lessons (level 1 only).
//
// The first gap, pipe, low wall, robot and drone in the tutorial each get a lesson:
//   1. just before it, the game slows right down and a prompt says what to do
//      ("Swipe up to jump!", or "Tap ▲ to jump!" with the on-screen buttons)
//   2. do the move, and the game speeds back up
//   3. wait, and the game stops at the last safe moment, until you do it
// So you can't fail the first one of each. If you already know the move and do it
// before the prompt, the lesson quietly skips itself.
//
// Where each lesson starts and stops, measured from the front of the runner:
//   gap:   from the start of the "when to jump" window, stopping 60% of the way through it
//   pipe / drone (slide), wall / robot (jump): from `start` pixels before it, stopping `stop` before it

const LESSON_SLOW = 0.12; // the game runs at 12% speed during a lesson
const LESSON_STOPPED = 0.004; // ...and almost stops at the last safe moment

const LESSON_WORDS = {
  gap: { title: 'Jump the gap!', move: 'jump' },
  pipe: { title: 'Slide under the pipe!', move: 'slide' },
  lowWall: { title: 'Jump near the wall to vault over it!', move: 'jump' },
  robot: { title: 'Jump over the robot!', move: 'jump' },
  drone: { title: 'Slide under the drone!', move: 'slide' },
};
const LESSON_REACH = {
  pipe: { start: 150, stop: 30 },
  lowWall: { start: 150, stop: 40 },
  robot: { start: 160, stop: 50 },
  drone: { start: 130, stop: 30 },
};

class Lessons {
  constructor(scene, level) {
    this.scene = scene;
    this.speed = 1; // how fast the game runs right now (1 = normal)
    this.active = null;
    this.list = [];
    if (!level.rules.thingOrder) return; // only the tutorial has lessons

    // The first gap that needs a jump.
    const gap = level.buildings.find((b) => b.jump && b.jump.needsJump);
    if (gap) this.list.push({ kind: 'gap', start: gap.jump.start, stop: gap.jump.start + 0.6 * (gap.jump.end - gap.jump.start) });
    // The first of each kind of obstacle the tutorial introduces.
    level.rules.thingOrder.forEach((type) => {
      const thing = level.things.find((t) => t.type === type);
      if (thing) this.list.push({ kind: type, thing });
    });
  }

  // Where the lesson starts and stops (front of the runner). Robots and drones move,
  // so for those it's measured from where they are right now.
  startStop(lesson) {
    if (lesson.kind === 'gap') return lesson;
    const reach = LESSON_REACH[lesson.kind];
    const x = lesson.thing.enemy ? this.enemyX(lesson.thing) : lesson.thing.x;
    if (x === null) return null;
    return { start: x - reach.start, stop: x - reach.stop };
  }

  enemyX(thing) {
    const entry = this.scene.enemies.spawner.live.find((e) => e.item === thing);
    return entry ? entry.made.x : null;
  }

  // Drop lessons that are already behind (after going back to a checkpoint).
  skipBehind(x) {
    this.list = this.list.filter((l) => (l.kind === 'gap' ? l.stop : l.thing.x) > x + 50);
  }

  // Every frame. Returns how fast the game should run (1 = normal).
  update(runner, dtReal) {
    const next = this.list[0];
    if (!this.active && next) {
      const where = this.startStop(next);
      if (where && runner.front >= where.start) {
        this.list.shift();
        // Already done the move (or in the air)? Then you know it: no lesson.
        const busy = !runner.isOnGround() || (LESSON_WORDS[next.kind].move === 'slide' && runner.isSliding());
        if (!busy && runner.inControl) this.begin(next, runner);
      }
    }
    if (this.active) {
      const lesson = this.active;
      const done = LESSON_WORDS[lesson.kind].move === 'jump' ? runner.jumpCount > lesson.jumps : runner.slideCount > lesson.slides;
      if (done) {
        this.finish();
      } else {
        const where = this.startStop(lesson);
        this.speed = where && runner.front >= where.stop ? LESSON_STOPPED : LESSON_SLOW;
      }
    }
    if (!this.active && this.speed < 1) this.speed = Math.min(1, this.speed + dtReal * 3); // speed back up smoothly
    return this.speed;
  }

  // Show the prompt, and slow down.
  begin(lesson, runner) {
    this.active = Object.assign({ jumps: runner.jumpCount, slides: runner.slideCount }, lesson);
    this.speed = LESSON_SLOW;
    const move = LESSON_WORDS[lesson.kind].move;
    const buttons = loadSettings().controls === 'buttons';
    const how = buttons ? (move === 'jump' ? 'Tap ▲ to jump!' : 'Tap ▼ to slide!') : move === 'jump' ? 'Swipe up to jump!' : 'Swipe down to slide!';
    const keys = move === 'jump' ? 'or press Space / ↑ / W' : 'or press ↓ / S';

    const scene = this.scene;
    const glow = (text, color) => text.setOrigin(0.5).setScrollFactor(0).setDepth(DEPTH.overlay).setShadow(0, 0, color, 10, true, true);
    this.texts = [
      glow(scene.add.text(GAME_WIDTH / 2, 120, LESSON_WORDS[lesson.kind].title, uiFont(30, COLORS.neonYellow)), COLORS.neonYellow),
      glow(scene.add.text(GAME_WIDTH / 2, 170, how, uiFont(40, COLORS.white)), COLORS.neonPink),
      glow(scene.add.text(GAME_WIDTH / 2, 212, keys, uiFont(20, '#c8d8e0', false)), '#000000'),
    ];
    this.texts.forEach((t) => {
      t.setAlpha(0);
      scene.tweens.add({ targets: t, alpha: 1, duration: 150 });
    });
    // With the on-screen buttons, the right button pulses.
    if (buttons) {
      const button = move === 'jump' ? scene.jumpButton : scene.slideButton;
      this.pulse = scene.tweens.add({ targets: button.circle, scale: 1.25, duration: 300, yoyo: true, repeat: -1 });
      this.pulsing = button.circle;
    }
  }

  // Did it: "Nice!", and speed back up.
  finish() {
    this.active = null;
    const scene = this.scene;
    if (this.pulse) {
      this.pulse.stop();
      this.pulsing.setScale(1);
      this.pulse = null;
    }
    const texts = this.texts;
    texts[1].setText('Nice!').setColor('#4fff8a').setShadow(0, 0, '#4fff8a', 10, true, true);
    texts[2].setVisible(false);
    scene.tweens.add({ targets: texts, alpha: 0, delay: 500, duration: 400, onComplete: () => texts.forEach((t) => t.destroy()) });
  }
}
