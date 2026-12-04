// Neon Rooftops: the loading screen.
// Loads the pictures (and later the sounds) before the game starts,
// with a simple progress bar.

class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload() {
    // A progress bar while files download.
    const bar = this.add.rectangle(GAME_WIDTH / 2 - 150, GAME_HEIGHT / 2, 1, 8, COLORS.roofEdge).setOrigin(0, 0.5);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 300, 8).setStrokeStyle(1, 0xffffff, 0.4);
    this.load.on('progress', (fraction) => (bar.width = Math.max(1, 300 * fraction)));

    // Sprite sheets: one picture holding every frame side by side, all the same size.
    this.load.spritesheet('runner', 'assets/sprites/runner.png', { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet('robot', 'assets/sprites/robot.png', { frameWidth: 44, frameHeight: 62 });
    this.load.spritesheet('drone', 'assets/sprites/drone.png', { frameWidth: 55, frameHeight: 52 });

    // Sound effects (small, so they load quickly). The music loads later, in the background.
    SOUND_EFFECTS.forEach((key) => this.load.audio(key, `assets/sounds/${key}.wav`));
  }

  create() {
    // Pixel art should stay crisp and blocky when it's made bigger, not blurry.
    ['runner', 'robot', 'drone'].forEach((key) => {
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    });
    makeRunnerStyleTextures(this); // recoloured runners, unlocked by data chips
    applySoundSettings(this.game); // the saved volume and mute
    this.scene.launch('MusicScene'); // keeps running in the background, playing the music
    this.scene.start('IntroScene'); // the intro, then the title screen
  }
}
