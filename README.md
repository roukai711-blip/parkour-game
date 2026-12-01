# Neon Rooftops (parkour-game)

A 2D side-view parkour runner for kids aged 8–10, built with [Phaser](https://phaser.io).
See [docs/game-design.md](docs/game-design.md) for the full design.

## Project layout

| File / folder | What it is |
|---|---|
| `index.html` | The web page. It loads Phaser and then our game code. |
| `src/` | Our game code. `config.js` holds the settings, `input.js` the controls, `scenes/` the screens, and `main.js` starts the game. |
| `lib/phaser.min.js` | A copy of the Phaser toolkit (version 3.90.0, MIT licence, see `lib/phaser-LICENSE.md`). |
| `manifest.webmanifest` | "Install" settings: name, icon, full screen and landscape when added to a phone's home screen. |
| `icons/` | The home screen icon in three sizes. |
| `docs/` | Design documents. |
| `steps/` | A playable copy of the game after each build step, plus a page listing them all. |
| `tools/snapshot.js` | Saves a step's copy into `steps/` (`node tools/snapshot.js 02`). |

## Playing it on your computer

Open `index.html` in a web browser (double-click it).

## Links

- Play: https://roukai711-blip.github.io/parkour-game/
- Every build step: https://roukai711-blip.github.io/parkour-game/steps/

## Build progress

- [x] Step 1: Hello, neon city
- [x] Step 2: A box that runs and jumps
- [x] Step 3: Slide
