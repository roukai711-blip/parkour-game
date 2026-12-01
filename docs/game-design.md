# Parkour Game: Design Document

This document records every design decision for the game, and why it was made.
It's written in plain language so anyone can follow it.

**Status:** Design in progress. No code has been written yet.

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
- **Structure:** split into levels or areas, each about **5 minutes** long.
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
  (could be added later as an occasional bonus), and collecting floating answer tokens
  while running.
- *Notes for later:*
  - Version 1 should include **only one** puzzle type (memory). More can come later.
  - We still need to decide **how many times** you can recover by answering (Topic 4).
  - We still need the **age range** of the kids, and whether questions are **maths,
    general knowledge or both**.
