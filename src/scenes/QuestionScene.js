// Neon Rooftops: the question screen.
// Appears on top of the running screen. There's no time limit. Two kinds:
//
// At a checkpoint (mode 'checkpoint'):
//   Right answer: choose one of 3 rewards, picked from the ones that would help right now:
//   +1 Heart, Shield, Slow-mo (save it for later), Magnet (until the next checkpoint) or
//   Extra revive (until the end of the level).
//   Wrong answer: the right answer is shown; press "Next question" for one more try.
//   Wrong again: the right answer is shown, no reward, and the game carries on.
//
// When you're down (mode 'revive'): just one question.
//   Right answer: you get back up. Wrong answer: the right answer is shown,
//   and you go back to the last checkpoint.
//
// Answer by tapping/clicking a button, or with the keyboard:
// keys 1, 2, 3 (or ← → to choose and Enter / Space to press).

class QuestionScene extends Phaser.Scene {
  constructor() {
    super('QuestionScene');
  }

  // data: { mode, bank, hearts, hasShield, has: { slowmo, magnet, revive }, onDone(result) }
  // result: { correct: true/false, reward: 'heart' / 'shield' / 'slowmo' / 'magnet' / 'revive' / null,
  //           asked: how many questions were shown, right: how many were answered right }
  init(data) {
    this.mode = data.mode || 'checkpoint';
    this.bank = data.bank;
    this.hearts = data.hearts;
    this.maxHearts = data.maxHearts || TUNING.hearts;
    this.hasShield = data.hasShield;
    this.has = data.has || {}; // rewards you already have (no point offering them again)
    this.swarm = data.swarm || null; // the drone swarm, in levels that have one: { gained, close }
    this.onDone = data.onDone;
    this.title = this.mode === 'revive' ? 'Answer to get back up!' : 'Checkpoint!';
    this.attempt = 1;
    this.asked = 0; // every question shown counts (a checkpoint can show two)
    this.right = 0;
  }

  create() {
    // Darken the game behind, and catch any taps so they don't reach it.
    // When there's only one button ("Next question" or "Continue"), a tap anywhere presses it.
    this.backdrop = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.65).setOrigin(0, 0).setInteractive();
    this.backdrop.on('pointerdown', () => {
      if (this.onlyButton && this.options[0] === this.onlyButton) this.press(this.onlyButton);
    });

    // The panel.
    const panel = this.add.graphics();
    panel.fillStyle(0x1a0d33, 0.96).fillRoundedRect(90, 40, GAME_WIDTH - 180, GAME_HEIGHT - 70, 22);
    panel.lineStyle(4, 0x4ff3ff, 0.35).strokeRoundedRect(86, 36, GAME_WIDTH - 172, GAME_HEIGHT - 62, 24);
    panel.lineStyle(2, 0x4ff3ff, 1).strokeRoundedRect(90, 40, GAME_WIDTH - 180, GAME_HEIGHT - 70, 22);

    this.content = []; // everything that changes between question and reward screens
    this.options = []; // the buttons you can press right now
    this.focus = -1; // which button the keyboard has selected (-1 = none)

