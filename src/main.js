import { Sound } from './audio.js';
import { Game, STEP, clamp } from './game.js';
import { Stage } from './stage.js';
import { areas } from './world.js';

const $ = (s) => document.querySelector(s);
let game = new Game();
const held = new Set(),
  down = new Map();
const audio = new Sound();
const stage = new Stage($('#scene'));
const codes = {
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  Space: 'jump',
  KeyZ: 'jump',
  KeyJ: 'attack',
  KeyX: 'attack',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyK: 'dash',
  KeyC: 'dash',
  KeyF: 'mend',
};
function begin(key, act) {
  audio.begin();
  if (game.mode !== 'play' || down.has(key)) return;
  if (!held.has(act)) game.press(act);
  down.set(key, act);
  held.add(act);
}
function end(key) {
  const act = down.get(key);
  down.delete(key);
  if (!Array.from(down.values()).includes(act)) held.delete(act);
}
function clear() {
  held.clear();
  down.clear();
  game.pending.clear();
  for (const el of document.querySelectorAll('.held')) el.classList.remove('held');
}
function icon(el, id, label, key = '') {
  $(el + ' use').setAttribute('href', '#' + id);
  $(el).title = label + key;
  $(el).setAttribute('aria-label', label);
}
function pause() {
  if (!game.started || !['paused', 'play'].includes(game.mode)) return;
  const toPause = game.mode === 'play';
  clear();
  game.mode = toPause ? 'paused' : 'play';
  audio.pause(toPause);
  menu();
}
function menu() {
  const show = game.mode === 'paused',
    win = game.mode === 'won';
  $('#overlay').hidden = !(show || win);
  $('#pauseButton').hidden = win;
  icon('#pauseButton', show ? 'play' : 'pause', show ? 'Resume' : 'Pause', ' (Esc)');
  if (!show && !win) return;
  $('#resume').hidden = $('#help').hidden = win;
  $('h2').textContent = win ? 'Bells Awaken' : 'Paused';
  $('#restart').textContent = win ? 'Play again' : 'Restart';
  $('#result').hidden = !win;
  if (win) {
    const time = Math.floor(game.time);
    const bells = game.bells.filter(Boolean).length;
    $('#result').innerHTML =
      '<p>The Chimekeeper falls. Across the grotto,<br>' +
      (bells === 2 ? 'every silver bell answers your call.' : 'the abbey sings again.') +
      '</p>' +
      '<p><strong>' +
      game.score +
      '</strong> shards &nbsp; · &nbsp; <strong>' +
      bells +
      ' / 2</strong> silver bells<br>' +
      Math.floor(time / 60) +
      ':' +
      String(time % 60).padStart(2, '0') +
      ' &nbsp; · &nbsp; ' +
      game.deaths +
      (game.deaths === 1 ? ' death' : ' deaths') +
      '</p>';
  }
}
function restart() {
  game = new Game();
  clear();
  audio.pause(false);
  stage.snap = true;
  acc = 0;
  stage.fx.length = stage.particles.length = 0;
  for (const ghost of stage.trails) ghost.mesh.material.opacity = 0;
  menu();
  hud();
  stage.render(game, 0);
}
function mute() {
  audio.muted = !audio.muted;
  audio.begin();
  icon('#volume', audio.muted ? 'muted' : 'sound', audio.muted ? 'Unmute' : 'Mute', ' (M)');
}
function bind() {
  $('#pauseButton').onclick = () => {
    game.started = true;
    pause();
  };
  $('#resume').onclick = pause;
  $('#restart').onclick = restart;
  $('#volume').onclick = mute;
  $('#fullscreen').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $('#fullscreen').hidden = true;
    }
  };
  if (!document.fullscreenEnabled) $('#fullscreen').hidden = true;
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement;
    icon('#fullscreen', full ? 'shrink' : 'full', full ? 'Exit fullscreen' : 'Fullscreen');
  });
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Tab') return;
    if (
      (e.code === 'Space' || e.code === 'Enter') &&
      e.target.closest?.('button')?.matches(':focus-visible')
    )
      return;
    const act = codes[e.code];
    if (act || ['KeyP', 'Escape', 'KeyM', 'Enter'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (act) begin(e.code, act);
    else if (e.code === 'Escape' || e.code === 'KeyP') {
      game.started = true;
      pause();
    } else if (e.code === 'KeyM') mute();
    else if (e.code === 'Enter' && game.mode === 'won') restart();
    else if (e.code === 'Enter' && game.mode === 'paused') pause();
  });
  window.addEventListener('keyup', (e) => end(e.code));
  window.addEventListener('blur', () => {
    clear();
    if (game.started && game.mode === 'play') pause();
  });
  for (const el of document.querySelectorAll('button')) {
    el.addEventListener('click', () => el.blur());
  }
  const world = $('#scene');
  world.addEventListener('contextmenu', (e) => e.preventDefault());
  world.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && (e.button === 0 || e.button === 2))
      begin(e.pointerId, e.button === 2 ? 'dash' : 'attack');
  });
  for (const el of document.querySelectorAll('[data-act]')) {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.classList.add('held');
      begin(e.pointerId, el.dataset.act);
    });
    el.addEventListener('pointermove', (e) => {
      if (el.dataset.act !== 'attack' || !el.hasPointerCapture(e.pointerId)) return;
      const rect = el.getBoundingClientRect();
      const dy = e.clientY - rect.top - rect.height * 0.5;
      const k = 'aim' + e.pointerId;
      end(k);
      if (Math.abs(dy) > 18) begin(k, dy > 0 ? 'down' : 'up');
    });
    el.addEventListener('lostpointercapture', (e) => {
      el.classList.remove('held');
      end(e.pointerId);
      end('aim' + e.pointerId);
    });
  }
  window.addEventListener('pointerup', (e) => end(e.pointerId));
  window.addEventListener('pointercancel', (e) => end(e.pointerId));
  window.addEventListener('resize', () => {
    stage.resize();
    stage.snap = true;
    stage.render(game, 0);
  });
}

