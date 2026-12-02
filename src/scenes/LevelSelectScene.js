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
    const width = 250;
    const gap = 30;
    const left = GAME_WIDTH / 2 - width - gap;

    LEVELS.forEach((level, i) => {
      const x = left + i * (width + gap);
      const y = 280;
      const unlocked = i < progress.unlocked;
      const best = progress.bestTimes[i];
      const done = progress.completed.includes(i);

      // A little picture of the level's sky.
      const swatchKey = `swatch-${i}`;
      makeGradientTexture(this, swatchKey, width - 40, 90, [
        [0, level.sky.top, 1],
        [1, level.sky.bottom, 1],
      ]);

      const status = !unlocked ? '🔒 Locked' : done ? `✓ Best time ${formatTime(best)}` : 'Not finished yet';
      const button = this.buttons.add(x, y, width, 290, '', () => this.play(i), { enabled: unlocked });
      const swatch = this.add.image(x, y - 70, swatchKey);
      const moon = this.add.circle(x + 70, y - 90, 12, level.sky.moon);
      const name = this.add.text(x, y + 30, level.name, uiFont(32)).setOrigin(0.5);
      const subtitle = this.add.text(x, y + 68, level.subtitle, uiFont(22, '#c8b6e8', false)).setOrigin(0.5);
      const note = this.add.text(x, y + 102, status, uiFont(17, done ? '#4fff8a' : '#c8d8e0', false)).setOrigin(0.5);
      // Data chips found in this level (each counts once, ever).
      const levelData = generateLevel(levelRules(i), runnerPhysics());
      const found = chipsFound(i, levelData.rules.seed).length;
      const chips = this.add.text(x, y + 128, `◆ ${found} / ${levelData.chips.length} chips`, uiFont(16, '#ff9be9', false)).setOrigin(0.5);
      [swatch, moon, name, subtitle, note, chips].forEach((part) => part.setAlpha(unlocked ? 1 : 0.4));
    });

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 40, 'Finish a level to unlock the next one', uiFont(18, '#c8b6e8', false))
      .setOrigin(0.5);

    // Back to the title screen.
    this.buttons.add(80, 50, 110, 50, '‹ Back', () => this.scene.start('TitleScene'), { size: 22 });
    if (this.input.keyboard) this.input.keyboard.on('keydown-ESC', () => this.scene.start('TitleScene'));
  }

  play(levelIndex) {
    this.scene.start('RunScene', { levelIndex });
  }
}
