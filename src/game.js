import { ARENA, checkpointX, floors, makeEnemies, makeGems, bells, spikes } from './world.js';

export const STEP = 1 / 120;
export const clamp = (a, low, high) => Math.max(low, Math.min(high, a));
const moveTo = (a, b, delta) => a + clamp(b - a, -delta, delta);
const sign = Math.sign;
const JUMP = 1010,
  GRAVITY = 2240,
  RUN = 402;
const playerRadius = 19;
export const MEND_COST = 30;

function player(x, y, health) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    face: 1,
    hp: health,
    max: health,
    charge: MEND_COST,
    ground: true,
    safeX: x,
    safeY: y,
    coyote: 0.09,
    jumpBuffer: 0,
    attackBuffer: 0,
    dashBuffer: 0,
    swing: 0,
    attack: 'side',
    attackFace: 1,
    slashId: 0,
    cooldown: 0,
    dash: 0,
    dashCooldown: 0,
    airDash: true,
    hurt: 0,
    invincible: 0,
    mending: 0,
    land: 0,
    gait: 0,
    run: 0,
    jumping: false,
  };
}

export class Game {
  constructor() {
    this.p = player(410, 0, 5);
    this.started = false;
    this.mode = 'play';
    this.time = 0;
    this.age = 0;
    this.hitstop = 0;
    this.deaths = 0;
    this.score = 0;
    this.checkpoint = 0;
    this.area = 0;
    this.enemies = makeEnemies();
    this.boss = this.enemies.at(-1);
    this.battle = false;
    this.bells = [false, false];
    this.gems = makeGems();
    this.bolts = [];
    this.events = [];
    this.pending = new Set();
    this.shake = 0;
    this.fade = 0;
    this.hurtFlash = 0;
    this.lastTitle = 0;
    this.tip = '';
    this.tipLeft = 0;
    this.tipsSeen = new Set();
    this.timer = 0;
  }

  emit(type, x = this.p.x, y = this.p.y, extra = {}) {
    this.events.push({ type, x, y, ...extra });
  }
  hint(id, text, duration = 3) {
    if (this.tipsSeen.has(id)) return;
    this.tipsSeen.add(id);
    this.tip = text;
    this.tipLeft = duration;
  }
  press(action) {
    if (this.mode !== 'play') return;
    this.started = true;
    this.pending.add(action);
  }

  // One fixed physics step. Edges are queued through hit stop and between rendered frames.
  step(held) {
    if (this.mode === 'paused' || this.mode === 'won') return;
    this.age += STEP;
    this.shake *= 0.9;
    this.hurtFlash = Math.max(0, this.hurtFlash - STEP * 2.9);
    this.fade = Math.max(0, this.fade - STEP * 2);
    if (this.hitstop > 0) {
      this.hitstop -= STEP;
      return;
    }
    if (this.mode === 'dying' || this.mode === 'ending') {
      this.timer -= STEP;
      if (this.mode === 'dying') {
        this.fade = clamp(1 - this.timer * 1.6, 0, 1);
        if (this.timer <= 0) this.respawn();
      } else {
        if (this.timer <= 0) this.mode = 'won';
      }
      return;
    }
    if (!this.started) return;
    this.time += STEP;
    this.tipLeft -= STEP;
    this.move(held);
    this.pending.clear();
    if (this.mode !== 'play') return;
    this.explore();
    if (this.p.swing > 0.055) this.strike();
    if (this.mode !== 'play') return;
    for (const e of this.enemies) {
      if (e.hp <= 0 || Math.abs(e.x - this.p.x) > 1200) continue;
      this.enemy(e);
      if (this.mode !== 'play') return;
    }
    this.projectiles();
    this.hazards();
  }

