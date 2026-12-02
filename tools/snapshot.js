// Saves a playable copy of the game as it is right now into steps/NN/,
// then rebuilds steps/index.html (the page that links to every step).
//
// Usage (from the project folder):   node tools/snapshot.js 02
//
// The copies share the one Phaser file in lib/ (it never changes), but get their
// own copy of everything else, so later steps can't break earlier ones.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const STEPS_DIR = path.join(ROOT, 'steps');

// Every build step from docs/game-design.md, in order.
const STEPS = [
  ['01', 'Hello, neon city', 'A blank Phaser page with a purple night sky.'],
  ['02', 'A box that runs and jumps', 'Auto-run along an endless flat rooftop. Jump with Space, Up, W or a swipe up.'],
  ['03', 'Slide', 'Slide with Down, S or a swipe down.'],
  ['04', 'Rule-made rooftops', 'Rooftops with gaps and different heights, made from a seed. Falling restarts the run.'],
  ['05', 'Obstacles', 'Low walls and air-conditioning units to vault, pipes and neon signs to slide under.'],
  ['06', 'Enemies and hearts', 'Security robots to jump, drones to slide under, and 3 hearts.'],
  ['07', 'Make it look good', 'Pixel-art characters and a parallax neon skyline.'],
  ['08', 'Checkpoints and maths questions', 'Rooftop checkpoints with a maths question and a reward.'],
  ['09', 'General-knowledge questions', 'About 60 general-knowledge questions mixed with maths.'],
  ['10', 'Revive', 'Answer a question to get back up, once per section.'],
  ['11a', 'Break-in: memory match', 'A locked door with a memory-match puzzle.'],
  ['11b', 'Break-in: arrow code', 'Adds the arrow-code puzzle.'],
  ['11c', 'Break-in: vibrating lockpick', 'Adds the lockpick puzzle.'],
  ['12', 'A complete level', 'A full 5-minute level from start to safehouse.'],
  ['13', 'Three levels and level select', 'Three levels, saved progress, and a level select screen.'],
  ['14', 'Menus and settings', 'A title screen and Settings (swipe or buttons, volume).'],
  ['15', 'Music and sound', 'Synthwave music and sound effects.'],
  ['16', 'Credits and final polish', 'A Credits screen and final tuning.'],
];

// Copy a file or a whole folder.
function copy(from, to) {
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true });
}

function snapshot(id) {
  if (!STEPS.find((s) => s[0] === id)) throw new Error('Unknown step: ' + id);
  const dest = path.join(STEPS_DIR, id);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });

  copy(path.join(ROOT, 'src'), path.join(dest, 'src'));
  // Copy the assets, except the music: it's big (5 MB) and never changes, so every
  // copy shares the one in assets/music/ (like the Phaser file in lib/).
  copy(path.join(ROOT, 'assets'), path.join(dest, 'assets'));
  fs.rmSync(path.join(dest, 'assets', 'music'), { recursive: true, force: true });
  const audioFile = path.join(dest, 'src', 'audio.js');
  if (fs.existsSync(audioFile)) {
    const audio = fs.readFileSync(audioFile, 'utf8').replace('`assets/music/', '`../../assets/music/');
    fs.writeFileSync(audioFile, audio);
  }

  // The page itself: point it at the shared Phaser file and icons, and leave out
  // the "install as an app" settings (only the main game should install).
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  html = html
    .replace('src="lib/', 'src="../../lib/')
    .replace(/href="icons\//g, 'href="../../icons/')
    .replace(/^.*rel="manifest".*\n/m, '')
    .replace('<title>Neon Rooftops</title>', `<title>Neon Rooftops: step ${id}</title>`);
  fs.writeFileSync(path.join(dest, 'index.html'), html);
}

function buildIndex() {
  const rows = STEPS.map(([id, title, about]) => {
    const ready = fs.existsSync(path.join(STEPS_DIR, id, 'index.html'));
    return ready
      ? `<li><a href="${id}/"><span class="num">${id}</span><span class="t">${title}</span><span class="a">${about}</span></a></li>`
      : `<li class="soon"><div><span class="num">${id}</span><span class="t">${title}</span><span class="a">Coming soon</span></div></li>`;
  }).join('\n      ');

  const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Neon Rooftops: build steps</title>
    <link rel="icon" type="image/png" href="../icons/icon-192.png" />
    <style>
      body { margin: 0; background: linear-gradient(#140a2e, #3b1650) fixed; color: #fff;
             font-family: Arial, sans-serif; padding: 24px 16px 48px; }
      main { max-width: 720px; margin: 0 auto; }
      h1 { color: #ff4fd8; text-shadow: 0 0 12px #ff4fd8; margin: 0 0 4px; }
      p { color: #d9c9f0; margin: 0 0 20px; }
      p a { color: #4ff3ff; }
      ol { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
      li a, li div { display: grid; grid-template-columns: 52px 1fr; gap: 2px 12px; padding: 12px 14px;
             border-radius: 10px; background: rgba(15, 59, 68, 0.75); border: 1px solid #1d6470;
             text-decoration: none; color: inherit; }
      li a:hover, li a:focus { border-color: #ffe14f; box-shadow: 0 0 10px rgba(255, 225, 79, 0.4); }
      .num { grid-row: span 2; font-size: 22px; font-weight: bold; color: #ffe14f; align-self: center; }
      .t { font-weight: bold; color: #4ff3ff; }
      .a { color: #c8d8e0; font-size: 14px; }
      .soon { opacity: 0.45; }
    </style>
  </head>
  <body>
    <main>
      <h1>Neon Rooftops: build steps</h1>
      <p>A playable copy of the game after each build step. <a href="../">Play the latest version</a></p>
      <ol>
      ${rows}
      </ol>
    </main>
  </body>
</html>
`;
  fs.writeFileSync(path.join(STEPS_DIR, 'index.html'), page);
}

const ids = process.argv.slice(2);
ids.forEach(snapshot);
buildIndex();
console.log('Saved steps:', ids.join(', ') || '(none)', '- index rebuilt.');
