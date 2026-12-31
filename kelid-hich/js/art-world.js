/* کلیدِ هیچ — sky, town, khaneqah, wall, gates, street */
(function (K) {
  'use strict';

  const STOPS = [
    {
      t: 0,
      c: {
        skyTop: '#dde3d4', skyMid: '#f0e6cf', skyBot: '#f7e2bc',
        sun: '#f7e2b2', glow: '#f8ecd0',
        far: '#cbb99a', far2: '#ad9a7f',
        wall: '#d8bc93', wallLight: '#ead3aa', wallDark: '#bd9e75',
        street: '#ddc198', streetDark: '#c7a97f',
        tile: '#528f88', tileDark: '#3c6c66',
        wood: '#6e4c34', woodDark: '#4a3122',
        ink: '#2d2721', cream: '#f5e9d2',
        tree: '#5c6b59', treeDark: '#414f41'
      }
    },
    {
      t: 0.55,
      c: {
        skyTop: '#d9ddc7', skyMid: '#efe1bd', skyBot: '#f4d9a2',
        sun: '#f5d28e', glow: '#f6e1b8',
        far: '#c9b087', far2: '#a68e6c',
        wall: '#dab984', wallLight: '#eed19b', wallDark: '#b99561',
        street: '#dfbf8e', streetDark: '#c8a675',
        tile: '#4d8a83', tileDark: '#396762',
        wood: '#6a472f', woodDark: '#462d1d',
        ink: '#2a231d', cream: '#f6e9ce',
        tree: '#586c54', treeDark: '#3d4d3c'
      }
    },
    {
      t: 1,
      c: {
        skyTop: '#4b3d52', skyMid: '#8e5b5d', skyBot: '#d98a63',
        sun: '#f0a360', glow: '#e9a273',
        far: '#67505d', far2: '#483642',
        wall: '#9a7560', wallLight: '#b28b72', wallDark: '#7b5948',
        street: '#906f5c', streetDark: '#765748',
        tile: '#40706e', tileDark: '#2f5453',
        wood: '#4b322a', woodDark: '#34221d',
        ink: '#221a1c', cream: '#f1dfc2',
        tree: '#303d3b', treeDark: '#232e2d'
      }
    }
  ];

  K.palette = function (t) {
    t = K.clamp(t, 0, 1);
    let a = STOPS[0], b = STOPS[1], u = t / 0.55;
    if (t > 0.55) { a = STOPS[1]; b = STOPS[2]; u = (t - 0.55) / 0.45; }
    const out = {};
    for (const k in a.c) out[k] = K.mixHex(a.c[k], b.c[k], u);
    out.t = t;
    return out;
  };

  K.archPath = function (cx, base, halfW, springY) {
    const c = K.ctx;
    c.beginPath();
    c.moveTo(cx - halfW, base);
    c.lineTo(cx - halfW, springY);
    c.arc(cx, springY, halfW, Math.PI, 0, false);
    c.lineTo(cx + halfW, base);
    c.closePath();
  };

  /* ------------------------------------------------------------------ */
  K.drawSky = function (S) {
    const c = K.ctx, P = S.pal;
    const g = c.createLinearGradient(0, 0, 0, K.GROUND);
    g.addColorStop(0, P.skyTop);
    g.addColorStop(0.58, P.skyMid);
    g.addColorStop(1, P.skyBot);
    c.fillStyle = g;
    c.fillRect(0, 0, K.W, K.GROUND);
    const h = c.createLinearGradient(0, K.GROUND - 170, 0, K.GROUND);
    h.addColorStop(0, K.rgba(P.glow, 0));
    h.addColorStop(1, K.rgba(P.glow, 0.22));
    c.fillStyle = h;
    c.fillRect(0, K.GROUND - 170, K.W, 170);
  };

  K.drawSun = function (S) {
    const c = K.ctx, P = S.pal;
    const x = 748 - S.dayT * 95;
    const y = 165 + S.dayT * 172;
    const r = 44;
    const halo = c.createRadialGradient(x, y, 6, x, y, 220);
    halo.addColorStop(0, K.rgba(P.glow, 0.55));
    halo.addColorStop(0.35, K.rgba(P.glow, 0.18));
    halo.addColorStop(1, K.rgba(P.glow, 0));
    c.fillStyle = halo;
    c.fillRect(x - 230, y - 230, 460, 460);
    c.fillStyle = K.rgba(P.sun, 0.92);
    c.beginPath();
    c.arc(x, y, r, 0, K.TAU);
    c.fill();
    c.fillStyle = K.rgba(P.cream, 0.25);
    c.beginPath();
    c.arc(x - 10, y - 10, r * 0.72, 0, K.TAU);
    c.fill();
  };

  K.drawClouds = function (S) {
    const c = K.ctx, P = S.pal;
    c.save();
    for (let i = 0; i < 4; i++) {
      const w = 150 + K.rand(i + 11) * 170;
      const x = ((i * 310 + S.time * (3 + i)) % (K.W + 500)) - 250;
      const y = 78 + K.rand(i + 3) * 92;
      const a = 0.2 - S.dayT * 0.08;
      const g = c.createLinearGradient(0, y - 14, 0, y + 12);
      g.addColorStop(0, K.rgba(P.cream, a * 1.15));
      g.addColorStop(1, K.rgba(P.glow, a * 0.35));
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(x - w * 0.24, y + 2, w * 0.3, 6, 0, 0, K.TAU);
      c.ellipse(x + w * 0.2, y - 2, w * 0.26, 8, 0, 0, K.TAU);
      c.ellipse(x + w * 0.02, y + 1, w * 0.48, 7, 0, 0, K.TAU);
      c.ellipse(x - w * 0.02, y - 6, w * 0.34, 5, 0, 0, K.TAU);
      c.fill();
    }
    c.restore();
  };

  K.drawBirds = function (S) {
    const c = K.ctx, P = S.pal;
    c.save();
    c.globalAlpha = 0.55 - S.dayT * 0.3;
    c.strokeStyle = P.ink;
    c.lineWidth = 1.4;
    c.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = ((S.time * (13 + i * 4) + i * 241) % (K.W + 160)) - 80;
      const y = 92 + i * 28 + Math.sin(S.time * 0.9 + i * 2) * 7;
      const f = Math.sin(S.time * 5 + i) * 3;
      c.beginPath();
      c.moveTo(x - 6, y + f);
      c.quadraticCurveTo(x - 2, y - 3, x, y);
      c.quadraticCurveTo(x + 2, y - 3, x + 6, y + f);
      c.stroke();
    }
    c.restore();
  };

  K.drawSkyline = function (S) {
    const c = K.ctx, P = S.pal;
    const layers = [
      { par: 0.14, step: 214, base: 322, col: P.far, maxH: 96, lights: false },
      { par: 0.29, step: 274, base: 328, col: P.far2, maxH: 76, lights: true }
    ];

    function onion(cx, baseY, r, h) {
      c.beginPath();
      c.moveTo(cx - r, baseY);
      c.bezierCurveTo(cx - r, baseY - h * 0.55, cx - r * 0.45, baseY - h * 0.8, cx - r * 0.16, baseY - h * 0.94);
      c.quadraticCurveTo(cx, baseY - h * 1.1, cx + r * 0.16, baseY - h * 0.94);
      c.bezierCurveTo(cx + r * 0.45, baseY - h * 0.8, cx + r, baseY - h * 0.55, cx + r, baseY);
      c.closePath();
      c.fill();
    }

    for (let l = 0; l < layers.length; l++) {
      const L = layers[l];
      const off = S.cam * L.par;
      const i0 = Math.floor((off - 260) / L.step);
      const i1 = Math.ceil((off + K.W + 260) / L.step);
      c.fillStyle = L.col;
      for (let i = i0; i <= i1; i++) {
        const seed = i * 5.7 + l * 83;
        const x = i * L.step - off;
        const w = L.step * (0.58 + K.rand(seed) * 0.4);
        const h = 18 + K.rand(seed + 1) * L.maxH;
        const top = L.base - h;
        const type = K.rand(seed + 2);

        if (K.rand(seed + 5) > 0.82) {
          const mx = x + w * 0.48;
          c.fillRect(mx - 3, top - 54, 6, 76);
          c.fillRect(mx - 6, top - 32, 12, 3);
          c.beginPath();
          c.moveTo(mx - 6, top - 54);
          c.lineTo(mx, top - 72);
          c.lineTo(mx + 6, top - 54);
          c.closePath();
          c.fill();
        }

        if (type < 0.46) {
          c.fillRect(x, top, w, h + 24);
          for (let bx = x + 4; bx < x + w - 6; bx += 17) {
            c.fillRect(bx, top - 5, 9, 5);
          }
        } else if (type < 0.8) {
          c.fillRect(x, top + 12, w, h + 18);
          onion(x + w * 0.5, top + 12, Math.min(w * 0.42, 44), 26 + h * 0.34);
        } else {
          const mid = top + 14;
          c.fillRect(x, mid, w, h + 18);
          c.beginPath();
          c.moveTo(x, mid + 1);
          c.lineTo(x + w * 0.32, top);
          c.lineTo(x + w * 0.68, top);
          c.lineTo(x + w, mid + 1);
          c.closePath();
          c.fill();
        }

        if (K.rand(seed + 8) > 0.68) {
          const tx = x + w * (0.14 + K.rand(seed + 9) * 0.68);
          c.beginPath();
          c.moveTo(tx, top + 22);
          c.quadraticCurveTo(tx - 9, top - 8, tx, top - 48);
          c.quadraticCurveTo(tx + 9, top - 8, tx, top + 22);
          c.fill();
        }

        if (L.lights && S.dayT > 0.55 && K.rand(seed + 11) > 0.55) {
          c.save();
          c.globalAlpha = (S.dayT - 0.55) / 0.45 * 0.5;
          c.fillStyle = P.glow;
          c.fillRect(x + w * 0.3, top + 26, 2, 2.5);
          c.fillRect(x + w * 0.62, top + 38, 2, 2.5);
          c.restore();
        }
      }
    }

    const g = c.createLinearGradient(0, 232, 0, 338);
    g.addColorStop(0, K.rgba(P.glow, 0));
    g.addColorStop(1, K.rgba(P.glow, 0.2));
    c.fillStyle = g;
    c.fillRect(0, 232, K.W, 106);
  };

  /* ------------------------------------------------------------------ */
  K.KHANEQAH = { x0: 330, x1: 980, doorX: 640 };

  K.drawKhaneqah = function (S) {
    const c = K.ctx, P = S.pal;
    const off = S.cam;
    const x0 = K.KHANEQAH.x0 - off, x1 = K.KHANEQAH.x1 - off;
    if (x1 < -120 || x0 > K.W + 120) return;
    const base = K.GROUND;
    const top = 262;
    const cx = K.KHANEQAH.doorX - off;

    c.fillStyle = P.wall;
    c.fillRect(x0, top, x1 - x0, base - top);

    c.save();
    c.beginPath();
    c.rect(x0, top, x1 - x0, base - top);
    c.clip();
    c.strokeStyle = K.rgba(P.wallDark, 0.16);
    c.lineWidth = 1;
    for (let y = top + 22; y < base; y += 22) {
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x1, y);
      c.stroke();
    }
    for (let y = top + 22, r = 0; y < base; y += 22, r++) {
      for (let x = x0 + (r % 2 ? 23 : 0); x < x1; x += 46) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y - 22);
        c.stroke();
      }
    }
    c.fillStyle = K.rgba(P.wallDark, 0.22);
    c.fillRect(x0, base - 26, x1 - x0, 26);
    c.restore();

    c.fillStyle = P.wallLight;
    c.fillRect(x0, top - 10, x1 - x0, 12);
    for (let x = x0; x < x1; x += 48) {
      c.fillRect(x, top - 18, 28, 9);
    }

    const dx = cx, domeBase = 264;
    const domeFill = c.createLinearGradient(0, 146, 0, domeBase);
    domeFill.addColorStop(0, P.wallLight);
    domeFill.addColorStop(0.55, P.wall);
    domeFill.addColorStop(1, P.wall);
    c.fillStyle = domeFill;
    c.beginPath();
    c.moveTo(dx - 158, domeBase);
    c.bezierCurveTo(dx - 150, 150, dx + 150, 150, dx + 158, domeBase);
    c.closePath();
    c.fill();
    c.strokeStyle = K.rgba(P.wallDark, 0.4);
    c.lineWidth = 1.6;
    c.stroke();
    c.fillStyle = K.rgba(P.wallDark, 0.18);
    c.beginPath();
    c.moveTo(dx + 14, domeBase);
    c.bezierCurveTo(dx + 44, 178, dx + 130, 176, dx + 158, domeBase);
    c.closePath();
    c.fill();
    c.strokeStyle = K.rgba(P.cream, 0.32);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(dx - 145, 232);
    c.bezierCurveTo(dx - 100, 170, dx + 100, 170, dx + 145, 232);
    c.stroke();
    c.fillStyle = K.rgba(P.tile, 0.9);
    c.fillRect(dx - 158, domeBase - 7, 316, 4.5);
    c.fillStyle = K.rgba(P.tileDark, 0.7);
    for (let tx = dx - 150; tx < dx + 152; tx += 22) {
      c.fillRect(tx, domeBase - 4, 10, 1.5);
    }
    c.fillStyle = P.wallDark;
    c.fillRect(dx - 2, 136, 4, 22);
    c.beginPath();
    c.arc(dx, 132, 5, 0, K.TAU);
    c.fill();

    for (let s = -1; s <= 1; s += 2) {
      const wx = dx + s * 218;
      c.save();
      K.archPath(wx, 420, 27, 366);
      c.fillStyle = K.rgba(P.ink, 0.3);
      c.fill();
      c.strokeStyle = K.rgba(P.wallDark, 0.65);
      c.lineWidth = 2;
      c.stroke();
      if (S.dayT > 0.45) {
        c.globalAlpha = (S.dayT - 0.45) / 0.55;
        const glow = c.createRadialGradient(wx, 386, 2, wx, 386, 44);
        glow.addColorStop(0, K.rgba(P.glow, 0.75));
        glow.addColorStop(1, K.rgba(P.glow, 0));
        c.fillStyle = glow;
        c.fillRect(wx - 45, 345, 90, 90);
      }
      c.restore();
    }

    const aw = 88, spring = 352;
    K.archPath(cx, base, aw, spring);
    c.fillStyle = K.rgba(P.ink, 0.52);
    c.fill();
    c.strokeStyle = P.tile;
    c.lineWidth = 8;
    K.archPath(cx, base, aw - 5, spring - 2);
    c.stroke();
    c.strokeStyle = K.rgba(P.cream, 0.35);
    c.lineWidth = 1.5;
    K.archPath(cx, base, aw - 10, spring - 4);
    c.stroke();

    const dh = 58;
    c.save();
    K.archPath(cx, base, dh, spring + 8);
    c.clip();
    c.fillStyle = P.wood;
    c.fillRect(cx - dh, base - 168, dh * 2, 170);
    c.strokeStyle = K.rgba(P.woodDark, 0.8);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(cx, base - 168);
    c.lineTo(cx, base);
    c.stroke();
    for (let x = cx - dh + 14; x < cx + dh; x += 20) {
      c.beginPath();
      c.moveTo(x, base - 166);
      c.lineTo(x, base);
      c.stroke();
    }
    c.fillStyle = K.rgba(P.ink, 0.4);
    for (let y = base - 150; y < base - 10; y += 34) {
      for (let x = cx - dh + 26; x < cx + dh; x += 34) {
        c.beginPath();
        c.arc(x, y, 1.6, 0, K.TAU);
        c.fill();
      }
    }
    c.fillStyle = K.rgba(P.ink, 0.5);
    c.beginPath();
    c.arc(cx, base - 72, 3, 0, K.TAU);
    c.fill();
    c.restore();

    K.roundRect(cx - 50, 282, 100, 26, 4);
    c.fillStyle = P.tileDark;
    c.fill();
    c.strokeStyle = K.rgba(P.cream, 0.45);
    c.lineWidth = 1;
    c.stroke();
    K.text('خانقاه', cx, 300, K.fs(600, 13), P.cream, 'center');

    const lx = cx - 112, ly = 330;
    c.strokeStyle = K.rgba(P.ink, 0.55);
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(lx, 300);
    c.lineTo(lx, ly);
    c.stroke();
    c.fillStyle = P.woodDark;
    K.roundRect(lx - 8, ly, 16, 22, 4);
    c.fill();
    const glow = c.createRadialGradient(lx, ly + 10, 1, lx, ly + 10, 52);
    glow.addColorStop(0, K.rgba(P.glow, S.dayT > 0.4 ? 0.7 : 0.35));
    glow.addColorStop(1, K.rgba(P.glow, 0));
    c.fillStyle = glow;
    c.fillRect(lx - 54, ly - 44, 108, 108);
  };

  /* ------------------------------------------------------------------ */
  K.drawWall = function (S) {
    const c = K.ctx, P = S.pal;
    const top = 300, base = K.GROUND;
    c.fillStyle = P.wall;
    c.fillRect(-20, top, K.W + 40, base - top);

    for (let x = -((S.cam * 0) % 64) - 64; x < K.W + 64; x += 64) {
      const h = 7 + K.rand(Math.floor((x + S.cam) / 64) + 4) * 7;
      c.fillStyle = P.wallLight;
      c.fillRect(x, top - h, 32, h + 2);
      c.fillStyle = K.rgba(P.wallDark, 0.3);
      c.fillRect(x + 32, top - h, 32, h + 2);
    }

    c.save();
    c.beginPath();
    c.rect(0, top, K.W, base - top);
    c.clip();
    c.strokeStyle = K.rgba(P.wallDark, 0.18);
    c.lineWidth = 1;
    for (let y = top + 26; y < base; y += 23) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(K.W, y);
      c.stroke();
    }
    c.strokeStyle = K.rgba(P.wallDark, 0.1);
    for (let y = top + 26, r = 0; y < base; y += 23, r++) {
      const shift = (S.cam + (r % 2 ? 24 : 0)) % 48;
      for (let x = -shift; x < K.W; x += 48) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, y - 23);
        c.stroke();
      }
    }
    c.fillStyle = K.rgba(P.wallDark, 0.22);
    c.fillRect(0, base - 12, K.W, 12);

    for (let i = Math.floor(S.cam / 300) - 1; i < Math.floor((S.cam + K.W) / 300) + 2; i++) {
      const wx = i * 300 + 140;
      const sx = wx - S.cam;
      const insideKh = wx > K.KHANEQAH.x0 - 40 && wx < K.KHANEQAH.x1 + 40;
      const nearDoor = S.doors.some(function (d) { return Math.abs(d.x - wx) < 150; });
      if (insideKh || nearDoor) continue;
      K.archPath(sx, base - 18, 24, base - 64);
      c.fillStyle = K.rgba(P.wallDark, 0.28);
      c.fill();
      c.strokeStyle = K.rgba(P.wallDark, 0.35);
      c.lineWidth = 1.4;
      c.stroke();
    }
    c.restore();

    c.fillStyle = K.rgba(P.wallLight, 0.35);
    c.fillRect(0, top, K.W, 2);
  };

  /* ------------------------------------------------------------------ */
  K.drawGate = function (S, d) {
    const c = K.ctx, P = S.pal;
    const sx = d.x - S.cam;
    if (sx < -190 || sx > K.W + 190) return;
    const base = K.GROUND;
    const e = K.easeOut(K.clamp(d.anim, 0, 1));
    const L = P.wood, LD = P.woodDark;

    c.fillStyle = K.rgba(P.ink, 0.16);
    c.beginPath();
    c.ellipse(sx, base + 6, 104, 10, 0, 0, K.TAU);
    c.fill();

    c.fillStyle = P.wallDark;
    c.fillRect(sx - 94, base - 10, 188, 12);

    K.archPath(sx, base, 84, 334);
    c.fillStyle = P.wallDark;
    c.fill();
    K.archPath(sx, base + 1, 74, 338);
    c.fillStyle = P.tile;
    c.fill();
    K.archPath(sx, base + 1, 66, 342);
    c.fillStyle = K.rgba(P.cream, 0.8);
    c.fill();
    K.archPath(sx, base + 1, 61, 345);
    c.fillStyle = d.open ? P.ink : L;
    c.fill();

    c.save();
    K.archPath(sx, base + 1, 58, 347);
    c.clip();
    const glow = c.createLinearGradient(0, base - 190, 0, base + 2);
    glow.addColorStop(0, 'rgba(72,48,38,0.35)');
    glow.addColorStop(0.42, 'rgba(186,126,76,0.32)');
    glow.addColorStop(0.8, 'rgba(244,192,126,0.82)');
    glow.addColorStop(1, 'rgba(255,226,174,0.95)');
    c.globalAlpha = e;
    c.fillStyle = glow;
    c.fillRect(sx - 62, base - 196, 124, 200);
    const lamp = c.createRadialGradient(sx, base - 28, 4, sx, base - 28, 86);
    lamp.addColorStop(0, 'rgba(255,232,190,0.5)');
    lamp.addColorStop(1, 'rgba(255,210,150,0)');
    c.fillStyle = lamp;
    c.fillRect(sx - 90, base - 120, 180, 124);
    c.globalAlpha = 1;

    c.globalAlpha = 1 - e;

    function drawLeaf(x0, edgeX, shift) {
      c.save();
      c.translate(shift, 0);
      c.fillStyle = L;
      c.fillRect(x0, base - 200, 58, 200);
      c.strokeStyle = K.rgba(LD, 0.85);
      c.lineWidth = 1.4;
      for (let i = 1; i < 4; i++) {
        const lx = x0 + i * 15;
        c.beginPath();
        c.moveTo(lx, base - 196);
        c.lineTo(lx, base);
        c.stroke();
      }
      c.fillStyle = K.rgba(LD, 0.72);
      for (let yy = base - 128; yy < base - 24; yy += 32) {
        for (let i = 1; i < 4; i++) {
          c.beginPath();
          c.arc(x0 + i * 15, yy, 1.5, 0, K.TAU);
          c.fill();
        }
      }
      c.strokeStyle = K.rgba(P.ink, 0.42);
      c.lineWidth = 2;
      c.beginPath();
      c.arc(edgeX, base - 76, 5, 0, K.TAU);
      c.stroke();
      c.restore();
    }

    drawLeaf(sx - 58, sx - 12, -48 * e);
    drawLeaf(sx, sx + 12, 48 * e);
    c.globalAlpha = 1;
    c.restore();

    c.save();
    c.globalAlpha = e;
    const bloom = c.createRadialGradient(sx, base - 40, 8, sx, base - 40, 150);
    bloom.addColorStop(0, K.rgba(P.glow, 0.5));
    bloom.addColorStop(0.5, K.rgba(P.glow, 0.16));
    bloom.addColorStop(1, K.rgba(P.glow, 0));
    c.fillStyle = bloom;
    c.fillRect(sx - 160, base - 190, 320, 230);
    c.fillStyle = 'rgba(255,212,154,0.2)';
    c.beginPath();
    c.moveTo(sx - 56, base - 4);
    c.lineTo(sx - 146, base + 30);
    c.lineTo(sx + 146, base + 30);
    c.lineTo(sx + 56, base - 4);
    c.closePath();
    c.fill();
    c.restore();

    K.roundRect(sx - 54, 208, 108, 32, 6);
    c.fillStyle = P.tileDark;
    c.fill();
    c.strokeStyle = K.rgba(P.cream, 0.55);
    c.lineWidth = 1.2;
    c.stroke();
    K.text(d.name, sx, 230, K.fs(600, 15), P.cream, 'center');

    c.strokeStyle = K.rgba(P.ink, 0.45);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(sx - 100, 300);
    c.lineTo(sx - 116, 336);
    c.stroke();
    c.fillStyle = P.woodDark;
    K.roundRect(sx - 122, 336, 14, 20, 3);
    c.fill();
    if (S.dayT > 0.35) {
      const lg = c.createRadialGradient(sx - 115, 346, 1, sx - 115, 346, 46);
      lg.addColorStop(0, K.rgba(P.glow, 0.55 * (S.dayT - 0.35) / 0.65));
      lg.addColorStop(1, K.rgba(P.glow, 0));
      c.fillStyle = lg;
      c.fillRect(sx - 162, 320, 96, 96);
    }
  };

  /* ------------------------------------------------------------------ */
  K.drawStreet = function (S) {
    const c = K.ctx, P = S.pal;
    const g = c.createLinearGradient(0, K.GROUND, 0, K.H);
    g.addColorStop(0, P.street);
    g.addColorStop(1, P.streetDark);
    c.fillStyle = g;
    c.fillRect(0, K.GROUND, K.W, K.H - K.GROUND);

    c.fillStyle = K.rgba(P.wallDark, 0.35);
    c.fillRect(0, K.GROUND, K.W, 2);
    c.fillStyle = K.rgba(P.ink, 0.08);
    c.fillRect(0, K.GROUND + 2, K.W, 8);

    for (let i = Math.floor(S.cam / 47) - 2; i < Math.floor((S.cam + K.W) / 47) + 3; i++) {
      const x = i * 47 - S.cam;
      const y = 486 + K.rand(i * 3.1) * 46;
      const w = 3 + K.rand(i * 5.7) * 16;
      c.globalAlpha = 0.28;
      c.fillStyle = P.streetDark;
      c.beginPath();
      c.ellipse(x, y, w, 1.6 + K.rand(i + 9) * 1.4, 0, 0, K.TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  };

  K.drawForeground = function (S) {
    const c = K.ctx, P = S.pal;
    for (let i = Math.floor(S.cam / 173) - 1; i < Math.floor((S.cam + K.W) / 173) + 2; i++) {
      const x = i * 173 - S.cam + K.rand(i * 4.3) * 60;
      const y = 514 + K.rand(i + 2) * 20;
      c.save();
      c.strokeStyle = K.rgba(P.treeDark, 0.5);
      c.lineWidth = 1.6;
      c.lineCap = 'round';
      for (let b = 0; b < 3; b++) {
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x - 4 + b * 4, y - 10, x - 8 + b * 7, y - 15 - K.rand(i + b) * 6);
        c.stroke();
      }
      c.restore();
    }
  };

  K.drawCypress = function (S) {
    const cx = S.cypressX - S.cam;
    if (cx < -140 || cx > K.W + 140) return;
    const c = K.ctx, P = S.pal;
    const base = K.GROUND;
    const top = base - 288;
    const sway = Math.sin(S.time * 0.45) * 2.2;
    const swayTop = Math.sin(S.time * 0.45 + 0.9) * 1.6;

    c.fillStyle = K.rgba(P.ink, 0.22);
    c.beginPath();
    c.ellipse(cx + 5, base + 4, 44, 9, 0, 0, K.TAU);
    c.fill();

    c.fillStyle = K.rgba(P.woodDark, 0.9);
    c.beginPath();
    c.moveTo(cx - 5, base);
    c.quadraticCurveTo(cx - 2, base - 26, cx + 1, base - 58);
    c.lineTo(cx + 6, base - 58);
    c.quadraticCurveTo(cx + 4, base - 26, cx + 7, base);
    c.closePath();
    c.fill();

    c.fillStyle = P.treeDark;
    c.beginPath();
    c.moveTo(cx - 35, base - 2);
    c.bezierCurveTo(cx - 45, base - 76, cx - 26 + sway, base - 172, cx + swayTop, top);
    c.bezierCurveTo(cx + 22 + sway, base - 180, cx + 39, base - 78, cx + 34, base - 2);
    c.quadraticCurveTo(cx, base + 7, cx - 35, base - 2);
    c.closePath();
    c.fill();

    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const y = base - 14 - t * 252;
      const w = 9 + (1 - t) * 21;
      const h = 34 + (1 - t) * 24;
      const ox = Math.sin(i * 1.9 + S.time * 0.5) * 1.4 + sway * t;
      c.fillStyle = i % 2 === 0 ? K.rgba(P.tree, 0.3) : K.rgba(P.treeDark, 0.34);
      c.beginPath();
      c.moveTo(cx + ox, y);
      c.bezierCurveTo(cx + ox - w, y - h * 0.2, cx + ox - w * 0.9, y - h * 0.78, cx + ox + 2, y - h);
      c.bezierCurveTo(cx + ox + w * 0.72, y - h * 0.74, cx + ox + w * 0.8, y - h * 0.2, cx + ox, y);
      c.closePath();
      c.fill();
    }

    c.fillStyle = K.rgba(P.tree, 0.34);
    c.beginPath();
    c.moveTo(cx - 5, base - 12);
    c.bezierCurveTo(cx - 23, base - 82, cx - 8 + sway, base - 188, cx + swayTop, top + 4);
    c.bezierCurveTo(cx + 1, base - 174, cx + 4, base - 70, cx + 9, base - 12);
    c.closePath();
    c.fill();
  };

  K.drawScene = function (S) {
    const c = K.ctx;
    K.drawSky(S);
    K.drawSun(S);
    K.drawClouds(S);
    K.drawBirds(S);
    K.drawSkyline(S);
    K.drawWall(S);
    K.drawKhaneqah(S);
    K.drawStreet(S);
    K.drawCypress(S);
    for (let i = 0; i < S.props.length; i++) K.drawProp(S, S.props[i]);
    for (let i = 0; i < S.doors.length; i++) K.drawGate(S, S.doors[i]);
    K.drawDervishAt(S, S.dervishStartX, false);
    K.drawDervishAt(S, S.finalDervishX, true);
    K.drawBoy(S);
    if (S.droppedKey) K.drawDroppedKey(S);
    K.drawParticles(S);
    K.drawForeground(S);
    K.drawMotes(S);
    c.setTransform(K.view.scale, 0, 0, K.view.scale, K.view.ox, K.view.oy);
  };
})(window.K = window.K || {});
