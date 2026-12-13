// Seeded RNG (mulberry32) so ?seed=N replays the same lake: same fish, same bites, same
// surges. Screenshot scenes lean on this to be deterministic.

export function createRandom(seed) {
  let a = seed >>> 0;
  function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    range(lo, hi) { return lo + next() * (hi - lo); },
    int(lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(next() * list.length)]; },
    chance(p) { return next() < p; },
    // Weighted choice over items with a weight(item) function.
    weighted(items, weight) {
      let total = 0;
      for (const item of items) total += weight(item);
      let roll = next() * total;
      for (const item of items) {
        roll -= weight(item);
        if (roll <= 0) return item;
      }
      return items[items.length - 1];
    },
  };
}