let health = '',
  zone = -1;
function hud() {
  const g = game,
    p = g.p;
  if (health !== p.hp + '/' + p.max) {
    health = p.hp + '/' + p.max;
    $('#hearts').innerHTML = Array.from(
      { length: p.max },
      (_, i) => '<svg class="' + (i < p.hp ? '' : 'empty') + '"><use href="#heart"/></svg>',
    ).join('');
    $('#hearts').setAttribute('aria-label', health + ' hearts');
  }
  $('#charge').style.transform = 'translateY(' + (94 - (p.charge * 67) / 90) + 'px)';
  if ($('#score').textContent !== String(g.score)) $('#score').textContent = g.score;
  if (zone !== g.area) {
    zone = g.area;
    $('h1').textContent = areas[zone];
  }
  const titleSpan = g.lastTitle === 0 ? 1.6 : 2.8;
  $('#location').style.opacity = g.battle ? 0 : clamp((g.lastTitle + titleSpan - g.time) / 0.85, 0, 1);
  $('#keys').style.opacity = g.battle || g.tipLeft > 0 || g.time > 7.8 ? 0 : 1;
  $('#tip').style.opacity = g.battle ? 0 : clamp(g.tipLeft * 2.8, 0, 1);
  if ($('#tip').dataset.tip !== g.tip) {
    const touch = matchMedia('(pointer: coarse)').matches;
    $('#tip').dataset.tip = g.tip;
    $('#tip').textContent = touch
      ? g.tip
      : g.tip
          .replace('hold Mend', 'hold F')
          .replace('Strike downward in the air', 'Press ↓ + J in the air')
          .replace('Dash in the air', 'Press Shift in the air');
  }
  $('#boss').style.opacity = g.battle && g.boss.hp > 0 ? 1 : 0;
  $('.bar div').style.width = (g.boss.hp / g.boss.max) * 100 + '%';
  $('#hurt').style.opacity = g.hurtFlash;
  $('#fade').style.opacity = g.fade;
}

let prev = 0,
  acc = 0;
function update(dt) {
  const g = game;
  if (g.mode === 'paused' || g.mode === 'won') return;
  acc += dt;
  while (acc + 1e-10 >= STEP) {
    g.step(held);
    acc -= STEP;
  }
  for (const event of g.events) {
    stage.event(event);
    audio.effect(event.type);
  }
  g.events.length = 0;
  audio.score(g);
  hud();
  stage.render(g, g.hitstop > 0 ? 0 : dt);
  if (g.mode === 'won') menu();
}
function frame(now) {
  const dt = prev ? Math.min(0.085, (now - prev) / 1000) : 0;
  prev = now;
  update(dt);
  requestAnimationFrame(frame);
}
async function init() {
  await stage.init(game);
  bind();
  hud();
  stage.render(game, 0);
  $('#loading').style.opacity = 0;
  if (__HARNESS__)
    window.testGame = {
      get game() {
        return game;
      },
      stage,
      update,
      held,
      restart,
      pause,
    };
  else requestAnimationFrame(frame);
}
init().catch((err) => {
  $('#loading small').textContent = 'Unable to load. ' + err.message;
  console.error(err);
});
