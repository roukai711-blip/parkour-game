// Neon Rooftops: the secret hatch.
// A small glowing hatch set into one rooftop in each level. Slide into it to
// break in and find the secret room (see SecretRoomScene.js). Just run past to skip it.

class Hatch {
  // spot: { x, top, width } from the level generator. used: already been in this run.
  constructor(scene, spot, used) {
    this.scene = scene;
    const { x, top, width } = spot;
    // A dark opening in the roof, with a glowing frame.
    this.glow = scene.add.rectangle(x - 6, top - 10, width + 12, 14, 0x4ff3ff, 0.3).setOrigin(0, 0).setDepth(DEPTH.props);
    scene.add.rectangle(x, top - 2, width, 6, 0x07030f).setOrigin(0, 0).setDepth(DEPTH.props);
    scene.add.rectangle(x, top - 4, width, 2, 0x4ff3ff).setOrigin(0, 0).setDepth(DEPTH.props);
    // The lid: flips open when you break in.
    this.lid = scene.add.rectangle(x, top - 4, width, 5, 0x2a2155).setOrigin(0, 1).setStrokeStyle(1, 0xff4fd8).setDepth(DEPTH.props + 1);
    // A little blinking arrow: "slide in here".
    this.arrow = scene.add
      .text(x + width / 2, top - 30, '⬇', uiFont(24, COLORS.neonCyan))
      .setOrigin(0.5, 1)
      .setShadow(0, 0, COLORS.neonCyan, 8, true, true)
      .setDepth(DEPTH.props);
    scene.tweens.add({ targets: this.arrow, y: top - 20, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.tweens.add({ targets: this.glow, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
    if (used) this.open(true);
  }

  // Flip the lid open, and stop glowing.
  open(instantly) {
    this.arrow.setVisible(false);
    this.scene.tweens.killTweensOf(this.glow);
    this.glow.setFillStyle(0x4fff8a, 0.2);
    if (instantly) this.lid.setScale(1, 0.2);
    else this.scene.tweens.add({ targets: this.lid, scaleY: 0.2, duration: 250 });
  }
}