  move(keys) {
    const p = this.p;
    for (const key of [
      'invincible',
      'hurt',
      'dashCooldown',
      'cooldown',
      'jumpBuffer',
      'attackBuffer',
      'dashBuffer',
      'swing',
      'land',
    ])
      p[key] = Math.max(0, p[key] - STEP);
    const steer = Number(keys.has('right')) - Number(keys.has('left'));
    if (this.pending.has('jump')) p.jumpBuffer = 0.135;
    if (this.pending.has('attack')) p.attackBuffer = 0.14;
    if (this.pending.has('dash')) p.dashBuffer = 0.13;
    p.coyote = p.ground ? 0.093 : Math.max(0, p.coyote - STEP);

    const canAct = p.hurt <= 0;
    if (canAct && !p.dash && steer) p.face = steer;
    if (canAct && !p.dash && p.dashBuffer && !p.dashCooldown && (p.ground || p.airDash)) {
      if (!p.ground) p.airDash = false;
      p.dash = 0.152;
      p.dashCooldown = 0.51;
      p.dashBuffer = 0;
      p.swing = 0;
      p.jumping = false;
      p.vy = 0;
      p.vx = p.face * 1330;
      this.emit('dash', p.x, p.y + 35, { dir: p.face });
    }
    if (canAct && !p.dash && p.jumpBuffer && p.coyote) {
      const drop =
        keys.has('down') &&
        p.ground &&
        floors.some(
          (b) => b.floating && b.y === p.y && p.x > b.left - playerRadius && p.x < b.right + playerRadius,
        );
      p.jumpBuffer = 0;
      p.ground = false;
      p.coyote = 0;
      p.jumping = !drop;
      if (drop) {
        p.y -= 3;
        p.vy = -127;
      } else {
        p.vy = JUMP;
        this.emit('jump');
      }
    }
    if (p.jumping && !keys.has('jump') && p.vy > 0) {
      p.vy *= 0.44;
      p.jumping = false;
    }
    if (canAct && !p.dash && !p.cooldown && (p.attackBuffer || keys.has('attack'))) {
      p.attackBuffer = 0;
      p.swing = 0.21;
      p.slashId++;
      p.cooldown = 0.305;
      p.attackFace = p.face;
      p.attack = keys.has('up') ? 'up' : keys.has('down') && !p.ground ? 'down' : 'side';
      this.emit('swing', p.x, p.y + 40, { dir: p.attackFace });
    }
    if (
      canAct &&
      keys.has('mend') &&
      p.ground &&
      !steer &&
      !p.dash &&
      !p.swing &&
      p.hp < p.max &&
      p.charge >= MEND_COST
    ) {
      if (!p.mending) this.emit('focus');
      p.mending += STEP;
      if (p.mending >= 0.78) {
        p.hp++;
        p.charge -= MEND_COST;
        p.mending = 0;
        this.emit('mend', p.x, p.y + 55);
      }
    } else {
      p.mending = 0;
      if (this.pending.has('mend') && p.hp < p.max && p.charge < MEND_COST)
        this.hint('refill', 'Strike foes to fill your lantern');
    }
    if (p.dash > 0) {
      p.dash = Math.max(0, p.dash - STEP);
      if (!p.dash) p.vx = steer * RUN;
    } else {
      if (canAct) p.vx = moveTo(p.vx, steer * RUN, (steer ? 5700 : 7200) * STEP);
      p.vy = Math.max(-1250, p.vy - GRAVITY * STEP);
    }
    p.run = moveTo(p.run, steer && p.ground && canAct ? 1 : 0, STEP * 15);
    p.gait += STEP * 16 * p.run;
    const lastX = p.x,
      lastY = p.y;
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.x = clamp(p.x, this.battle ? ARENA.left + 30 : 57, ARENA.right - 30);
    const wasGround = p.ground;
    p.ground = false;
    for (const floor of floors) {
      const { left, right, y, floating } = floor;
      if (p.x + playerRadius <= left || p.x - playerRadius >= right) continue;
      if (!floating && lastY < y - 0.2) {
        if (lastX + playerRadius <= left + 0.01) {
          p.x = left - playerRadius;
          p.vx = 0;
        }
        if (lastX - playerRadius >= right - 0.01) {
          p.x = right + playerRadius;
          p.vx = 0;
        }
        continue;
      }
      if (lastY >= y - 0.2 && p.y <= y && p.vy <= 0) {
        if (!wasGround && p.vy < -280) {
          this.emit('land', p.x, y);
          p.land = 0.11;
        }
        p.y = y;
        p.vy = 0;
        p.ground = true;
        p.airDash = true;
        p.jumping = false;
        if (
          !floating &&
          p.x > left + 28 &&
          p.x < right - 28 &&
          !spikes.some(([a, b]) => p.x > a - 55 && p.x < b + 55)
        ) {
          p.safeX = clamp(p.x, left + 62, right - 62);
          p.safeY = y;
        }
      }
    }
    if (p.y < -180) {
      this.damage(0, true);
      if (this.mode === 'play') {
        p.x = p.safeX;
        p.y = p.safeY;
        p.ground = true;
        p.vx = p.vy = p.hurt = 0;
        p.airDash = true;
        this.fade = 0.58;
      }
    }
  }

