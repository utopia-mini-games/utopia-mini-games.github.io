/* کلیدِ هیچ — core utilities, canvas, sound */
(function (K) {
  'use strict';

  K.W = 960;
  K.H = 540;
  K.GROUND = 470;
  K.WORLD_W = 3720;
  K.TAU = Math.PI * 2;

  K.clamp = function (v, a, b) { return v < a ? a : (v > b ? b : v); };
  K.lerp = function (a, b, t) { return a + (b - a) * t; };
  K.smoothstep = function (t) { t = K.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  K.easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  K.rand = function (seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };
  K.hash = K.rand;

  K.hexToRgb = function (hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  K.rgba = function (color, a) {
    if (String(color).charAt(0) === '#') {
      const c = K.hexToRgb(color);
      return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    }
    const m = String(color).match(/rgba?\(([^)]+)\)/);
    if (m) {
      const p = m[1].split(',').map(function (s) { return parseFloat(s); });
      return 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + a + ')';
    }
    return color;
  };

  K.mixHex = function (a, b, t) {
    const A = K.hexToRgb(a), B = K.hexToRgb(b);
    return 'rgb(' + Math.round(K.lerp(A[0], B[0], t)) + ',' +
      Math.round(K.lerp(A[1], B[1], t)) + ',' +
      Math.round(K.lerp(A[2], B[2], t)) + ')';
  };

  K.FONT = '"Vazirmatn", Tahoma, "Segoe UI", "Noto Naskh Arabic", sans-serif';
  K.fs = function (weight, size) { return weight + ' ' + size + 'px ' + K.FONT; };

  K.canvas = document.getElementById('game');
  K.ctx = K.canvas.getContext('2d');
  K.view = { scale: 1, ox: 0, oy: 0, pw: 0, ph: 0, dpr: 1 };
  K.keys = { left: false, right: false };

  K.fitCanvas = function () {
    const c = K.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, c.clientWidth || window.innerWidth);
    const ch = Math.max(1, c.clientHeight || window.innerHeight);
    const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    const scale = Math.min(pw / K.W, ph / K.H);
    K.view = {
      scale: scale,
      ox: (pw - K.W * scale) / 2,
      oy: (ph - K.H * scale) / 2,
      pw: pw, ph: ph, dpr: dpr
    };
  };

  K.roundRect = function (x, y, w, h, r) {
    const c = K.ctx;
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  };

  K.text = function (txt, x, y, font, color, align, alpha) {
    const c = K.ctx;
    c.save();
    c.direction = 'rtl';
    c.textAlign = align || 'right';
    c.textBaseline = 'alphabetic';
    c.font = font;
    c.fillStyle = color;
    if (alpha != null) c.globalAlpha *= alpha;
    c.fillText(txt, x, y);
    c.restore();
  };

  K.textLTR = function (txt, x, y, font, color, align, alpha) {
    const c = K.ctx;
    c.save();
    c.direction = 'ltr';
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.font = font;
    c.fillStyle = color;
    if (alpha != null) c.globalAlpha *= alpha;
    c.fillText(txt, x, y);
    c.restore();
  };

  K.wrapLines = function (txt, maxW, font) {
    const c = K.ctx;
    c.save();
    c.font = font;
    c.direction = 'rtl';
    const words = txt.split(' ');
    const lines = [];
    let cur = '';
    for (let i = 0; i < words.length; i++) {
      const test = cur ? cur + ' ' + words[i] : words[i];
      if (cur && c.measureText(test).width > maxW) {
        lines.push(cur);
        cur = words[i];
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    c.restore();
    return lines;
  };

  /* ------------------------------------------------------------------ */
  /* Sound — soft generative wind, pad, and small chimes.               */
  /* ------------------------------------------------------------------ */
  K.Sound = {
    ctx: null,
    master: null,
    muted: false,

    init: function () {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        const c = new AC();
        this.ctx = c;
        this.master = c.createGain();
        this.master.gain.value = this.muted ? 0 : 0.65;
        this.master.connect(c.destination);
        this.pad();
        this.wind();
      } catch (e) { /* audio is optional */ }
    },

    resume: function () {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    },

    pad: function () {
      const c = this.ctx;
      const g = c.createGain();
      g.gain.value = 0.15;
      const lp = c.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 330;
      lp.Q.value = 0.5;
      g.connect(lp);
      lp.connect(this.master);
      [110, 164.81, 220].forEach(function (f, i) {
        const o = c.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        const og = c.createGain();
        og.gain.value = [0.11, 0.06, 0.035][i];
        o.connect(og);
        og.connect(g);
        o.start();
      });
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.06;
      const lg = c.createGain();
      lg.gain.value = 0.04;
      lfo.connect(lg);
      lg.connect(g.gain);
      lfo.start();
    },

    wind: function () {
      const c = this.ctx;
      const len = Math.floor(c.sampleRate * 3);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 420;
      bp.Q.value = 0.5;
      const g = c.createGain();
      g.gain.value = 0.014;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start();
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.05;
      const lg = c.createGain();
      lg.gain.value = 140;
      lfo.connect(lg);
      lg.connect(bp.frequency);
      lfo.start();
    },

    tone: function (freq, dur, type, gain, delay, slideTo) {
      if (!this.ctx) return;
      const c = this.ctx;
      const t0 = c.currentTime + (delay || 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain || 0.04), t0 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t0);
      o.stop(t0 + dur + 0.08);
    },

    blip: function () { this.tone(480, 0.08, 'triangle', 0.022, 0, 400); },
    tink: function () {
      this.tone(1760, 0.35, 'sine', 0.035);
      this.tone(2637, 0.22, 'sine', 0.016, 0.01);
    },
    thud: function () { this.tone(120, 0.26, 'sine', 0.045, 0, 58); },
    door: function () {
      const self = this;
      [392, 523.25, 659.25, 783.99].forEach(function (f, i) {
        self.tone(f, 1.5, 'sine', 0.035, i * 0.15);
      });
      this.tone(196, 2.4, 'sine', 0.026, 0, 174);
    },
    chime: function () {
      const self = this;
      [523.25, 659.25, 880].forEach(function (f, i) {
        self.tone(f, 1.8, 'sine', 0.033, i * 0.2);
      });
    },

    /* Tombak — a soft membrane "tom" and a dry rim "bak". */
    noise: function (dur, gain, freq, q, delay) {
      if (!this.ctx) return;
      const c = this.ctx;
      const t0 = c.currentTime + (delay || 0);
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const e = 1 - i / len;
        data[i] = (Math.random() * 2 - 1) * e * e;
      }
      const src = c.createBufferSource();
      src.buffer = buf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = freq || 1800;
      bp.Q.value = q || 1;
      const g = c.createGain();
      g.gain.value = gain || 0.03;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start(t0);
    },

    tombakTom: function (gain, delay) {
      if (!this.ctx) return;
      const c = this.ctx;
      const t0 = c.currentTime + (delay || 0);
      const v = gain == null ? 0.075 : gain;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.46);
      g.connect(this.master);
      const o = c.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(132, t0);
      o.frequency.exponentialRampToValueAtTime(74, t0 + 0.2);
      o.connect(g);
      o.start(t0);
      o.stop(t0 + 0.5);
      const o2 = c.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(286, t0);
      o2.frequency.exponentialRampToValueAtTime(188, t0 + 0.085);
      const g2 = c.createGain();
      g2.gain.value = 0.18;
      o2.connect(g2);
      g2.connect(g);
      o2.start(t0);
      o2.stop(t0 + 0.2);
      this.noise(0.05, v * 0.45, 520, 0.9, delay);
    },

    tombakBak: function (gain, delay) {
      const v = gain == null ? 0.04 : gain;
      this.noise(0.065, v, 2500, 1.3, delay);
      this.tone(1040, 0.055, 'triangle', v * 0.65, delay, 620);
    },

    tombakBar: function (level) {
      if (!this.ctx) return;
      const v = level == null ? 1 : level;
      const bars = [
        [
          ['tom', 0, 1], ['bak', 0.42, 0.5], ['bak', 0.64, 0.35],
          ['tom', 1.28, 0.7], ['bak', 1.72, 0.5], ['tom', 1.94, 0.4],
          ['bak', 2.38, 0.55], ['bak', 2.6, 0.3],
          ['tom', 3.12, 0.62], ['bak', 3.54, 0.35]
        ],
        [
          ['tom', 0, 0.8], ['bak', 0.4, 0.42], ['tom', 0.82, 0.5],
          ['bak', 1.24, 0.4], ['bak', 1.46, 0.28],
          ['tom', 2.02, 0.75], ['bak', 2.46, 0.42], ['bak', 2.68, 0.3],
          ['tom', 3.22, 0.5], ['bak', 3.66, 0.32]
        ]
      ];
      this.barCount = (this.barCount || 0) + 1;
      const bar = bars[this.barCount % 2];
      for (let i = 0; i < bar.length; i++) {
        const h = bar[i];
        if (h[0] === 'tom') this.tombakTom(0.075 * v * h[2], h[1]);
        else this.tombakBak(0.042 * v * h[2], h[1]);
      }
    },

    tombakFill: function (level) {
      if (!this.ctx) return;
      const v = level == null ? 1 : level;
      this.tombakTom(0.095 * v, 0);
      this.tombakBak(0.05 * v, 0.16);
      this.tombakBak(0.038 * v, 0.3);
      this.tombakTom(0.07 * v, 0.52);
      this.tombakBak(0.045 * v, 0.72);
    },

    toggle: function () {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.08);
      }
    }
  };
})(window.K = window.K || {});
