// Neon Rooftops: controls.
// Turns key presses and finger swipes into simple game "actions" like "jump".
// The rest of the game never needs to know whether you used a keyboard or a finger.

// How far (in game pixels) a finger must move before it counts as a swipe.
const SWIPE_MIN_DISTANCE = 24;

class Controls {
  // scene: the game screen these controls belong to.
  // actions: an object of functions to call, e.g. { jump: () => ... }
  constructor(scene, actions) {
    this.scene = scene;
    this.actions = actions;
    this.setUpKeyboard();
    this.setUpSwipes();
  }

  setUpKeyboard() {
    const keyboard = this.scene.input.keyboard;
    if (!keyboard) return; // some phones have no keyboard at all

    // Each key name below triggers "jump" when pressed.
    ['SPACE', 'UP', 'W'].forEach((name) => {
      keyboard.on('keydown-' + name, (event) => {
        if (event.repeat) return; // holding a key down shouldn't jump again and again
        this.fire('jump');
      });
    });

    // Stop these keys from scrolling the web page.
    keyboard.addCapture(['SPACE', 'UP', 'DOWN', 'LEFT', 'RIGHT']);
  }

  // A swipe is: finger goes down, moves far enough in one direction.
  // We react as soon as the finger has moved far enough (not when it lifts),
  // so the jump happens right away. A mouse drag counts as a swipe too.
  setUpSwipes() {
    const input = this.scene.input;
    this.swipeStart = null;

    input.on('pointerdown', (pointer) => {
      this.swipeStart = { x: pointer.x, y: pointer.y };
    });

    input.on('pointermove', (pointer) => {
      if (!this.swipeStart || !pointer.isDown) return;
      this.checkSwipe(pointer);
    });

    input.on('pointerup', () => {
      this.swipeStart = null;
    });
  }

  checkSwipe(pointer) {
    const dx = pointer.x - this.swipeStart.x;
    const dy = pointer.y - this.swipeStart.y;
    const distance = Math.hypot(dx, dy);
    if (distance < SWIPE_MIN_DISTANCE) return;

    // Mostly upward? (A bit sideways is fine; kids' swipes are rarely straight.)
    if (dy < 0 && Math.abs(dy) >= Math.abs(dx) * 0.5) {
      this.fire('jump');
      this.swipeStart = null; // one action per swipe
    }
  }

  fire(actionName) {
    const action = this.actions[actionName];
    if (action) action();
  }
}
