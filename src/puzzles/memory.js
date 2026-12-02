// Neon Rooftops: the memory-match puzzle.
// Flip cards two at a time to find the matching pairs. Find them all to unlock the door.
// Tap or click a card, or use the arrow keys and Enter / Space.

const MEMORY_SYMBOLS = [
  { name: 'star', color: 0xffe14f },
  { name: 'heart', color: 0xff4f8b },
  { name: 'moon', color: 0xb98cff },
  { name: 'bolt', color: 0x4ff3ff },
  { name: 'diamond', color: 0x4fff8a },
  { name: 'ring', color: 0xff9f43 },
  { name: 'triangle', color: 0xff4fd8 },
  { name: 'key', color: 0xd9e2ff },
];

class MemoryPuzzle {
  // scene: the break-in screen. area: { x, y, width, height } to draw in.
  // onSolved(): called when every pair is found.
  constructor(scene, area, onSolved) {
    this.scene = scene;
    this.onSolved = onSolved;
    this.makeTextures();

    // Pick 6 symbols, make two cards of each, and shuffle them.
    const symbols = Phaser.Utils.Array.Shuffle(MEMORY_SYMBOLS.slice()).slice(0, 6);
    const deck = Phaser.Utils.Array.Shuffle([...symbols, ...symbols].map((s) => s.name));

    const cols = 4;
    const rows = 3;
    const cardW = 110;
    const cardH = 100;
    const gap = 16;
    const left = area.x + (area.width - (cols * cardW + (cols - 1) * gap)) / 2 + cardW / 2;
    const top = area.y + (area.height - (rows * cardH + (rows - 1) * gap)) / 2 + cardH / 2;

    this.cards = deck.map((symbol, i) => {
      const x = left + (i % cols) * (cardW + gap);
      const y = top + Math.floor(i / cols) * (cardH + gap);
      const picture = scene.add.image(x, y, 'card-back').setDisplaySize(cardW, cardH);
      const frame = scene.add.rectangle(x, y, cardW + 8, cardH + 8).setStrokeStyle(4, 0xffe14f).setVisible(false);
      const card = { index: i, symbol, x, y, w: cardW, h: cardH, picture, frame, faceUp: false, matched: false };
      // The tap area is a little bigger than the card.
      const hit = scene.add.zone(x, y, cardW + gap, cardH + gap).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.flip(card));
      card.hit = hit;
      return card;
    });
    this.cols = cols;
    this.open = []; // the cards turned over this turn (0, 1 or 2)
    this.busy = false; // true while two non-matching cards are showing
    this.focus = -1; // which card the keyboard has selected
  }

  // Draw the card back and the symbols once.
  makeTextures() {
    const scene = this.scene;
    if (scene.textures.exists('card-back')) return;
    const g = scene.make.graphics({ add: false });
    const w = 110;
    const h = 100;

    // Back: dark with a circuit pattern, like a computer chip.
    g.fillStyle(0x1d2b52, 1).fillRoundedRect(0, 0, w, h, 12);
    g.lineStyle(2, 0x4ff3ff, 0.5);
    g.lineBetween(15, 30, 50, 30).lineBetween(50, 30, 50, 70).lineBetween(50, 70, 95, 70);
    g.lineBetween(20, 80, 35, 80).lineBetween(70, 20, 95, 20);
    g.fillStyle(0x4ff3ff, 0.8).fillCircle(15, 30, 4).fillCircle(95, 70, 4).fillCircle(70, 20, 3);
    g.lineStyle(3, 0x4ff3ff, 1).strokeRoundedRect(1.5, 1.5, w - 3, h - 3, 12);
    g.generateTexture('card-back', w, h);

    // Faces: a light card with a glowing symbol.
    for (const { name, color } of MEMORY_SYMBOLS) {
      g.clear();
      g.fillStyle(0x2a1650, 1).fillRoundedRect(0, 0, w, h, 12);
      g.lineStyle(3, color, 1).strokeRoundedRect(1.5, 1.5, w - 3, h - 3, 12);
      g.fillStyle(color, 1);
      g.lineStyle(6, color, 1);
      const cx = w / 2;
      const cy = h / 2;
      if (name === 'star') g.fillPoints(starPoints(cx, cy, 30, 13, 5), true);
      if (name === 'heart') g.fillCircle(cx - 12, cy - 8, 14).fillCircle(cx + 12, cy - 8, 14).fillTriangle(cx - 26, cy - 2, cx + 26, cy - 2, cx, cy + 28);
      if (name === 'moon') {
        g.fillCircle(cx, cy, 28);
        g.fillStyle(0x2a1650, 1).fillCircle(cx + 13, cy - 8, 24);
      }
      if (name === 'bolt') g.fillPoints([{ x: cx + 6, y: cy - 32 }, { x: cx - 18, y: cy + 4 }, { x: cx - 2, y: cy + 4 }, { x: cx - 8, y: cy + 32 }, { x: cx + 18, y: cy - 6 }, { x: cx + 2, y: cy - 6 }], true);
      if (name === 'diamond') g.fillPoints([{ x: cx, y: cy - 32 }, { x: cx + 24, y: cy }, { x: cx, y: cy + 32 }, { x: cx - 24, y: cy }], true);
      if (name === 'ring') g.strokeCircle(cx, cy, 24);
      if (name === 'triangle') g.fillTriangle(cx, cy - 30, cx + 30, cy + 24, cx - 30, cy + 24);
      if (name === 'key') {
        g.strokeCircle(cx - 16, cy, 13);
        g.fillRect(cx - 3, cy - 3, 34, 7).fillRect(cx + 20, cy + 2, 6, 12).fillRect(cx + 10, cy + 2, 6, 9);
      }
      g.generateTexture('card-' + name, w, h);
    }
    g.destroy();
  }

  flip(card) {
    if (this.busy || card.faceUp || card.matched || this.solved) return;
    playSound(this.scene, 'flip', 0.6);
    this.turn(card, true);
    this.open.push(card);
    if (this.open.length < 2) return;

    const [a, b] = this.open;
    this.open = [];
    if (a.symbol === b.symbol) {
      // A pair! They stay face up and glow.
      a.matched = b.matched = true;
      playSound(this.scene, 'match', 0.6);
      // Give the pair a little bounce (once each card has finished turning over).
      [a, b].forEach((c) => {
        if (!c.flipping) this.bounce(c);
      });
      if (this.cards.every((c) => c.matched)) {
        this.solved = true;
        this.scene.time.delayedCall(400, () => this.onSolved());
      }
    } else {
      // Not a pair: show them for a moment, then turn them back over.
      this.busy = true;
      this.scene.time.delayedCall(800, () => {
        this.turn(a, false);
        this.turn(b, false);
        this.busy = false;
      });
    }
  }

  bounce(card) {
    this.scene.tweens.add({ targets: card.picture, scaleX: 1.08, scaleY: 1.08, duration: 120, yoyo: true });
  }

  // Turn a card over with a quick squash, like flipping a real card.
  turn(card, faceUp) {
    card.faceUp = faceUp;
    card.flipping = true;
    const picture = card.picture;
    const fullWidth = card.w;
    this.scene.tweens.add({
      targets: picture,
      displayWidth: 2,
      duration: 90,
      onComplete: () => {
        picture.setTexture(faceUp ? 'card-' + card.symbol : 'card-back');
        picture.setDisplaySize(2, card.h);
        this.scene.tweens.add({
          targets: picture,
          displayWidth: fullWidth,
          duration: 90,
          onComplete: () => {
            picture.setDisplaySize(card.w, card.h); // exactly card-sized again
            card.flipping = false;
            if (card.matched) this.bounce(card);
          },
        });
      },
    });
  }

  // Keyboard: arrows move around the cards, Enter or Space flips.
  key(name) {
    if (name === 'Enter' || name === ' ') {
      if (this.focus >= 0) this.flip(this.cards[this.focus]);
      return;
    }
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.cols, ArrowDown: this.cols };
    if (!(name in moves)) return;
    if (this.focus < 0) this.focus = 0;
    else this.focus = Phaser.Math.Clamp(this.focus + moves[name], 0, this.cards.length - 1);
    this.cards.forEach((c, i) => c.frame.setVisible(i === this.focus));
  }
}

// The corner points of a star shape.
function starPoints(cx, cy, outer, inner, spikes) {
  const points = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / spikes - Math.PI / 2;
    points.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
  }
  return points;
}
