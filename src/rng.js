// Seeded random numbers. Same seed = same sequence, so a generated
// mission can be reproduced later for testing or checking.

export function makeSeed() {
  return Math.floor(Math.random() * 0xffffffff) >>> 0;
}

// mulberry32: small, fast, good enough for game content (not for security).
export function createRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      if (!list || list.length === 0) throw new Error('Cannot pick from an empty list');
      return list[Math.floor(next() * list.length)];
    },
    // items: [{weight, ...}] — weight 0 means never chosen.
    weighted(items, weightOf = (x) => x.weight ?? 1) {
      const total = items.reduce((s, x) => s + Math.max(0, weightOf(x)), 0);
      if (total <= 0) return null;
      let r = next() * total;
      for (const x of items) {
        r -= Math.max(0, weightOf(x));
        if (r < 0) return x;
      }
      return items[items.length - 1];
    },
  };
}
