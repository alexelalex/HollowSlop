import { surface, shape, oval, seeded, glow, grad, sin, cos, PI, line, sparkle } from './ink.js';

function blade(c, x, y, w, length, angle, color, vein = false) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(w, length);
  shape(c, 'M0 0 C-1.2 -.36 -.52 -.8 .22 -1 Q.8 -.37 0 0', color);
  if (vein) shape(c, 'M0 0 Q-.25 -.5 .22 -1 Q-.53 -.5 0 0', '#577b9266');
  c.restore();
}

function fronds(c, x, y, n, h, r, near = false) {
  for (let i = 0; i < n; i++) {
    const k = r();
    const col = near
      ? k > 0.65
        ? '#030717'
        : '#070c20'
      : k > 0.65
        ? '#102b42'
        : k > 0.3
          ? '#113850'
          : '#215166';
    blade(
      c,
      x + (r() - 0.5) * h * 0.9,
      y,
      h * (r() * 0.18 + 0.04),
      h * (0.25 + 0.8 * r()),
      r() * 2.7 - 1.35,
      col,
      !near,
    );
  }
}
function tendril(c, x, y, h, r, s = 1) {
  c.save();
  c.translate(x, y);
  const dx = r() * 56 - 28,
    l = 4 + r() * 8;
  const pos = (f) => dx * f + sin(f * 7) * l;
  const p = new Path2D();
  p.moveTo(0, 0);
  for (let i = 1; i <= h; i += 3) p.lineTo(pos(i / h), i);
  shape(c, p, null, '#081227', s * (1 + r() * 3));
  for (let k = 2; k < h; k += s * (5 + r() * 12)) {
    const side = r() > 0.5 ? 1 : -1;
    const len = (0.4 + 0.6 * (1 - k / h)) * s;
    blade(
      c,
      pos(k / h),
      k,
      len * (5 + r() * 14),
      len * (10 + r() * 22),
      PI + side * r() * 1.36,
      r() < 0.5 ? '#08142a' : '#0b2035',
      true,
    );
  }
  c.restore();
}

// A canopy with negative space for the skyline. Each segment scrolls at a different depth.
export function canopy(seed, side) {
  const r = seeded(seed),
    w = 850,
    h = 520,
    c = surface(w, h, 1.3);
  if (side) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  for (let i = 0; i < 37; i++) {
    const x = r() * w;
    const y = (1 - x / w) ** 3 * 200 + 66;
    tendril(c, x, -5, y + r() ** 2 * (x < 245 ? 306 : 146), r, 0.4 + r() * 0.8);
  }
  for (let i = 0; i < 5; i++) {
    const s = r() * 100;
    shape(
      c,
      `M-30 ${166 + s} Q180 ${-20 + s} 322 ${52 + s * 0.48} T670 -10`,
      null,
      '#0a152a',
      3 + r() * 9,
    );
  }
  shape(
    c,
    'M-5 316 Q34 246 90 211 C203 140 192 64 376 77 Q642 80 732 4 L860 12 L860 -4 L-5 -4Z',
    '#060c1f',
  );
  for (let i = 0; i < 150; i++) {
    const x = r() * w,
      y = (1 - x / w) ** 4 * 220 + 11;
    blade(c, x, y, 10 + r() * 37, 30 + r() * 75, 1.5 + 2 * r(), r() < 0.38 ? '#04091b' : '#09132a');
  }
  return c.canvas;
}

export function railing(seed) {
  const r = seeded(seed),
    c = surface(1024, 550);
  const col = '#112942';
  for (let i = 0; i < 7; i++) {
    const x = i * 149;
    c.save();
    c.translate(x, 200);
    shape(
      c,
      'M-20 360 L-12 -30 L-22 -38 L-21 -46 L-6 -53 L0 -86 L6 -53 L21 -46 L22 -38 L12 -30 L20 360Z',
      col,
    );
    if (i < 6 && r() > 0.2) {
      shape(c, 'M0 -5 H149 V9 H0Z', col);
      for (let b = 0; b < 3; b++) {
        c.save();
        c.translate(b * 50, 0);
        shape(c, 'M0 250 L0 0 Q25 48 50 0 L50 250 M0 128 Q4 67 25 35 Q45 67 50 128', null, col, 6);
        oval(c, 25, 18, 9, 16, null, col, 5);
        c.restore();
      }
    }
    c.restore();
    fronds(c, x, 395, 37, 130 + r() * 100, r);
  }
  return c.canvas;
}

export function nearLeaves(seed) {
  const c = surface(660, 375),
    r = seeded(seed);
  for (let i = 0; i < 20; i++) {
    const x = r() * 660,
      h = 340 * (1 - Math.abs(x - 330) / 330) ** 0.8;
    fronds(c, x, 376, 14, Math.max(h, 30), r, true);
  }
  return c.canvas;
}

