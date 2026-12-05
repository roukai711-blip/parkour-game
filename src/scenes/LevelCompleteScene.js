// Neon Rooftops: the "Level complete!" screen.
// Shows how the run went, with buttons for what to do next.

class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelCompleteScene');
  }

  // data: { levelIndex, stats: { startTime, questionsRight, questionsAsked, timesDown, chips }, chipsInLevel, seed }
  init(data) {
    this.levelIndex = data.levelIndex || 0;
    this.stats = data.stats;
    this.chipsInLevel = data.chipsInLevel || 0;
    this.seed = data.seed;
  }

  create() {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x07030f, 0.6).setOrigin(0, 0).setInteractive();
    drawPanel(this, 110, 40, GAME_WIDTH - 220, GAME_HEIGHT - 80, 0xffe14f);

    const title = this.add
      .text(GAME_WIDTH / 2, 100, 'Level complete!', uiFont(54, COLORS.neonYellow))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonYellow, 14, true, true)
      .setScale(0.4);
    this.tweens.add({ targets: title, scale: 1, duration: 450, ease: 'Back.easeOut' });
    this.add.text(GAME_WIDTH / 2, 150, levelInfo(this.levelIndex).name + ': you reached the safehouse', uiFont(22, '#c8d8e0', false)).setOrigin(0.5);
    const test = isTestLevel(this.levelIndex); // (a test level: nothing is saved or unlocked)

    // How the run went. Finishing saves your progress (and unlocks the next level).
    const s = this.stats;
    const seconds = Math.round((Date.now() - s.startTime) / 1000);
    const newBest = test ? false : completeLevel(this.levelIndex, seconds);
    const time = formatTime(seconds) + (newBest ? '  (best!)' : '');
    const lines = [
      ['Time', time],
      ['Questions answered right', `${s.questionsRight} of ${s.questionsAsked}`],
      ['Times down', String(s.timesDown)],
      // Chips: this run, and found altogether in this level (each counts once, ever).
      ['Data chips this run', String(s.chips.length)],
      ['Data chips found in this level', `${chipsFound(this.levelIndex, this.seed).length} / ${this.chipsInLevel}`],
    ];
    lines.forEach(([label, value], i) => {
      const y = 192 + i * 36;
      this.add.text(GAME_WIDTH / 2 - 20, y, label, uiFont(24, COLORS.white, false)).setOrigin(1, 0.5);
      this.add.text(GAME_WIDTH / 2 + 20, y, value, uiFont(26, COLORS.neonCyan)).setOrigin(0, 0.5);
    });

    // What next?
    this.buttons = new ButtonGroup(this);
    const hasNext = !test && this.levelIndex + 1 < LEVELS.length;
    const choices = [];
    if (hasNext) choices.push(['Next level', () => this.play(this.levelIndex + 1)]);
    choices.push(['Play again', () => this.play(this.levelIndex)]);
    choices.push(['Levels', () => this.toLevels()]);
    if (test) {
      this.add.text(GAME_WIDTH / 2, 392, 'Test level: thanks for trying it!', uiFont(22, COLORS.neonPink)).setOrigin(0.5);
    } else if (!hasNext) {
      // The last level: on to the ending.
      choices.unshift(['The end ★', () => this.toEnding()]);
      this.add.text(GAME_WIDTH / 2, 392, 'You finished every level. Amazing!', uiFont(22, COLORS.neonPink)).setOrigin(0.5);
    }
    const width = 200;
    const gap = 20;
    const left = GAME_WIDTH / 2 - ((choices.length - 1) * (width + gap)) / 2;
    choices.forEach(([label, action], i) => this.buttons.add(left + i * (width + gap), 448, width, 62, label, action));
  }

  play(levelIndex) {
    this.scene.stop();
    this.scene.get('RunScene').scene.restart({ levelIndex });
  }

  // Finished the last level: the ending screen.
  toEnding() {
    this.scene.stop('RunScene');
    this.scene.start('EndingScene');
  }

  toLevels() {
    this.scene.stop('RunScene');
    this.scene.start('LevelSelectScene');
  }
}
