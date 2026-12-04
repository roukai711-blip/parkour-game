// Neon Rooftops: enter your name before an Endless run (for the leaderboard).
// Shows the top runs for this difficulty, so you know what to beat. The name you typed last
// time is filled in already. Uses a real text box (so phones show their keyboard).

const NAME_LONGEST = 12;

class NameEntryScene extends Phaser.Scene {
  constructor() {
    super('NameEntryScene');
  }

  create() {
    const difficulty = currentDifficulty();
    drawNightSky(this, ENDLESS.sky);
    drawSkyline(this, ENDLESS.sky).forEach((layer) => layer.picture.setDepth(0));
    drawPanel(this, 60, 30, GAME_WIDTH - 120, GAME_HEIGHT - 60, 0xff4fd8);
    this.add
      .text(300, 80, '∞ Endless', uiFont(44, COLORS.neonPink))
      .setOrigin(0.5)
      .setShadow(0, 0, COLORS.neonPink, 12, true, true);
    this.add.text(300, 125, `Difficulty: ${difficulty.name}`, uiFont(20, '#c8d8e0', false)).setOrigin(0.5);
    this.add.text(300, 185, "What's your name?", uiFont(26, COLORS.white)).setOrigin(0.5);
    drawLeaderboard(this, 680, 80, difficulty);

    this.makeTextBox(loadSettings().playerName || '');
    this.buttons = new ButtonGroup(this);
    this.buttons.add(300, 330, 240, 66, 'Run! ›', () => this.start(), { size: 30, color: 0x4fff8a });
    this.buttons.add(300, 420, 160, 50, '‹ Back', () => this.back(), { size: 22 });
    // (The text box handles its own keys, so typing a space doesn't press a button.)
  }

  // A real text box laid over the game, so phones show their own keyboard.
  makeTextBox(name) {
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = NAME_LONGEST;
    input.value = name;
    input.placeholder = 'Your name';
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'Your name');
    Object.assign(input.style, {
      position: 'fixed',
      textAlign: 'center',
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      color: '#ffffff',
      background: '#261447',
      border: '2px solid #4ff3ff',
      borderRadius: '10px',
      outline: 'none',
      zIndex: 10,
    });
    document.body.appendChild(input);
    this.input_ = input;
    // Enter starts the run; other keys stay in the box (and don't reach the game).
    input.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Enter') this.start();
      if (event.key === 'Escape') this.back();
    });
    input.addEventListener('keyup', (event) => event.stopPropagation());
    this.placeTextBox();
    this.scale.on('resize', this.placeTextBox, this);
    window.addEventListener('resize', this.placeOnResize = () => this.placeTextBox());
    this.events.once('shutdown', () => this.removeTextBox());
    if (!name) setTimeout(() => input.focus(), 100);
  }

  // Put the text box over the right part of the game, however big the game is drawn.
  placeTextBox() {
    const input = this.input_;
    if (!input) return;
    const r = this.game.canvas.getBoundingClientRect();
    const sx = r.width / GAME_WIDTH;
    const sy = r.height / GAME_HEIGHT;
    const w = 280;
    const h = 56;
    Object.assign(input.style, {
      left: r.left + (300 - w / 2) * sx + 'px',
      top: r.top + (240 - h / 2) * sy + 'px',
      width: w * sx + 'px',
      height: h * sy + 'px',
      fontSize: Math.round(26 * sy) + 'px',
    });
  }

  removeTextBox() {
    this.scale.off('resize', this.placeTextBox, this);
    window.removeEventListener('resize', this.placeOnResize);
    if (this.input_) this.input_.remove();
    this.input_ = null;
  }

  start() {
    if (!this.input_) return;
    const name = this.input_.value.trim().replace(/\s+/g, ' ').slice(0, NAME_LONGEST) || 'Runner';
    changeSetting(this.game, 'playerName', name);
    this.input_.blur();
    this.scene.start('RunScene', { endless: true, name });
  }

  back() {
    if (this.input_) this.input_.blur();
    this.scene.start('LevelSelectScene');
  }
}
