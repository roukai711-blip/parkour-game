// Neon Rooftops: the night sky behind everything.
// It's "fixed to the camera" (scroll factor 0), so it stays still while the world moves.

function drawNightSky(scene) {
  // A smooth colour fade from dark purple (top) to pink-purple (bottom).
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.sky);
  sky.fillGradientStyle(COLORS.skyTop, COLORS.skyTop, COLORS.skyBottom, COLORS.skyBottom);
  sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  // Little dots of light that gently twinkle.
  for (let i = 0; i < 70; i++) {
    const x = Phaser.Math.Between(0, GAME_WIDTH);
    const y = Phaser.Math.Between(0, GAME_HEIGHT * 0.6); // keep stars high up
    const star = scene.add.circle(x, y, Phaser.Math.FloatBetween(0.5, 1.8), COLORS.star);
    star.setScrollFactor(0).setDepth(DEPTH.sky).setAlpha(Phaser.Math.FloatBetween(0.3, 1));

    // A "tween" smoothly changes a value over time. Here it fades
    // each star in and out forever, at its own speed.
    scene.tweens.add({
      targets: star,
      alpha: 0.15,
      duration: Phaser.Math.Between(800, 2500),
      yoyo: true,
      repeat: -1,
      delay: Phaser.Math.Between(0, 2000),
    });
  }
}