export function terrain(img, block) {
  const w = block.right - block.left,
    r = seeded(31 + block.id),
    floating = block.floating;
  const c = surface(w + 64, floating ? 300 : 930, 1.2);
  c.translate(32, 125);
  const h = floating ? 72 : 457;
  const drawStrip = (source, width, offset, size) =>
    c.drawImage(img, source, 25, width, 655, offset, -0.18 * h, size, h);
  if (floating) {
    for (let j = 0; j < 14; j++) tendril(c, 10 + r() * (w - 20), 16, r() * 127 + 8, r, 0.68);
    c.save();
    c.beginPath();
    c.moveTo(-5, -75);
    for (let j = 0; j <= w; j += 10) c.lineTo(j, 48 + r() * 17);
    c.lineTo(w + 3, 33);
    c.lineTo(w + 3, -72);
    c.closePath();
    c.clip();
    // One short cornice from the atlas, with ivy hanging below it.
    const u = block.id % 2 ? 688 : 16;
    c.drawImage(img, u, 42, 375, 239, 0, -31, w, 80);
    c.fillStyle = grad(c, 19, 60, '#04092300', '#040822');
    c.fillRect(0, 19, w, 50);
    c.restore();
    for (let i = 0; i < 20; i++)
      blade(c, r() * w, 25, r() * 11 + 3, 16 + r() * 52, PI + r() - 0.5, '#0a2233', true);
  } else {
    c.fillStyle = grad(c, 0, 186, '#19273a', '#081328', '#020616');
    c.fillRect(4, 8, w - 8, 810);
    if (w < 1060) {
      const src = Math.floor(Math.min(2124, w * 1.9)) * 0.5;
      drawStrip(16, src, 0, w / 2 + 0.5);
      drawStrip(2140 - src, src, w / 2, w / 2);
    } else {
      const tiles = Math.ceil(w / 1500);
      for (let i = 0; i < tiles; i++) drawStrip(16, 2124, (i * w) / tiles, w / tiles + 0.5);
    }
    c.fillStyle = grad(c, 75, 346, '#06091b00', '#03071999', '#020514');
    c.fillRect(0, 75, w, 360);
  }
  for (let i = 0; i < w * 0.07; i++) {
    const x = r() * w;
    fronds(c, x, 0, 5, 4 + r() * 15, r);
  }
  return c.canvas;
}

export function prop(sheet, i) {
  const [x, y, w, h] = [
    [0, 0, 445, 1000],
    [451, 295, 506, 708],
    [1030, 0, 504, 1005],
  ][i];
  const c = surface(w, h);
  c.drawImage(sheet, x, y, w, h, 0, 0, w, h);
  return c.canvas;
}

export function hazard(w) {
  const c = surface(w, 54, 1.8),
    r = seeded(w);
  const count = Math.round(w / 18),
    step = w / count;
  for (let i = 0; i < count; i++) {
    c.save();
    c.translate((i + 0.5) * step, 48);
    c.scale(1, 0.7 + r() * 0.36);
    shape(
      c,
      'M-11 0 Q-7 -30 5 -45 L11 0Z',
      grad(c, -46, 0, '#fcbea5', '#ec7372', '#611d4b', '#160f28'),
      line,
      2.6,
    );
    shape(c, 'M5 -42 L-6 -10 L1 -17Z', '#ffe3cb');
    c.restore();
  }
  return c.canvas;
}

export function gem() {
  const c = surface(66, 76, 2);
  c.translate(33, 38);
  glow(c, 0, 0, 33, '#ffb448', 0.69);
  shape(c, 'M0 -14 L9 0 L0 14 L-9 0Z', '#ffe190', '#703c36', 1.9);
  shape(c, 'M0 -12 L0 9 L-6 0Z', '#ffffeb');
  shape(c, 'M7 0 L0 11 L0 1Z', '#ec7924');
  sparkle(c, 0, -4, 10, '#ffffe9');
  return c.canvas;
}

export function bell() {
  const c = surface(144, 158, 2);
  c.translate(72, 80);
  glow(c, 0, -6, 72, '#66fffc', 0.72);
  oval(c, 0, -36, 7, 10, null, line, 6);
  oval(c, 0, -36, 7, 10, null, '#e4faff', 3);
  oval(c, 0, 21, 8, 9, '#fff0b4', line, 2.4);
  shape(
    c,
    'M-33 20 Q-20 4 -22 -6 Q-21 -32 0 -32 Q21 -32 22 -6 Q20 4 33 20Z',
    grad(c, -26, 20, '#ebffff', '#7394b2', '#bcffff'),
    line,
    3,
  );
  shape(c, 'M-31 14 Q-3 5 31 14 Q40 17 33 24 Q0 14 -33 24 Q-40 17 -31 14Z', '#ffd588', line, 2.3);
  shape(c, 'M-23 0 Q-8 -7 0 -23 Q8 -7 23 0 L21 -9 Q0 -35 -21 -9Z', '#f4ffff');
  sparkle(c, 0, -2, 12, '#fff8c1');
  return c.canvas;
}

export function chain(length) {
  const c = surface(18, length, 1.3);
  for (let y = length - 7; y > -10; y -= 18) {
    oval(c, 9, y, 4.5, 8, null, line, 4);
    oval(c, 9, y, 3.3, 7.5, null, '#697887', 1.25);
    oval(c, 9, y - 9, 1, 6, null, line, 3);
  }
  return c.canvas;
}
