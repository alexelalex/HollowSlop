import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Game, STEP, MEND_COST } from '../src/game.js';
import { route, scenicRoute } from './route.mjs';
import { checkpointX } from '../src/world.js';

function driver(g) {
  let held = new Set();
  return (frames, ...actions) => {
    const next = new Set(actions);
    for (const action of next) if (!held.has(action)) g.press(action);
    held = next;
    for (let i = 0; i < frames; i++) g.step(held);
  };
}

test('no input leaves the intro and player safe', () => {
  const g = new Game();
  driver(g)(2400);
  assert.equal(g.time, 0);
  assert.equal(g.p.hp, 5);
  assert.equal(g.p.y, 0);
});

test('tap and hold jump have distinct heights and both finish on the floor', () => {
  function height(hold) {
    const g = new Game(),
      frame = driver(g);
    let top = 0;
    for (let i = 0; i < 144; i++) {
      i < hold ? frame(1, 'jump') : frame(1);
      top = Math.max(top, g.p.y);
    }
    assert.equal(g.p.ground, true);
    assert.equal(g.p.y, 0);
    return top;
  }
  assert.ok(height(1) < 75);
  assert.ok(height(80) > 220);
});

test('late jumps, buffered landings, aerial dashes and hit stop preserve input', () => {
  const g = new Game(),
    frame = driver(g);
  g.p.x = 857;
  g.p.vx = 402;
  g.enemies[0].hp = 0;
  frame(6, 'right');
  assert.equal(g.p.ground, false);
  frame(8, 'jump', 'right');
  assert.ok(g.p.vy > 0);
  frame(1, 'dash', 'right');
  assert.ok(g.p.dash > 0);
  assert.equal(g.p.airDash, false);
  frame(20);
  assert.equal(g.p.dash, 0);
  const a = new Game(),
    f = driver(a);
  f(103, 'jump');
  f(1);
  f(7, 'jump');
  assert.ok(a.p.vy > 0);
  a.hitstop = 0.05;
  f(1, 'attack');
  f(10);
  assert.ok(a.p.swing > 0);
});

test('one hit per strike, downward strikes bounce, holding strike chains', () => {
  const g = new Game(),
    f = driver(g);
  Object.assign(g.p, { x: 709, y: 110, ground: false, vy: -351, airDash: false });
  f(1, 'down', 'attack');
  assert.equal(g.enemies[0].hp, 1);
  assert.equal(g.p.airDash, true);
  assert.ok(g.p.vy > 800);
  const a = new Game(),
    frame = driver(a);
  a.p.x = 568;
  frame(24, 'attack');
  assert.equal(a.enemies[0].hp, 1);
  frame(34, 'attack');
  assert.equal(a.enemies[0].hp, 0);
  assert.equal(a.score, 3);
});

test('spikes bounce a downward strike, dashes avoid contact and direct hits cost a heart', () => {
  const g = new Game(),
    f = driver(g);
  Object.assign(g.p, { x: 2780, y: 76, ground: false, vy: -500 });
  f(1, 'down', 'attack');
  assert.ok(g.p.vy > 800);
  assert.equal(g.p.hp, 5);
  const a = new Game(),
    frame = driver(a);
  a.p.x = 676;
  frame(15, 'dash');
  assert.equal(a.p.hp, 5);
  const b = new Game();
  b.p.x = 705;
  driver(b)(20, 'right');
  assert.equal(b.p.hp, 4);
});

test('a heal takes time, cancels when moving, and spends exactly one third', () => {
  const g = new Game(),
    f = driver(g);
  g.p.hp = 3;
  g.p.charge = 90;
  f(50, 'mend');
  assert.equal(g.p.hp, 3);
  f(1, 'mend', 'left');
  assert.equal(g.p.mending, 0);
  f(100, 'mend');
  assert.equal(g.p.hp, 4);
  assert.equal(g.p.charge, 90 - MEND_COST);
  f(150, 'mend');
  assert.equal(g.p.hp, 5);
  assert.equal(g.p.charge, 30);
});

test('a fall returns to safe ground, death returns to the checkpoint with bonuses', () => {
  const g = new Game(),
    f = driver(g);
  Object.assign(g.p, { x: 926, y: -174, ground: false, vy: -1010 });
  f(1, 'right');
  assert.equal(g.p.hp, 4);
  assert.equal(g.p.x, 410);
  g.p.x = 3810;
  g.p.y = 55;
  f(21);
  assert.equal(g.checkpoint, 1);
  g.bells[0] = true;
  g.p.max = 6;
  g.p.hp = 1;
  g.score = 12;
  Object.assign(g.p, { x: 4280, y: -177, vy: -602, ground: false });
  f(1);
  assert.equal(g.mode, 'dying');
  f(180);
  assert.equal(g.mode, 'play');
  assert.equal(g.p.x, checkpointX[1]);
  assert.equal(g.p.hp, 6);
  assert.equal(g.score, 12);
  assert.equal(g.deaths, 1);
});

test('the boss resets after defeat and a rematch begins with the same telegraph', () => {
  const g = new Game();
  g.p.x = 8740;
  const f = driver(g);
  f(1, 'right');
  f(172);
  assert.equal(g.boss.phase, 'wind');
  g.boss.hp = 2;
  g.p.hp = 1;
  g.damage(1);
  f(170);
  assert.equal(g.battle, false);
  assert.equal(g.p.x, checkpointX[2]);
  assert.equal(g.boss.hp, g.boss.max);
  assert.equal(g.bolts.length, 0);
  g.p.x = 8740;
  f(172);
  assert.equal(g.boss.phase, 'wind');
});

for (const [name, choose, health] of [
  ['main route', route, 5],
  ['both optional bells', scenicRoute(), 7],
]) {
  test('play from spawn to victory with keys only, ' + name, () => {
    const g = new Game(),
      frame = driver(g);
    const zones = new Set(),
      attacks = new Set();
    for (let i = 0; i < 75 / STEP && g.mode !== 'won'; i++) {
      const keys = choose(g);
      frame(1, ...keys);
      zones.add(g.area);
      attacks.add(g.boss.phase);
      assert.ok(Number.isFinite(g.p.x + g.p.y));
    }
    assert.equal(g.mode, 'won');
    assert.equal(g.deaths, 0);
    assert.equal(g.p.max, health);
    assert.equal(g.bells.filter(Boolean).length, health - 5);
    assert.deepEqual([...zones], [0, 1, 2]);
    assert.equal(g.boss.hp, 0);
    assert.ok(['charge', 'plunge', 'call'].every((a) => attacks.has(a)));
  });
}
