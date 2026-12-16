import { shape, oval, grad, glow, sparkle, line, sin, cos, PI } from './ink.js';

const amber = '#ffaf43';
const ivory = '#f4e6c5';
const trim = '#bc7741';
function glare(c, x, y, size, warning) {
  glow(c, x, y, size * 3, warning ? '#ff491a' : '#ff8629', warning ? 0.94 : 0.48);
  oval(c, x, y, size * 0.66, size, '#ff6b21', line, 1.4, -0.27);
  oval(c, x + 1, y - 1, size * 0.43, size * 0.79, warning ? '#fffcea' : '#ffde70', null, 0, -0.27);
  if (warning) sparkle(c, x, y, size * 1.8, '#fffddd');
}

function beetle(c, e, t) {
  const warning = e.phase === 'wind',
    rush = e.phase === 'charge';
  const pace = rush ? e.timer * 31 : t * 10;
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i * 19 - 32, -16);
    c.rotate(sin(i * 3 + pace) * 0.45);
    shape(c, 'M-4 -2 L-10 7 L-5 17 Q-4 10 4 5 L6 -4', '#293149', line, 3);
    c.restore();
  }
  c.translate(0, -12 + sin(pace * 2) * 1.4 + (warning ? 6 : 0));
  if (rush) c.rotate(0.13);
  shape(c, 'M-25 -19 L-61 -17 L-38 -9 L-54 -3 L-15 2Z', '#5c6e85', line, 3);
  oval(c, 1, -11, 45, 17, '#13162b', line, 3);
  shape(
    c,
    'M-46 -15 Q-36 -71 6 -61 Q46 -55 55 -21 L38 -23 C19 -18 -5 2 -46 -15Z',
    grad(c, -62, -5, '#cbdfec', '#687a99', '#374267', '#111329'),
    line,
    3.5,
  );
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(-27 + i * 21, -28 - i * 4);
    c.rotate(-0.66 + i * 0.44);
    shape(
      c,
      'M-21 -12 Q-10 -20 -16 -37 Q-2 -32 8 -19 Q24 -8 28 12 Q9 10 -11 20 Q-26 14 -21 -12Z',
      grad(c, -29, 16, '#c9dce6', '#8393aa', '#39476d', '#242c46'),
      line,
      3,
    );
    shape(c, 'M-17 -12 Q-7 -22 -13 -33 Q-3 -28 1 -20 Q-7 -22 -17 -12', '#effcff');
    shape(c, 'M-21 5 Q-10 11 8 5 Q-1 11 -12 16 L-20 11Z', '#172034');
    shape(c, 'M-12 15 Q8 8 21 10', null, '#ba915d', 1.9);
    oval(c, -10, -6, 3.5, 2.4, '#455172');
    c.restore();
  }
  shape(
    c,
    'M-12 0 Q5 -10 13 -22 Q16 -34 33 -32 Q53 -30 53 -8 Q32 11 -12 0',
    grad(c, -30, 6, '#273249', '#0b0a1e'),
    line,
    3.3,
  );
  shape(c, 'M12 -4 Q31 9 42 -4 Q41 9 29 10 Q17 8 12 -4', '#876e72', line, 1.8);
  for (const x of [48, 31]) {
    shape(c, `M${x} -4 q16 0 17 -14 q7 25 -19 24Z`, ivory, line, 2);
    glare(c, x - 4, -16, x === 48 ? 5 : 7, warning);
  }
  if (warning) glow(c, 1, -24, 82, '#ff5b19', 0.27);
}

