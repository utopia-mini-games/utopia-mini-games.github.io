/* ==================================================================
   بلند آسمان — procedural synthwave / SFX
   ================================================================== */
(function (BA) {
  'use strict';

  const Audio = {
    ctx: null,
    master: null,
    musicBus: null,
    sfxBus: null,
    noiseBuf: null,
    muted: false,
    musicOn: true,
    paused: false,
    mood: 'menu',
    timer: null,
    step: 0,
    nextTime: 0,
    tempo: 96,
    started: false,
    lastShoot: 0,

    init: function () {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const c = new AC();
        this.ctx = c;
        this.master = c.createGain();
        this.master.gain.value = this.muted ? 0 : 0.8;
        this.master.connect(c.destination);

        this.musicBus = c.createGain();
        this.musicBus.gain.value = 0.26;
        this.musicBus.connect(this.master);

        this.sfxBus = c.createGain();
        this.sfxBus.gain.value = 0.5;
        this.sfxBus.connect(this.master);

        const len = Math.floor(c.sampleRate * 1.2);
        this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

        this.nextTime = c.currentTime + 0.1;
        this.startScheduler();
        this.started = true;
      } catch (err) {
        this.ctx = null;
      }
    },

    resume: function () {
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    },

    setMuted: function (muted) {
      this.muted = !!muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
      }
    },

    setMusic: function (on) {
      this.musicOn = !!on;
      if (this.musicBus && this.ctx) {
        this.musicBus.gain.setTargetAtTime(this.musicOn ? 0.26 : 0, this.ctx.currentTime, 0.08);
      }
    },

    setPaused: function (paused) {
      this.paused = !!paused;
      if (this.musicBus && this.ctx) {
        this.musicBus.gain.setTargetAtTime(
          this.paused || !this.musicOn ? 0 : 0.26,
          this.ctx.currentTime,
          0.12
        );
      }
    },

    setMood: function (mood) {
      if (mood === this.mood) return;
      this.mood = mood || 'menu';
      const conf = MOODS[this.mood] || MOODS.menu;
      this.tempo = conf.tempo;
      this.step = 0;
      if (this.ctx) this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.08);
    },

    startScheduler: function () {
      const self = this;
      if (this.timer) return;
      this.timer = setInterval(function () { self.schedule(); }, 55);
    },

    schedule: function () {
      if (!this.ctx) return;
      if (this.paused) {
        this.nextTime = this.ctx.currentTime + 0.05;
        return;
      }
      const horizon = this.ctx.currentTime + 0.22;
      let guard = 0;
      while (this.nextTime < horizon && guard < 12) {
        this.playStep(this.step, this.nextTime);
        this.nextTime += (60 / this.tempo) / 4;
        this.step++;
        guard++;
      }
      if (this.nextTime < this.ctx.currentTime) this.nextTime = this.ctx.currentTime + 0.05;
    },

    playStep: function (step, time) {
      const conf = MOODS[this.mood] || MOODS.menu;
      const s = step % 16;
      const bar = Math.floor(step / 16) % 4;
      const chord = conf.chords[bar];
      const root = conf.root;
      const soft = conf.soft;

      /* pad on bar start */
      if (s === 0) {
        for (let i = 0; i < chord.length; i++) {
          this.voice('saw', midi(chord[i]), time, (60 / this.tempo) * 4, soft ? 0.018 : 0.024, 620, -0.02);
        }
        this.voice('triangle', midi(root - 12), time, (60 / this.tempo) * 4, 0.02, 260, 0);
      }

      /* bass */
      if (conf.bass.indexOf(s) >= 0) {
        const n = chord[s % chord.length] - 12;
        this.voice('triangle', midi(n), time, 0.16, soft ? 0.028 : 0.045, 420, -0.02);
        this.voice('square', midi(n), time, 0.09, 0.012, 300, 0);
      }

      /* arp */
      if (s % 2 === 0 || (conf.boss && s % 1 === 0)) {
        const seq = conf.arp;
        const n = chord[seq[(step / 2 | 0) % seq.length] % chord.length] + 12 * (1 + (seq[(step / 2 | 0) % seq.length] >= chord.length ? 1 : 0));
        this.voice('square', midi(n), time, 0.11, soft ? 0.009 : 0.013, 1400, 0);
      }

      /* lead motif */
      if (conf.lead && s === conf.lead.at && bar % 2 === 0) {
        const notes = conf.lead.notes;
        for (let i = 0; i < notes.length; i++) {
          this.voice('triangle', midi(notes[i]), time + i * 0.11, 0.18, 0.015, 1800, 0);
        }
      }

      /* drums */
      if (!soft) {
        if (s === 0 || s === 8 || (conf.boss && s === 10)) this.kick(time, conf.boss ? 0.09 : 0.07);
        if (s === 4 || s === 12) this.snare(time, 0.035);
        if (s % 2 === 0) this.hat(time, s % 4 === 0 ? 0.012 : 0.007);
        if (conf.boss && s === 14) this.snare(time + 0.03, 0.02);
      } else {
        if (s === 0) this.kick(time, 0.035);
        if (s === 8) this.hat(time, 0.008);
      }

      /* shimmer every bar */
      if (s === 0 && conf.shimmer) {
        this.voice('sine', midi(chord[chord.length - 1] + 24), time + 0.06, 0.9, 0.007, 4000, 0);
      }
    },

    voice: function (type, freq, time, dur, gain, filterFreq, detune) {
      if (!this.ctx || this.paused) return;
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, time);
      if (detune) o.detune.setValueAtTime(detune * 100, time);
      let out = o;
      if (filterFreq) {
        const f = c.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = filterFreq;
        f.Q.value = 0.6;
        o.connect(f);
        out = f;
      }
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      out.connect(g);
      g.connect(this.musicBus);
      o.start(time);
      o.stop(time + dur + 0.05);
    },

    noise: function (time, dur, gain, type, freq, q) {
      if (!this.ctx || !this.noiseBuf) return;
      const c = this.ctx;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = c.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.value = freq || 1800;
      f.Q.value = q || 1;
      const g = c.createGain();
      g.gain.setValueAtTime(Math.max(0.0002, gain), time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(f);
      f.connect(g);
      g.connect(this.sfxBus);
      src.start(time);
      src.stop(time + dur + 0.02);
    },

    kick: function (time, gain) {
      if (!this.ctx) return;
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(130, time);
      o.frequency.exponentialRampToValueAtTime(42, time + 0.12);
      g.gain.setValueAtTime(gain, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
      o.connect(g);
      g.connect(this.musicBus);
      o.start(time);
      o.stop(time + 0.24);
    },

    snare: function (time, gain) {
      this.noise(time, 0.11, gain, 'bandpass', 2200, 0.8);
      this.voice('triangle', 180, time, 0.08, gain * 0.5, 800, 0);
    },

    hat: function (time, gain) {
      this.noise(time, 0.035, gain, 'highpass', 6500, 0.8);
    },

    /* ------------------------------ SFX ------------------------------ */

    sfx: function (name) {
      if (!this.ctx || this.muted) return;
      const c = this.ctx;
      const t = c.currentTime + 0.005;
      if (name === 'shoot') {
        if (t - this.lastShoot < 0.035) return;
        this.lastShoot = t;
        this.sfxTone('square', 780, 420, t, 0.045, 0.014);
      } else if (name === 'enemyShoot') {
        this.sfxTone('sawtooth', 300, 180, t, 0.07, 0.012);
      } else if (name === 'hit') {
        this.noise(t, 0.05, 0.03, 'highpass', 2600, 0.9);
        this.sfxTone('square', 260, 180, t, 0.04, 0.01);
      } else if (name === 'explode') {
        this.noise(t, 0.36, 0.11, 'lowpass', 900, 0.7);
        this.sfxTone('sine', 110, 38, t, 0.4, 0.08);
      } else if (name === 'bigExplode') {
        this.noise(t, 0.7, 0.16, 'lowpass', 600, 0.6);
        this.sfxTone('sine', 90, 28, t, 0.8, 0.1);
        this.sfxTone('sawtooth', 220, 50, t + 0.06, 0.4, 0.04);
      } else if (name === 'playerHit') {
        this.sfxTone('sawtooth', 180, 55, t, 0.35, 0.09);
        this.noise(t, 0.25, 0.09, 'bandpass', 900, 0.6);
      } else if (name === 'special') {
        const notes = [523, 659, 784, 1046];
        for (let i = 0; i < notes.length; i++) this.sfxTone('triangle', notes[i], notes[i], t + i * 0.06, 0.16, 0.035);
      } else if (name === 'phoenix') {
        for (let i = 0; i < 6; i++) this.sfxTone('sine', 880 + i * 120, 1400 + i * 120, t + i * 0.07, 0.08, 0.025);
      } else if (name === 'blade') {
        this.sfxTone('sawtooth', 220, 1600, t, 0.22, 0.06);
        this.noise(t, 0.22, 0.05, 'highpass', 2400, 0.7);
      } else if (name === 'lock') {
        this.sfxTone('square', 1200, 1200, t, 0.06, 0.02);
        this.sfxTone('square', 1600, 1600, t + 0.07, 0.06, 0.02);
      } else if (name === 'pickup') {
        this.sfxTone('sine', 660, 660, t, 0.09, 0.03);
        this.sfxTone('sine', 990, 990, t + 0.08, 0.12, 0.03);
      } else if (name === 'click') {
        this.sfxTone('square', 820, 620, t, 0.05, 0.018);
      } else if (name === 'alarm') {
        this.sfxTone('square', 440, 440, t, 0.16, 0.03);
        this.sfxTone('square', 330, 330, t + 0.18, 0.2, 0.03);
      } else if (name === 'victory') {
        const notes = [523, 659, 784, 1046, 1318];
        for (let i = 0; i < notes.length; i++) this.sfxTone('triangle', notes[i], notes[i], t + i * 0.12, 0.2, 0.04);
      } else if (name === 'defeat') {
        const notes = [392, 330, 262, 196];
        for (let i = 0; i < notes.length; i++) this.sfxTone('triangle', notes[i], notes[i], t + i * 0.16, 0.25, 0.04);
      } else if (name === 'phase') {
        this.sfxTone('sawtooth', 120, 480, t, 0.4, 0.05);
        this.noise(t, 0.4, 0.06, 'bandpass', 1200, 0.7);
      }
    },

    sfxTone: function (type, f1, f2, time, dur, gain) {
      if (!this.ctx) return;
      const c = this.ctx;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f1, time);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), time + dur);
      g.gain.setValueAtTime(Math.max(0.0002, gain), time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      o.connect(g);
      g.connect(this.sfxBus);
      o.start(time);
      o.stop(time + dur + 0.03);
    }
  };

  function midi(n) {
    return 440 * Math.pow(2, (n - 69) / 12);
  }

  const MOODS = {
    menu: {
      tempo: 82, root: 45, soft: true, shimmer: true,
      chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]],
      bass: [0, 8], arp: [0, 1, 2, 1, 0, 2, 1, 2],
      lead: { at: 0, notes: [69, 72, 76, 72] }
    },
    mission0: {
      tempo: 104, root: 38, soft: false, shimmer: false,
      chords: [[50, 53, 57], [46, 50, 53], [41, 45, 48], [48, 52, 55]],
      bass: [0, 3, 6, 8, 11, 14], arp: [0, 2, 1, 2, 0, 2, 1, 2],
      lead: { at: 8, notes: [62, 65, 69, 65] }
    },
    mission1: {
      tempo: 112, root: 43, soft: false, shimmer: true,
      chords: [[55, 58, 62], [51, 55, 58], [46, 50, 53], [53, 57, 60]],
      bass: [0, 3, 6, 8, 11, 14], arp: [0, 2, 1, 2, 0, 2, 1, 2],
      lead: { at: 8, notes: [67, 70, 74, 70] }
    },
    mission2: {
      tempo: 124, root: 40, soft: false, shimmer: false,
      chords: [[52, 55, 59], [48, 52, 55], [43, 47, 50], [50, 54, 57]],
      bass: [0, 2, 3, 6, 8, 10, 11, 14], arp: [0, 1, 2, 1, 0, 2, 1, 2],
      lead: { at: 8, notes: [64, 67, 71, 74] }
    },
    boss: {
      tempo: 132, root: 41, soft: false, shimmer: false, boss: true,
      chords: [[53, 56, 60], [49, 53, 56], [44, 48, 51], [51, 55, 58]],
      bass: [0, 2, 4, 6, 8, 10, 12, 14], arp: [0, 1, 2, 1, 0, 2, 1, 2],
      lead: { at: 0, notes: [65, 68, 72, 68] }
    },
    ending: {
      tempo: 76, root: 48, soft: true, shimmer: true,
      chords: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]],
      bass: [0, 8], arp: [0, 1, 2, 1, 0, 2, 1, 2],
      lead: { at: 0, notes: [72, 76, 79, 76] }
    }
  };

  BA.Audio = Audio;
})(window.BA = window.BA || {});
