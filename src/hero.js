import { shape, oval, glow, grad, sparkle, line, sin, cos, PI } from './ink.js';

function scarf(c, p, t) {
  const wave = sin(5 * t),
    lift = p.dash ? 1 : p.run * 0.7;
  c.save();
  c.translate(-8, -48);
  c.rotate(-0.13 + lift * 0.31 - 0.00028 * p.vy);
  c.scale(1 + lift * 0.32, 1);
  const a = -19 + 9 * wave,
    b = 5 + 8 * cos(4 * t),
    d = -12 + 9 * cos(5 * t);
  shape(
    c,
    `M0 -4 C-29 17 -47 ${b - 18} -70 ${b - 8} Q-88 ${b + 3} -99 ${d} Q-88 ${d + 23} -67 ${b + 6} C-43 ${b - 6} -36 30 -2 9`,
    '#97213d',
    line,
    2,
  );
  shape(
    c,
    `M2 -8 C-28 3 -41 ${a - 10} -67 ${a} Q-87 ${a + 10} -95 ${d - 12} Q-89 ${d + 15} -65 ${a + 15} C-41 ${a + 7} -29 19 2 2Z`,
    grad(c, -26, 9, '#ff9453', '#ff4930', '#c91b33'),
    line,
    2.3,
  );
  shape(c, `M-1 -7 C-28 5 -41 ${a - 8} -67 ${a + 2} Q-80 ${a + 9} -89 ${d - 2}`, null, '#ffbb6a', 1.7);
  c.restore();
}

function edge(c) {
  shape(
    c,
    'M-14 0 L45 -6 Q61 -7 75 -14 Q64 -1 45 2 L-14 2Z',
    grad(c, -9, 3, '#c5fdff', '#fff', '#86c8dd'),
    line,
    2,
  );
  shape(c, 'M4 -3 L69 -11 Q40 -4 4 0', '#77acc8');
  shape(c, 'M7 -10 Q2 -2 8 8 Q20 0 7 -10Z', '#ffce73', line, 2);
  oval(c, -11, 0, 4, 3, '#f5ba51', line, 1.5);
}

function hood(c, p, t) {
  // The crest flows independently of the face. The short back curl folds during a dash.
  const wind = sin(4 * t) * 4 - p.run * 13 - (p.dash ? 14 : 0);
  c.save();
  c.translate(0, -50);
  c.rotate(p.hurt ? -0.28 : p.mending ? 0.28 : p.run * 0.09 + sin(t * 2.8) * 0.026);
  const cap = grad(c, -80, 3, '#fcffff', '#fffef8', '#e5fffe', '#83bfd9');
  const outline = `M-19 1 C-35 -7 -38 -22 -32 -39 Q-41 -43 -40 -59 Q-35 -52 -27 -53 Q-30 -65 ${-22 + wind} -76 Q${-13 + wind} -63 -3 -64 Q${13 + wind} -66 ${13 + wind} -89 C${39 + wind} -70 20 -55 28 -48 C39 -35 39 -13 25 -1 Q1 14 -19 1Z`;
  shape(c, outline, cap, line, 3.3);
  shape(
    c,
    `M-23 -12 C-40 -37 -17 -51 ${-20 + wind} -65 Q${-13 + wind} -48 1 -51 Q-20 -39 -23 -12`,
    '#b8e7ed',
  );
  shape(c, `M-7 -46 Q21 -51 ${17 + wind} -77 Q${29 + wind} -53 -7 -46`, '#cbeff2');
  shape(
    c,
    'M-19 -7 Q-38 -24 -14 -38 Q-1 -47 10 -51 Q14 -42 24 -39 Q36 -32 34 -19 Q31 2 9 4 Q-6 5 -19 -7Z',
    grad(c, -45, 4, '#4d799b', '#abcada', '#eafffe'),
    line,
    1.8,
  );
  shape(
    c,
    'M-14 -7 C-32 -29 -7 -35 10 -46 C14 -33 35 -36 31 -18 C28 2 0 8 -14 -7Z',
    grad(c, -37, 0, '#081022', '#060918', '#1c2945'),
    line,
    2,
  );
  const blink = t % 4.2 > 4.06 || p.mending ? 0.11 : 1;
  for (const [x, y, r] of [
    [1, -20, 4.7],
    [22, -21, 3.9],
  ]) {
    glow(c, x, y, 13, '#ffae3e', 0.36);
    oval(c, x, y, r, 8.6 * blink, '#fff5b9', null, 0, 0.035);
    oval(c, x + 1, y - 1, r * 0.55, 5.8 * blink, '#fff');
  }
  sparkle(c, 9, -48, 7.8, '#815037');
  sparkle(c, 9, -48, 5.6, '#ffdd80');
  c.restore();
}

