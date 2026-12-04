// Neon Rooftops: runner colour styles.
//
// Data chips unlock new colours for the runner. Each style says how many chips you need
// (in total, from every level) and which colours to swap in the runner's picture.
//
// The runner's sprite sheet only uses a few colours, so a style just swaps them:
//   hair:     the light and dark blue
//   trousers: the light and dark orange
//   top:      the white vest (only some styles change it)
// Skin, shoes and outlines stay the same.

// The colours in the original picture: [red, green, blue].
const RUNNER_PARTS = {
  hair: [[74, 140, 216], [44, 71, 190]],
  trousers: [[236, 90, 12], [195, 34, 16]],
  top: [[252, 252, 252]],
};

const RUNNER_STYLES = [
  { id: 'classic', name: 'Classic', chips: 0 },
  { id: 'bubblegum', name: 'Bubblegum', chips: 2, hair: [[255, 110, 200], [200, 50, 150]], trousers: [[40, 210, 190], [20, 140, 140]] },
  { id: 'lime', name: 'Lime', chips: 4, hair: [[160, 240, 60], [80, 170, 40]], trousers: [[150, 90, 235], [100, 45, 175]] },
  { id: 'ice', name: 'Ice', chips: 7, hair: [[225, 250, 255], [130, 200, 235]], trousers: [[80, 130, 245], [45, 75, 185]], top: [[195, 240, 255]] },
  { id: 'sunset', name: 'Sunset', chips: 10, hair: [[255, 225, 80], [235, 150, 30]], trousers: [[255, 80, 140], [190, 30, 95]] },
  { id: 'toxic', name: 'Toxic', chips: 13, hair: [[90, 255, 120], [30, 170, 70]], trousers: [[65, 65, 90], [38, 38, 55]], top: [[190, 255, 200]] },
  { id: 'shadow', name: 'Shadow', chips: 17, hair: [[95, 70, 140], [55, 35, 95]], trousers: [[60, 50, 95], [35, 25, 60]], top: [[255, 90, 200]] },
  { id: 'gold', name: 'Neon Gold', chips: 21, hair: [[255, 225, 90], [215, 155, 25]], trousers: [[255, 205, 70], [205, 145, 20]], top: [[255, 245, 185]] },
  { id: 'sunrise', name: 'Sunrise', chips: 28, hair: [[255, 120, 60], [215, 60, 40]], trousers: [[255, 215, 90], [225, 160, 40]], top: [[255, 230, 200]] },
  { id: 'storm', name: 'Storm', chips: 36, hair: [[200, 240, 255], [110, 170, 255]], trousers: [[70, 85, 120], [45, 55, 85]], top: [[120, 230, 255]] },
  // The Endless colour: not unlocked by data chips, but by gold chips in one Endless run.
  { id: 'endless', name: 'Endless', chips: 0, endless: true, hair: [[255, 240, 140], [235, 180, 40]], trousers: [[40, 30, 60], [20, 14, 34]], top: [[255, 211, 79]] },
];

function styleUnlocked(style, total = totalChipsFound()) {
  if (style.endless) return endlessColourUnlocked();
  return total >= style.chips;
}

// The picture (texture) name for a style.
function runnerTextureFor(style) {
  return style.id === 'classic' ? 'runner' : 'runner-' + style.id;
}

// The runner picture to use now: the chosen style, if it's unlocked (otherwise Classic).
function currentRunnerTexture() {
  const style = RUNNER_STYLES.find((s) => s.id === loadSettings().runnerStyle);
  return style && styleUnlocked(style) ? runnerTextureFor(style) : 'runner';
}

// Make a recoloured copy of the runner's sprite sheet for every style (once, when the game starts).
function makeRunnerStyleTextures(scene) {
  const image = scene.textures.get('runner').getSourceImage();
  RUNNER_STYLES.forEach((style) => {
    const key = runnerTextureFor(style);
    if (key === 'runner' || scene.textures.exists(key)) return;

    // Which colour turns into which.
    const swaps = new Map();
    Object.keys(RUNNER_PARTS).forEach((part) => {
      if (!style[part]) return;
      RUNNER_PARTS[part].forEach((from, i) => swaps.set(from.join(','), style[part][i]));
    });

    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const picture = context.getImageData(0, 0, canvas.width, canvas.height);
    const px = picture.data;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] === 0) continue;
      const to = swaps.get(px[i] + ',' + px[i + 1] + ',' + px[i + 2]);
      if (to) [px[i], px[i + 1], px[i + 2]] = to;
    }
    context.putImageData(picture, 0, 0);

    scene.textures.addSpriteSheet(key, canvas, { frameWidth: 80, frameHeight: 80 });
    scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
  });
}

// For the automatic checks (run with node).
if (typeof module !== 'undefined') module.exports = { RUNNER_STYLES, RUNNER_PARTS };
