// Neon Rooftops: controls.
// Turns key presses and finger swipes into simple game "actions" like "jump" and "slide".
// The rest of the game never needs to know whether you used a keyboard or a finger.

const SWIPE = {
  // How far (in game pixels) a finger must move before it counts as a swipe.
  minDistance: 22,
  // A very quick flick can be shorter, if the finger lifts fast.
  flickDistance: 10,
  flickTime: 250, // milliseconds
  // How "upward" a swipe must be. 0.5 means it can lean quite far sideways
  // (about 60 degrees from straight up) and still count. Kids' swipes are rarely straight.
  steepness: 0.5,
};

class Controls {
  // scene: the game screen these controls belong to.
  // actions: an object of functions to call, e.g. { jump: () => ..., slide: () => ... }
  constructor(scene, actions) {
    this.scene = scene;
    this.actions = actions;
    this.setUpKeyboard();
    this.setUpSwipes();
  }

  setUpKeyboard() {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return; // some phones have no keyboard at all

    const keys = {
      jump: ['SPACE', 'UP', 'W'],
      slide: ['DOWN', 'S'],
    };
    Object.entries(keys).forEach(([action, names]) => {
      names.forEach((name) => {
        keyboard.on('keydown-' + name, (event) => {
          if (event.repeat) return; // holding a key down shouldn't repeat the move
          this.fire(action);
        });
      });
    });

    // Stop these keys from scrolling the web page.
    keyboard.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
  }

  // A swipe is: finger goes down, moves far enough up or down.
  // We react as soon as the finger has moved far enough (not when it lifts),
  // so the move happens right away. A mouse drag counts as a swipe too.
  setUpSwipes() {
    const input = this.scene.input;
    this.swipe = null;

    input.on('pointerdown', (pointer, under) => {
      // A touch that starts on an on-screen button (pause, sound, jump, slide) isn't a swipe.
      if (under.some((thing) => thing.isHudButton)) {
        this.swipe = null;
        return;
      }
      this.swipe = { x: pointer.x, y: pointer.y, time: pointer.downTime, lastAction: null };
    });

    input.on('pointermove', (pointer) => {
      if (!this.swipe || !pointer.isDown) return;
      this.checkSwipe(pointer, SWIPE.minDistance);
    });

    input.on('pointerup', (pointer) => {
      // A very fast flick may lift off before we saw it move far:
      // accept a shorter movement if it all happened quickly.
      if (this.swipe && pointer.upTime - this.swipe.time < SWIPE.flickTime) {
        this.checkSwipe(pointer, SWIPE.flickDistance);
      }
      this.swipe = null;
    });
  }

  checkSwipe(pointer, minDistance) {
    const dx = pointer.x - this.swipe.x;
    const dy = pointer.y - this.swipe.y;
    if (Math.hypot(dx, dy) < minDistance) return;
    if (Math.abs(dy) < Math.abs(dx) * SWIPE.steepness) return; // too sideways

    const action = dy < 0 ? 'jump' : 'slide';
    // Keep sliding the same finger in the same direction? That's still one swipe.
    // But changing direction (up, then down) without lifting counts as a new swipe.
    if (action === this.swipe.lastAction) return;

    this.fire(action);
    this.swipe.x = pointer.x;
    this.swipe.y = pointer.y;
    this.swipe.time = pointer.time || this.swipe.time;
    this.swipe.lastAction = action;
  }

  fire(actionName) {
    const action = this.actions[actionName];
    if (action) action();
  }
}