  explore() {
    const p = this.p;
    const zone = p.x < 3690 ? 0 : p.x < 8060 ? 1 : 2;
    if (zone !== this.area) {
      this.area = zone;
      this.lastTitle = this.time;
    }
    if (zone > this.checkpoint) {
      this.checkpoint = zone;
      p.hp = p.max;
      p.charge = Math.max(p.charge, MEND_COST);
      this.emit('checkpoint', p.x, p.y + 45);
      this.hint('checkpoint' + zone, 'Lantern lit  ·  Checkpoint reached', 2.35);
    }
    for (const gem of this.gems) {
      if (gem.taken || Math.abs(gem.x - p.x) > 87) continue;
      if (Math.hypot(gem.x - p.x, (gem.y - p.y - 44) * 0.72) < 85) {
        gem.taken = true;
        this.score++;
        p.charge = Math.min(90, p.charge + 3);
        this.emit('gem', gem.x, gem.y);
      }
    }
    for (let i = 0; i < bells.length; i++) {
      const [x, y] = bells[i];
      if (!this.bells[i] && Math.hypot(x - p.x, y - p.y - 52) < 135)
        this.hint('bell' + i, 'Strike the silver bell');
    }
    if (p.x > ARENA.left + 80 && !this.battle) {
      this.battle = true;
      this.emit('wake', this.boss.x, this.boss.y + 75);
      this.phase(this.boss, 'wake', 1.32);
      this.tipLeft = 0;
    }
    if (p.x > 1910 && p.x < 2020) this.hint('bounce', 'Strike downward in the air to bounce', 3.5);
    if (p.x > 6520 && p.x < 6700) this.hint('air', 'Dash in the air to extend a jump');
  }

  inReach(x, y, r, h) {
    const p = this.p,
      dx = x - p.x,
      dy = y - p.y;
    if (p.attack === 'up') return Math.abs(dx) < r + 64 && dy < 182 && dy + h > 40;
    if (p.attack === 'down') return Math.abs(dx) < r + 55 && dy + h > -117 && dy < 14;
    return dx * p.attackFace >= -r - 10 && dx * p.attackFace < r + 142 && dy < 104 && dy + h > -13;
  }

  bounce() {
    const p = this.p;
    p.vy = 833;
    p.airDash = true;
    p.jumping = false;
    p.dashCooldown = 0;
    p.swing = 0.05;
    this.emit('bounce', p.x, p.y - 14);
  }

  strike() {
    const p = this.p;
    for (let i = 0; i < bells.length; i++) {
      const [x, y] = bells[i];
      if (!this.bells[i] && this.inReach(x, y - 24, 28, 55)) {
        this.bells[i] = true;
        p.hp = ++p.max;
        this.emit('bell', x, y);
        this.hitstop = 0.065;
        this.hint('found' + i, 'Silver bell  ·  Vitality increased', 3.2);
        if (p.attack === 'down') this.bounce();
      }
    }
    for (const e of this.enemies) {
      if (!e.hp || e.lastHit === p.slashId || (e.kind === 'owl' && !this.battle)) continue;
      if (!this.inReach(e.x, e.y, e.radius, e.height)) continue;
      const boss = e.kind === 'owl';
      e.hp--;
      e.lastHit = p.slashId;
      e.flash = 0.128;
      p.charge = Math.min(90, p.charge + 10);
      if (p.attack === 'down') this.bounce();
      if (p.attack === 'side') p.vx = -p.attackFace * 166;
      this.hitstop = 0.052;
      this.shake = 5.4;
      this.emit('hit', e.x, e.y + e.height * 0.5, { dir: sign(e.x - p.x) });
      if (!e.hp) {
        this.emit(boss ? 'victory' : 'burst', e.x, e.y + e.height * 0.5);
        this.score += boss ? 15 : 3;
        this.shake = boss ? 13 : 8;
        if (boss) {
          this.hitstop = 0.16;
          this.timer = 1.7;
          this.mode = 'ending';
          this.bolts.length = 0;
          return;
        }
      } else if (!boss) {
        e.hurt = 0.23;
        e.vx = sign(e.x - p.x) * 340;
        this.phase(e, e.kind === 'moth' ? 'return' : 'idle', e.kind === 'moth' ? 0.98 : 0.47);
      }
    }
  }

