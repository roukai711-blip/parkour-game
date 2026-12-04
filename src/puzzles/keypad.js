// Neon Rooftops: the keypad puzzle.
// The door code is the answer to a sum, for example "Door code = 6 × 7". Type it on the
// keypad and press OK. (A little maths practice in every one.)
//
// You can't get stuck: a wrong code just buzzes and clears. After 2 wrong tries a hint
// appears, and after 3 the code is shown.
//
// Tap the keys, or type on a keyboard: number keys, Backspace, and Enter for OK.

// Make a sum whose answer is the code (between 10 and 199, so 2 or 3 digits). Adding and
// taking away only use numbers with at most 2 digits.
// random: a function giving numbers from 0 to 1 (so the tests can check lots of them).
function makeKeypadCode(random = Math.random) {
  const between = (a, b) => a + Math.floor(random() * (b - a + 1));
  const kind = Math.floor(random() * 3);
  if (kind === 0) {
    const a = between(3, 12);
    const b = between(4, 12);
    return { sum: `${a} × ${b}`, code: a * b, hint: `${a} lots of ${b}` };
  }
  if (kind === 1) {
    const a = between(15, 89);
    const b = between(11, 99 - Math.min(a, 88) + 10);
    return { sum: `${a} + ${b}`, code: a + b, hint: `${a} + ${Math.floor(b / 10) * 10} + ${b % 10}` };
  }
  const a = between(40, 99); // (adding and taking away: never more than 2 digits)
  const b = between(11, a - 10);
  return { sum: `${a} − ${b}`, code: a - b, hint: `${a} − ${Math.floor(b / 10) * 10} − ${b % 10}` };
}

class KeypadPuzzle {
  constructor(scene, area, onSolved) {
    this.scene = scene;
    this.onSolved = onSolved;
    const made = makeKeypadCode();
    this.sum = made.sum;
    this.answer = String(made.code);
    this.hintWords = made.hint;
    this.typed = '';
    this.tries = 0;
    this.solved = false;

    const font = (size, color, bold = true) => ({ fontFamily: 'Arial, sans-serif', fontSize: size + 'px', fontStyle: bold ? 'bold' : 'normal', color, align: 'center' });
    this.font = font;

    // Left: the clue and the screen showing what you've typed.
    const left = area.x + area.width * 0.27;
    scene.add.text(left, area.y + 20, 'Door code =', font(24, '#c8d8e0', false)).setOrigin(0.5);
    scene.add.text(left, area.y + 68, this.sum, font(46, COLORS.neonYellow)).setOrigin(0.5).setShadow(0, 0, COLORS.neonYellow, 8, true, true);
    this.screen = scene.add.graphics();
    this.screenText = scene.add.text(left, area.y + 160, '', font(48, '#4fff8a')).setOrigin(0.5);
    this.screenBox = { x: left - 110, y: area.y + 125, w: 220, h: 70 };
    this.drawScreen(0x4fff8a);
    this.message = scene.add.text(left, area.y + 240, '', font(20, '#c8d8e0', false)).setOrigin(0.5).setWordWrapWidth(260);

    // Right: the keypad. 1 2 3 / 4 5 6 / 7 8 9 / ⌫ 0 OK
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
    const kw = 74;
    const kh = 60;
    const gap = 10;
    const kx = area.x + area.width * 0.72 - (3 * kw + 2 * gap) / 2;
    const ky = area.y + 10;
    this.keys = keys.map((label, i) => {
      const x = kx + (i % 3) * (kw + gap) + kw / 2;
      const y = ky + Math.floor(i / 3) * (kh + gap) + kh / 2;
      const color = label === 'OK' ? 0x1f8a4c : label === '⌫' ? 0x6b2a4a : 0x261447;
      const box = scene.add.graphics();
      const text = scene.add.text(x, y, label, font(label === 'OK' ? 26 : 30, COLORS.white)).setOrigin(0.5);
      const key = { label, x, y, w: kw, h: kh, box, text, color };
      this.drawKey(key, false);
      scene.add
        .zone(x, y, kw + gap, kh + gap)
        .setInteractive({ useHandCursor: true })
        .on('pointerdown', () => this.press(label));
      return key;
    });
  }

  drawScreen(color) {
    const { x, y, w, h } = this.screenBox;
    this.screen.clear();
    this.screen.fillStyle(0x07130c, 1).fillRoundedRect(x, y, w, h, 10);
    this.screen.lineStyle(3, color, 1).strokeRoundedRect(x, y, w, h, 10);
  }

  drawKey(key, lit) {
    const { box, x, y, w, h } = key;
    box.clear();
    box.fillStyle(lit ? 0x4ff3ff : key.color, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
    box.lineStyle(2, 0x4ff3ff, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  }

  // Keyboard: number keys, Backspace, Enter.
  key(name) {
    if (/^[0-9]$/.test(name)) this.press(name);
    else if (name === 'Backspace') this.press('⌫');
    else if (name === 'Enter' || name === ' ') this.press('OK');
  }

  press(label) {
    if (this.solved || this.busy) return;
    const key = this.keys.find((k) => k.label === label);
    if (key) {
      this.drawKey(key, true);
      this.scene.time.delayedCall(100, () => this.drawKey(key, false));
    }
    if (label === '⌫') {
      this.typed = this.typed.slice(0, -1);
      playSound(this.scene, 'tick', 0.5);
    } else if (label === 'OK') {
      this.check();
      return;
    } else if (this.typed.length < 3) {
      this.typed += label;
      playSound(this.scene, 'beep', 0.5);
    }
    this.screenText.setText(this.typed);
  }

  // Type a whole code (used by the tests).
  typeCode(code) {
    for (const digit of String(code)) this.press(digit);
    this.press('OK');
  }

  check() {
    if (!this.typed) return;
    if (this.typed === this.answer) {
      this.solved = true;
      this.drawScreen(0x4fff8a);
      this.message.setText(`${this.sum} = ${this.answer}. Correct!`).setColor('#4fff8a');
      playSound(this.scene, 'match', 0.7);
      this.onSolved();
      return;
    }
    // Wrong: buzz, flash red, clear, and help a little more each time.
    this.tries++;
    playSound(this.scene, 'buzz', 0.6);
    this.drawScreen(0xff3b5c);
    this.screenText.setColor('#ff3b5c');
    this.busy = true;
    this.scene.tweens.add({ targets: this.screenText, x: this.screenText.x + 8, duration: 50, yoyo: true, repeat: 3 });
    this.scene.time.delayedCall(500, () => {
      this.busy = false;
      this.typed = '';
      this.screenText.setText('').setColor('#4fff8a');
      this.drawScreen(0x4fff8a);
    });
    if (this.tries >= 3) this.message.setText(`The code is ${this.answer}. Type it in!`).setColor(COLORS.neonYellow);
    else if (this.tries === 2) this.message.setText(`Hint: ${this.sum} is the same as ${this.hintWords}`).setColor('#c8d8e0');
    else this.message.setText('Not that one. Try again!').setColor('#c8d8e0');
  }
}

// For the automatic checks (run with node).
if (typeof module !== 'undefined') module.exports = { makeKeypadCode };
