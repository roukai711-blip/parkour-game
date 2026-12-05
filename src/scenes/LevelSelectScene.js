// Neon Rooftops: the level select screen.
// A list of the levels. Locked ones are greyed out; finishing a level unlocks the next.

class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create() {
    setMusicMood(this, 'calm');
    // Show off the first level's sky and skyline behind the menu.
    drawNightSky(this, LEVELS[0].sky);
    // (Kept at the back, so the menu is drawn on top of it.)
    drawSkyline(this, LEVELS[0].sky).forEach((layer) => layer.picture.setDepth(0));

    this.add
      .text(GAME_WIDTH / 2, 70, 'Choose a level', uiFont(46, COLORS.neonPink))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonPink, 14, true, true);

    const progress = loadProgress();
    this.buttons = new ButtonGroup(this);
    // One card per level, side by side.
    const gap = 14;
    const width = Math.min(250, Math.floor((GAME_WIDTH - 60 - gap * (LEVELS.length - 1)) / LEVELS.length));
    const left = GAME_WIDTH / 2 - ((LEVELS.length - 1) * (width + gap)) / 2;

    LEVELS.forEach((level, i) => {
      const x = left + i * (width + gap);
      const y = 262;
      const unlocked = testingUnlockAll() || i < progress.unlocked;
      const best = progress.bestTimes[i];
      const done = progress.completed.includes(i);

      // A little picture of the level's sky.
      const swatchKey = `swatch-${i}`;
      makeGradientTexture(this, swatchKey, width - 24, 90, [
        [0, level.sky.top, 1],
        [1, level.sky.bottom, 1],
      ]);

      const status = !unlocked ? '🔒 Locked' : done ? (best === undefined ? '✓ Finished' : `✓ Best time ${formatTime(best)}`) : 'Not finished yet';
      const button = this.buttons.add(x, y, width, 290, '', () => this.play(i), { enabled: unlocked });
      const swatch = this.add.image(x, y - 70, swatchKey);
      const moon = this.add.circle(x + width / 2 - 40, y - 90, 12, level.sky.sun || level.sky.moon || 0x8fa3c8).setAlpha(level.sky.sun || level.sky.moon ? 1 : 0);
      const name = this.add.text(x, y + 30, level.name, uiFont(28)).setOrigin(0.5);
      const subtitle = this.add.text(x, y + 66, level.subtitle, uiFont(18, '#c8b6e8', false)).setOrigin(0.5);
      const note = this.add.text(x, y + 100, status, uiFont(15, done ? '#4fff8a' : '#c8d8e0', false)).setOrigin(0.5);
      // Data chips found in this level (each counts once, ever).
      const levelData = generateLevel(levelRules(i), runnerPhysics());
      const found = chipsFound(i, levelData.rules.seed).length;
      const chips = this.add.text(x, y + 126, `◆ ${found} / ${chipTotal(levelData)} chips`, uiFont(15, '#ff9be9', false)).setOrigin(0.5);
      [swatch, moon, name, subtitle, note, chips].forEach((part) => part.setAlpha(unlocked ? 1 : 0.4));
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 18, testingUnlockAll() ? 'Testing: every level is unlocked' : 'Finish a level to unlock the next one', uiFont(18, '#c8b6e8', false))
      .setOrigin(0.5);

    // Endless mode: unlocked by finishing the last level (or while testing).
    // Beside it: the Endless leaderboards ("Top runs").
    if (endlessUnlocked()) {
      const best = endlessBest();
      this.buttons.add(GAME_WIDTH / 2, 462, 380, 54, `∞  Endless${best ? `  ·  best ${best} m` : ''}`, () => this.scene.start('NameEntryScene'), {
        color: 0xff4fd8,
        size: 24,
      });
      this.buttons.add(130, 462, 200, 54, '🏆 Top runs', () => this.scene.start('TopRunsScene'), { size: 22, color: 0xffe14f });
    }
    // Test levels, only while testing.
    if (testingUnlockAll()) {
      this.buttons.add(GAME_WIDTH - 130, 462, 200, 54, '🌋 Lava (test)', () => this.play('lava'), { size: 22, color: 0xff7a1f });
    }

    // Difficulty: tap to change (Easy → Normal → Hard). It's saved with your settings.
    const difficulty = currentDifficulty();
    const colours = { easy: 0x4fff8a, normal: 0x4ff3ff, hard: 0xff4f6b };
    this.buttons.add(GAME_WIDTH - 110, 50, 190, 50, `${difficulty.name} ▸`, () => this.nextDifficulty(), { size: 22, color: colours[difficulty.key] });
    this.add.text(GAME_WIDTH - 110, 84, difficulty.key === 'easy' ? 'Slower, 4 hearts' : difficulty.key === 'hard' ? 'Faster, 2 hearts' : '3 hearts', uiFont(14, '#c8b6e8', false)).setOrigin(0.5);

    // Back to the title screen.
    this.buttons.add(80, 50, 110, 50, '‹ Back', () => this.scene.start('TitleScene'), { size: 22 });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.scene.start('TitleScene'));
  }

  nextDifficulty() {
    const now = DIFFICULTY_ORDER.indexOf(currentDifficulty().key);
    changeSetting(this.game, 'difficulty', DIFFICULTY_ORDER[(now + 1) % DIFFICULTY_ORDER.length]);
    this.scene.restart();
  }

  play(levelIndex) {
    this.scene.start('RunScene', { levelIndex });
  }
}
