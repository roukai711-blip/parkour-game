// Neon Rooftops: enemies.
//   Security robot: rolls along the rooftop towards you. Jump over it.
//   Hovering drone: flies towards you at head height. Slide under it.
// You never fight them, you only dodge them.
//
// The level data says where you MEET each enemy. To make sure you always meet it
// right there, each enemy's position is worked out from how far away you are:
// the closer you get, the closer it gets to the meeting point.

// The pictures come from sprite sheets in assets/sprites/:
//   robot.png: 2 frames (the robot blinks), drawn at 80% size.
//   drone.png: 4 frames (the drone spins), drawn at 85% size.
const ROBOT_SCALE = 0.8;
const DRONE_SCALE = 0.85;

// How high above the roof a drone's underside flies. Standing (56 tall) hits it;
// sliding (28 tall) passes underneath. It bobs up and down a little, but never low enough to hit a slide.
const DRONE_HEIGHT = 44;
const DRONE_BOB = 4;

class Enemies {
  constructor(scene, level) {
    this.scene = scene;
    this.speed = level.rules.runSpeed;
    this.spawner = new Spawner(
      level.things.filter((t) => t.enemy),
      (enemy) => this.make(enemy),
      (made) => made.picture.destroy()
    );
  }

  make(enemy) {
    const isRobot = enemy.type === 'robot';
    playSound(this.scene, enemy.type, 0.5); // a whirr or a buzz as it appears
    const picture = this.scene.add
      .sprite(0, 0, enemy.type, 0)
      .setOrigin(0.5, 1)
      .setScale(isRobot ? ROBOT_SCALE : DRONE_SCALE)
      .setDepth(DEPTH.enemies);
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
        // It glides along with little hops, and blinks now and then.
        const hop = toMeeting > 0 ? Math.abs(Math.sin(time / 110)) * 4 : 0;
        made.picture.setPosition(x + item.width / 2, item.top - hop);
        made.picture.setFrame(Math.floor(time / 150 + item.x) % 12 === 0 ? 1 : 0);
      } else {
        // Drones keep flying after you've passed them.
        const x = item.x + ratio * toMeeting;
        const bottom = item.top - DRONE_HEIGHT + Math.sin(time / 180 + item.x) * DRONE_BOB;
        made.x = x;
        made.y = bottom;
        // Its legs hang a little below the part that can hit you.
        made.picture.setPosition(x + item.width / 2, bottom + 6);
        made.picture.setFrame(Math.floor(time / 90) % 4);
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