function moth(c, e, t) {
  const warning = e.phase === 'aim',
    dive = e.phase === 'dive';
  c.translate(0, -25 + cos(t * 9) * 2);
  c.rotate(dive ? 0.5 : sin(t * 4) * 0.085);
  for (const side of [1, -1]) {
    c.save();
    c.translate(side * 13, 0);
    c.rotate(dive ? -0.91 : -0.5 + 0.73 * sin(t * 24 + side * 0.33));
    shape(
      c,
      'M0 2 Q-71 3 -61 -28 Q-36 -41 0 -7Z',
      grad(c, -30, 1, '#fff6bd', '#ce84a3', '#492853'),
      line,
      2,
    );
    shape(
      c,
      'M0 3 Q-97 -26 -65 -70 Q-48 -89 -18 -43 Q-3 -22 0 3Z',
      grad(c, -70, 2, '#fffbd4', '#eaa072', '#c6504a', '#482145'),
      line,
      3,
    );
    shape(c, 'M-4 -6 Q-30 -48 -64 -64 Q-29 -27 -4 -6 M-3 0 Q-22 -5 -55 -21', null, '#773543', 2);
    oval(c, -46, -42, 9, 13, line, amber, 2, -0.75);
    oval(c, -46, -43, 3, 6, ivory, null, 1, -0.75);
    c.restore();
  }
  oval(c, -16, 1, 20, 15, '#6d3857', line, 3);
  oval(c, -26, 2, 11, 10, '#ffa347', line, 2);
  glow(c, -27, 3, 37, '#ff7e25', 0.58);
  shape(c, 'M6 -8 Q11 -47 39 -45 M0 -7 Q-18 -38 -7 -51', null, line, 3);
  oval(c, 39, -45, 4, 4, amber, line, 1.6);
  oval(c, -7, -51, 4, 4, amber, line, 1.5);
  oval(c, 10, 0, 23, 22, '#372541', line, 3);
  shape(
    c,
    'M-17 9 L-10 -21 L4 -35 L12 -17 Q21 -23 32 -17 L36 -5 Q17 -16 1 7Z',
    grad(c, -27, 0, '#fee4ab', '#a56563', '#492c4c'),
    line,
    2.6,
  );
  glare(c, 14, 2, 7, warning);
  glare(c, 29, 1, 5, warning);
  shape(c, 'M17 14 L27 25 L28 12Z', ivory, line, 2);
}

function wing(c, spread, t) {
  c.save();
  c.translate(53, -127);
  c.rotate(0.8 - spread * 1.21 + sin(t * 5) * 0.06);
  for (let i = 0; i < 7; i++) {
    c.save();
    c.rotate(0.38 - i * 0.168);
    c.translate(4 * i, 0);
    const len = 105 + i * 9;
    shape(
      c,
      `M-12 -21 Q90 -44 ${len} -8 Q${len - 25} 27 20 19 L0 24Z`,
      grad(c, -32, 22, '#9590ba', '#4f5073', '#1b1a39'),
      line,
      3.5,
    );
    shape(c, `M20 4 Q103 5 ${len} -8 L${len - 15} 7 Q87 24 20 4`, '#25223b');
    shape(c, `M${len - 28} -18 L${len} -8 L${len - 30} 6 L${len - 11} -8Z`, trim);
    c.restore();
  }
  shape(
    c,
    'M-36 -10 Q16 -111 129 -115 Q108 -61 76 -54 L91 -56 Q74 -13 26 -16 L42 -7 Q10 21 -27 5',
    grad(c, -102, 10, '#ae744d', '#fff1b8', '#c39757', '#5e3646'),
    line,
    4,
  );
  shape(c, 'M-14 -18 Q20 -96 115 -109 Q42 -76 39 -55 Q24 -36 -14 -18', '#f2deab');
  shape(c, 'M-23 5 Q53 -9 82 -65 L48 -48 L78 -77 Q0 -42 -23 5', '#68414b');
  oval(c, 8, -20, 18, 24, '#6d4047', line, 3, 0.6);
  oval(c, 8, -20, 11, 17, '#f5a442', ivory, 2.3, 0.6);
  c.restore();
}

