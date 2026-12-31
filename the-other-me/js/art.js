/* THE OTHER ME — pixel art core: bronze & sepia palette, drawing helpers, drifting mist, canvas registry. */
(function () {
  'use strict';

  var C = {
    ink0: '#060504', ink1: '#0b0907', ink2: '#110e0b', ink3: '#17130f', ink4: '#1f1913',
    wall0: '#130f0c', wall1: '#1a1511', wall2: '#221b15', wall3: '#2e251b', wall4: '#3c3022',
    teal0: '#241c15', teal1: '#33291d', teal2: '#463726', teal3: '#6f7358',
    cyan: '#a7a17f', cyanHi: '#cdc59f', cyanPale: '#e7e0c2',
    amber0: '#3a2a18', amber1: '#5e4726', amber2: '#8c6f3f', amber3: '#b4955e', amber4: '#d4b982', amberPale: '#f4e3bd',
    rust0: '#3c2219', rust1: '#6a3826', rust2: '#964636', rust3: '#bf6d4f',
    lav0: '#3a3026', lav1: '#635440', lav2: '#998a72', lav3: '#b9a48f',
    green0: '#1f2418', green1: '#343c28', green2: '#566044', green3: '#93a184',
    skinA: '#c29c84', skinAs: '#94765f', skinAd: '#6a5042',
    skinL: '#d6bba6', skinLs: '#ae9181', skinLd: '#84695c',
    skinS: '#c9a188', skinSs: '#9e806c', skinSd: '#735a4c',
    hairD: '#1b1612', hairM: '#2e2420', hairL: '#55362f',
    pale: '#cfd0bf', cream: '#dbcdb2', paper: '#cdb99e', paperD: '#a88a74',
    white: '#ebe2cd', red: '#964636', redHi: '#c06346'
  };

  /* ---------- deterministic pseudo-random ---------- */
  function rng(seed) {
    var s = (seed >>> 0) || 1;
    return function () {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function px(ctx, x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, Math.max(1, w | 0), Math.max(1, h | 0));
  }

  // Filled pixel circle (no anti-aliasing)
  function disc(ctx, cx, cy, r, c) {
    ctx.fillStyle = c;
    for (var dy = -r; dy <= r; dy++) {
      var w = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect((cx - w) | 0, (cy + dy) | 0, w * 2 + 1, 1);
    }
  }

  function ring(ctx, cx, cy, r, c) {
    ctx.fillStyle = c;
    for (var a = 0; a < 360; a += 4) {
      var rad = a * Math.PI / 180;
      ctx.fillRect(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), 1, 1);
    }
  }

  // Chunky pixel line (Bresenham)
  function line(ctx, x0, y0, x1, y1, c, thick) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
    var dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    var err = dx + dy;
    ctx.fillStyle = c;
    var guard = 0;
    while (guard++ < 2000) {
      ctx.fillRect(x0, y0, thick || 1, thick || 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  // Soft translucent rectangle (used for light pools, fog, vignettes)
  function glow(ctx, x, y, w, h, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
    ctx.restore();
  }

  // Dithered vertical gradient bands (pixel-art friendly)
  function bands(ctx, x, y, w, h, colors) {
    var n = colors.length;
    for (var i = 0; i < n; i++) {
      var y0 = y + Math.round(h * i / n), y1 = y + Math.round(h * (i + 1) / n);
      px(ctx, x, y0, w, y1 - y0, colors[i]);
    }
  }

  // Edge vignette made of stepped translucent frames
  function vignette(ctx, W, H, strength) {
    var s = strength == null ? 0.28 : strength;
    var steps = 5;
    for (var i = 0; i < steps; i++) {
      var a = s * (1 - i / steps) * 0.55;
      var pad = i * 3;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = '#050403';
      ctx.fillRect(0, pad, W, 3);
      ctx.fillRect(0, H - pad - 3, W, 3);
      ctx.fillRect(pad, 0, 3, H);
      ctx.fillRect(W - pad - 3, 0, 3, H);
      ctx.restore();
    }
  }

  function rain(ctx, x, y, w, h, t, count, seed, color, speed, len) {
    var r = rng(seed || 7);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (var i = 0; i < count; i++) {
      var rx = r(), ry = r(), rl = r(), sp = 0.6 + r() * 0.8;
      var l = (len || 5) + Math.floor(rl * 4);
      var yy = y + ((ry * h + t * (speed || 90) * sp) % h);
      var xx = x + ((rx * w - t * 14 * sp) % w + w) % w;
      ctx.fillStyle = color || 'rgba(196,180,140,0.30)';
      ctx.fillRect(xx | 0, yy | 0, 1, l);
      if (rl > 0.72) ctx.fillRect((xx - 1) | 0, (yy + l) | 0, 1, 1);
    }
    ctx.restore();
  }

  // Drifting mist bands drawn over scenes. rgb is an 'r,g,b' string; t is seconds.
  function fog(ctx, x, y, w, h, t, rgb, alpha, seed) {
    rgb = rgb || '168,146,106';
    var r = rng(seed || 11);
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    for (var i = 0; i < 6; i++) {
      var dir = i % 2 ? 1 : -1;
      var speed = 3 + r() * 6;
      var span = w * 2.4;
      var fx0 = r() * span, fy0 = y + h * (0.34 + r() * 0.64), bw = w * (0.3 + r() * 0.32), bh = h * (0.1 + r() * 0.17);
      var a = alpha * (0.55 + r() * 0.45);
      var cx = ((fx0 + (t || 0) * speed * dir) % span + span) % span - w * 0.7;
      var g = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
      g.addColorStop(0, 'rgba(' + rgb + ',0)');
      g.addColorStop(0.5, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = g;
      ctx.fillRect(Math.round(cx - bw), Math.round(fy0 - bh / 2), Math.round(bw * 2), Math.round(bh));
    }
    ctx.restore();
  }

  var FOG_KINDS = {
    office: { violet: 0.11, ember: 0.07, speed: 1.0 },
    map: { violet: 0.10, ember: 0.05, speed: 0.8 },
    report: { violet: 0.10, ember: 0.06, speed: 0.9 },
    evidence: { violet: 0.07, ember: 0.02, speed: 0.6 }
  };

  /* ---------- registry ---------- */
  var defs = {};
  var entries = [];
  var audioPlaying = false;
  var lastFrame = 0;

  function register(kind, def) { defs[kind] = def; }

  function entryFor(canvas) {
    for (var i = 0; i < entries.length; i++) if (entries[i].canvas === canvas) return entries[i];
    return null;
  }

  function drawEntry(e, t) {
    var ctx = e.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, e.def.W, e.def.H);
    try {
      e.def.draw(ctx, {
        t: t, W: e.def.W, H: e.def.H,
        id: e.id, mood: e.mood, minutes: e.minutes, alert: e.alert, closed: e.closed,
        audioPlaying: audioPlaying
      });
    } catch (err) {
      // Never let one artwork break the loop
      if (window.console && console.warn) console.warn('art:', e.datasetKind, err);
      e.dirty = false;
    }
    var fk = FOG_KINDS[e.kind];
    if (fk) {
      var seed = (e.id ? e.id.length * 7 : 5) + e.def.W;
      fog(ctx, 0, 0, e.def.W, e.def.H, t * fk.speed, '158,136,98', fk.violet, seed);
      if (fk.ember > 0) fog(ctx, 0, 0, e.def.W, e.def.H, t * fk.speed + 11, '168,96,68', fk.ember, seed + 13);
    }
    e.dirty = false;
  }

  function mountAll(root, opts) {
    opts = opts || {};
    // prune detached
    for (var i = entries.length - 1; i >= 0; i--) if (!entries[i].canvas.isConnected) entries.splice(i, 1);
    var scope = root || document;
    var list = scope.querySelectorAll('canvas[data-art]');
    for (var j = 0; j < list.length; j++) {
      var cv = list[j];
      if (entryFor(cv)) continue;
      var kind = cv.dataset.art;
      var def = defs[kind];
      if (!def) continue;
      cv.width = def.W; cv.height = def.H;
      var ctx = cv.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      var minutes = parseInt(cv.dataset.minutes || opts.minutes || '0', 10) || 0;
      var e = {
        canvas: cv, ctx: ctx, kind: kind, def: def, datasetKind: kind,
        id: cv.dataset.id || null, mood: cv.dataset.mood || 'neutral',
        minutes: minutes, alert: cv.dataset.alert === '1' || !!opts.alert,
        closed: cv.dataset.closed === '1', dirty: true
      };
      e.animated = typeof def.animated === 'function' ? !!def.animated(e.id) : !!def.animated;
      entries.push(e);
      drawEntry(e, 0);
    }
  }

  function setPortrait(canvas, mood) {
    var e = entryFor(canvas);
    if (e) { e.mood = mood || 'neutral'; e.dirty = true; drawEntry(e, 0); }
  }

  function audioPlay(flag) { audioPlaying = !!flag; }

  function redrawAll() {
    entries.forEach(function (e) { e.dirty = true; if (!e.animated) drawEntry(e, 0); });
  }

  function frame(now) {
    window.requestAnimationFrame(frame);
    if (document.hidden) return;
    var t = now / 1000;
    if (now - lastFrame < 33) return;
    lastFrame = now;
    var alive = false;
    for (var i = entries.length - 1; i >= 0; i--) {
      var e = entries[i];
      if (!e.canvas.isConnected) { entries.splice(i, 1); continue; }
      alive = true;
      if (e.animated || e.dirty) drawEntry(e, t);
    }
    if (!alive && entries.length) entries.length = 0;
  }
  window.requestAnimationFrame(frame);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { redrawAll(); });
  }

  window.MD_ART = {
    C: C, rng: rng, px: px, disc: disc, ring: ring, line: line, glow: glow,
    bands: bands, vignette: vignette, rain: rain, fog: fog,
    register: register, mountAll: mountAll, setPortrait: setPortrait,
    audioPlay: audioPlay, redrawAll: redrawAll
  };
})();
