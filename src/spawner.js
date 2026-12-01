// Neon Rooftops: the spawner.
// A level has hundreds of rooftops (and later obstacles and enemies). Making them
// all at once would slow phones down, so we only make the ones near the screen,
// and remove them again once they've scrolled off the left.

class Spawner {
  // items: a list of things from the level data, sorted by x, each with x (and maybe width).
  // create(item): makes the thing and returns what it made.
  // destroy(made): removes it again.
  constructor(items, create, destroy) {
    this.items = items;
    this.create = create;
    this.destroy = destroy;
    this.nextIndex = 0; // the next item not made yet
    this.live = []; // things on or near the screen right now
  }

  // left, right: the part of the world we need things for.
  update(left, right) {
    while (this.nextIndex < this.items.length && this.items[this.nextIndex].x < right) {
      const item = this.items[this.nextIndex++];
      // Already far behind (for example when restarting from a checkpoint)? Don't bother making it.
      if (item.x + (item.width || 0) < left) continue;
      this.live.push({ item, made: this.create(item) });
    }
    this.live = this.live.filter((entry) => {
      const itemRight = entry.item.x + (entry.item.width || 0);
      if (itemRight >= left) return true;
      this.destroy(entry.made);
      return false;
    });
  }
}
