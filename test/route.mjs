// Real held keys plus press edges. This route neither teleports nor modifies game state.
export function route(g) {
  const { p, boss } = g;
  const input = new Set();
  if (g.mode !== 'play') return input;
  if (!g.battle) {
    input.add('right');
    input.add('attack');
    const leaps = [756, 1700, 2165, 2630, 3205, 4118, 4670, 4975, 5430, 5845, 6510, 7075, 7345];
    if ((leaps.some((x) => p.x > x && p.x < x + 71) && (p.ground || p.coyote > 0)) || p.jumping)
      input.add('jump');
    if (p.x > 6660 && p.x < 6680 && !p.ground) input.add('dash');
  } else {
    const delta = boss.x - p.x;
    const range = Math.abs(delta);
    const direction = delta < 0 ? 'left' : 'right';
    if (range > 132 || Math.sign(delta) !== p.face) input.add(direction);
    input.add('attack');
    if ((boss.phase === 'charge' && range < 235) || (boss.phase === 'plunge' && range < 120)) {
      input.add(direction);
      input.add('dash');
    }
    if (boss.y > 95 && range < 130) input.add('up');
    if (boss.phase === 'hover' && boss.timer < 0.33 && range < 132)
      input.add(p.x > 9320 ? 'left' : 'right');
  }
  return input;
}

export function scenicRoute() {
  // Climb the two offshoots and return to the main path using the same input API.
  let leg = 0;
  const paths = [
    [1260, 70],
    [1560, 233],
    [1200, 376],
    [1530, 70],
    [1624, 70],
    [6250, 233],
    [6310, 233],
    [5990, 387],
    [5690, 485],
    [5485, 538],
    [5780, 190],
    [6310, 65],
  ];
  return (g) => {
    const { p } = g;
    if (!paths[leg]) return route(g);
    const [x, y] = paths[leg];
    if ((leg === 0 || leg === 5) && p.x < x - 80) return route(g);
    const keys = new Set();
    const dist = x - p.x;
    const jump = [1, 2, 6, 7, 8, 9].includes(leg);
    if (Math.abs(dist) > 15) keys.add(dist > 0 ? 'right' : 'left');
    if (jump && (p.jumping || (p.ground && p.y < y))) keys.add('jump');
    if ([3, 4, 10].includes(leg) && p.ground && p.y > y) {
      keys.add('down');
      keys.add('jump');
    }
    if (leg === 11 && p.ground && p.y === 190) keys.add('jump');
    if (leg === 11 && p.jumping) keys.add('jump');
    if (leg === 11 && p.ground && p.y === 233) {
      keys.add('down');
      keys.add('jump');
    }
    keys.add('attack');
    if (
      Math.abs(dist) < 25 &&
      p.ground &&
      p.y === y &&
      (leg !== 2 || g.bells[0]) &&
      (leg !== 9 || g.bells[1])
    )
      leg++;
    return keys;
  };
}
