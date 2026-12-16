// World distances are in design pixels. Positive Y points up, positions are at the feet.
export const ARENA = { left: 8600, right: 10040, center: 9320 };
export const areas = ['Moonbell Grotto', 'The Violet Weald', 'The Last Belfry'];
export const checkpointX = [410, 3830, 8210];
export const lamps = [
  [201, 0],
  [3720, 55],
  [8080, 0],
];
export const bells = [
  [1180, 468],
  [5480, 632],
];
export const spikes = [
  [2710, 2875, 10],
  [5060, 5240, 32],
  [7390, 7590, 0],
];

export const floors = [
  [-420, 842, 0],
  [1030, 1780, 70],
  [1960, 2250, 155],
  [2380, 3330, 10],
  [3510, 4220, 55],
  [4390, 4760, 172],
  [4900, 5510, 32],
  [5680, 5960, 190],
  [6120, 6570, 65],
  [6840, 7160, 115],
  [7290, 8390, 0],
  [8390, 10550, 0],
  // These overgrown sections of the broken bridge can be passed through from below.
  [1460, 1680, 233, true],
  [1060, 1320, 376, true],
  [2670, 2890, 181, true],
  [4770, 5010, 330, true],
  [5190, 5420, 192, true],
  [6150, 6390, 233, true],
  [5890, 6070, 387, true],
  [5600, 5760, 485, true],
  [5380, 5550, 538, true],
  [6580, 6730, 265, true],
  [7590, 7860, 153, true],
].map(([left, right, y, floating = false], id) => ({ left, right, y, floating, id }));

export function makeEnemies() {
  const enemies = [];
  function beetle(x, y, left, right) {
    enemies.push({ kind: 'beetle', x, y, left, right, radius: 39, height: 54, hp: 2 });
  }
  function moth(x, y) {
    enemies.push({ kind: 'moth', x, y, radius: 29, height: 50, hp: 2 });
  }
  beetle(722, 0, 645, 789);
  moth(1700, 195);
  beetle(2110, 155, 2010, 2200);
  beetle(2560, 10, 2430, 2650);
  moth(3070, 192);
  beetle(3260, 10, 2940, 3280);
  moth(4510, 350);
  beetle(5330, 32, 5290, 5460);
  moth(5790, 345);
  beetle(6390, 65, 6180, 6520);
  moth(6800, 340);
  beetle(6990, 115, 6890, 7110);
  beetle(7900, 0, 7650, 8030);
  enemies.push({ kind: 'owl', x: 9670, y: 0, radius: 77, height: 172, hp: 16 });
  return enemies.map((e, i) => ({
    ...e,
    id: i,
    max: e.hp,
    homeX: e.x,
    homeY: e.y,
    dir: -1,
    age: i * 3,
    phase: 'idle',
    timer: 0,
    hurt: 0,
    flash: 0,
    lastHit: -1,
    vx: 0,
    vy: 0,
    cycle: -1,
  }));
}

export function makeGems() {
  const items = [];
  function arc(start, y, w, h, count = 3) {
    for (let i = 0; i < count; i++) {
      const s = i / (count - 1);
      items.push({ x: start + s * w, y: y + Math.sin(s * Math.PI) * h, taken: false });
    }
  }
  arc(871, 138, 147, 42);
  arc(1500, 290, 110, 16);
  arc(1808, 212, 128, 30);
  arc(2300, 198, 107, 15);
  arc(2710, 238, 138, 24);
  arc(3340, 135, 156, 33);
  arc(4240, 220, 154, 32);
  arc(4805, 390, 150, 14);
  arc(5225, 250, 150, 25);
  arc(5510, 237, 167, 28);
  arc(5990, 240, 111, 15);
  arc(5910, 455, 129, 18);
  arc(5625, 548, 108, 16);
  arc(6588, 182, 235, 37, 4);
  arc(7190, 183, 90, 28);
  arc(7425, 115, 125, 46);
  arc(7630, 209, 155, 18);
  return items;
}