    this.setUpKeyboard();
    this.askQuestion();
  }

  // ---------- Screens ----------

  askQuestion() {
    this.clearContent();
    this.question = this.bank.next();
    this.asked++;

    const heading = this.attempt === 1 ? this.title : "Here's another one:";
    this.addText(GAME_WIDTH / 2, 100, heading, 30, this.attempt === 1 ? COLORS.neonYellow : COLORS.neonPink);
    // Longer questions get smaller letters, so they still fit.
    const length = this.question.text.length;
    const size = length <= 28 ? 46 : length <= 48 ? 38 : 32;
    this.addText(GAME_WIDTH / 2, 195, this.question.text, size, COLORS.white);

    const width = 210;
    const gap = 30;
    const left = GAME_WIDTH / 2 - (3 * width + 2 * gap) / 2 + width / 2;
    this.question.choices.forEach((choice, i) => {
      this.addOption(left + i * (width + gap), 320, width, 100, choice, String(i + 1), () => this.answer(i));
    });
    this.feedback = this.addText(GAME_WIDTH / 2, 396, '', 26, COLORS.white);
    this.lockBriefly();
  }

  answer(index) {
    this.locked = true;
    // The answers can't be pressed again (taps now go to the backdrop instead).
    this.options.forEach((option) => option.hit.disableInteractive());
    const right = this.question.answer;
    if (index === right) {
      this.right++;
      playSound(this, 'right', 0.7);
      this.colourOption(index, 0x1f8a4c);
      if (this.mode === 'revive') {
        this.feedback.setText("Correct! You're back up!").setColor(COLORS.neonYellow);
        this.time.delayedCall(900, () => this.finish(true, null));
      } else {
        this.feedback.setText('Correct!').setColor(COLORS.neonYellow);
        this.time.delayedCall(800, () => this.showRewards());
      }
      return;
    }

    playSound(this, 'wrong', 0.6);
    this.colourOption(index, 0x9b1d3a);
    this.shake(this.options[index].parts);
    if (this.attempt === 1 && this.mode === 'checkpoint') {
      // Show the right answer, then one more try with a different question
      // when you press "Next question".
      this.colourOption(right, 0x1f8a4c);
      this.feedback.setText(`Not quite! The answer is ${this.question.choices[right]}.`);
      this.time.delayedCall(900, () =>
        this.showOnlyButton(260, 'Next question', () => {
          this.attempt = 2;
          this.askQuestion();
        })
      );
    } else {
      // Show the right answer, so you still learn something.
      this.colourOption(right, 0x1f8a4c);
      const after = this.mode === 'revive' ? 'Back to the last checkpoint.' : 'Keep going!';
      this.feedback.setText(`The answer is ${this.question.choices[right]}. ${after}`);
      this.time.delayedCall(900, () => this.showOnlyButton(220, 'Continue', () => this.finish(false, null)));
    }
  }

  // Swap the answer buttons for one button at the bottom ("Next question" or "Continue").
  // The keyboard's choice moves to it (and it's lit up), so Enter or Space presses it.
  // (Before, the keyboard kept pointing at the answer you'd chosen with the arrow keys,
  // which no longer existed, so Enter did nothing.)
  // A tap anywhere on the screen presses it too, so it's impossible to miss on a phone.
  showOnlyButton(width, label, onPress) {
    this.options = [];
    const option = this.addOption(GAME_WIDTH / 2, 452, width + 40, 64, label, null, onPress);
    this.onlyButton = option;
    this.addText(GAME_WIDTH / 2, 498, '(or tap anywhere)', 16, '#8f7fb8');
    this.focus = 0;
    this.drawOption(option, true);
    this.lockBriefly();
  }

  showRewards() {
    this.clearContent();
    this.addText(GAME_WIDTH / 2, 100, 'Correct! Choose your reward:', 32, COLORS.neonYellow);

    const heartsFull = this.hearts >= this.maxHearts;
    const all = [
      { key: 'heart', label: '+1 Heart', note: heartsFull ? 'Your hearts are full' : 'Get back a lost heart', enabled: !heartsFull },
      { key: 'shield', label: 'Shield', note: this.hasShield ? 'You already have one' : 'Blocks the next hit', enabled: !this.hasShield },
      { key: 'slowmo', label: 'Slow-mo', note: this.has.slowmo ? 'You already have one' : 'Save it: half speed for 5 s', enabled: !this.has.slowmo },
      { key: 'magnet', label: 'Magnet', note: this.has.magnet ? 'Already on' : 'Pulls in chips, to the next stop', enabled: !this.has.magnet },
      { key: 'revive', label: 'Extra revive', note: this.has.revive ? 'You already have one' : 'One more get-back-up, this level', enabled: !this.has.revive },
    ];
    // Levels with the drone swarm: send it back to the start (only useful once it's gained on you).
    if (this.swarm) {
      all.push({ key: 'distract', label: 'Distract swarm', note: this.swarm.gained ? 'Sends the swarm back to the start' : "It hasn't caught up at all", enabled: this.swarm.gained });
    }
    // Offer 3, picked at random from the useful ones (topped up with others if needed).
    const shuffle = (list) => Phaser.Utils.Array.Shuffle(list.slice());
    let rewards = shuffle(all.filter((r) => r.enabled)).concat(shuffle(all.filter((r) => !r.enabled))).slice(0, 3);
    // When the swarm is close, "Distract swarm" is always one of them.
    const distract = all.find((r) => r.key === 'distract');
    if (this.swarm && this.swarm.close && !rewards.includes(distract)) rewards = [distract].concat(rewards.slice(0, 2));
    rewards.sort((a, b) => all.indexOf(a) - all.indexOf(b)); // always in the same order on screen

    // If no reward is any use right now, just carry on.
    if (!rewards.some((r) => r.enabled)) {
      this.addText(GAME_WIDTH / 2, 250, "You've got full hearts and a shield already!", 28, COLORS.white);
      this.addOption(GAME_WIDTH / 2, 400, 220, 64, 'Continue', null, () => this.finish(true, null));
      this.lockBriefly();
      return;
    }

    rewards.forEach((reward, i) => {
      const x = GAME_WIDTH / 2 + (i - 1) * 240;
      const option = this.addOption(x, 290, 220, 230, '', String(i + 1), () => this.finish(true, reward.key), reward.enabled);
      const icon = drawRewardIcon(this, reward.key, x, 235);
      const label = this.add.text(x, 315, reward.label, this.font(28, COLORS.white, true)).setOrigin(0.5);
      const note = this.add.text(x, 362, reward.note, this.font(17, '#c8d8e0')).setOrigin(0.5);
      note.setWordWrapWidth(200);
      [icon, label, note].forEach((part) => {
        part.setAlpha(reward.enabled ? 1 : 0.4);
        option.parts.push(part);
        this.content.push(part);
      });
    });
    this.lockBriefly();
  }

  finish(correct, reward) {
    this.scene.stop();
    this.onDone({ correct, reward, asked: this.asked, right: this.right });
  }

  // ---------- Building blocks ----------

  font(size, color, bold) {
    return { fontFamily: 'Arial, sans-serif', fontSize: size + 'px', color, fontStyle: bold ? 'bold' : 'normal', align: 'center' };
  }

  addText(x, y, words, size, color) {
    const text = this.add.text(x, y, words, this.font(size, color, true)).setOrigin(0.5);
    text.setWordWrapWidth(GAME_WIDTH - 240);
    this.content.push(text);
    return text;
  }

  // A big button. The area you can tap is a little bigger than the drawn button,
  // so small fingers don't miss.
  addOption(x, y, w, h, label, keyName, onPress, enabled = true) {
    const box = this.add.graphics();
    // Short answers get big letters; long ones get smaller letters and can wrap onto two lines.
    const size = label.length <= 4 ? 40 : label.length <= 8 ? 32 : label.length <= 13 ? 26 : 22;
    const text = this.add.text(x, y, label, this.font(size, COLORS.white, true)).setOrigin(0.5);
    text.setWordWrapWidth(w - 24);
    const hit = this.add.zone(x, y, w + 20, h + 20).setInteractive({ useHandCursor: enabled });
    const parts = [box, text];
    if (keyName) {
      parts.push(this.add.text(x - w / 2 + 14, y - h / 2 + 8, keyName, this.font(16, '#8f7fb8')).setOrigin(0, 0));
    }
    const option = { x, y, w, h, box, text, hit, parts, enabled, onPress, fill: 0x261447 };
    this.drawOption(option, false);

    hit.on('pointerdown', () => this.press(option));
    hit.on('pointerover', () => this.drawOption(option, true));
    hit.on('pointerout', () => this.drawOption(option, this.options.indexOf(option) === this.focus));

    this.options.push(option);
    this.content.push(...parts, hit);
    return option;
  }

  drawOption(option, highlighted) {
    const { box, x, y, w, h } = option;
    box.clear();
    box.fillStyle(option.fill, option.enabled ? 1 : 0.5).fillRoundedRect(x - w / 2, y - h / 2, w, h, 16);
    box.lineStyle(highlighted && option.enabled ? 4 : 2, highlighted && option.enabled ? 0xffe14f : 0x4ff3ff, option.enabled ? 1 : 0.4);
    box.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
  }

  colourOption(index, colour) {
    const option = this.options[index];
    option.fill = colour;
    this.drawOption(option, false);
  }

  press(option) {
    if (this.locked || !option.enabled) return;
    if (option.text.text === 'Continue' || option.text.text === 'Next question' || option.parts.length > 3) playSound(this, 'click', 0.6);
    option.onPress();
  }

  shake(parts) {
    parts.forEach((part) => {
      this.tweens.add({ targets: part, x: part.x + 8, duration: 50, yoyo: true, repeat: 3 });
    });
  }

  clearContent() {
    this.onlyButton = null;
    this.content.forEach((thing) => thing.destroy());
    this.content = [];
    this.options = [];
    this.focus = -1;
  }

  // Ignore presses for a moment after new buttons appear, so a tap meant for
  // the game (or a double tap) doesn't press one by accident.
  lockBriefly() {
    this.locked = true;
    this.time.delayedCall(350, () => (this.locked = false));
  }

  // ---------- Keyboard ----------

  setUpKeyboard() {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    keyboard.on('keydown', (event) => {
      if (event.repeat) return;
      const number = ['1', '2', '3'].indexOf(event.key);
      if (number >= 0 && this.options[number]) {
        this.press(this.options[number]);
      } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        this.moveFocus(event.key === 'ArrowRight' ? 1 : -1);
      } else if ((event.key === 'Enter' || event.key === ' ') && this.options.length) {
        // Enter with nothing selected presses the only button (like "Continue").
        const option = this.options[this.focus] || (this.options.length === 1 ? this.options[0] : null);
        if (option) this.press(option);
      }
    });
  }

  moveFocus(step) {
    if (!this.options.length) return;
    let next = this.focus;
    for (let i = 0; i < this.options.length; i++) {
      next = (next + step + this.options.length) % this.options.length;
      if (this.options[next].enabled) break;
    }
    this.focus = next;
    this.options.forEach((option, i) => this.drawOption(option, i === this.focus));
  }
}

