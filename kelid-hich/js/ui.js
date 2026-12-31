/* کلیدِ هیچ — interface, title and ending cards */
(function (K) {
  'use strict';

  const CREAM = '#f4e8d1';
  const INK = '#2b241f';
  const GOLD = '#d3a86a';

  K.drawKeycap = function (x, y, letter, size, wide) {
    const c = K.ctx;
    const s = size || 22;
    const w = wide || s;
    c.save();
    c.fillStyle = 'rgba(28,23,20,0.82)';
    K.roundRect(x, y, w, s, 5);
    c.fill();
    c.strokeStyle = 'rgba(244,232,209,0.28)';
    c.lineWidth = 1;
    c.stroke();
    K.textLTR(letter, x + w / 2, y + s / 2 + 0.5, K.fs(600, Math.round(s * 0.52)), CREAM, 'center');
    c.restore();
  };

  /* ------------------------------------------------------------------ */
  K.drawPrompt = function (S) {
    const f = S.focus;
    if (!f || S.promptAlpha < 0.01) return;
    const c = K.ctx;
    const a = K.clamp(S.promptAlpha, 0, 1);
    const x = K.clamp(f.worldX - S.cam, 120, K.W - 120);
    const y = f.promptY + Math.sin(S.time * 2.4) * 3;
    c.save();
    c.globalAlpha = a;

    c.font = K.fs(600, 14.5);
    const tw = c.measureText(f.label).width;
    const key = 22, gap = 8, pad = 12, h = 34;
    const w = pad * 2 + key + gap + tw;
    const bx = x - w / 2;
    const by = y - h;

    c.shadowColor = 'rgba(10,8,6,0.35)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 3;
    K.roundRect(bx, by, w, h, 9);
    c.fillStyle = 'rgba(246,236,215,0.97)';
    c.fill();
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(43,36,31,0.55)';
    c.lineWidth = 1.3;
    c.stroke();

    c.beginPath();
    c.moveTo(x - 6, by + h);
    c.lineTo(x, by + h + 7);
    c.lineTo(x + 6, by + h);
    c.closePath();
    c.fillStyle = 'rgba(246,236,215,0.97)';
    c.fill();

    if (K.touch) {
      const cx = bx + pad + 10, cy = by + 17;
      c.beginPath();
      c.arc(cx, cy, 9.5, 0, K.TAU);
      c.strokeStyle = 'rgba(43,36,31,0.4)';
      c.lineWidth = 1.3;
      c.stroke();
      c.beginPath();
      c.arc(cx, cy, 4.6, 0, K.TAU);
      c.fillStyle = 'rgba(43,36,31,0.75)';
      c.fill();
    } else {
      K.drawKeycap(bx + pad - 1, by + 6, 'E', 22);
    }
    K.text(f.label, bx + w - pad, by + 22, K.fs(600, 14.5), INK, 'right');
    c.restore();
  };

  K.drawKeyChip = function (S) {
    if (!S.hasKey) return;
    const c = K.ctx;
    const w = 232, h = 50, x = K.W - 34 - w, y = 26;
    c.save();
    c.fillStyle = 'rgba(27,22,19,0.5)';
    K.roundRect(x, y, w, h, 12);
    c.fill();
    c.strokeStyle = 'rgba(244,232,209,0.16)';
    c.lineWidth = 1;
    c.stroke();
    K.drawKey(x + 28, y + 25, 0.5, -0.3, '#c98456', 1, 4);
    K.text('کلیدِ زنگ‌زده', x + w - 16, y + 30, K.fs(500, 14), CREAM, 'right');
    K.text(K.touch ? 'دکمهٔ رها کردن' : 'Q  رها کن', x + w - 16, y + 45, K.fs(400, 10.5), CREAM, 'right', 0.55);
    c.restore();
  };

  K.drawControlStrip = function (S) {
    if (K.touch) return;
    const c = K.ctx;
    c.save();
    const font = K.fs(500, 13);
    c.font = font;
    const items = [
      { keys: '← →', kw: 42, label: 'راه رفتن' },
      { keys: 'E', kw: 22, label: 'تعامل' }
    ];
    if (S.hasKey) items.push({ keys: 'Q', kw: 22, label: 'رها کردن' });
    const pad = 14, sep = 18, gap = 7, bh = 30;
    let total = pad * 2;
    for (let i = 0; i < items.length; i++) {
      items[i].lw = c.measureText(items[i].label).width;
      total += items[i].kw + gap + items[i].lw;
      if (i < items.length - 1) total += sep;
    }
    const bx = 22, by = K.H - 46;
    c.globalAlpha = 0.72;
    c.fillStyle = 'rgba(25,20,17,0.42)';
    K.roundRect(bx, by, total, bh, 9);
    c.fill();
    let x = bx + total - pad;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      K.text(it.label, x, by + 20, font, CREAM, 'right');
      const kx = x - it.lw - gap - it.kw;
      K.drawKeycap(kx, by + 4, it.keys, 22, it.kw);
      x = kx - sep;
    }
    c.restore();
  };

  K.drawToast = function (S) {
    const t = S.toast;
    if (!t || S.dialogue) return;
    const c = K.ctx;
    let a = 1;
    if (t.t < 0.3) a = t.t / 0.3;
    if (t.dur - t.t < 0.7) a = (t.dur - t.t) / 0.7;
    a = K.clamp(a, 0, 1);
    const font = K.fs(500, 14.5);
    const lines = K.wrapLines(t.text, 720, font);
    c.save();
    c.font = font;
    let maxW = 0;
    for (let i = 0; i < lines.length; i++) {
      maxW = Math.max(maxW, c.measureText(lines[i]).width);
    }
    const w = maxW + 44;
    const h = 22 + lines.length * 24;
    const x = (K.W - w) / 2;
    const y = 82;
    c.globalAlpha = a;
    c.shadowColor = 'rgba(8,6,5,0.35)';
    c.shadowBlur = 12;
    c.shadowOffsetY = 3;
    c.fillStyle = 'rgba(31,25,21,0.86)';
    K.roundRect(x, y, w, h, 12);
    c.fill();
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(244,232,209,0.16)';
    c.lineWidth = 1;
    c.stroke();
    for (let i = 0; i < lines.length; i++) {
      K.text(lines[i], K.W / 2, y + 30 + i * 24, font, CREAM, 'center');
    }
    c.restore();
  };

  K.drawDialogue = function (S) {
    const d = S.dialogue;
    if (!d) return;
    const c = K.ctx;
    const e = K.easeOut(K.clamp(d.panel, 0, 1));
    const px = 32;
    const py = K.H - 32 - 152 + (1 - e) * 16;
    const pw = K.W - 64;
    const ph = 152;
    const line = d.lines[d.index];

    c.save();
    const scrim = c.createLinearGradient(0, K.H - 250, 0, K.H);
    scrim.addColorStop(0, 'rgba(12,9,7,0)');
    scrim.addColorStop(1, 'rgba(12,9,7,0.42)');
    c.fillStyle = scrim;
    c.fillRect(0, K.H - 250, K.W, 250);

    c.globalAlpha = e;
    c.shadowColor = 'rgba(8,6,5,0.4)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    K.roundRect(px, py, pw, ph, 16);
    c.fillStyle = CREAM;
    c.fill();
    c.shadowColor = 'transparent';
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(43,36,31,0.85)';
    c.lineWidth = 1.6;
    c.stroke();

    const who = line.who || '';
    const chipFont = K.fs(600, 13);
    c.font = chipFont;
    const cw = Math.max(64, c.measureText(who).width + 30);
    const cx = K.W - 58 - cw;
    const cy = py - 16;
    K.roundRect(cx, cy, cw, 31, 8);
    c.fillStyle = K.SPEAKERS[who] || '#6a5845';
    c.fill();
    K.text(who, cx + cw - 15, cy + 21, chipFont, CREAM, 'right');

    c.globalAlpha = e;
    const font = K.fs(400, 20.5);
    let remaining = Math.floor(d.chars);
    let ty = py + 54;
    for (let i = 0; i < d.wrapped.length; i++) {
      if (remaining <= 0) break;
      const ln = d.wrapped[i];
      const show = ln.slice(0, Math.min(ln.length, remaining));
      K.text(show, K.W - 68, ty, font, INK, 'right');
      remaining -= ln.length;
      ty += 35;
    }

    if (d.full) {
      const pulse = 0.45 + Math.sin(S.time * 4.2) * 0.3;
      c.globalAlpha = e * pulse;
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(52, py + 122);
      c.lineTo(58, py + 129);
      c.lineTo(64, py + 122);
      c.stroke();
      c.globalAlpha = e * 0.55;
      K.text('ادامه', 76, py + 130, K.fs(500, 12.5), INK, 'left');
    }
    c.restore();
  };

  K.drawUI = function (S) {
    if (S.mode !== 'play') return;
    K.drawKeyChip(S);
    if (S.endDelay <= 0 && !S.dialogue) K.drawControlStrip(S);
    K.drawPrompt(S);
    K.drawToast(S);
    K.drawDialogue(S);
    if (!S.dialogue) K.drawBrand(0.46);
  };

  K.drawBrand = function (alpha) {
    const c = K.ctx;
    const a = alpha == null ? 0.4 : alpha;
    const label = 'Utopia mini games';
    const font = K.fs(600, 12);
    const x = K.W - 26;
    const y = K.H - 16;
    c.save();
    c.font = font;
    c.direction = 'ltr';
    const tw = c.measureText(label).width;
    c.globalAlpha = a * 0.8;
    c.fillStyle = GOLD;
    c.translate(x - tw - 14, y);
    c.rotate(Math.PI / 4);
    c.fillRect(-3, -3, 6, 6);
    c.restore();
    c.save();
    c.shadowColor = 'rgba(20,14,11,0.5)';
    c.shadowBlur = 5;
    c.shadowOffsetY = 1;
    K.textLTR(label, x, y, font, CREAM, 'right', a);
    c.restore();
  };

  /* ------------------------------------------------------------------ */
  K.drawMenu = function (S) {
    const c = K.ctx;
    const g = c.createLinearGradient(0, 0, 0, K.H);
    g.addColorStop(0, '#191521');
    g.addColorStop(0.52, '#3c2a33');
    g.addColorStop(1, '#81523f');
    c.fillStyle = g;
    c.fillRect(0, 0, K.W, K.H);

    const x = 528, y = 160;
    const halo = c.createRadialGradient(x, y, 16, x, y, 300);
    halo.addColorStop(0, 'rgba(240,163,96,0.5)');
    halo.addColorStop(0.4, 'rgba(220,140,88,0.16)');
    halo.addColorStop(1, 'rgba(220,140,88,0)');
    c.fillStyle = halo;
    c.fillRect(x - 310, y - 310, 620, 620);
    c.fillStyle = 'rgba(242,179,116,0.85)';
    c.beginPath();
    c.arc(x, y, 52, 0, K.TAU);
    c.fill();

    c.fillStyle = '#2a1e26';
    c.beginPath();
    c.moveTo(0, 432);
    c.bezierCurveTo(180, 400, 320, 440, 500, 428);
    c.bezierCurveTo(690, 414, 800, 438, K.W, 420);
    c.lineTo(K.W, K.H);
    c.lineTo(0, K.H);
    c.closePath();
    c.fill();
    c.fillStyle = '#1b1419';
    c.beginPath();
    c.moveTo(0, 470);
    c.bezierCurveTo(240, 446, 520, 486, 760, 462);
    c.bezierCurveTo(860, 452, 920, 462, K.W, 456);
    c.lineTo(K.W, K.H);
    c.lineTo(0, K.H);
    c.closePath();
    c.fill();

    for (let i = 0; i < 46; i++) {
      const sp = 3 + K.rand(i * 2.7) * 7;
      const px = ((K.rand(i * 4.1) * K.W + S.time * sp) % (K.W + 60)) - 30;
      const py = 40 + K.rand(i * 6.3) * 430 + Math.sin(S.time * 0.6 + i) * 10;
      c.globalAlpha = 0.08 + K.rand(i * 8.9) * 0.28;
      c.fillStyle = CREAM;
      c.beginPath();
      c.arc(px, py, 0.6 + K.rand(i * 9.7) * 1.4, 0, K.TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    const keyGlow = c.createRadialGradient(288, 300, 10, 288, 300, 200);
    keyGlow.addColorStop(0, 'rgba(240,180,120,0.24)');
    keyGlow.addColorStop(1, 'rgba(240,180,120,0)');
    c.fillStyle = keyGlow;
    c.fillRect(80, 90, 416, 416);
    K.drawKey(288, 300, 4.5, -0.36 + Math.sin(S.time * 0.35) * 0.03, '#c88456', 1, 30);
    const spark = Math.max(0, Math.sin(S.time * 0.9));
    if (spark > 0.8) K.sparkle(410, 398, 6, 'rgba(255,238,205,0.95)', (spark - 0.8) * 4);

    const right = K.W - 84;
    K.text('کلیدِ هیچ', right, 202, K.fs(800, 86), CREAM, 'right');
    c.strokeStyle = 'rgba(211,168,106,0.6)';
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(right - 108, 222);
    c.lineTo(right, 222);
    c.stroke();

    const bw = 178, bh = 52;
    const bx = right - bw, by = 300;
    const pulse = 0.9 + Math.sin(S.time * 2) * 0.06;
    c.save();
    c.globalAlpha = pulse;
    c.shadowColor = 'rgba(240,190,130,0.28)';
    c.shadowBlur = 24;
    K.roundRect(bx, by, bw, bh, 26);
    c.fillStyle = 'rgba(246,236,215,0.94)';
    c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,248,232,0.5)';
    c.lineWidth = 1;
    K.roundRect(bx, by, bw, bh, 26);
    c.stroke();
    K.text('شروع', bx + bw / 2, by + 34, K.fs(700, 20), INK, 'center');
    c.strokeStyle = INK;
    c.lineWidth = 1.6;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(bx + 30, by + 26);
    c.lineTo(bx + 24, by + 32);
    c.lineTo(bx + 30, by + 38);
    c.stroke();
    K.text(K.touch ? 'لمس کنید' : 'Enter یا کلیک', right, by + bh + 22, K.fs(400, 12.5), CREAM, 'right', 0.65);

    K.text(
      K.touch
        ? 'راه رفتن: دکمه‌های چپ و راست    تعامل: دکمهٔ تعامل'
        : 'راه رفتن: ← →    تعامل: E    رها کردن: Q    صدا: M',
      K.W / 2, K.H - 26, K.fs(400, 13), CREAM, 'center', 0.5
    );
    K.drawBrand(0.5);
  };

  /* ------------------------------------------------------------------ */
  K.drawEnd = function (S) {
    const c = K.ctx;
    const g = c.createLinearGradient(0, 0, 0, K.H);
    g.addColorStop(0, '#141018');
    g.addColorStop(0.62, '#241a20');
    g.addColorStop(1, '#3e2a25');
    c.fillStyle = g;
    c.fillRect(0, 0, K.W, K.H);

    const halo = c.createRadialGradient(K.W / 2, 400, 20, K.W / 2, 400, 420);
    halo.addColorStop(0, 'rgba(221,140,92,0.22)');
    halo.addColorStop(1, 'rgba(221,140,92,0)');
    c.fillStyle = halo;
    c.fillRect(0, 0, K.W, K.H);

    c.fillStyle = '#1b1418';
    c.beginPath();
    c.moveTo(0, 448);
    c.bezierCurveTo(260, 420, 560, 462, K.W, 436);
    c.lineTo(K.W, K.H);
    c.lineTo(0, K.H);
    c.closePath();
    c.fill();

    c.fillStyle = 'rgba(43,30,26,0.9)';
    c.beginPath();
    c.ellipse(300, 480, 130, 26, 0, 0, K.TAU);
    c.fill();
    c.fillStyle = '#1b1418';
    c.beginPath();
    c.moveTo(140, 484);
    c.quadraticCurveTo(280, 448, 470, 476);
    c.quadraticCurveTo(560, 492, 620, 540);
    c.lineTo(90, 540);
    c.closePath();
    c.fill();

    c.save();
    c.fillStyle = 'rgba(0,0,0,0.28)';
    c.beginPath();
    c.ellipse(292, 470, 86, 9, -0.04, 0, K.TAU);
    c.fill();
    K.drawKey(292, 454, 2.25, -0.3, '#b57e55', 0.9, 12);
    c.restore();

    for (let i = 0; i < 30; i++) {
      const sp = 2 + K.rand(i * 3.3) * 5;
      const px = ((K.rand(i * 5.9) * K.W + S.time * sp) % (K.W + 60)) - 30;
      const py = 80 + K.rand(i * 8.1) * 360 + Math.sin(S.time * 0.5 + i) * 12;
      c.globalAlpha = 0.08 + K.rand(i * 4.7) * 0.2;
      c.fillStyle = CREAM;
      c.beginPath();
      c.arc(px, py, 0.6 + K.rand(i * 6.7) * 1.3, 0, K.TAU);
      c.fill();
    }
    c.globalAlpha = 1;

    K.text('پایان', K.W / 2, 104, K.fs(500, 14), CREAM, 'center', 0.55);
    c.strokeStyle = 'rgba(211,168,106,0.4)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(K.W / 2 - 46, 120);
    c.lineTo(K.W / 2 + 46, 120);
    c.stroke();

    K.text('آدمی اگر کلید نداشته باشد،', K.W / 2, 226, K.fs(500, 27), CREAM, 'center', 0.94);
    K.text('خیال نمی‌کند که دری در کار است.', K.W / 2, 274, K.fs(500, 27), CREAM, 'center', 0.94);
    K.text('— درویش', K.W / 2, 324, K.fs(400, 14.5), CREAM, 'center', 0.55);

    c.save();
    c.shadowColor = 'rgba(240,190,130,0.2)';
    c.shadowBlur = 22;
    K.roundRect(K.W / 2 - 86, 386, 172, 48, 24);
    c.fillStyle = 'rgba(246,236,215,0.92)';
    c.fill();
    c.restore();
    K.text('دوباره', K.W / 2, 417, K.fs(600, 17), INK, 'center');
    K.text(K.touch ? 'لمس کنید' : 'R یا کلیک', K.W / 2, 470, K.fs(400, 12.5), CREAM, 'center', 0.45);
    K.text('کلیدِ هیچ', K.W / 2, 516, K.fs(500, 12), CREAM, 'center', 0.28);
    K.drawBrand(0.4);
  };

  /* ------------------------------------------------------------------ */
  K.drawFinish = function (S, grainPattern) {
    const c = K.ctx;
    const v = c.createRadialGradient(K.W / 2, K.H * 0.46, 180, K.W / 2, K.H * 0.52, 620);
    v.addColorStop(0, 'rgba(10,8,6,0)');
    v.addColorStop(1, 'rgba(10,8,6,0.55)');
    c.fillStyle = v;
    c.fillRect(0, 0, K.W, K.H);

    if (grainPattern) {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = 0.05;
      c.fillStyle = grainPattern;
      c.fillRect(0, 0, K.canvas.width, K.canvas.height);
      c.restore();
    }

    if (S.fade > 0.001) {
      c.fillStyle = 'rgba(8,6,5,' + K.clamp(S.fade, 0, 1) + ')';
      c.fillRect(0, 0, K.W, K.H);
    }
  };
})(window.K = window.K || {});
