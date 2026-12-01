// Neon Rooftops: enemies.
//   Security robot: rolls along the rooftop towards you. Jump over it.
//   Hovering drone: flies towards you at head height. Slide under it.
// You never fight them, you only dodge them.
//
// The level data says where you MEET each enemy. To make sure you always meet it
// right there, each enemy's position is worked out from how far away you are:
// the closer you get, the closer it gets to the meeting point.

// How high above the roof a drone's underside flies. Standing (56 tall) hits it;
// sliding (28 tall) passes underneath. It bobs up and down a little, but never low enough to hit a slide.
const DRONE_HEIGHT = 44;
const DRONE_BOB = 4;

class Enemies {
  constructor(scene, level) {
    this.scene = scene;
    this.speed = level.rules.runSpeed;
    this.makeTextures();
    this.spawner = new Spawner(
      level.things.filter((t) => t.enemy),
      (enemy) => this.make(enemy),
      (made) => made.picture.destroy()
    );
  }

  makeTextures() {
    if (this.scene.textures.exists('robot')) return;
    const g = this.scene.make.graphics({ add: false });

    // Security robot: a rounded body on two wheels, with a glowing red visor and an antenna.
    g.fillStyle(0x9aa6c4, 1).fillRect(19, 0, 2, 8);
    g.fillStyle(COLORS.enemyEye, 1).fillCircle(20, 2, 3);
    g.fillStyle(COLORS.robot, 1).fillRoundedRect(4, 7, 32, 24, 7);
    g.fillStyle(0x1a1f2e, 1).fillRoundedRect(8, 12, 24, 8, 4);
    g.fillStyle(COLORS.enemyEye, 1).fillRect(10, 14, 9, 4);
    g.fillStyle(0x2a3040, 1).fillCircle(11, 33, 7).fillCircle(29, 33, 7);
    g.fillStyle(0x9aa6c4, 1).fillCircle(11, 33, 2).fillCircle(29, 33, 2);
    g.generateTexture('robot', 40, 40);

    // Hovering drone: a body with a red eye, and two arms with spinning rotors (two pictures).
    for (const [key, blade] of [['drone-a', 18], ['drone-b', 8]]) {
      g.clear();
      g.fillStyle(0x9aa6c4, 1).fillRect(4, 6, 36, 3);
      g.fillStyle(0xd9e2ff, 0.85).fillRect(9 - blade / 2, 2, blade, 3).fillRect(35 - blade / 2, 2, blade, 3);
      g.fillStyle(COLORS.robot, 1).fillRoundedRect(10, 8, 24, 14, 6);
      g.fillStyle(COLORS.enemyEye, 1).fillCircle(15, 15, 4);
      g.generateTexture(key, 44, 24);
    }
    g.destroy();
  }

  make(enemy) {
    const key = enemy.type === 'robot' ? 'robot' : 'drone-a';
    const picture = this.scene.add.image(0, 0, key).setOrigin(0, 1).setDepth(DEPTH.enemies);
    return { picture, x: enemy.x, y: 0 };
  }

  // Move each enemy, given where the front of the runner is.
  // Returns the enemy the runner is touching, if any.
  update(cameraLeft, time, runnerBox) {
    this.spawner.update(cameraLeft - 400, cameraLeft + GAME_WIDTH + 300);
    let touching = null;

    for (const { item, made } of this.spawner.live) {
      // The enemy covers (speed of enemy / speed of runner) of the distance between
      // you and the meeting point, so you both arrive there together.
      const front = runnerBox.right;
      const toMeeting = item.x - front;
      const ratio = item.speed / this.speed;

      if (item.type === 'robot') {
        // Robots roll on their own roof, and stop once you've passed them.
        const building = this.scene.level.buildings[item.building];
        let x = item.x + ratio * Math.max(0, toMeeting);
        x = Math.min(x, building.x + building.width - item.width - 10);
        made.x = x;
        made.y = item.top; // bottom of the robot
        const rolling = toMeeting > 0 ? Math.sin(time / 60) * 1.5 : 0;
        made.picture.setPosition(x, item.top + rolling);
      } else {
        // Drones keep flying after you've passed them.
        const x = item.x + ratio * toMeeting;
        const bottom = item.top - DRONE_HEIGHT + Math.sin(time / 180 + item.x) * DRONE_BOB;
        made.x = x;
        made.y = bottom;
        made.picture.setPosition(x, bottom + 2);
        made.picture.setTexture(Math.floor(time / 50) % 2 ? 'drone-a' : 'drone-b');
      }

      // Touching the runner? (A rectangle check, a few pixels smaller than the picture,
      // so near misses count as misses.)
      const left = made.x + 3;
      const right = made.x + item.width - 3;
      const bottom = made.y - 2;
      const top = made.y - item.height + 3;
      if (left < runnerBox.right && right > runnerBox.left && top < runnerBox.bottom && bottom > runnerBox.top) {
        touching = item;
      }
    }
    return touching;
  }

  // Is a drone flying overhead between left and right? (Then stay sliding.)
  droneAbove(left, right) {
    return this.spawner.live.some(
      ({ item, made }) => item.type === 'drone' && made.x < right && made.x + item.width > left
    );
  }
}
