import * as THREE from 'three';
import { floors, spikes, lamps, bells, ARENA } from './world.js';
import { clamp } from './game.js';
import { hero, swish, mend } from './hero.js';
import { creature } from './creatures.js';
import * as set from './sets.js';
import { surface, glow, oval, sin, cos, grad, seeded, PI, TAU, sparkle } from './ink.js';
import cavern from '../art/grotto.webp';
import grove from '../art/weald.webp';
import abbey from '../art/belfry.webp';
import stone from '../art/aqueduct.webp';
import props from '../art/relics.webp';

const mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => {
  const n = clamp((x - a) / (b - a), 0, 1);
  return n * n * (3 - 2 * n);
};
const load = (src) =>
  new Promise((done, fail) => {
    const img = new Image();
    img.decoding = 'sync';
    img.onload = () => done(img);
    img.onerror = () => fail(new Error('The scenery could not be decoded.'));
    img.src = src;
  });
const viewport = () => {
  const el = document.getElementById('game');
  return [el.clientWidth, el.clientHeight];
};

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-720, 720, 405, -405, 0.1, 500);
    this.camera.position.set(720, 180, 200);
    this.quad = new THREE.PlaneGeometry(1, 1);
    this.maps = new Map();
    this.layers = [];
    this.camX = 720;
    this.camY = 180;
    this.fx = [];
    this.particles = [];
    this.trails = [];
    this.phase = 0;
    this.gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (this.gl) {
      this.renderer = new THREE.WebGLRenderer({ canvas, context: this.gl, alpha: false });
      this.renderer.setClearColor(0x071129, 1);
    } else this.fallback = canvas.getContext('2d', { alpha: false });
    this.resize();
  }
  resize() {
    const [w, h] = viewport();
    const ratio = w / h;
    const worldW = ratio >= 1.37 ? Math.max(1440, ratio * 733) : Math.max(880, ratio * 1010);
    this.w = worldW;
    this.h = worldW / ratio;
    const hw = this.w / 2,
      hh = this.h / 2;
    Object.assign(this.camera, { left: -hw, right: hw, top: hh, bottom: -hh });
    this.camera.updateProjectionMatrix();
    const d = Math.min(devicePixelRatio || 1, 2, 2350 / w, 1620 / h);
    if (this.renderer) {
      this.renderer.setPixelRatio(d);
      this.renderer.setSize(w, h, false);
    } else {
      this.canvas.width = Math.floor(d * w);
      this.canvas.height = Math.floor(d * h);
    }
  }

  // All artwork lives on world-space planes, including dynamic cels. Textures for
  // repeated scenery and effects are shared, and only visible actors redraw their cels.
  plane(img, x, y, z, w, h, opacity = 1, parallax = 1, py = 1, additive = false, dynamic = false) {
    let map = this.maps.get(img);
    if (!map) {
      map = new THREE.Texture(img);
      map.colorSpace = THREE.SRGBColorSpace;
      if (dynamic) {
        map.generateMipmaps = false;
        map.minFilter = THREE.LinearFilter;
      }
      map.needsUpdate = true;
      this.maps.set(img, map);
    }
    const mat = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      side: THREE.DoubleSide,
    });
    mat.forceSinglePass = true;
    const plane = new THREE.Mesh(this.quad, mat);
    plane.renderOrder = z;
    plane.scale.set(w, h, 1);
    plane.position.set(x, y, z);
    plane.userData = { x, y, parallax, py };
    this.scene.add(plane);
    this.layers.push(plane);
    return plane;
  }
  cel(w, h, z, res = 1.5) {
    const c = surface(w, h, res);
    const mesh = this.plane(c.canvas, 0, 0, z, w, h, 1, 1, 1, false, true);
    return {
      mesh,
      draw: (x, y, fn, ox = w / 2, oy = h / 2) => {
        mesh.position.x = x + (w / 2 - ox);
        mesh.position.y = y + oy - h / 2;
        c.clearRect(0, 0, w, h);
        c.save();
        c.translate(ox, oy);
        fn(c);
        c.restore();
        mesh.material.map.needsUpdate = true;
      },
    };
  }
  async init(g) {
    const [ba, bb, bc, blocks, relics] = await Promise.all(
      [cavern, grove, abbey, stone, props].map(load),
    );
    this.background = [ba, bb, bc].map((img, i) => this.plane(img, 0, 0, -90 + i, 1700, 960));
    const fog = surface(128, 256);
    fog.fillStyle = grad(fog, 0, 256, '#02091dce', '#0918415a', '#13356542', '#132c5094', '#030a1af5');
    fog.fillRect(0, 0, 128, 256);
    this.mist = this.plane(fog.canvas, 0, 0, -86, 1640, 990);
    const light = surface(256, 256);
    glow(light, 128, 128, 128, '#ffffff');
    this.halo = light.canvas;
    this.lights = [];
    const shadow = surface(120, 38);
    for (let i = 0; i < 12; i++) oval(shadow, 60, 19, 55 - i * 3, 17 - i, '#01041930');
    this.shade = shadow.canvas;

    // Long silhouettes and distant monuments scroll more slowly than the aqueduct.
    const [lamp, shrooms, spire] = [0, 1, 2].map((i) => set.prop(relics, i));
    const fence = set.railing(82);
    for (let i = 0; i < 10; i++)
      this.plane(fence, 380 + 1100 * i, -147, -58, 1110, 550, 0.58, 0.77, 0.87);
    const distant = [
      [-70, 180, 620],
      [946, -22, 334],
      [1630, 130, 510],
      [2750, 290, 745],
      [3460, 76, 410],
      [4620, 185, 690],
      [5030, 120, 420],
      [5980, 345, 760],
      [6810, 170, 540],
      [7440, 175, 636],
      [8180, 184, 712],
    ];
    for (const [x, top, h] of distant)
      this.plane(spire, x, top - h / 2, -55, h * 0.52, h, 0.56, 0.85, 0.74);
    for (const floor of floors) {
      const tile = set.terrain(blocks, floor);
      const h = floor.floating ? 300 : 930;
      this.plane(
        tile,
        (floor.left + floor.right) / 2,
        floor.y + 125 - h / 2,
        -10,
        floor.right - floor.left + 64,
        h,
      );
    }
    for (const [x, y] of lamps) {
      this.plane(lamp, x, y + 144, -17, 135, 304);
      this.lights.push(this.light(x + 35, y + 204, 339, 0xffa443, 0.62, -16));
      this.lights.push(this.light(x + 35, y + 204, 117, 0xffca6a, 0.72, -14));
    }
    for (const [x, y, h, flip] of [
      [67, 0, 220, 1],
      [552, 0, 63, -1],
      [1140, 70, 125, 1],
      [1645, 70, 78, 1],
      [2454, 10, 158, -1],
      [3150, 10, 118, 1],
      [3661, 55, 161, -1],
      [4518, 172, 102, -1],
      [5290, 32, 89, 1],
      [6194, 65, 136, 1],
      [6261, 65, 65, -1],
      [7110, 115, 84, 1],
      [7820, 0, 195, -1],
      [8350, 0, 86, 1],
    ]) {
      this.plane(shrooms, x, y + h * 0.46, -15, h * 0.715 * flip, h);
      this.lights.push(this.light(x + flip * h * 0.08, y + h * 0.71, h * 1.75, 0x43efff, 0.28, -14));
    }
    for (const [x, y, h] of [
      [-7, 0, 415],
      [1311, 70, 238],
      [3250, 10, 283],
      [3985, 55, 170],
      [5470, 32, 130],
      [6550, 65, 199],
      [7730, 0, 200],
      [8220, 0, 302],
      [8578, 0, 425],
      [10062, 0, 425],
    ])
      this.plane(spire, x, y + h * 0.46, -20, h * 0.5, h);
    for (const [l, r, y] of spikes) this.plane(set.hazard(r - l), (l + r) / 2, y + 21, -2, r - l, 54);
    const gem = set.gem(),
      bell = set.bell(),
      chain = set.chain(960);
    this.gems = g.gems.map((m) => this.plane(gem, m.x, m.y, -1, 66, 76));
    this.bells = bells.map(([x, y]) => [
      this.plane(bell, x, y, -1, 144, 158),
      this.plane(chain, x, y + 517, -4, 18, 960),
    ]);
    this.shadow = this.plane(this.shade, 0, 0, 1, 90, 23);
    this.playerGlow = this.light(0, 0, 226, 0x87f5ff, 0.23, 3);
    this.player = this.cel(309, 267, 9, 1.7);
    this.slash = this.cel(416, 418, 12, 1.15);
    this.heal = this.cel(252, 252, 13, 1.2);
    this.mobs = g.enemies.map((e) => {
      const big = e.kind === 'owl';
      return {
        body: this.cel(big ? 610 : 228, big ? 505 : 246, 6, big ? 1.25 : 1.5),
        shadow: this.plane(this.shade, e.x, e.y, 1, big ? 214 : 112, big ? 41 : 22, 0.78),
      };
    });
    this.warning = this.cel(390, 460, 4, 1);
    const shot = surface(128, 128);
    glow(shot, 64, 64, 64, '#ff7222');
    oval(shot, 64, 64, 15, 15, '#ffcf56', '#fffbc9', 4);
    sparkle(shot, 64, 64, 29, '#fff9e3');
    this.bolts = Array.from({ length: 8 }, () => this.plane(shot.canvas, 0, 0, 7, 110, 110));
    const canopy = [set.canopy(929, false), set.canopy(33, true)];
    for (let i = 0; i < 7; i++) {
      const x = i * 1875;
      this.plane(canopy[0], x + 184, 0, 16, 884, 510, 0.93, 1.19, 0);
      this.plane(canopy[1], x + 1382, 0, 16, 792, 448, 0.95, 1.19, 0);
    }
    const leaves = set.nearLeaves(11);
    for (const x of [-89, 1548, 2350, 4110, 5350, 5875, 7150, 8390, 9430, 11130, 12610]) {
      this.plane(leaves, x, -158, 18, 735, 308, 0.91, 1.32, 1.08);
    }
    this.haze = this.makeHaze();
    this.createDust();
    this.createEffects();
    this.layers.sort((a, b) => a.renderOrder - b.renderOrder);
    this.snap = true;
    return this;
  }

  light(x, y, w, color, alpha, depth) {
    const plane = this.plane(this.halo, x, y, depth, w, w, alpha, 1, 1, true);
    plane.material.color.setHex(color);
    plane.userData.alpha = alpha;
    return plane;
  }
  makeHaze() {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { clock: { value: 0 }, drift: { value: 0 }, warm: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main(){
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float clock, drift, warm;
        void main(){
          float u = vUv.x+(1.-vUv.y)*.18+drift;
          float columns = .65+.19*sin(u*54.+clock*.4)+.16*sin(u*130.-clock*.28);
          float rays = pow(columns,3.)*smoothstep(.03,.47,vUv.y);
          float mist = exp(-19.*(vUv.y-.4)*(vUv.y-.4))*(.76+.16*sin(10.*u+clock*.46)+.08*cos(35.*vUv.y-clock*.21));
          vec3 tint = mix(vec3(.31,.72,.96),vec3(.98,.58,.44),warm);
          gl_FragColor = vec4(tint, (.13*rays+.16*mist)*smoothstep(0.,.14,vUv.x)*(1.-smoothstep(.86,1.,vUv.x)));
        }`,
    });
    const haze = new THREE.Mesh(this.quad, mat);
    haze.renderOrder = -39;
    this.scene.add(haze);
    return haze;
  }

  createDust() {
    const r = seeded(2342),
      geo = new THREE.BufferGeometry();
    const a = [],
      b = [];
    for (let i = 0; i < 215; i++) {
      a.push(r(), r(), r());
      b.push(r(), r(), r());
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
    geo.setAttribute('drift', new THREE.Float32BufferAttribute(b, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { clock: { value: 0 }, scroll: { value: new THREE.Vector2() }, dpr: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        uniform float clock,dpr;
        uniform vec2 scroll;
        attribute vec3 drift;
        varying vec4 tint;
        void main(){
          float t=clock*(.22+drift.y*.65);
          vec2 pos=position.xy + vec2(.014*sin(t+55.*drift.x),t*.031);
          pos -= scroll*(.21+drift.z*1.13);
          gl_Position=vec4(fract(pos)*2.-1.,.01,1.);
          float radius=pow(drift.z,3.);
          gl_PointSize=(5.+position.z*12.+radius*16.)*dpr;
          vec3 colour=mix(vec3(.59,.91,1.),vec3(1.,.71,.24),step(.68,drift.x));
          tint=vec4(colour,(.44+.33*sin(2.*t+40.*position.z))*(.55+position.z*.52));
        }`,
      fragmentShader: `
        varying vec4 tint;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float power=1.5*exp(-r*r*65.)+.36*max(0.,1.-r)*max(0.,1.-r);
          gl_FragColor=vec4(tint.rgb,power*tint.a);
        }`,
    });
    this.dust = new THREE.Points(geo, mat);
    this.dust.renderOrder = 11;
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  createEffects() {
    const spark = surface(64, 32);
    glow(spark, 32, 16, 16, '#ffffff', 0.6);
    oval(spark, 32, 16, 31, 6, '#ffffff');
    const ring = surface(256, 256);
    oval(ring, 128, 128, 121, 121, null, '#ffffff', 4);
    const pool = (img, count, z) =>
      Array.from({ length: count }, () => {
        const m = this.plane(img, 0, 0, z, 10, 10, 0, 1, 1, true);
        m.visible = false;
        return m;
      });
    this.flecks = pool(spark.canvas, 120, 12);
    this.rings = pool(ring.canvas, 10, 13);
    for (let i = 0; i < 5; i++) {
      const ghost = this.cel(303, 232, 5, 0.85);
      ghost.mesh.visible = false;
      ghost.mesh.material.blending = THREE.AdditiveBlending;
      ghost.mesh.material.color.setHex(0x78dfff);
      this.trails.push(ghost);
    }
    this.lastGhost = 0;
  }

  event(e) {
    const { type, x, y } = e;
    if (type === 'return') this.snap = true;
    if (type === 'swing' || type === 'focus') return;
    const big = type === 'victory' || type === 'death';
    const gold = ['gem', 'hit', 'burst', 'slam', 'bell', 'victory', 'call', 'wake', 'rush'].includes(
      type,
    );
    const land = ['land', 'jump', 'dash', 'rush', 'slam'].includes(type);
    const count = big ? 100 : land ? 14 : type === 'gem' ? 7 : type === 'burst' ? 43 : 25;
    const tint = gold ? 0xffb445 : type === 'hurt' ? 0xff5945 : 0x78f7ff;
    if (!land || type === 'slam') {
      this.fx.push({
        x,
        y,
        age: 0,
        life: big ? 0.83 : 0.34,
        size: big ? 642 : type === 'gem' ? 67 : 165,
        tint,
      });
    }
    for (let i = 0; i < count; i++) {
      const a = Math.random() * (land ? PI : TAU),
        v = (big ? 925 : land ? 214 : 537) * (0.17 + 0.83 * Math.random());
      this.particles.push({
        x,
        y,
        vx: cos(a) * v - (e.dir || 0) * (land ? 222 : -120),
        vy: sin(a) * v,
        age: 0,
        life: (0.22 + Math.random() * 0.46) * (big ? 2 : 1),
        size: Math.random() * 9 + 4,
        tint: i % 4 === 0 ? 0xfffdf0 : tint,
        gravity: big || type === 'burst' ? 818 : land ? 340 : 130,
      });
    }
  }

  updateEffects(dt, g) {
    this.particles = this.particles.filter((a) => (a.age += dt) < a.life).slice(-this.flecks.length);
    this.fx = this.fx.filter((a) => (a.age += dt) < a.life).slice(-this.rings.length);
    this.flecks.forEach((m, i) => {
      const a = this.particles[i];
      m.visible = !!a;
      if (!a) return;
      const life = 1 - a.age / a.life;
      a.x += dt * a.vx;
      a.y += dt * a.vy;
      a.vy -= a.gravity * dt;
      a.vx *= Math.exp(-2.7 * dt);
      m.position.set(a.x, a.y, 12);
      m.rotation.z = Math.atan2(a.vy, a.vx);
      m.material.color.setHex(a.tint);
      m.material.opacity = life;
      m.scale.set((a.size + Math.hypot(a.vx, a.vy) * 0.052) * life, a.size * life, 1);
    });
    this.rings.forEach((m, i) => {
      const a = this.fx[i];
      m.visible = !!a;
      if (!a) return;
      const f = a.age / a.life,
        w = a.size * (1 - (1 - f) ** 3);
      m.position.set(a.x, a.y, 13);
      m.material.color.setHex(a.tint);
      m.material.opacity = (1 - f) ** 2;
      m.scale.set(w, w, 1);
    });
    for (const { mesh } of this.trails) {
      mesh.material.opacity = Math.max(0, mesh.material.opacity - dt * 2.15);
      mesh.visible = mesh.material.opacity > 0;
    }
    if (g.p.dash && this.phase > this.lastGhost + 0.024) {
      const ghost = this.trails.shift();
      this.trails.push(ghost);
      ghost.draw(g.p.x, g.p.y, (c) => hero(c, g.p, this.phase), 151, 189);
      ghost.mesh.visible = true;
      ghost.mesh.material.opacity = 0.36;
      this.lastGhost = this.phase;
    }
  }

  follow(g, dt) {
    const { p } = g;
    const w = this.w,
      h = this.h;
    const inset = Math.min(w / 2 - 32, 608);
    const look = (p.face === 1 ? 1 : -1) * Math.min(96, w * 0.07);
    const start = Math.min(w / 2, 720);
    let x = clamp(p.x + look, start, ARENA.center);
    if (!g.started) x = start;
    if (g.battle)
      x = w >= 1410 ? ARENA.center : clamp(p.x + look * 0.42, ARENA.left + inset, ARENA.right - inset);
    const floor = h * (h > w ? 0.16 : 0.224);
    const targetY = floor + Math.max(0, p.y - 104) * 0.82;
    const immediate = this.snap || !g.started || Math.abs(x - this.camX) > w * 0.76;
    this.camX = immediate ? x : mix(this.camX, x, 1 - Math.exp(-6.8 * dt));
    this.camY = immediate ? targetY : mix(this.camY, targetY, 1 - Math.exp(-4.6 * dt));
    this.snap = false;
    const shake = g.shake;
    this.camera.position.x = this.camX + (Math.random() - 0.5) * shake;
    this.camera.position.y = this.camY + (Math.random() - 0.5) * shake;
    const u = smooth(3250, 4200, this.camX),
      v = smooth(7710, 8640, this.camX);
    const bh = Math.max(h * 1.16, w * 0.68),
      bw = bh * 1.777;
    for (let i = 0; i < 3; i++) {
      const m = this.background[i];
      m.material.opacity = [1, u, v][i];
      m.visible = m.material.opacity > 0 && (i === 2 || (i === 0 ? u : v) < 1);
      const dx = clamp(([1190, 6070, ARENA.center][i] - this.camX) * 0.067, (w - bw) / 2, (bw - w) / 2);
      m.position.x = this.camX + dx;
      m.position.y = this.camY + clamp((floor - this.camY) * 0.116, (h - bh) * 0.47, (bh - h) * 0.47);
      m.scale.set(bw, bh, 1);
    }
    this.mist.position.set(this.camX, this.camY, -86);
    this.mist.scale.set(w + 48, h + 48, 1);
    for (const m of this.layers) {
      const a = m.userData;
      if (a.parallax !== 1) m.position.x = a.x + (1 - a.parallax) * (this.camX - 720);
      if (a.py !== 1)
        m.position.y =
          a.py === 0 ? this.camY + h / 2 + m.scale.y * 0.5 - 135 : a.y + (1 - a.py) * (this.camY - floor);
    }
    this.haze.position.set(this.camX, this.camY, -39);
    this.haze.scale.set(w, h, 1);
    const haze = this.haze.material.uniforms;
    haze.drift.value = this.camX * 0.00013;
    haze.clock.value = this.phase;
    haze.warm.value = v;
    const dust = this.dust.material.uniforms;
    dust.clock.value = this.phase;
    dust.scroll.value.set(this.camX / w, this.camY / h);
    dust.dpr.value = this.canvas.width / w;
  }

  actors(g, dt) {
    const t = this.phase,
      p = g.p;
    this.player.mesh.visible = g.mode !== 'dying';
    this.player.mesh.material.opacity = p.invincible && sin(t * 42) > 0 ? 0.39 : 1;
    this.player.draw(p.x, p.y, (c) => hero(c, p, t), 154, 199);
    this.playerGlow.position.set(p.x, p.y + 69, 3);
    this.playerGlow.material.opacity = p.mending ? 0.43 : 0.21 + 0.04 * sin(t * 3);
    this.shadow.visible = p.ground && g.mode !== 'dying';
    this.shadow.position.set(p.x, p.y + 1, 1);
    this.slash.mesh.visible = p.swing > 0;
    if (p.swing) this.slash.draw(p.x, p.y + 44, (c) => swish(c, p));
    this.heal.mesh.visible = !!p.mending;
    if (p.mending) this.heal.draw(p.x, p.y + 58, (c) => mend(c, p, t));
    this.mobs.forEach(({ body, shadow }, i) => {
      const e = g.enemies[i];
      const big = e.kind === 'owl';
      body.mesh.visible = e.hp > 0 && Math.abs(this.camX - e.x) < this.w / 2 + 310;
      shadow.visible = body.mesh.visible && e.kind !== 'moth';
      shadow.position.x = e.x;
      shadow.material.opacity = big ? 0.87 - e.y * 0.002 : 0.7;
      if (body.mesh.visible)
        body.draw(e.x, e.y, (c) => creature(c, e, t + i), big ? 305 : 114, big ? 405 : 170);
    });
    const b = g.boss;
    this.warning.mesh.visible = b.hp > 0 && ['hover', 'plunge', 'call'].includes(b.phase);
    if (this.warning.mesh.visible)
      this.warning.draw(
        b.x,
        0,
        (c) => {
          c.globalAlpha = 0.58 + 0.18 * sin(t * 27);
          if (b.phase === 'call') {
            for (const y of [26, ...(b.hp <= 8 ? [126] : [])]) {
              glow(c, 0, -y, 93, '#ff7c22', 0.67);
              oval(c, 0, -y, 171, 5, '#ffcb76');
            }
          } else {
            c.fillStyle = grad(c, -240, 0, '#fc592000', '#fc5b2260');
            c.fillRect(-86, -240, 172, 240);
            oval(c, 0, 0, 106, 12, '#ff921e', '#ffe6a3', 3.5);
          }
        },
        195,
        352,
      );
    this.bolts.forEach((m, i) => {
      const bolt = g.bolts[i];
      m.visible = !!bolt;
      if (bolt) m.position.set(bolt.x, bolt.y, 7);
    });
    this.gems.forEach((m, i) => {
      m.visible = !g.gems[i].taken;
      if (m.visible) m.position.y = m.userData.y + sin(t * 3 + i * 0.76) * 5;
    });
    this.bells.forEach(([m, chain], i) => {
      m.visible = chain.visible = !g.bells[i];
      m.rotation.z = sin(t * 1.78 + i) * 0.118;
    });
    this.lights.forEach(
      (m, i) =>
        (m.material.opacity = m.userData.alpha * (0.94 + 0.092 * sin(t * 7 + i) + 0.051 * sin(t * 11))),
    );
    this.updateEffects(dt, g);
  }

  paintFallback() {
    // The same orthographic scene can still be played if a browser blocks WebGL.
    const c = this.fallback,
      s = this.canvas.width / this.w,
      cam = this.camera.position;
    c.setTransform(s, 0, 0, s, 0, 0);
    c.fillStyle = '#09142c';
    c.fillRect(0, 0, this.w, this.h);
    for (const m of this.layers) {
      const { x, y } = m.position;
      if (!m.visible || Math.abs(x - cam.x) > (this.w + Math.abs(m.scale.x)) / 2) continue;
      c.save();
      c.translate(x - cam.x + this.w / 2, this.h / 2 + cam.y - y);
      c.rotate(-m.rotation.z);
      if (m.scale.x < 0) c.scale(-1, 1);
      const w = Math.abs(m.scale.x),
        h = m.scale.y;
      c.globalAlpha = m.material.opacity;
      if (m.material.blending === THREE.AdditiveBlending) c.globalCompositeOperation = 'lighter';
      c.drawImage(m.material.map.image, -w / 2, -h / 2, w, h);
      c.restore();
    }
  }
  render(g, dt) {
    this.phase += dt;
    this.follow(g, dt);
    this.actors(g, dt);
    if (this.renderer) this.renderer.render(this.scene, this.camera);
    else this.paintFallback();
  }
}