// The reward pictures (also used in the HUD). Returns what it drew.
function drawRewardIcon(scene, key, x, y, scale = 1) {
  if (key === 'heart') return scene.add.image(x, y, 'heart').setScale(2.4 * scale);
  if (key === 'distract') {
    // A drone, with a decoy light it's chasing off the other way.
    const c = scene.add.container(x, y).setScale(scale);
    const drone = scene.add.sprite(-10, 6, 'drone', 0).setScale(1.2).setTint(0xff9aa8);
    const decoy = scene.add.circle(30, -22, 7, 0xffe14f);
    const glow = scene.add.circle(30, -22, 14, 0xffe14f, 0.3);
    const arrow = scene.add.graphics();
    arrow.lineStyle(3, 0xffe14f, 1).beginPath().moveTo(4, -6).lineTo(20, -16).strokePath();
    c.add([glow, decoy, arrow, drone]);
    scene.tweens.add({ targets: [decoy, glow], alpha: 0.3, duration: 300, yoyo: true, repeat: -1 });
    return c;
  }
  const g = scene.add.graphics();
  g.setPosition(x, y).setScale(scale);
  if (key === 'shield') {
    g.fillStyle(0x4ff3ff, 0.18).fillCircle(0, 0, 40);
    g.lineStyle(4, 0x4ff3ff, 1).strokeCircle(0, 0, 40);
    g.lineStyle(2, 0xffffff, 0.7).beginPath().arc(0, 0, 30, Math.PI * 1.1, Math.PI * 1.5).strokePath();
  } else if (key === 'slowmo') {
    // An hourglass.
    g.lineStyle(4, 0x9be3ff, 1).fillStyle(0x4ff3ff, 0.25);
    g.fillTriangle(-24, -34, 24, -34, 0, 0).fillTriangle(-24, 34, 24, 34, 0, 0);
    g.strokeTriangle(-24, -34, 24, -34, 0, 0).strokeTriangle(-24, 34, 24, 34, 0, 0);
    g.fillStyle(0xffe14f, 1).fillTriangle(-12, 34, 12, 34, 0, 18); // sand
    g.fillRect(-30, -40, 60, 6).fillRect(-30, 34, 60, 6);
  } else if (key === 'magnet') {
    // A horseshoe magnet: red with silver tips.
    g.lineStyle(14, 0xff3b5c, 1).beginPath().arc(0, -4, 22, 0, Math.PI, false).strokePath();
    g.fillStyle(0xff3b5c, 1).fillRect(-29, -30, 14, 26).fillRect(15, -30, 14, 26);
    g.fillStyle(0xdfe6f0, 1).fillRect(-29, -40, 14, 12).fillRect(15, -40, 14, 12);
  } else if (key === 'revive') {
    // A heart with a plus: one more chance.
    g.fillStyle(0x4fff8a, 1).fillCircle(-10, -8, 13).fillCircle(10, -8, 13).fillTriangle(-23, -3, 23, -3, 0, 26);
    g.fillStyle(0x1a0d33, 1).fillRect(-3, -16, 6, 24).fillRect(-12, -7, 24, 6);
  }
  return g;
}
