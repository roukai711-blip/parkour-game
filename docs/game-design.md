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

**1B. How learning fits in:** _still to decide._
