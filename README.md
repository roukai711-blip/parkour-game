# Neon Rooftops (parkour-game)

A 2D side-view parkour runner for kids aged 8–10, built with [Phaser](https://phaser.io).
A free-runner sprints across the rooftops of a neon night city, dodging security robots
and drones. Calm rooftop checkpoints ask maths and general-knowledge questions, and each
level has a break-in puzzle. See [docs/game-design.md](docs/game-design.md) for the full design.

- **Play:** https://roukai711-blip.github.io/parkour-game/
- **Every build step, playable:** https://roukai711-blip.github.io/parkour-game/steps/

## How to play

| | Phone (held sideways) | Computer |
|---|---|---|
| Jump (and vault low walls, and wall-jump up tall walls) | Swipe up, or the ▲ button | Space, ↑ or W |
| Slide | Swipe down, or the ▼ button | ↓ or S |
| Answer questions, menus | Tap | Click, or 1 / 2 / 3, or arrow keys + Enter |
| Pause | II button (top right) | Esc or P |

Swipe or on-screen buttons are chosen in **Settings** on the title screen.

- **Dodge:** jump over robots, slide under drones. Jump near low walls to vault them, and slide under pipes and signs.
- **Wall-jumps (levels 2 to 5):** press jump when you touch a tall wall to kick up it. The tallest walls need a second kick.
- **Data chips:** levels 2 to 5 each hide 7 glowing chips in tricky spots on the rooftops (high above a gap, just above a low wall, under a pipe, on top of a tall wall), and 3 more in a secret room. Level 1 has 3. Each chip counts once, ever.
- **Runner style:** chips unlock new runner colours (at 2, 4, 7, 10, 13, 17, 21, 28 and 36 chips). Choose one with **Style** on the title screen.
- **Slide under** pipes (on stands), neon signs (on archways) and, in levels 2 to 5, red laser fences.
- **Electric puddles** (levels 2 to 5): glowing, crackling patches on the roof. Jump over them, or lose a heart.
- **Crumbling roofs** (levels 2 to 5): cracked roofs (with a pulsing orange edge) just past a gap break a moment after you land, so jump again quickly. Some roof edges shake and crumble away as you get close, so jump a little earlier. Falling through is like falling into a gap. And sometimes the roof crumbles behind you, just for drama.
- **Secret rooms:** levels 2 to 5 each have a glowing hatch in one rooftop. Slide into it, break in, and run through a secret room with 3 more chips (jump at the arrows, and jump on the bounce pad for a super jump). Or just run past.
- **3 hearts:** hitting something costs one. Falling or losing all your hearts means you're down.
- **Revive:** once per section, answer a question to get back up. Otherwise you go back to the last checkpoint.
- **Break-ins:** a random puzzle each time (never the same twice in a row): match the pairs, enter the arrow code, pick the lock, **work out the keypad code** (the code is the answer to a sum), or **aim the satellite dish** (keep it on the drifting satellite until the signal fills).
- **The drone swarm** (levels 2 to 5): it chases you, and it **never backs off**. Every hit lets it catch up, and going down lets it catch up more, for the rest of the level (even if you go back to a checkpoint). A red glow on the left shows how close it is. Running out of hearts once leaves it right behind you; one more mistake and it catches you: **game over**. To send it back, choose the **Distract swarm** reward at a checkpoint (it's always offered when the swarm is close).
- **Rewards:** a right answer at a checkpoint lets you choose one of 3 rewards: **+1 Heart**, **Shield** (blocks the next hit), **Slow-mo** (saved for later: tap ⏳ or press **E** for 5 seconds at half speed), **Magnet** (chips fly to you until the next stop) or **Extra revive** (one more get-back-up, until the end of the level), or, in levels with the swarm, **Distract swarm** (sends it back to the start). Only rewards that would help are offered.
- **Saving:** progress (levels finished, best times, data chips) and settings are saved in the browser on that device. **Settings → Clear progress** starts afresh (it asks first, and keeps your settings).
- **Lava (test):** a test level with a lava theme, on the level select while the testing switch is on. Nothing is saved from it.
- **Testing:** Settings has a **Testing: Unlock all levels** switch (on to start with), so every level can be played. When testing is over, set `TESTING.showOption` to `false` in `src/config.js`: the switch disappears and levels unlock the normal way again.
- **Level 1 is the tutorial:** run → checkpoint → run → break-in → run → safehouse (about 1½ minutes). The moves come one at a time: jump a gap, slide under a pipe, vault a wall, jump a robot, slide under a drone. The first of each comes with a slow-motion prompt ("Swipe up to jump!", or "Tap ▲ to jump!" with the on-screen buttons). The game waits at the last safe moment until you do it.
- **Levels 2 to 5:** run → checkpoint → run → break-in → run → checkpoint → run → safehouse (about 3 minutes).
- **5 levels:** Learn the moves, Midnight, Almost dawn, Sunrise and Neon Storm, each faster and busier than the last. Level 5 has rain and gentle lightning flashes (only in the sky, behind the city). Finishing one unlocks the next, and progress is saved in the browser.
- **Slopes and stairs** (levels 2 to 5 and Endless): some roofs slope or step down onto the next, and some have a ramp or stairs up to a raised ledge before a gap. The runner follows them by itself.
- **Big leaps:** at the most dramatic gaps, the take-off edge has glowing yellow chevrons ›››. Jump from them for a slow-motion leap with cinema bars and a front flip.
- **Difficulty** (top right of the level select): **Easy** (the whole game 15% slower, 4 hearts), **Normal**, or **Hard** (10% faster, 2 hearts).
- **Endless** (unlocked by finishing level 5): checkpoint after checkpoint, getting faster and busier each time, with a new layout every run. Going down with no revive left, or getting caught by the swarm, ends the run. Your best distance is saved. **Gold chips** appear only in Endless: collect **18 in one run** to unlock the secret **Endless** runner colour. Before each run you enter your name: the **top 10 runs for each difficulty** are kept on this device as a leaderboard.
- **The intro:** a 30-second scene before the title screen (rain, the camera rising past neon signs to the rooftops, a drone's searchlight, the runner's big leap, and the title flickering on). It plays every time; the first time it can't be skipped, after that a tap or key skips it.
- **The ending:** finish level 5 and press **The end ★** for a sunrise, fireworks and your totals for the whole game.

## Tuning after playtesting

When you watch kids play, these are the main numbers to change. All are in plain JavaScript files.

| If… | Change | Where |
|---|---|---|
| It's too fast / too slow | `runSpeed` for that level (300 = level 1) | `src/levels.js` |
| Levels are too long / too short | `SECTION_TIME` (seconds of running between stops; 33 makes a level about 3 minutes), or a level's own `sectionTime` | `src/levels.js` |
| A level has too few robots or too many walls | try another `seed` for that level, then check it with the tests | `src/levels.js` |
| Gaps are too wide | `gapMax` for that level | `src/levels.js` (default in `src/levelgen.js`) |
| Too many / too few obstacles and enemies | `thingChance` (0 to 1) and `thingSpacingTime` (seconds between them) | `src/levels.js` |
| Too many robots or drones compared with walls and pipes | `thingWeights` | `src/levels.js` (default in `src/levelgen.js`) |
| Jumps need more reaction time | `minJumpWindow` (seconds) | `src/levels.js` / `src/levelgen.js` |
| The jump is too high / floaty | `jumpSpeed`, `gravity` | `src/config.js` |
| Slides end too soon | `slideTime` | `src/config.js` |
| Vaulting is too fussy | `vaultReach` (how close to a wall a jump becomes a vault) | `src/config.js` |
| Getting hit feels unfair | `safeTimeAfterHit` (seconds of flashing) | `src/config.js` |
| Wall-jumps are too hard / too easy | `wallKickSpeed` (how high a kick goes), `wallMissTime` (seconds at a wall before it counts as a miss), `wallSlideSpeed` | `src/config.js` |
| Too many / too few tall walls, or too many two-kick walls | `tallWall` in `thingWeights`, `twoKickChance` (levels 2 to 5) | `src/levels.js` |
| Too many / too few tall buildings | `tallBuildingChance` (levels 2 to 5) | `src/levels.js` |
| Wall-jumps start too early in a level | `tallBuildingFrom` (pixels from the start) | `src/levelgen.js` |
| More / fewer chips, or closer together | `chipsOnRoute`, `chipSpacing` | `src/levelgen.js` |
| The tutorial: which obstacles come first, and the room after each | `thingOrder`, `introSpacingTime` | `src/levels.js`, `src/levelgen.js` |
| The tutorial's slow motion: how slow, and where each prompt starts and stops | `LESSON_SLOW`, `LESSON_REACH` | `src/lessons.js` |
| How many electric puddles, how wide, how far apart | `puddles` (in `src/levels.js`), `puddleWidth`, `puddleSpacing` | `src/levelgen.js` |
| Crumbling roofs: how many, how quickly they break | `landingCracks`, `edgeCracks` (in `src/levels.js`), `crackBreakTime`, `edgeShake`, `edgeCollapse` | `src/levelgen.js` |
| The storm in level 5: how heavy the rain is, how often the lightning | `STORM` | `src/storm.js` |
| Slow-mo: how slow and how long; the magnet's reach | `SLOWMO_SPEED`, `SLOWMO_TIME`, `MAGNET_REACH` | `src/scenes/RunScene.js` |
| The dish puzzle: how fast the satellite drifts, how long to hold on it | `DISH` | `src/puzzles/dish.js` |
| The keypad puzzle's sums | `makeKeypadCode` | `src/puzzles/keypad.js` |
| The drone swarm: how far behind it starts, how much each mistake lets it catch up, when "Distract swarm" is always offered | `SWARM` | `src/swarm.js` |
| Big leaps: how many per level, how far apart; how slow the slow motion is | `leaps`, `leapSpacing` (in `src/levelgen.js`), `LEAP` | `src/leaps.js` |
| More or less general knowledge (vs maths) | `KNOWLEDGE_SHARE` (0.9 = 9 in 10) | `src/questions.js` |
| Endless: starting speed, top speed, how quickly it gets harder | `ENDLESS`, `endlessRules` | `src/levels.js` |
| The intro's timings and words | the timeline in `create()` | `src/scenes/IntroScene.js` |
| Easy and Hard: how much slower or faster, how many hearts | `DIFFICULTY` | `src/config.js` |
| Slopes, stairs and ramps: how many ramps, how high | `shapes` (in `src/levels.js`), `rampsUp`, `rampRise` | `src/levelgen.js` |
| Runner colours, or how many chips unlock them | `RUNNER_STYLES` | `src/styles.js` |
| Where the secret hatch can go | `hatchFrom`, `hatchClearBefore`, `hatchClearAfter` | `src/levelgen.js` |
| The secret room's size, speed and bounce pad | `ROOM` | `src/scenes/SecretRoomScene.js` |
| The wall-jump tip shows for too long / too short | `WALL_KICKS_TO_LEARN` | `src/progress.js` |
| A question is wrong or unsuitable | edit, add or remove it | `src/knowledge.js` |
| A sound is annoying | change its seed or settings, then remake the sounds (see below) | `tools/make-sounds.js` |

After changing level rules, run `node tests/levelgen.test.js` to check every jump is still possible.

## Project layout

| File / folder | What it is |
|---|---|
| `index.html` | The web page. It loads Phaser and then the game code. |
| `src/` | The game code (see below). |
| `src/scenes/` | The screens: loading, title, level select, running, questions, break-ins, level complete, settings, pause, credits, and an invisible one that plays the music. |
| `src/puzzles/` | The break-in puzzles (memory match, arrow code, lockpick, keypad code, satellite dish) and the random picker. |
| `assets/` | Art, music and sound effects. `assets/CREDITS.md` lists where each one comes from. |
| `tests/` | Automatic checks, run with Node.js. |
| `tools/` | `make-sounds.js` makes the sound effects with jsfxr, and `snapshot.js` saves a step's copy into `steps/`. |
| `steps/` | A playable copy of the game after each build step, plus a page listing them all. |
| `lib/phaser.min.js` | The Phaser toolkit (version 3.90.0, MIT licence, see `lib/phaser-LICENSE.md`). |
| `manifest.webmanifest`, `icons/` | Lets phones install the game, opening full screen and sideways. |
| `.github/workflows/tag-steps.yml` | Tags each build step (`step-01`, `step-02`, …) when it's merged. |
| `docs/` | The design document. |

**Inside `src/`:**
- `config.js`: the settings (speeds, sizes, colours).
- `levelgen.js` and `levels.js`: build levels from a seed and list the 5 levels.
- `runner.js`, `city.js`, `obstacles.js`, `enemies.js`: the runner, rooftops, obstacles, robots and drones.
- `questions.js` and `knowledge.js`: the maths and general-knowledge questions.
- `progress.js` and `settings.js`: save progress and settings.
- `audio.js`: the music and sound effects.
- `input.js` and `ui.js`: the controls and the menu buttons.
- `main.js`: starts the game.

## Running it on your own computer

Browsers won't load the game's pictures and sounds from a page opened straight from your files, so use a tiny local web server. With [Python](https://www.python.org) installed, in the project folder run:

```
python3 -m http.server 8000
```

then open http://localhost:8000 in your browser.

## Remaking the sound effects

The sound effects are made with [jsfxr](https://sfxr.me). With Node.js installed, in the project folder run:

```
cd tools
npm install jsfxr@1.4.1
cd ..
node tools/make-sounds.js
```

## Testing

The level generator, the questions and the puzzle picker have automatic checks. With [Node.js](https://nodejs.org) installed, run:

```
node tests/levelgen.test.js
node tests/questions.test.js
node tests/styles.test.js
```

To try a different level layout in the browser, add `?seed=` and a number to the address, for example `…/parkour-game/?seed=7`. The seed is then shown in the top right.

## Build progress (version 1)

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
- [x] Step 16: Credits and final polish

**Next:** playtest with 8–10 year olds and tune (see above), then the "Saved for later" list in the design, starting with wall-jumps.