  damage(dir, pit = false) {
    const p = this.p;
    if (this.mode !== 'play' || (!pit && (p.invincible || p.dash))) return;
    p.hp--;
    p.hurt = 0.19;
    p.invincible = 1.17;
    p.vx = dir * 358;
    p.vy = 385;
    p.ground = false;
    p.dash = p.swing = p.mending = p.coyote = 0;
    p.jumping = false;
    this.shake = 9;
    this.hitstop = 0.076;
    this.hurtFlash = 1;
    this.emit('hurt', p.x, p.y + 53);
    if (!p.hp) {
      this.deaths++;
      this.mode = 'dying';
      this.timer = 1.06;
      this.emit('death', p.x, p.y + 56);
    } else if (p.charge >= MEND_COST) this.hint('heal', 'Stand still and hold Mend to heal', 3.3);
  }

  hazards() {
    const p = this.p;
    for (const [a, b, y] of spikes) {
      if (p.x < a - 6 || p.x > b + 6 || p.y < y - 1) continue;
      if (p.attack === 'down' && p.swing > 0.056 && p.y - y < 133) this.bounce();
      else if (p.y < y + 30) this.damage(p.x < (a + b) / 2 ? -1 : 1);
    }
  }

  respawn() {
    this.p = player(checkpointX[this.checkpoint], this.checkpoint === 1 ? 55 : 0, this.p.max);
    this.area = this.checkpoint;
    this.battle = false;
    this.bolts.length = 0;
    const fresh = makeEnemies();
    for (const e of this.enemies) if (e.hp > 0) Object.assign(e, fresh[e.id]);
    this.mode = 'play';
    this.fade = 1;
    this.tipLeft = 0;
    this.lastTitle = this.time;
    this.emit('return');
    this.pending.clear();
  }

  phase(e, phase, seconds) {
    e.phase = phase;
    e.timer = seconds;
    e.duration = seconds;
  }

  enemy(e) {
    const p = this.p,
      dx = p.x - e.x,
      dy = p.y - e.y;
    e.age += STEP;
    e.flash = Math.max(0, e.flash - STEP);
    e.timer -= STEP;
    const boss = e.kind === 'owl';
    if (e.hurt > 0) {
      e.hurt -= STEP;
      e.x += e.vx * STEP;
      e.vx *= 0.91;
      if (e.kind === 'beetle') e.x = clamp(e.x, e.left, e.right);
      return;
    }
    if (boss) {
      if (!this.battle) return;
      this.owl(e);
    } else if (e.kind === 'beetle') {
      if (e.phase === 'wind') {
        if (e.timer <= 0) {
          this.phase(e, 'charge', 0.52);
          this.emit('rush', e.x, e.y);
        }
      } else {
        const charging = e.phase === 'charge';
        e.x += STEP * (charging ? 371 : 47) * e.dir;
        const edge = e.x <= e.left || e.x >= e.right;
        if (edge) {
          e.x = clamp(e.x, e.left, e.right);
          e.dir = e.x === e.left ? 1 : -1;
        }
        if (charging && (edge || e.timer <= 0)) this.phase(e, 'idle', 1);
        if (!charging && e.timer <= 0 && Math.abs(dx) < 237 && Math.abs(dy) < 85) {
          e.dir = sign(dx) || 1;
          this.phase(e, 'wind', 0.43);
        }
      }
    } else {
      if (e.phase === 'idle') {
        e.x = e.homeX + 89 * Math.sin(e.age * 1.15);
        e.y = e.homeY + Math.sin(e.age * 2.7) * 24;
        e.dir = sign(dx) || 1;
        if (e.timer <= 0 && Math.abs(dx) < 325 && Math.abs(dy) < 265) this.phase(e, 'aim', 0.52);
      } else if (e.phase === 'aim') {
        e.y += STEP * 82;
        if (e.timer <= 0) {
          e.vx = dx / 0.52;
          e.vy = (dy + 14) / 0.52;
          this.phase(e, 'dive', 0.52);
          this.emit('rush', e.x, e.y);
        }
      } else if (e.phase === 'dive') {
        e.x += e.vx * STEP;
        e.y += e.vy * STEP;
        if (e.timer <= 0) this.phase(e, 'rest', 0.48);
      } else if (e.phase === 'rest') {
        if (e.timer <= 0) this.phase(e, 'return', 1);
      } else {
        e.x += STEP * 4 * (e.homeX - e.x);
        e.y += STEP * 4 * (e.homeY - e.y);
        if (e.timer <= 0) this.phase(e, 'idle', 0.4);
      }
    }
    if (Math.abs(p.x - e.x) < e.radius + 14 && p.y < e.y + e.height - 4 && p.y + 74 > e.y + 4)
      this.damage(sign(p.x - e.x) || -e.dir);
  }

