# Parkour Game: Design Document

This document records every design decision for the game, and why it was made.
It's written in plain language so anyone can follow it.

**Status:** Version 1 is built and playtested. Version 2: wall-jumps are done (see the end of this document).

## At a glance

A **2D side-view parkour runner** for kids aged **8–10**, played in a web browser on phones
and computers. A free-runner sprints automatically across the rooftops of a **neon night
city**, jumping, sliding and vaulting to dodge **security robots and drones**. Calm
**rooftop checkpoints** ask **maths and general-knowledge questions** (3 choices) and
let you **pick a reward**. Each level has a **break-in puzzle** (picked at random) where the runner
picks a lock or hacks a door. You have 3 hearts, and when you're down, you can **answer a
question to get back up**. There are **3 rule-generated levels** of about 3 minutes each,
and the game is built with **Phaser** and hosted free on **GitHub Pages**.

---

## Fixed constraints

- Plays on **mobile (touch screen)** and **computer (keyboard and mouse)**.
- **Free only:** free tools and free art and sound.
- Runs in a **web browser** and is hosted free on **GitHub Pages** (unless we decide otherwise).
- The **first version stays small** enough to actually finish. Extra features come later.

---

## 1. The core idea

### The vision (in my own words)

- **Inspiration:** something like a third-person *Mirror's Edge*, but "on rails". The
  game keeps you moving forward along a set path. You never fight enemies. You dodge
  them as they come at you and keep running.
- **Parkour is the heart of the game:** running, jumping, sliding, wall-jumping.
- **Mood:** just below fast and intense, with short calm moments to catch your breath.
- **Structure:** split into levels or areas, each about **3 minutes** long (changed from 5 after the first playtest).
- **Learning:** includes **maths or general-knowledge** questions for **kids**.

### Decisions

**1A. How the running works: side-view auto-runner with parkour moves** ✅

- You watch the character from the side as they run left to right **on their own** ("auto-run").
- The player's job is **timing**: tap or press at the right moment to jump, slide, vault or wall-jump.
- Enemies come at you from ahead (and maybe a chaser behind). You dodge them and never fight.
- *Similar to:* *Vector* and *Canabalt*.
- **Why:** it's the easiest style to build, so we're more likely to finish. Free 2D art is
  easy to find. The controls are only 2–3 buttons, which suits kids. It still gets the
  stylish parkour feel, even though it's a side view rather than a behind-the-back view
  like *Mirror's Edge*.
