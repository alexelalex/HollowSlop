// Original live score. Nothing is downloaded or played before the first gesture.
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const chordBook = [
  [38, 45, 53, 60, 64, 69],
  [34, 41, 53, 57, 62, 65],
  [36, 43, 52, 55, 62, 67],
  [33, 40, 52, 57, 60, 64],
  [31, 38, 50, 57, 58, 62],
  [34, 41, 50, 57, 65, 69],
  [36, 43, 52, 55, 59, 64],
  [33, 40, 52, 56, 62, 67],
];
export class Sound {
  constructor() {
    this.muted = false;
    this.beat = 0;
    this.next = 0;
    this.collect = 0;
    this.suspended = false;
  }
  begin() {
    if (!window.AudioContext) return;
    if (!this.c) {
      if (this.muted) return;
      const c = (this.c = new AudioContext());
      this.out = c.createGain();
      this.out.gain.value = 0.46;
      const clip = c.createDynamicsCompressor();
      this.out.connect(clip);
      clip.connect(c.destination);

      // A short stereo reflection and a long, filtered return give the bells their tails.
      const echo = c.createDelay(1);
      echo.delayTime.value = 0.321;
      const decay = c.createGain();
      decay.gain.value = 0.29;
      const soften = c.createBiquadFilter();
      soften.frequency.value = 2600;
      this.room = c.createGain();
      this.room.gain.value = 0.62;
      this.room.connect(echo);
      echo.connect(soften);
      soften.connect(decay);
      decay.connect(echo);
      decay.connect(this.out);
      this.air = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const noise = this.air.getChannelData(0);
      for (let j = 0; j < noise.length; j++) noise[j] = Math.random() * 2 - 1;
    }
    this.pause(this.suspended);
    if (this.c.state === 'suspended') this.c.resume().catch(() => {});
  }
  pause(state) {
    this.suspended = state;
    if (!this.c) return;
    this.out.gain.setTargetAtTime(this.muted ? 0 : state ? 0.085 : 0.46, this.c.currentTime, 0.055);
  }
  envelope(node, at, length, vol, rise, reverb) {
    const gain = this.c.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + rise);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(gain);
    gain.connect(this.out);
    if (reverb) gain.connect(this.room);
  }
  tone(frequency, length, vol, type = 'sine', end = frequency, delay = 0, rise = 0.008) {
    const o = this.c.createOscillator();
    const at = this.c.currentTime + delay;
    o.type = type;
    o.frequency.setValueAtTime(frequency, at);
    o.frequency.exponentialRampToValueAtTime(end, at + length);
    this.envelope(o, at, length, vol, rise, length > 0.2);
    o.start(at);
    o.stop(at + length + 0.03);
  }
  airRush(f, to, d, v) {
    const c = this.c,
      at = c.currentTime;
    const buf = c.createBufferSource();
    buf.buffer = this.air;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.3;
    filter.frequency.setValueAtTime(f, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + d);
    buf.connect(filter);
    this.envelope(filter, at, d, v, d * 0.13, false);
    buf.start(at, Math.random() * 0.35, d);
  }
  chime(n, v = 0.1, len = 2, delay = 0) {
    const f = hz(n);
    this.tone(f, len, v, 'sine', f * 0.998, delay);
    this.tone(f * 2.006, len * 0.61, v * 0.31, 'sine', f * 2, delay);
    this.tone(f * 3.99, len * 0.21, v * 0.12, 'sine', f * 4, delay);
  }
  effect(name) {
    if (!this.c || this.muted) return;
    switch (name) {
      case 'jump':
        this.airRush(540, 2420, 0.18, 0.27);
        this.tone(196, 0.21, 0.06, 'sine', 511);
        break;
      case 'land':
        this.airRush(292, 94, 0.16, 0.44);
        this.tone(106, 0.11, 0.11, 'sine', 42);
        break;
      case 'swing':
        this.airRush(3800, 326, 0.18, 0.39);
        this.tone(500, 0.095, 0.048, 'triangle', 86);
        break;
      case 'bounce':
        this.tone(320, 0.31, 0.085, 'triangle', 840);
        break;
      case 'dash':
        this.airRush(1030, 140, 0.38, 0.68);
        this.tone(386, 0.23, 0.067, 'triangle', 64);
        break;
      case 'rush':
        this.airRush(352, 902, 0.49, 0.41);
        break;
      case 'hit':
        this.airRush(6100, 133, 0.14, 0.65);
        this.tone(231, 0.16, 0.26, 'triangle', 42);
        this.chime(84, 0.057, 0.29);
        break;
      case 'hurt':
        this.airRush(3030, 78, 0.38, 0.55);
        this.tone(204, 0.48, 0.29, 'triangle', 53);
        this.tone(167, 0.45, 0.18, 'triangle', 42);
        break;
      case 'death':
        this.tone(329, 0.91, 0.15, 'sine', 41);
        break;
      case 'slam':
      case 'burst':
        this.tone(129, 0.6, 0.46, 'sine', 23);
        this.airRush(980, 73, 0.55, 0.65);
        break;
      case 'call':
      case 'wake':
        this.chime(38, 0.29, 3.6);
        this.chime(45, 0.14, 3.2, 0.08);
        break;
      case 'gem':
        this.chime([81, 86, 88, 89, 93][this.collect++ % 5], 0.07, 0.52);
        break;
      case 'focus':
        this.tone(275, 0.83, 0.09, 'sine', 814, 0, 0.57);
        break;
      case 'return':
      case 'mend':
      case 'checkpoint':
      case 'bell':
        [62, 69, 76, 81].forEach((n, i) => this.chime(n, 0.087, 1.8, i * 0.12));
        break;
      case 'victory':
        this.airRush(3450, 83, 1.4, 0.5);
        [38, 50, 57, 62, 66, 69, 74, 81, 86].forEach((n, i) => this.chime(n, 0.16, 4, i * 0.173));
        break;
    }
  }
  score(g) {
    if (!this.c || this.muted || !g.started || g.mode !== 'play') return;
    const time = this.c.currentTime;
    if (time < this.next) return;
    const boss = g.battle;
    const step = boss ? 0.242 : 0.53;
    this.next = Math.max(this.next + step, time + step * 0.77);
    const beat = this.beat % 8;
    const chord = chordBook[Math.floor(this.beat / 8) % 8];
    if (beat === 0) {
      chord.slice(0, 4).forEach((n, i) => {
        const f = hz(n);
        this.tone(f, step * 15, 0.067 / (i * 0.24 + 1), 'sine', f * 0.997, 0, step * 2.1);
        this.tone(f * 1.004, step * 14, 0.033 / (i * 0.24 + 1), 'sine', f, 0, step * 2.8);
      });
    }
    if (boss) {
      if (beat % 2 === 0) this.tone(117, 0.41, 0.21, 'sine', 39);
      this.tone(hz(chord[[0, 2, 1, 3, 1, 4, 3, 2][beat]]), 0.5, 0.058, 'triangle');
    }
    const index = (g.area === 1 ? [4, 3, 5, 2, 3, 4, 2, 1] : [2, 4, 3, 5, 4, 1, 3, 5])[beat];
    if (![3, 6].includes(beat)) this.chime(chord[index] + (beat === 2 ? 12 : 0), 0.036, 2.9);
    this.beat++;
  }
}