export function hero(c, p, t) {
  const face = p.swing ? p.attackFace : p.face;
  const dash = !!p.dash,
    leap = !p.ground,
    action = p.swing > 0;
  const step = sin(p.gait) * p.run;
  const bob = (1 - Math.abs(sin(p.gait))) * p.run * 5 + sin(t * 3.6) * 1.65;
  c.save();
  c.scale(face, 1);
  c.translate(0, 0);
  for (const leg of [-1, 1]) {
    c.save();
    c.translate(leg * 7, -23);
    c.rotate(dash ? 1.12 + leg * 0.26 : leap ? 0.37 + leg * 0.73 : leg * step * 0.9 + leg * 0.14);
    shape(c, 'M-6 -3 L-4 21 Q2 25 10 21 Q10 18 5 16 L7 0Z', leg === 1 ? '#1b263d' : '#070e20', line, 2.6);
    shape(c, 'M-4 12 L5 11', null, '#e3a662', 2);
    c.restore();
  }
  c.translate(0, -bob + p.land * 75 + (p.mending ? 5 : 0));
  if (dash) {
    c.translate(-8, -8);
    c.rotate(0.46);
  } else if (p.hurt > 0) c.rotate(-0.25);
  else c.rotate(p.run * 0.085);
  scarf(c, p, t);
  const trailing = -37 - p.run * 15 - 9 * sin(t * 4);
  shape(
    c,
    `M12 -50 Q23 -24 26 -13 Q10 -18 1 -10 Q-15 -20 -34 -9 L-29 -18 L${trailing} -16 Q-25 -25 -18 -50`,
    grad(c, -45, -9, '#601a39', '#a92337', '#ed4827'),
    line,
    3,
  );
  shape(c, 'M-16 -45 Q-24 -25 -39 -18 L-22 -20 L-25 -15 Q-5 -19 -5 -45', '#ff6533');
  shape(c, 'M-10 -45 L-17 -19 L-5 -22 L12 -15 L19 -45', '#26324a', line, 2.5);
  shape(c, 'M-13 -25 L-3 -28 L14 -23 M-1 -44 L-3 -27', null, '#c08453', 1.6);
  hood(c, p, t);
  shape(
    c,
    'M-22 -52 Q4 -41 24 -50 Q26 -41 19 -39 Q0 -32 -21 -42Z',
    grad(c, -50, -37, '#ff9a44', '#ff4422', '#bb1832'),
    line,
    2.6,
  );
  shape(c, 'M-21 -50 Q2 -41 20 -48', null, '#ffcf70', 1.8);
  oval(c, 8, -41, 4.8, 5, '#ffd265', '#421f25', 1.8);
  sparkle(c, 8, -41, 3.8, '#fffbe2');
  c.save();
  c.translate(14, -36);
  let angle = 1.13 + step * 0.42;
  if (dash) angle = 2.86;
  if (action) {
    angle =
      { up: -1.57, side: 0, down: 1.57 }[p.attack] +
      (p.slashId % 2 === 0 ? 1 : -1) * (1 - (p.swing / 0.21) * 2) * 1.42;
  }
  c.rotate(angle);
  shape(c, 'M-5 -5 L17 -5 L17 4 L-5 6', '#263452', line, 2);
  c.translate(17, 0);
  c.rotate(action ? 0 : dash ? 0.22 : 0.24 + step * 0.055 - angle);
  edge(c);
  oval(c, 0, 0, 6, 6, '#303451', line, 2.5);
  c.restore();
  c.restore();
}

export function swish(c, p) {
  const f = p.swing / 0.21;
  if (f <= 0) return;
  const k = 1 - f,
    spread = Math.sin(Math.PI * Math.min(1, k * 1.13));
  c.save();
  c.scale(p.attackFace, 1);
  c.rotate({ up: -PI / 2, side: 0, down: PI / 2 }[p.attack]);
  c.scale(0.77 + 0.28 * sin(k * 2), p.slashId % 2 === 0 ? 1 : -1);
  c.rotate((0.46 - f) * 0.95);
  c.globalAlpha = spread;
  c.shadowColor = '#b0ffff';
  c.shadowBlur = 20;
  shape(c, 'M-12 -109 C176 -140 217 52 26 113 Q172 -29 -12 -109', '#c3fffc9a');
  shape(c, 'M6 -119 C173 -106 207 79 14 115 C162 63 155 -72 6 -119', '#fbffff');
  shape(c, 'M71 -106 Q141 -82 158 -13 M72 99 Q146 71 160 15 M102 -70 L138 -52', null, '#f1ffff', 3);
  c.restore();
}

export function mend(c, p, t) {
  const f = p.mending / 0.78;
  if (!f) return;
  glow(c, 0, 0, 113, '#65ffe0', 0.42 + f * 0.42);
  for (let i = 0; i < 14; i++) {
    const a = t * 5 + i * 2.452;
    sparkle(
      c,
      cos(a) * (52 + 12 * sin(i)),
      65 - ((t * 1.4 + i / 14) % 1) * 155,
      4 + 3 * sin(a),
      '#f5ffff',
    );
  }
  c.beginPath();
  c.arc(0, 0, 62, -PI / 2, -PI / 2 + 2 * PI * f);
  c.strokeStyle = '#ccffff';
  c.lineWidth = 3;
  c.stroke();
}
