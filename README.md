# Neon Rooftops (parkour-game)

A 2D side-view parkour runner for kids aged 8–10, built with [Phaser](https://phaser.io).
See [docs/game-design.md](docs/game-design.md) for the full design.

## Project layout

| File / folder | What it is |
|---|---|
| `index.html` | The web page. It loads Phaser and then our game code. |
| `src/` | Our game code. `config.js` holds the settings, `levelgen.js` builds levels from a seed, `levels.js` lists the levels, `progress.js` saves which levels are unlocked, `settings.js` saves the settings, `audio.js` plays the music and sounds, `runner.js` is the runner, `city.js` draws the rooftops, `obstacles.js` the obstacles, `enemies.js` the robots and drones, `puzzles/` holds the break-in puzzles, `questions.js` makes the maths questions and mixes in the general-knowledge ones from `knowledge.js`, `input.js` reads the controls, `ui.js` has the shared buttons, `scenes/` holds the screens, and `main.js` starts the game. |
| `tests/` | Automatic checks, run with Node.js. |
| `assets/` | Art, music and sound effects. `assets/CREDITS.md` lists where each one comes from. |
| `lib/phaser.min.js` | A copy of the Phaser toolkit (version 3.90.0, MIT licence, see `lib/phaser-LICENSE.md`). |
| `manifest.webmanifest` | "Install" settings: name, icon, full screen and landscape when added to a phone's home screen. |
| `icons/` | The home screen icon in three sizes. |
| `docs/` | Design documents. |
| `steps/` | A playable copy of the game after each build step, plus a page listing them all. |
| `tools/make-sounds.js` | Makes the sound effects (`node tools/make-sounds.js`). |
| `tools/snapshot.js` | Saves a step's copy into `steps/` (`node tools/snapshot.js 02`). |

## Playing it on your computer

Open `index.html` in a web browser (double-click it).

## Testing

The level generator, the questions and the puzzle picker have automatic checks. With [Node.js](https://nodejs.org) installed, run:

```
node tests/levelgen.test.js
node tests/questions.test.js
```

To try a different level layout in the browser, add `?seed=` and a number to the address, for example `index.html?seed=7`.

## Links

- Play: https://roukai711-blip.github.io/parkour-game/
- Every build step: https://roukai711-blip.github.io/parkour-game/steps/

## Build progress

- [x] Step 1: Hello, neon city
- [x] Step 2: A box that runs and jumps
- [x] Step 3: Slide
- [x] Step 4: Rule-made rooftops
- [x] Step 5: Obstacles
- [x] Step 6: Enemies and hearts
- [x] Step 7: Make it look good
- [x] Step 8: Checkpoints and maths questions
- [x] Step 9: General-knowledge questions
- [x] Step 10: Revive
- [x] Step 11a: Break-in: memory match
- [x] Step 11b: Break-in: arrow code
- [x] Step 11c: Break-in: vibrating lockpick
- [x] Step 12: A complete level
- [x] Step 13: Three levels and level select
- [x] Step 14: Menus and settings
- [x] Step 15: Music and sound
