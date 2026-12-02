// Neon Rooftops: buttons and panels shared by the menu screens.

const UI_FONT = 'Arial, sans-serif';

function uiFont(size, color = COLORS.white, bold = true) {
  return { fontFamily: UI_FONT, fontSize: size + 'px', color, fontStyle: bold ? 'bold' : 'normal', align: 'center' };
}

// A glowing rounded panel.
function drawPanel(scene, x, y, w, h, color = 0x4ff3ff) {
  const g = scene.add.graphics();
  g.fillStyle(0x1a0d33, 0.96).fillRoundedRect(x, y, w, h, 22);
  g.lineStyle(4, color, 0.35).strokeRoundedRect(x - 4, y - 4, w + 8, h + 8, 24);
  g.lineStyle(2, color, 1).strokeRoundedRect(x, y, w, h, 22);
  return g;
}

// A group of buttons you can tap, click, or choose with the keyboard
// (← → ↑ ↓ to move, Enter or Space to press).
class ButtonGroup {
  constructor(scene) {
    this.scene = scene;
    this.buttons = [];
    this.focus = -1;
    this.enabled = true;
    if (scene.input.keyboard) {
      scene.input.keyboard.on('keydown', (event) => this.onKey(event));
    }
  }

  // options: { enabled, sublabel, color }. Returns the button.
  // The tap area is a little bigger than the drawn button, so small fingers don't miss.
  add(x, y, w, h, label, onPress, options = {}) {
    const scene = this.scene;
    const button = { x, y, w, h, onPress, enabled: options.enabled !== false, color: options.color || 0x4ff3ff, parts: [] };
    button.box = scene.add.graphics();
    const size = options.size || (h >= 70 ? 30 : 24);
    button.text = scene.add.text(x, y - (options.sublabel ? 10 : 0), label, uiFont(size)).setOrigin(0.5);
    button.parts.push(button.box, button.text);
    if (options.sublabel) {
      button.sub = scene.add.text(x, y + 18, options.sublabel, uiFont(16, '#c8d8e0', false)).setOrigin(0.5);
      button.parts.push(button.sub);
    }
    button.hit = scene.add.zone(x, y, w + 16, h + 16).setInteractive({ useHandCursor: button.enabled });
    button.hit.on('pointerdown', () => this.press(button));
    button.hit.on('pointerover', () => this.draw(button, true));
    button.hit.on('pointerout', () => this.draw(button, this.buttons.indexOf(button) === this.focus));
    button.parts.forEach((p) => p.setAlpha(button.enabled ? 1 : 0.45));
    this.buttons.push(button);
    this.draw(button, false);
    return button;
  }

  draw(button, highlighted) {
    const { box, x, y, w, h } = button;
    const lit = highlighted && button.enabled;
    box.clear();
    box.fillStyle(lit ? 0x3a1f66 : 0x261447, 1).fillRoundedRect(x - w / 2, y - h / 2, w, h, 16);
    box.lineStyle(lit ? 4 : 2, lit ? 0xffe14f : button.color, 1).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 16);
  }

  press(button) {
    if (!this.enabled || !button.enabled) return;
    if (typeof playSound === 'function') playSound(this.scene, 'click');
    button.onPress();
  }

  onKey(event) {
    if (event.repeat || !this.enabled || !this.buttons.length) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (step) {
      let next = this.focus;
      for (let i = 0; i < this.buttons.length; i++) {
        next = (next + step + this.buttons.length) % this.buttons.length;
        if (this.buttons[next].enabled) break;
      }
      this.focus = next;
      this.buttons.forEach((b, i) => this.draw(b, i === this.focus));
    } else if (event.key === 'Enter' || event.key === ' ') {
      // Nothing chosen yet? Enter presses the first button.
      const button = this.buttons[this.focus >= 0 ? this.focus : this.buttons.findIndex((b) => b.enabled)];
      if (button) this.press(button);
    }
  }
}
