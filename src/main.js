// Neon Rooftops: starts the game.
// The other files (config.js, input.js, the scenes...) are loaded first by index.html.

const config = {
  type: Phaser.AUTO, // use the fastest drawing method the device supports
  parent: 'game', // draw inside <div id="game"> in index.html
  backgroundColor: '#0b0618',
  scale: {
    mode: Phaser.Scale.FIT, // grow or shrink to fit the screen, keeping the shape
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
  },
  // "Arcade physics" is Phaser's simple, fast physics: gravity, speed and bumping into things.
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  input: {
    activePointers: 5, // notice up to five fingers at once (so a thumb resting on the screen never blocks a tap)
  },
  scene: [
    BootScene,
    IntroScene,
    TitleScene,
    LevelSelectScene,
    RunScene,
    QuestionScene,
    BreakInScene,
    SecretRoomScene,
    LevelCompleteScene,
    GameOverScene,
    NameEntryScene,
    TopRunsScene,
    EndingScene,
    SettingsScene,
    StyleScene,
    PauseScene,
    CreditsScene,
    MusicScene,
  ], // the first one listed starts first
};

// Keep a handle on the game so automated tests can look inside it.
window.game = new Phaser.Game(config);