  owl(e) {
    const fast = e.hp <= 8;
    const ready = e.timer <= 0;
    const aim = () => {
      e.dir = sign(this.p.x - e.x) || 1;
    };
    switch (e.phase) {
      case 'wake':
      case 'rest':
        aim();
        if (ready) {
          e.cycle = (e.cycle + 1) % 3;
          if (e.cycle === 0) this.phase(e, 'wind', fast ? 0.52 : 0.74);
          if (e.cycle === 1) this.phase(e, 'lift', 0.58);
          if (e.cycle === 2) this.phase(e, 'call', 0.72);
        }
        break;
      case 'wind':
        if (ready) {
          this.phase(e, 'charge', 1.58);
          this.emit('rush', e.x, e.y);
        }
        break;
      case 'charge': {
        const edge = e.dir < 0 ? ARENA.left + 122 : ARENA.right - 122;
        e.x = moveTo(e.x, edge, STEP * (fast ? 1130 : 907));
        if (e.x === edge || ready) {
          this.slam(e, false);
          this.phase(e, 'rest', fast ? 0.84 : 1.12);
        }
        break;
      }
      case 'lift':
        e.y = Math.sin((1 - e.timer / 0.58) * Math.PI * 0.5) * 288;
        if (ready) this.phase(e, 'hover', fast ? 0.74 : 1);
        break;
      case 'hover':
        e.y = 288 + Math.sin(e.age * 10) * 7;
        if (e.timer > 0.33)
          e.x = moveTo(e.x, clamp(this.p.x, ARENA.left + 103, ARENA.right - 103), STEP * 1200);
        if (ready) this.phase(e, 'plunge', 0.3);
        break;
      case 'plunge':
        e.y = Math.max(0, e.y - 1500 * STEP);
        if (e.y === 0) {
          this.slam(e, true);
          this.phase(e, 'rest', 1.22);
        }
        break;
      case 'call':
        if (ready) {
          for (const vx of [-1, 1]) {
            this.bolts.push({ x: e.x, y: 26, vx: vx * 390, vy: 0 });
            if (fast) this.bolts.push({ x: e.x, y: 126, vx: vx * 382, vy: 0 });
          }
          this.emit('call', e.x, 70);
          this.phase(e, 'rest', 1.1);
        }
        break;
    }
  }

  slam(e, wave) {
    this.shake = 8;
    this.emit('slam', e.x, 0);
    if (wave) for (const dir of [-1, 1]) this.bolts.push({ x: e.x, y: 29, vx: dir * 328, vy: 0 });
  }

  projectiles() {
    const p = this.p;
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.x += STEP * b.vx;
      b.y += STEP * b.vy;
      if (b.x < ARENA.left || b.x > ARENA.right) {
        this.bolts.splice(i, 1);
        continue;
      }
      if (p.swing > 0.05 && this.inReach(b.x, b.y - 14, 16, 28)) {
        this.emit('gem', b.x, b.y);
        this.bolts.splice(i, 1);
        if (p.attack === 'down') this.bounce();
      } else if (Math.abs(p.x - b.x) < 34 && b.y > p.y - 14 && b.y < p.y + 86 && !p.dash) {
        this.damage(sign(b.vx));
        this.bolts.splice(i, 1);
      }
    }
  }
}