function owl(c, e, t) {
  const flying = ['lift', 'hover', 'plunge'].includes(e.phase);
  const wind = ['wind', 'call', 'hover'].includes(e.phase);
  const open = flying ? 0.84 + 0.2 * sin(t * 12) : e.phase === 'charge' ? 0.26 : wind ? 1 : 0.08;
  const rise = sin(t * 3) * 4 + (wind ? 13 : 0);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    c.translate(0, rise);
    wing(c, open, t);
    c.restore();
    c.save();
    c.translate(42 * s, -27);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(i * 12 - 12, 0);
      c.rotate((i - 1) * 0.45);
      shape(c, 'M-8 0 Q-11 22 7 29 L4 18 Q14 15 9 0Z', grad(c, 0, 25, trim, ivory), line, 3);
      c.restore();
    }
    c.restore();
  }
  c.translate(0, rise);
  shape(
    c,
    'M-68 -127 Q-57 -61 -85 -29 Q-43 -5 0 -6 Q53 -3 85 -29 Q57 -58 68 -127Z',
    grad(c, -112, -15, '#713143', '#4c183a', '#aa3d41'),
    line,
    5,
  );
  shape(c, 'M-75 -35 Q0 -4 75 -35', null, '#dd925c', 5);
  for (let i = 3; i >= 0; i--) {
    c.save();
    c.translate(0, -115 + i * 19);
    c.scale(1 - i * 0.14, 1);
    shape(
      c,
      'M-72 -12 Q0 -2 72 -12 Q50 10 0 39 Q-59 3 -72 -12',
      grad(c, -6, 39, '#221c36', '#655071', '#b5795d'),
      line,
      4,
    );
    shape(c, 'M-60 -3 Q-27 19 0 34 Q28 19 60 -3', null, '#dfa763', 3);
    c.restore();
  }
  oval(c, 0, -76, 15, 20, '#ffa63b', '#5a3440', 4);
  glow(c, 0, -78, 43, '#ff892a', 0.6);
  sparkle(c, 0, -76, 13, '#fffad3');
  c.translate(0, -139 + sin(t * 2.63) * 3);
  c.rotate(sin(t * 2) * 0.06);
  shape(
    c,
    'M-70 -20 L-89 -91 Q-45 -60 -29 -65 L0 -94 L29 -65 Q52 -61 89 -91 L70 -20 Q84 35 0 68 Q-84 35 -70 -20',
    grad(c, -74, 54, '#fcde95', '#9d533f', '#453047'),
    line,
    5,
  );
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    shape(
      c,
      'M0 -29 Q65 -63 103 -78 L84 -29 L92 -30 Q87 -5 70 2 L77 7 Q69 34 0 59',
      grad(c, -65, 51, '#fffce6', '#e6cc9c', '#997570'),
      line,
      4,
    );
    shape(c, 'M3 14 Q35 -6 87 -57 Q54 -13 64 3 Q57 33 3 44', '#5c3842');
    shape(c, 'M12 20 Q28 -10 69 -23 Q54 -2 60 5 Q49 29 9 35Z', line);
    glare(c, 35, 11, 14, wind);
    shape(c, 'M10 7 Q45 -33 88 -56 L41 -17 L11 20Z', ivory);
    c.restore();
  }
  shape(c, 'M-14 26 L0 10 L14 26 L0 59Z', '#ffa747', line, 3);
  shape(c, 'M0 13 L14 26 L0 55', '#a95533');
  shape(c, 'M0 3 L-25 -39 L0 -78 L25 -39Z', trim, line, 3);
  sparkle(c, 0, -40, 31, ivory);
  if (wind) glow(c, 0, -3, 152, '#ff7b22', 0.37);
}

export function creature(c, e, t) {
  c.save();
  c.scale(e.dir, 1);
  if (e.kind === 'beetle') beetle(c, e, t);
  else if (e.kind === 'moth') moth(c, e, t);
  else owl(c, e, t);
  if (e.flash > 0.01) {
    c.globalCompositeOperation = 'source-atop';
    c.globalAlpha = Math.min(1, e.flash * 9);
    c.fillStyle = '#fffcdb';
    c.fillRect(-300, -400, 600, 500);
  }
  c.restore();
}