- *Other options considered:* a lane runner with the camera behind the player (closer to
  *Mirror's Edge*, but 3D and harder) and "big cinematic moves" (good to add later).

**1B. How learning fits in: calm checkpoint questions, plus three extras** ✅

- **Checkpoint questions:** now and then the running stops at a **safe rooftop
  checkpoint**. A question appears with answer buttons and **no time pressure**.
- **Sparse:** questions are spread thinly through the game, never constant. The game
  is a parkour game first.
- **Rewarding, and you choose the reward:** after a right answer, the player **picks**
  their reward (for example a shield, bonus points or an extra life). The exact rewards
  will be decided in Topic 5.
- **Puzzle break-ins:** some places are locked behind a short **mini-puzzle** (for example
  a memory card-matching game). While you solve it, the character is shown picking a
  lock or hacking a door panel. Solving it opens the way in.
- **Answer to get back up:** if you fail (for example by getting caught or falling), you
  can **answer a question to recover** and keep going instead of restarting.
- *Similar to:* *Prodigy Math* (the action pauses for questions).
- **Why:** this gives the game its "sprint, then breathe" rhythm. It's fair to kids who
  read slowly, works for both maths and general knowledge, and is the easiest option to build.
- *Other options considered:* choosing between a high and a low path to pick an answer
  (decided against, see Topic 5), and collecting floating answer tokens while running.
- *Notes for later:*
  - The puzzle is **picked at random from a list of puzzle types** (see "Break-in puzzles" in Topic 5).
  - We still need to decide **how many times** you can recover by answering (Topic 4).
  - We still need the **age range** of the kids, and whether questions are **maths,
    general knowledge or both**.

---

## 2. 2D or 3D, and the art style

**Decision: 2D, with a pixel-art character in front of silhouette-style backgrounds, in a neon night city** ✅

- **2D, side view.** No 3D models.
- **Characters** (the runner, enemies, collectibles): **pixel art**, meaning retro-style art
  made of small visible squares. We'll use free ready-made characters that already have
  run, jump and slide animations.
- **Backgrounds:** **silhouettes** of a city skyline, which are dark shapes with little
  detail. They're layered so that the far layers scroll more slowly than the near ones.
  This trick is called **parallax**, and it makes a flat game feel deep.
- **Mood board (inspiration picture):** a neon night city.
  - Sky and distant buildings in **purples and pinks**.
  - Walkways and rooftops in **dark teal** with **glowing yellow edges**, so the places
    you can run on are always easy to see.
  - Small glowing lights and signs scattered around.
  - The picture is used for **inspiration only**. We won't copy it or use it in the game,
    because we don't know who made it or whether it's free to use.
- **Why:** pixel-art characters are the easiest kind to find for free with parkour animations.
  Silhouette backgrounds look stylish with very little art and keep the runner easy to
  see. The neon city also suits the break-in and hacking moments.
- *Things to keep simple in version 1:* flat rooftops and gaps only. **Slopes and stairs**
  (like the diagonal ramps in the inspiration picture) come later, because they make the
  movement code harder.
- *Other options considered:* pure silhouette, flat cartoon, and 3D seen from the side
  (too hard for a first game).

---

## 3. Controls

**Decision: swipe controls by default, with optional on-screen buttons in Settings** ✅

| Action | Mobile: swipe (default) | Mobile: buttons (optional) | Computer |
|---|---|---|---|
| Jump | Swipe up | Tap the **top** button | Up arrow, W or Space |
| Slide | Swipe down | Tap the **bottom** button | Down arrow or S |
| Answer questions, play break-in puzzles, menus | Tap (or swipe, for the arrow code) | Tap | Mouse click (or keyboard) |

- **Smart moves:** vaults and wall-jumps don't need their own buttons. Pressing **jump**
  in front of a low wall makes the character vault it, and next to a tall wall they
  wall-jump. This gives lots of parkour moves while the controls stay simple.
- **On-screen buttons** (chosen in Settings): two **small** buttons **stacked on the right side**
  of the screen (jump on top, slide below), so they're easy to reach with the right thumb
  while holding the phone.
  - *Tip for building:* make the area you can tap a little bigger than the drawn button,
    so small fingers don't miss.
- The game is played with the phone held **sideways (landscape)**, which suits a
  side-view runner.
- **Why:** swiping feels natural, like doing the moves yourself (as in *Vector*), and keeps
  the screen clear. Buttons are there for players who find swiping fiddly.
- *Other options considered:* a single jump button only (too little variety, because you
  can't slide).

---

## 4. The goal: winning, losing and progress

**Decision: reach the safehouse to win, and use hearts for mistakes** ✅

- **Winning a level:** reach the **safehouse** at the end, about 3 minutes in.
- **Progress:** finishing a level **unlocks the next one**.
- **Hearts:** you have **3 hearts**.
  - Bumping into an enemy or obstacle costs **1 heart**. You then flash for a moment and
    can't be hit again straight away, which is fairer because one mistake can't take
    all your hearts at once.
  - Losing all 3 hearts, or **falling off a roof**, means you're **down**.
- **Checkpoints:** the rooftop question spots are also checkpoints. You never have to
  restart a whole level, only the current section.
- **Getting back up (revive):**
  - When you're down, you get **one chance per section** (the part between two checkpoints)
    to answer a question.
  - **Right answer:** you get straight back up where you fell, with **hearts refilled**.
  - **Wrong answer, or going down a second time in the same section:** you go back to the
    last checkpoint.
- **No stars or level ratings** for now.
- **Why:** hearts are forgiving for kids and easy to build, and they give the rewards a real
  use. The revive limit keeps failing meaningful, so the game still has a challenge.
- *Other options considered:* one hit and you're down (too harsh), and a chaser behind
  you (exciting, but more work, so an idea for later). Stars were also considered and
  turned down for now.

---

## 5. Main mechanics and features (version 1)

**Decision: keep version 1 small, with just the core loop** ✅

### In version 1
- **Auto-run:** the character runs forward on their own.
- **Jump**, **slide**, and **vault** (a smart move: jump in front of a low wall to vault it).
- **3 hearts**, plus enemies and obstacles to dodge.
- **Rooftop checkpoints** with a question.
- **One break-in per level.** It's the locked door into the next area, and the character is
  shown lockpicking or hacking while you solve it. The puzzle is **picked at random** from
  the list below.
- **Revive by answering a question** (one chance per section).
- **Settings:** choose swipe controls or on-screen buttons.

### Break-in puzzles (added after the first review) ✅
Each break-in **randomly picks** one puzzle type from a list. The same type is never picked
twice in a row, so it always feels fresh.

**Version 1 has 3 puzzle types:**

| Puzzle | How it plays | Similar to |
|---|---|---|
| **Memory match** | Flip cards to find the matching pairs. | Classic card-matching game |
| **Arrow code** | A sequence of arrows (↑ ↓ ← →) appears. Enter them in order by **swiping** or with the **arrow keys**. A mistake resets the code. | Helldivers 2's directional codes |
| **Vibrating lockpick** | Slowly rotate a lockpick. Near the sweet spot the lock **shakes** more, a **sound** gets stronger, and the phone **vibrates**. Stop in the right spot to open it. | *Skyrim* and *Fallout* lockpicking |

- **About vibration:** iPhones don't let web pages vibrate the phone, and computers can't
  vibrate at all. So the lockpick must be fully playable through **screen shake and
  sound**, with vibration as an extra on Android phones.
- **Puzzle types to add later** (new types can join the random list at any time):
  - **Keypad code:** type a number code on a keypad. Learning bonus: the code can be
    the answer to a sum, for example "The code is 6 × 7". Similar to Helldivers 2's
    numeric activation codes. *First to add after version 1.*
  - **Dish align:** rotate a dial or satellite dish to point at the target direction.
    Similar to aiming Helldivers 2's radar dish.
- **Why:** random puzzles keep break-ins fresh, and the three types each feel different
  (thinking, quick fingers, patience).

### Rewards (5B)
After a right answer at a checkpoint, the player **chooses one**:
- **+1 Heart:** gives back a lost heart (up to the maximum of 3).
- **Shield:** a glowing bubble that blocks the next hit for free.

### Wrong answers at a checkpoint (5C)
- Get it wrong and you **get one more try with a different question**.
- If the second answer is right, you still get to choose your reward.
- If it's also wrong, you get **no reward**, but nothing bad happens. The correct answer is
  shown so the player still learns, and the game carries on.

### Saved for later (version 2 and beyond)
In rough order:
1. Wall-jumps (the first thing to add after version 1)
2. Collectibles (for example glowing data chips) and secret rooms behind break-ins
3. More rewards: slow-mo, magnet, extra revive
4. A chaser behind you
5. More puzzle types: keypad code (with a maths bonus) and dish align
6. Slopes and stairs
7. Rooftop hazards, such as crumbling roofs and electric puddles
8. Big cinematic moves

*Removed after the first playtest:* answer paths (choosing a high or low route to pick an
answer) and a swooping drone that dives down. The designer decided against both.

**Why:** a small version 1 means a finished, playable game sooner, and we can check that
the core rhythm (run, breathe, break in, run) is fun before adding more.

---

## 6. Levels, world and structure

### 6A. How levels are made

**Decision: the game generates levels from rules, using a fixed seed** ✅

- **Nobody designs levels by hand.** The game builds each level automatically
  from simple rules, for example:
  - gaps are never wider than the character can jump
  - there's always enough time to react between obstacles and enemies
  - later levels have more enemies, wider gaps and less space between obstacles
- **Same level every time:** each level has a fixed **seed**, a starting number for the
  randomness. The same seed always produces the same level, so level 1 is always the same
  level 1. Players can learn it and improve, which is fair.
- **Making a new level** means picking a new seed number and difficulty settings.
- **Why:** no hand-designing, fair and learnable levels, and new levels cost almost nothing.
- *Things to watch:* the rules will need playtesting and tuning so levels never feel
  unfair or repetitive.
- *Other options considered:* hand-built levels, levels built from hand-designed chunks,
  and fully random levels that change every play (unfair for kids, and harder to test).

### 6B. How many levels

**Decision: 3 levels in version 1** ✅

- All 3 are set in the neon city and get **harder** each time.
- Each has a different **sky colour** for variety: dusk, then midnight, then almost-dawn.
- About **9 minutes** of play in total.
- **Why:** enough to feel like a complete game with a difficulty curve, but small enough to
  playtest properly. More levels are cheap to add later, because levels are generated.

### 6C. The shape of a level

**Decision: evenly spaced breaks** ✅

```
START → run (~30 s) → ✅ Checkpoint + question
      → run (~30 s) → 🔓 Break-in (random puzzle)
      → run (~30 s) → ✅ Checkpoint + question
      → run (~30 s) → 🏠 Safehouse (level complete!)
```

- **2 questions and 1 puzzle per level**, with a calm moment about every 30–40 seconds.
- *Changed after the first playtest:* levels were about 5 minutes (1 minute of running per section) and felt too long, so each section is now about 33 seconds of running, making a level about 3 minutes.
- **Why:** it matches the mood of "just under fast and intense, with breaks of calm".
- There will also be a simple **level select screen** (a list of the 3 levels, with locked
  ones greyed out).
- *Other options considered:* putting the break-in at the end (breaking into the
  safehouse), and more checkpoints where only some ask a question.

---

## 7. Characters, enemies and obstacles

### 7A. The player character

**Decision: a human free-runner** ✅

- A city courier in a hoodie and sneakers with neon accents, leaping across rooftops.
- **Why:** it fits the parkour idea best (closest to *Mirror's Edge* and *Vector*), and free
  pixel-art human runners with run, jump and slide animations are the easiest to find.
- The exact look depends on which free character art we find.
- *Ideas for later:* a robot or a "cat burglar" as unlockable characters.

### 7B. Enemies

**Decision: two enemy types, one for each move** ✅

| Enemy | What it does | How to dodge |
|---|---|---|
| **Security robot** | Rolls along the rooftop toward you | **Jump** over it |
| **Hovering drone** | Flies toward you at head height | **Slide** under it |

- Touching either one costs **1 heart**. You never fight them, you only dodge.
- **Why:** it's clear and fair, because kids quickly learn that a robot means jump and a
  drone means slide. Robots and drones (rather than people) keep it kid-friendly.
- *Decided against (after the first playtest):* a swooping drone that dives down.

### 7C. Obstacles

**Decision: the core three, plus rooftops at different heights** ✅

| Obstacle | How to get past it |
|---|---|
| **Gap between rooftops** | **Jump.** Falling in means you're down. |
| **Low wall or air-conditioning unit** | **Jump** near it and the character **vaults** over automatically. |
| **Overhead pipe or neon sign** | **Slide** under it. |
| **Taller or shorter next building** | Drop down, or **jump up** to the next roof. |

- **Why:** each obstacle matches one move, so it's easy to learn. Different building
  heights make the city look real and the run more interesting.
- *Rule for the level generator:* every jump **up** to a taller building must always be
  reachable, and drops down must never be so big that they look unfair.
- *Idea for later:* hazards such as crumbling roofs and electric puddles.

---

## The learning questions

### Age range

**Decision: ages 8–10** ✅

- Questions suit kids aged about **8 to 10**: for example times tables, adding bigger numbers,
  simple fractions, and general knowledge like "What's the largest planet?"
- **Why:** kids this age read comfortably and are great at runner games.
- *Idea for later:* an Easy / Medium / Hard setting so the game suits roughly ages 6–12.

### Subjects

**Decision: maths and general knowledge, mixed together, with 3 multiple-choice answers** ✅

- Each question is randomly **maths** or **general knowledge**. *Changed later:* about **9 in 10** are general knowledge
  and 1 in 10 maths (it was 7 in 10 for a while). **No question is asked again until every one has been asked** (then they're
  all available again), and this is remembered in the browser, even after closing the game.
  Maths sums are made fresh, so the last 500 asked are remembered instead. Clear progress
  resets it.
- Every question shows **3 answer buttons**, one right and two wrong.
- **Maths questions are made automatically** by the computer (times tables, adding,
  subtracting, simple fractions). *Changed later:* adding and taking away never use a number
  with more than 2 digits (the keypad puzzle's sums follow the same rule). The two wrong answers are generated **close to** the
  right one (for example 7 × 8: 56, 54 or 63), so you can't guess just by spotting the
  odd one out.
- **General-knowledge questions** (space, animals, geography, science and so on) come from a
  written list of **about 60 questions**. Claude writes them during the build, and the
  designer reviews them to check they're accurate and suitable for 8–10 year olds.
- **Why:** variety keeps it fun, and maths means the questions never run out. Three
  choices are quick to read and easy to tap on a phone.
- *Idea for later:* a setting to choose Maths, General knowledge or Mixed.

---

## 8. Sound and music

### 8A. Music

**Decision: two tracks, one for running and one for calm moments** ✅

- **Style:** synthwave, an 80s-style electronic sound that suits the neon city.
- **Running track:** energetic, played while you run.
- **Calm track:** relaxed, played at checkpoints, questions and break-in puzzles.
- The music **fades smoothly** from one track to the other.
- A **mute/volume button** is always available.
- **Why:** the music follows the game's "fast, then calm" rhythm, for very little extra work.
- *Other options considered:* one track for everything (gets repetitive), and music that
  reacts as you play (too hard for version 1).

### 8B. Sound effects

**Decision: a full set (about 15 sounds)** ✅

| When | Sound |
|---|---|
| Moving | Jump, slide, vault, landing |
| Enemies | Robot whirr, drone buzz |
| Getting hurt | Getting hit (losing a heart) |
| Rewards | Choosing a reward, shield on, shield pop |
| Questions | Right answer, wrong answer |
| Break-in puzzles | Card flip, card match, arrow-code beep (right and wrong), lockpick turning and click, lock opening |
| Other | Level complete, menu button clicks |

- **Why:** every action gets feedback, which makes the break-ins feel "techy" and the
  questions feel rewarding. Sound effects are small and cheap to add.
- *Idea for later:* short encouraging voice clips ("Nice!", "Almost!").

---

## 9. Where free art and sound come from

**Decision: a mix, with the computer drawing the simple parts** ✅

| What | Where it comes from |
|---|---|
| Animated runner, security robot, hovering drone | **Downloaded** free pixel art (Kenney.nl, OpenGameArt.org, itch.io free section) |
| Running and calm music tracks | **Downloaded** free synthwave music (OpenGameArt.org, itch.io) |
| City skyline, rooftops, walls, pipes, neon signs | **Drawn by the game's code** as simple shapes in our exact neon colours |
| Sound effects | **Generated** with **jsfxr**, a free website that invents retro sounds in a click |
| Puzzle pieces (cards, arrows, lock and pick), buttons, icons | Downloaded (Kenney.nl) or drawn by code |

- **Licences:** we only use assets marked **CC0** (free to use however we like, no credit
  needed) or **CC-BY** (free, but we must credit the creator).
- We keep a **credits list** of where every asset came from, shown on a **Credits screen**.
- **Why:** everything matches the neon colour scheme, there's little art to hunt for, nothing
  has to be drawn by hand, and code-drawn rooftops work naturally with rule-generated levels.
- *Other options considered:* downloading everything (styles may not match), and making
  everything ourselves (far too slow).

---

## 10. Tech choice

**Decision: Phaser** ✅

- **Phaser** is a free toolkit made specifically for **2D games that run in a web browser**.
  It handles drawing, animation, touch and keyboard input, sound, and collisions (detecting
  when two things touch).
- The game is written in **JavaScript**, the language of web pages.
- It's hosted free on **GitHub Pages**, so anyone can play it from a link on a phone or computer.
- **The repository is public.** Free GitHub accounts can only use GitHub Pages with public
  repositories. Anyone can see the code, but only the owner can change it.
- **Why:** it's built for exactly this kind of game (2D, side view, in the browser, touch and
  keyboard). It loads quickly on phones and goes straight onto GitHub Pages, and it has
  lots of tutorials and examples.
- *Other options considered:* Godot (great editor, but its web games are large and slow to
  load on phones), plain JavaScript with no toolkit (too much to build from scratch), and
  Unity (doesn't work well in phone browsers).

---

## First version: build steps

Each step adds one small thing and ends with something you can **play and test** on both a
phone and a computer. We don't move to the next step until the current one works.

1. **Hello, neon city.** Set up the project and put a blank Phaser page with a purple night
   sky on GitHub Pages.
   *Test:* open the link on a phone and a computer, and both show the sky.
2. **A box that runs and jumps.** A simple box auto-runs along an endless flat rooftop.
   Jump with Space, the Up arrow, W or a swipe up.
   *Test:* the jump feels good on both devices.
3. **Slide.** Slide with the Down arrow, S or a swipe down.
   *Test:* swipes are read correctly, even quick or sloppy ones.
4. **Rule-made rooftops.** The level generator creates rooftops with gaps and different
   heights from a fixed seed. Falling into a gap restarts the run.
   *Test:* the same seed always gives the same rooftops, and every jump is possible.
5. **Obstacles.** Add low walls and air-conditioning units (jump near them to vault
   automatically) and overhead pipes and neon signs (slide under them).
   *Test:* each obstacle can always be passed with the right move.
6. **Enemies and hearts.** Add the security robot (jump over) and hovering drone (slide
   under). Add 3 hearts on screen, losing one when hit, with a short flash where you can't
   be hit again.
   *Test:* hits feel fair, and losing all hearts restarts the run.
7. **Make it look good.** Swap the boxes for downloaded pixel-art characters with
   animations. Draw the neon skyline with code in parallax layers (far buildings scroll more
   slowly), and give rooftops glowing yellow edges.
   *Test:* the runner is always easy to see, and the game runs smoothly on a phone.
8. **Checkpoints and maths questions.** Add rooftop checkpoints with an automatically made
   maths question and 3 answer buttons. A wrong answer gives one more try with a different
   question. If both are wrong, the right answer is shown. A right answer lets you choose
   **+1 Heart** or **Shield**.
   *Test:* the questions suit 8–10 year olds, and the shield blocks one hit.
9. **General-knowledge questions.** Add the list of about 60 general-knowledge questions,
   mixed randomly with maths. The designer reviews the list.
   *Test:* no wrong facts, and everything reads well for kids.
10. **Revive.** When you're down, answer a question to get back up with full hearts, once
    per section. Otherwise you go back to the last checkpoint.
    *Test:* reviving works once and can't be repeated within the same section.
11. **Break-in puzzles.** Add a locked door that **randomly picks** a puzzle (never the
    same type twice in a row). The runner is shown lockpicking or hacking while you play,
    and solving it opens the way. Build the puzzle types one at a time, testing each:
    - 11a. **Memory match**, and the random picker
    - 11b. **Arrow code** (swipes and arrow keys)
    - 11c. **Vibrating lockpick** (screen shake and sound, plus vibration on Android)

    *Test:* each puzzle is fun with a finger and with a mouse or keyboard, and the lockpick
    is solvable on an iPhone, which has no vibration.
12. **A complete level.** Put a full 5-minute level together: run, checkpoint, run,
    break-in, run, checkpoint, run, safehouse. Add a "Level complete!" screen.
    *Test:* the whole level can be played from start to finish, and it takes about 5 minutes.
13. **Three levels and level select.** Add 3 levels with their own seeds, increasing
    difficulty, and dusk, midnight and almost-dawn skies. Add a level select screen
    where finishing a level unlocks the next, and progress is saved in the browser.
    *Test:* progress is still there after closing and reopening the page.
14. **Menus and settings.** Add a title screen and a Settings screen with swipe or
    on-screen buttons (small, stacked on the right) and mute/volume.
    *Test:* the buttons are easy to hit with a thumb while holding the phone sideways.
15. **Music and sound.** Add the running and calm synthwave tracks with smooth fades, plus
    about 15 sound effects made with jsfxr.
    *Test:* sound starts properly on phones (phones only allow sound after the first tap).
16. **Credits and final polish.** Add the Credits screen for all downloaded assets.
    Playtest with real 8–10 year olds and adjust the speed, gaps and enemies based on
    what you see.
    *Test:* kids can finish level 1 without help and want to keep playing.

**Version 1 is done when all 16 steps work.** After that, start on the "Saved for later"
list in Topic 5, beginning with wall-jumps.

## First playtest (after version 1)

- **Everything worked well** on phone and computer, including the sounds and the lockpick
  vibration.
- Changed straight away: levels were too long, so they're now **about 3 minutes** instead
  of 5, and the end screen now counts **every** question (a wrong answer then a right one
  is "1 of 2").
- **It's a little boring so far.** The plan is to fix that with the version 2 add-ons
  from the "Saved for later" list, starting with wall-jumps.
- Two ideas were removed from the list: answer paths, and the swooping drone.

---

## Version 2, add-on 1: Wall-jumps

**Decisions** ✅

- **The move:** pressing **jump while touching a tall wall** kicks the runner up it. There's no
  new button: it's a smart move, like vaulting (as planned in Topic 3).
- **Up to two kicks per wall:** most walls need one kick. The tallest need a second press while
  still on the wall. Landing on the ground resets the kicks.
- **Two kinds of tall wall:**
  - **Tall buildings:** sometimes the next rooftop is much higher than a normal jump can reach.
    Jump across the (short) gap, hit its wall, and kick up onto the roof.
  - **Tall rooftop walls:** a tall wall stands on a rooftop. Kick up it and drop down on the
    other side, back on the same roof. You can also press jump while standing at its foot.
- **Sliding down:** touching a wall without kicking makes the runner slide slowly down it,
  which gives time to press jump.
- **Missing:** if you don't kick in time, you **lose a heart** (or your shield), then the runner
  **scrambles up automatically** and carries on. With no hearts left, you're down as usual.
- **Levels 2 and 3 only.** Level 1 stays as it is, for learning the basics. Level 3 has more
  wall-jumps than level 2, and taller walls that need two kicks.
- **Teaching:** the first tall wall in a run shows a tip: "Jump when you touch the wall!"
- *Why:* it adds a new, skilful move without new controls, and fits the rooftop city.
  Losing a heart and being helped up keeps it fair for 8–10 year olds.

**Build steps**

1. **The wall-jump move and tall rooftop walls.** Touching a wall: slide down slowly, and
   press jump to kick (up to twice). Missing costs a heart and helps you over. Tall rooftop
   walls appear in levels 2 and 3.
   *Test:* one and two kicks both work, with a finger and with the keyboard, and missing
   costs exactly one heart.
2. **Tall buildings.** The level generator sometimes makes the next roof much higher, with
   a short gap in front, in levels 2 and 3. Rules: every tall building can always be climbed
   with at most two kicks, from anywhere you could hit its wall.
   *Test:* every tall building can be climbed, and missing helps you up.
3. **Teaching and polish.** The "Jump when you touch the wall!" tip, dust where the runner
   kicks, a kick sound (made with jsfxr), and robot-player checks of levels 2 and 3.
   *Test:* a kid can work out wall-jumps from the tip alone.

**Added while building** (found by testing)
- No wall-jumps in the **first stretch of a level** (about 9 seconds), so you can get going first.
- The tip ("⬆ Tall wall! Jump when you touch it!") shows before **every** wall-jump until you've
  kicked up 3 walls. After that it stops, and it's remembered in the browser.
- Only one tip shows at a time, and the start-of-level hint makes way for it.
- Obstacles are always kept clear of where you land after a wall-jump, plus time to react, and you
  always land before the roof ends.

**Status:** Version 1 is built and playtested. Version 2: wall-jumps are done (see the end of this document).

---

## Version 2, add-on 2: Collectibles and secret rooms

**Decisions** ✅

- **Data chips, only a few, each one a small challenge:** about **10 per level**: 7 in tricky
  spots along the run, and 3 inside the level's secret room. Tricky spots include:
  - **high above a gap:** jump at the right moment
  - **just above a low wall:** the vault catches it
  - **under a pipe or sign:** slide to grab it
  - **on top of a tall wall** (levels 2 and 3): kick up to get it
- **Every chip can always be reached** with the right move, at the right moment.
- **Chips unlock runner colours.** Each chip counts **once, ever** (collecting it again on a replay
  doesn't count twice). Your total chips, saved in the browser, unlock new colour styles for the
  runner, chosen in a new **Style** menu. Each level shows the chips you've found, like "6 / 10".
- **Secret rooms: an optional secret door** in every level. Somewhere is a small glowing **hatch**
  in a rooftop. **Slide into it** to stop and break in (one of the three puzzles). Inside is a
  short, **safe bonus room** with the level's last 3 chips. Then you pop back out and carry on.
  To skip it, just run past.
- **All three levels** get chips and a secret room.
- *Why:* chips give a reason to replay and to take small risks. Colours are a reward kids can see.
  The secret door adds a "should I?" choice, without making anyone do an extra puzzle.

**Build steps**

1. **Chips.** The level generator places 7 chips in tricky spots, each checked to be reachable.
   Collecting them, a chip counter while running, and chips found per level (on the
   "Level complete!" and level select screens).
   *Test:* every chip can be reached, and each chip only counts once.
2. **Runner colours.** A Style menu on the title screen with colour styles, unlocked by
   total chips found. Eight styles: Classic (free), then Bubblegum 3, Lime 6, Ice 10, Sunset 14,
   Toxic 18, Shadow 22 and Neon Gold 28 chips. The last two need some secret-room chips.
   (Later changed for the tutorial, see add-on 3: 2, 4, 7, 10, 13, 17 and 21 of 23 chips.)
   *Test:* styles unlock at the right totals, and the chosen style shows in the game and is
   remembered.
3. **Secret rooms.** A glowing hatch in each level: slide into it, solve a puzzle, run through a
   short bonus room with 3 chips, and carry on. Running past skips it.
   *Test:* the room is easy to skip, its chips count, and you always come back out safely.
   *How it's built:* the hatch sits on an ordinary roof, away from the stops, with clear roof
   before it (from where you land: 0.7 s to see it and slide) and after it (1 s, to pop back out
   safely). Until you've found your first secret room, a tip points it out. Sliding into it starts
   a break-in puzzle; then you drop into a safe data vault (no gaps, nothing that hurts) with
   3 chips: one needs a jump at a glowing arrow, one needs a super jump from a bounce pad, and one
   needs another jump. The exit door puts you back on the roof just past the hatch. One visit per
   run; on a replay you can go in again, but chips still only count once.

## Version 2, add-on 3: Level 1 becomes the tutorial

After playing the first two add-ons: level 1 should be a short tutorial level.

**Decisions** ✅

- **Level 1 is the tutorial** (not a separate practice screen). It's shorter, about 1½ minutes:
  **one checkpoint, one break-in, then the safehouse.**
- **3 data chips** on the rooftops, and **no secret room** (the hatch starts in level 2).
- **Moves are introduced one at a time**, in this order: jump a gap, slide under a pipe, vault a
  low wall, jump a robot, slide under a drone. Each comes on its own, with plenty of room.
- **Slow-motion prompts:** just before the first of each, the game slows right down and a prompt
  says what to do. It matches your controls: "Swipe up to jump!" with swipes, "Tap ▲ to jump!"
  with the on-screen buttons (and "or press Space / ↑ / W" for keyboards). Do the move and the
  game speeds back up. If you wait, it stops completely at the last safe moment, so you **can't
  fail the first one**. If you already know the move and do it before the prompt, it doesn't appear.
- **Runner colours are re-balanced** for the new total of 23 chips (3 + 10 + 10): Bubblegum 2,
  Lime 4, Ice 7, Sunset 10, Toxic 13, Shadow 17, Neon Gold 21. Chips found in the old, longer
  level 1 no longer count (that level doesn't exist any more).
- *Why:* new players learn each move safely before it can cost a heart, and the first level is
  over quickly so you get to the "real" levels sooner.

**Build steps**

1. **Shorter level 1.** One checkpoint, one break-in and the safehouse; 3 chips; no hatch;
   obstacles introduced one kind at a time, in order. New unlock totals for the runner colours.
   *Test:* level 1 has the right stops, chips and order of obstacles, takes about 1½ minutes, and
   the colours can all still be unlocked.
2. **Slow-motion prompts.** The first gap, pipe, low wall, robot and drone in level 1 each get a
   slow-motion prompt that matches the controls, and the game waits at the last safe moment.
   *Test:* each prompt appears once, the right move ends it, you can't get hurt by the first one
   of each, and the prompts don't appear in levels 2 and 3.

## Version 2, add-on 4: Rooftop hazards (and better signs)

**Decisions** ✅

- **Signs and pipes stop floating.** Neon signs sit on top of a **metal archway** with two legs
  standing on the roof (you slide under the sign). Pipes get **little stands** on the roof. Some
  slide-under obstacles become a **laser tripwire** between two posts. These are new looks for
  the same obstacles, so the levels don't change.
- **New hazards, in levels 2 and 3 only** (the tutorial stays as it is). The first of each in
  level 2 gets a tip. They only go into **empty stretches of roof**, so the existing rooftops,
  obstacles and chips stay the same (and your saved chips still count).
  - **Electric puddles:** a crackling glowing patch on the roof. Running into it costs a heart;
    jump over it.
  - **Cracked roofs that give way:** cracks just past a gap, where you'd normally land. A moment
    after you land on them (about a quarter of a second) they break. Either jump late so you land
    past the cracks, or land and jump again straight away (a quick double hop).
  - **Roofs that collapse ahead:** a cracked patch in the middle of a roof shakes as you get close,
    then falls away, leaving a new gap to jump. There's always plenty of warning.
  - **Roofs crumbling behind you:** as you leap off some roofs, the edge behind you breaks off and
    tumbles down. It can't catch you (you never slow down); it's just for drama.
- **Falling through a crumbling roof is like falling into a gap:** you're down (answer a question
  to get back up, if your revive is ready).
- **Fairness rules** (checked automatically):
  - Cracked roofs after a gap: jumping late in the "when to jump" moment always lands you past the
    cracks, with at least the usual amount of time to press jump. No chip sits above that gap.
  - Collapsing roofs: always a fair jump, just like a normal gap, with nothing on the roof nearby.
  - Puddles: the same spacing rules as other obstacles.
- *Why:* the running felt a bit samey. These add new things to watch for and a new skill (the
  quick double hop), without making the early levels harder.

**Build steps**

1. **Archways, stands and lasers.** Signs on archways, pipes on stands, some slide-unders become
   laser tripwires.
   *Test:* nothing floats; the levels, obstacles and chips are exactly the same as before.
2. **Electric puddles.** Placed in empty stretches in levels 2 and 3; hitting one costs a heart.
   *Test:* puddles follow the spacing rules, can always be jumped, and nothing else moved.
3. **Crumbling roofs.** Cracked roofs that give way after a gap, roofs that collapse ahead, and
   edges crumbling behind you. Falling through means you're down.
   *Test:* every cracked roof can be cleared by jumping late or by a quick double hop; collapsing
   roofs always leave a fair jump; robot players finish levels 2 and 3.
   *What changed while building it:*
   - **"Collapse ahead" became "crumbling edges".** The levels are busy, and a hole in the middle of
     a roof needs a long empty stretch around it, which hardly ever exists. The end of a roof (before
     a gap) is always kept clear, so instead **the roof edge crumbles away as you get close**: the
     gap gets wider and you jump a little earlier. Same idea, and it fits fairly in many places.
   - **The quick hop is the fair way off a cracked landing.** You can press jump a little before
     landing (the jump buffer), any time in the quarter second before the cracks break, or just after
     (coyote time). That's about half a second, longer than the shortest "when to jump" moment. The
     roof after the cracks is kept clear, so the hop always lands safely.
   - Cracked roofs have a **pulsing orange edge**, so they stand out.
   - In levels 2 and 3, if you do fall into a hole, you slide down its far side, so you can
     wall-kick out (just like falling short at a gap).

## Version 2, add-on 5: Levels 4 and 5

**Decisions** ✅

- **Steadily harder.** Level 4, **"Sunrise"**: a bit faster and busier than level 3 (speed 385).
  Level 5, **"Neon Storm"**: the hardest (speed 410), with the most hazards, more two-kick walls
  and tighter jumps. Every jump, wall and hazard still follows the same fairness rules (checked
  automatically).
- **The look:** level 4 has a golden-orange sky with the sun coming up. Level 5 has a dark stormy
  sky with **rain and lightning flashes** (new effects).
- **Chips and secret rooms** like levels 2 and 3: 7 chips + a secret room with 3 more in each,
  so **43 chips** in the game. **Two new runner colours** to unlock with the extra chips.
- The level select screen fits 5 levels.

**Build steps**

1. **Two new levels.** Rules, seeds, skies, the level select screen for 5 levels, and two new
   runner colours.
   *Test:* every jump, wall and hazard in levels 4 and 5 is fair; robot players finish both; the
   new colours unlock at the right totals.
2. **The storm.** Rain and lightning flashes in level 5.
   *Test:* the storm shows only in level 5, never hides an obstacle for long, and runs smoothly on
   a phone.

## Version 2, add-on 6: More rewards

**Decisions** ✅

- **Five rewards** now. After a right answer at a checkpoint you **choose one of 3**, picked at
  random from the ones that would help you right now:
  - **+1 Heart** and **Shield** (as before)
  - **Slow-mo:** saved for later. An hourglass button appears (or press **E**): the game runs at
    **half speed for 5 seconds**. You can hold one at a time.
  - **Magnet:** until the **next checkpoint** (or break-in, or the safehouse), chips nearby fly to
    you. They still only count once.
  - **Extra revive:** a second "answer to get back up", kept until the **end of the level**. It's
    used after the section's normal revive.
- What you've earned is kept if you go back to a checkpoint.
- *Why:* more interesting choices at checkpoints, and help that suits different players.

**Build step**

1. **More rewards.** The 3-choice reward screen, slow-mo (button and E key), the magnet and the
   extra revive, with icons in the HUD.
   *Test:* each reward does what it says, lasts as long as it should, survives going back to a
   checkpoint, and only useful rewards are offered.

*Also, while testing:* every level is unlocked. *Later:* this became a **Testing: Unlock all levels** switch in Settings (on at first); `TESTING.showOption` in `src/config.js` hides it when testing is over.

## Version 2, add-on 7: Two new puzzles

**Decisions** ✅ (chosen by Claude, from the original plan in section 5; easy to change)

- **Keypad code:** "Door code = 6 × 7". Work out the sum and type the answer on a keypad
  (0–9, ⌫, OK), or with the keyboard's number keys, Backspace and Enter. The sums are
  multiplication (up to 12 × 12), adding and taking away (never more than 2 digits in either
  number), with answers from 10 to 199.
  **You can't get stuck:** a wrong code buzzes and clears; after 2 wrong tries a hint splits
  the sum into easier steps ("32 + 44 is the same as 32 + 40 + 4"); after 3 the code is shown.
- **Satellite dish:** a satellite drifts slowly across the sky. Turn the dish (drag, or ← →)
  to keep it pointed at the satellite: a signal bar fills while you're on it and slowly
  drains when you're not. Fill it to break in. (Different from the lockpick: you can see
  the target and have to *follow* it, instead of feeling for a hidden spot.)
- Both join the random list, so a break-in can be any of 5 puzzles, never the same twice
  in a row.

**Build step**

1. **Keypad and dish puzzles.**
   *Test:* every keypad sum's code is right (2 or 3 digits) and its hint adds up; both
   puzzles can be solved by tapping, dragging and the keyboard; all 5 types get picked.

## Version 2, add-on 8: The drone swarm (a chaser)

**Decisions** ✅ (the designer chose: a drone swarm, levels 2 to 5, game over if it catches you;
Claude chose how fast it catches up)

- **A drone swarm chases you** in levels 2 to 5 (not the tutorial).
- **Mistakes let it catch up:** a hit that costs a heart brings it a lot closer; going down
  (falling, or running out of hearts) brings it a lot closer again. A shield that blocks a hit
  doesn't count.
- **Running cleanly gets you away:** it slowly drops back again (about 8 seconds to make up for
  one hit).
- **It catches you after about 3 mistakes close together**, for example a hit, a fall and
  another hit within about 10 seconds. One slip on its own never gets you caught.
- **Checkpoints and break-ins shake it off** completely, so each section starts fresh. It
  waits while you answer questions, solve puzzles or are in the secret room.
- **If it catches you, it's game over:** "Caught!", then **Try again** (the level from the
  start) or **Levels**. Chips you found still count (they're saved as you find them).
- **Seeing it coming:** a red glow on the left of the screen grows as it gets closer, and when
  it's very close you can see the swarm buzzing behind you. The first time, a tip explains it.
- *Why:* the running felt a bit samey; a chaser makes every hit matter and adds excitement,
  while clean running (and checkpoints) always gives you room to breathe.

**Build step**

1. **The swarm.** Distance, catching up, dropping back, the warning glow and the swarm itself,
   and the game over screen.
   *Test:* robot players who don't make mistakes are never caught; one mistake never catches
   you; three quick mistakes do; checkpoints shake it off; "Try again" restarts the level.

**Changed after playtesting** (the designer's request): you could never get caught before going
down, because the swarm backed off too quickly. Now:
- **The swarm never backs off.** Mistakes add up over the whole level, even if you go back to a
  checkpoint. Only "Try again" (a fresh start) resets it.
- **New checkpoint reward, "Distract swarm":** sends it back to the start. Offered only once it has
  caught up a bit, and **always one of the 3 choices when it's close**.
- **Retuned:** a hit brings it 90 pixels closer and going down 120 (it starts 450 behind and
  catches you at 30). Running out of hearts once (3 hits + going down = 390) leaves it right
  behind you, and one more mistake after that catches you, unless you distract it.

## Version 2: playtest and polish pass

A tour of every screen on a phone-sized screen, then fixes:
- **"Level complete!"**: the chips line ran into the edge of the panel. It's now two rows ("Data
  chips this run" and "Data chips found in this level"), and the panel is a little wider.
- **Going down at the very start of a level** (while the controls hint is still showing): the hint
  overlapped the "Oops!" messages. Now it's hidden when you go down.
- **The ending:** finishing level 5 adds a **"The end ★"** button: a sunrise over the city, gentle
  fireworks, the runner in your colours, and your totals (chips found, colours unlocked, all best
  times added up), with Credits and Title screen buttons.
- **Version 2.0** on the title screen.
- **Difficulty:** level 2 brings in a lot at once (wall-jumps, tall buildings, lasers, puddles,
  crumbling roofs, the secret room and the swarm), so it now has 3 crumbling roofs instead of 5.
  Nothing else changed.

| Level | Speed | Running | Obstacles | Robots + drones | Tall walls | Tall buildings | Puddles | Crumbling roofs |
|---|---|---|---|---|---|---|---|---|
| 1 Learn the moves | 300 | 1.4 min | 12 | 5 | 0 | 0 | 0 | 0 |
| 2 Midnight | 330 | 2.3 min | 29 | 11 | 1 | 3 | 3 | 3 |
| 3 Almost dawn | 360 | 2.3 min | 32 | 14 | 4 | 4 | 4 | 4 |
| 4 Sunrise | 385 | 2.3 min | 36 | 18 | 4 | 3 | 6 | 9 |
| 5 Neon Storm | 410 | 2.3 min | 29 | 17 | 5 | 6 | 4 | 9 |

## Version 2, add-on 9: Big cinematic moves

**Decisions** ✅ (the designer said go ahead; Claude chose the details)

- **1 or 2 "big leap" spots per level**, at the most dramatic gaps: ones where the next roof is a
  big drop down. Level 1 has one too, after its checkpoint (once the moves have been learned).
- **The take-off edge has glowing yellow chevrons ››› painted on it**, showing where to jump.
- **Jump from the chevrons:** the game goes into **slow motion**, black **cinema bars** slide in at
  the top and bottom, the runner does a **front flip**, and "BIG LEAP!" flashes up. Land with a
  thump and a puff of dust, and everything snaps back to normal speed.
- **It doesn't change whether you make the jump:** it's the same gap and the same moment to jump
  as before (still checked by the fairness rules). It only changes how it looks and feels.
- No camera zoom: zooming would shrink the hearts and buttons too, so the cinema bars give the
  movie feel instead.

**Build step**

1. **Big leaps.** Picking the spots, the chevrons, and the slow-motion leap.
   *Test:* every big leap is at a normal, fair gap; robot players still finish every level; the
   leap only happens when you jump from the chevrons.

*As built:* the spots are picked by how dramatic they are (a big drop counts most, then a wide
gap); every level gets its most dramatic gap, and a second only if it's dramatic enough and far
enough away. "BIG LEAP!" appears in the bottom cinema bar, like a film caption, so it never
clashes with tips. The flip turns around the runner's middle.

## Version 2, add-on 10: Endless mode

**Decisions** ✅

- **An Endless run:** checkpoint after checkpoint (a question and a reward each time), with no
  break-ins and no end. How far can you go? Your **distance** is shown while you run, and your
  **best distance** is saved.
- **It starts like level 5** (speed 410, every kind of obstacle and hazard) and **gets harder after
  every checkpoint**: a bit faster (up to a top speed that's still fair on a phone) and busier
  (more obstacles, closer together, shorter moments to jump). Once it's as fast as it gets, it
  keeps getting a little busier, up to a limit.
- **A new layout every run.** The rooftops are built a section at a time, just ahead of you, with
  the same fairness rules as the levels (every jump, wall and hazard is always possible).
- **Failing:** going down when you can't get back up (your revive for this stretch is used and
  you have no extra revive, or you answer the revive question wrong) **ends the run**. So does the
  **drone swarm** catching you; it chases you as in levels 2 to 5, and "Distract swarm" can be
  offered at checkpoints.
- **Gold data chips** (a different colour) appear only in Endless. They count only towards a
  special **Endless runner colour**, and you need to collect enough **in a single run** that you
  must go well past the point where the run stops getting faster, so it's really hard.
- **Unlocking:** Endless unlocks when you finish level 5. The next time you reach the title
  screen (for example "The end ★" then "Title screen"), it says **"Endless unlocked!"**. While the
  testing switch is on, Endless is always open.

**Build steps**

1. **Endless mode.** Sections built as you go, getting harder after each checkpoint; the swarm;
   the run ending; distance and best distance; the Endless button; unlocking and the title message.
   *Test:* every generated section follows the fairness rules, even at the hardest settings; robot
   players run far into a run; the run ends when it should; the best distance is saved.
2. **Gold chips and the Endless colour.**
   *Test:* gold chips can always be reached; the colour unlocks only after collecting enough in one
   run.

*As built:* one gold chip per section (in the same tricky spots as ordinary chips). The Endless
colour (gold hair and top, dark trousers) needs **18 gold chips in one run**: the run reaches its
hardest settings at checkpoint 14, so you have to keep going well past that (about 9 minutes of
running). Gold chips don't count towards the other colours.

## Version 2, add-on 11: The intro ("The heist call")

**Decisions** ✅

- A **30-second intro** before the title screen, built from the game's own pixel art and neon
  (no new downloads):
  - **0–6 s:** black screen, rain. Typewriter text: *"Neon City. 11:58 PM."*
  - **6–14 s:** the camera slowly rises from a dark street, past lit windows and neon signs, up
    to the rooftops and the skyline.
  - **14–20 s:** a security drone sweeps a red searchlight across a rooftop; a robot rolls past.
    *"The data vaults are locked tight."*
  - **20–26 s:** the runner (in your chosen colour) lands on the edge, looks out, and sprints;
    cinema bars slide in for one slow-motion leap across a gap.
  - **26–30 s:** **NEON ROOFTOPS** flickers on like a neon sign, letter by letter, then the title
    screen.
- **It plays every time** the game opens. **The very first time it can't be skipped**; after that,
  a tap, click or key press skips it ("Tap to skip ›").
- *Why:* sets the scene (a neon city, locked data vaults, a runner breaking in) and gives the
  music time to load.

## Version 2: more general-knowledge questions

- **62 new questions** (reviewed by the designer) in new topics: History, Art & Music, Food,
  Sport, Words, Nature and Technology, plus more Geography. **123 in all.**
- **Maths is now about 1 question in 10** (the designer's request).
- With no repeats until every question has been asked, that's about 135 questions (around 30
  levels) before any general-knowledge question comes round again.

## Version 2, add-on 12: Difficulty, and an Endless leaderboard

**Decisions** ✅

- **Easy / Normal / Hard**, chosen on the level select (Normal is the game as it was):
  - **Easy:** the whole game runs **15% slower**, and you have **4 hearts**.
  - **Hard:** the whole game runs **10% faster**, and you have **2 hearts**.
  - Questions and the swarm's rules don't change. (The game world itself is slowed down or sped
    up, so every jump arc, gap and hazard keeps exactly the same shape: still fair, and the levels
    and chips are the same.) The swarm starts one hit further back on Easy (one hit closer on
    Hard), so running out of hearts still leaves it just behind you, as on Normal.
- **Endless keeps a separate best for each difficulty**, and a **leaderboard**: before each run you
  **enter your name**; the top 10 runs for each difficulty are kept on this device, shown before
  the run and on the "Run over!" screen. The Endless colour (gold chips) needs Normal or Hard.

**Build step**

1. **Difficulty and the Endless leaderboard.**
   *Test:* Easy and Hard change the game speed and hearts (and nothing else); robot players finish
   levels on Easy and Hard; names and distances are saved to the right leaderboard.

## Version 2, add-on 13: Slopes and stairs

**Decisions** ✅ (the designer said go ahead; Claude chose the details)

- **Going down:** wherever a roof already steps straight down onto a lower one (no gap, a drop of
  40–100 pixels), the join becomes a **slope** or **stairs** leading down. You don't need to do
  anything: the runner follows them.
- **Going up:** some roofs get a **ramp or stairs up** to a **raised take-off ledge** just before a
  gap. The runner climbs automatically and jumps from the top, so the jump feels different.
  Only where it's still fair: the whole "when to jump" moment is on the raised ledge, the jump
  from there is fair, and there's still time to react after landing.
- **Levels 2 to 5 and Endless** (the tutorial stays flat). The rooftops, obstacles and chips stay
  where they are (only those joins and edges change shape), so saved chips still count.
- *Why:* the last item on the original wish list: it makes the rooftops less flat and changes how
  some jumps feel.

**Build step**

1. **Slopes and stairs.** The generator picks the spots; the runner follows slopes and climbs
   steps; they're drawn with the city's facade and glowing edges.
   *Test:* every slope, stair and ramp follows the rules above; robot players finish every level
   (jumping early, in the middle and late) without falling through or getting stuck.

## Version 2: a lava test level

- A **test level** to try out a new theme: **Lava** ("Molten (test)"), played from a **🌋 Lava (test)**
  button on the level select while the testing switch is on.
- Rules like level 3 (wall-jumps, lasers, crumbling roofs, slopes and ramps, the swarm, a secret
  room), with **8 lava pools** and **8 crumbling roofs**.
- The look: a red-hot sky and city, a **glowing, rolling lava sea** at the bottom (seen in the gaps),
  **embers** drifting up, and **lava pools** (bubbling) instead of electric puddles. Falling in says
  "Don't fall in the lava!".
- Kept apart from levels 1 to 5 (`TEST_LEVELS` in `src/levels.js`): finishing it doesn't unlock
  anything or save a best time, and its chips don't count towards runner colours. If it's a hit, it
  can become a real level 6.

*Changed after playtesting:* the lava now fills **every gap up to the lower of the two rooftops**
either side, so each jump is clearly over the lava. Touching it is like falling into a gap (a
little deeper is allowed while you're against a wall, so you can still wall-kick out after falling
just short). Broken crumbling roofs fill with lava too.
