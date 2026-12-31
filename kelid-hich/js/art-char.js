/* کلیدِ هیچ — characters, key, props, particles */
(function (K) {
  'use strict';

  K.drawKey = function (x, y, scale, rot, color, alpha, glow) {
    const c = K.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(scale, scale);
    c.globalAlpha *= (alpha == null ? 1 : alpha);
    if (glow) { c.shadowColor = color; c.shadowBlur = glow; }
    c.strokeStyle = color;
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.arc(-26, 0, 13, 0, K.TAU);
    c.stroke();
    c.beginPath();
    c.moveTo(-13, 0);
    c.lineTo(26, 0);
    c.stroke();
    c.beginPath();
    c.moveTo(16, 1);
    c.lineTo(16, 13);
    c.moveTo(26, 1);
    c.lineTo(26, 9);
    c.stroke();
    c.globalAlpha *= 0.5;
    c.strokeStyle = '#ffe8c4';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(-26, 0, 13, -2.5, -1.2);
    c.stroke();
    c.beginPath();
    c.moveTo(-7, -2.5);
    c.lineTo(17, -2.5);
    c.stroke();
    c.restore();
  };

  K.sparkle = function (x, y, r, color, alpha) {
    const c = K.ctx;
    c.save();
    c.globalAlpha *= (alpha == null ? 1 : alpha);
    c.strokeStyle = color;
    c.lineWidth = 1.2;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x - r, y); c.lineTo(x + r, y);
    c.moveTo(x, y - r); c.lineTo(x, y + r);
    c.stroke();
    c.restore();
  };

  /* ------------------------------------------------------------------ */
  K.drawBoy = function (S) {
    const c = K.ctx, P = S.pal;
    const sx = S.player.x - S.cam;
    const walk = S.player.walk;
    const moving = S.player.moving;
    const t = S.time;
    const bob = moving ? Math.abs(Math.sin(walk * 2.1)) * 2.1 : Math.sin(t * 1.7) * 0.7;
    const base = K.GROUND;
    const ink = '#2b241f';
    const ink2 = '#3a3029';
    const scarf = '#b4613d';
    const cap = '#8d4932';
    const skin = '#caa27e';

    c.save();
    c.globalAlpha = 0.17;
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(sx, base + 3, 23, 6, 0, 0, K.TAU);
    c.fill();
    c.restore();

    c.save();
    c.translate(sx, base - bob);
    c.scale(S.player.dir, 1);

    const sw = moving ? Math.sin(walk * 2.1) : 0.12;
    const sw2 = moving ? Math.sin(walk * 2.1 + Math.PI) : -0.12;

    function leg(footX, lift, col, wdt) {
      c.strokeStyle = col;
      c.lineWidth = wdt;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(-1, -26);
      c.quadraticCurveTo(footX * 0.4 - 1, -13, footX, -lift);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(footX + 2, -lift - 1.5, 5, 2.4, 0, 0, K.TAU);
      c.fill();
    }

    leg(sw2 * 11, moving ? Math.max(0, -sw2) * 3.5 : 1, ink2, 6);
    leg(sw * 12, moving ? Math.max(0, sw) * 3.5 : 1, ink, 6.5);

    c.fillStyle = ink;
    c.beginPath();
    c.moveTo(-11, -25);
    c.quadraticCurveTo(-16, -40, -9, -56);
    c.lineTo(9, -56);
    c.quadraticCurveTo(16, -39, 12, -25);
    c.quadraticCurveTo(4, -20, -5, -21);
    c.closePath();
    c.fill();
    c.strokeStyle = K.rgba(P.cream, 0.15);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(9, -54);
    c.quadraticCurveTo(13, -40, 10, -27);
    c.stroke();

    c.fillStyle = scarf;
    c.beginPath();
    c.moveTo(-7, -54);
    c.quadraticCurveTo(-19, -56 + Math.sin(t * 6) * 2, -29, -47 + Math.sin(t * 6 + 1.2) * 4);
    c.quadraticCurveTo(-19, -50, -4, -50);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(-6, -51);
    c.quadraticCurveTo(-16, -49 + Math.sin(t * 6 + 0.6) * 2, -22, -40 + Math.sin(t * 6 + 2) * 3);
    c.quadraticCurveTo(-13, -44, -3, -46);
    c.closePath();
    c.fill();

    c.fillStyle = ink;
    c.beginPath();
    c.arc(2, -65, 9.3, 0, K.TAU);
    c.fill();
    c.beginPath();
    c.arc(10, -63, 2.3, 0, K.TAU);
    c.fill();

    c.fillStyle = cap;
    c.beginPath();
    c.ellipse(2, -72, 9.7, 5.4, -0.05, Math.PI, K.TAU);
    c.fill();
    c.beginPath();
    c.ellipse(9, -71.5, 5.6, 1.8, -0.12, 0, K.TAU);
    c.fill();

    c.fillStyle = skin;
    c.beginPath();
    c.arc(8.4, -64.6, 1.15, 0, K.TAU);
    c.fill();

    if (S.hasKey) {
      c.strokeStyle = ink;
      c.lineWidth = 5.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(5, -51);
      c.quadraticCurveTo(14, -48, 17, -42);
      c.stroke();
      c.fillStyle = ink;
      c.beginPath();
      c.arc(18, -41, 3.5, 0, K.TAU);
      c.fill();
      const glint = 0.65 + Math.sin(t * 2.2) * 0.35;
      K.drawKey(18, -41, 0.5, -0.35 + Math.sin(t * 1.5) * 0.12, '#c98456', 1, 7);
      K.sparkle(28, -46, 3.5, K.rgba(P.cream, 0.9), glint * 0.8);
    } else {
      const a = moving ? Math.sin(walk * 2.1 + Math.PI) * 0.4 : 0.08;
      c.strokeStyle = ink;
      c.lineWidth = 5.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(6, -51);
      c.quadraticCurveTo(10, -42, 12 + a * 6, -34);
      c.stroke();
      c.strokeStyle = K.rgba('#d8b58f', 0.9);
      c.lineWidth = 1.8;
      for (let f = -1; f <= 1; f++) {
        c.beginPath();
        c.moveTo(13 + a * 6, -33);
        c.lineTo(14 + f * 3 + a * 6, -29);
        c.stroke();
      }
    }

    c.restore();
  };

  /* ------------------------------------------------------------------ */
  K.drawDervishAt = function (S, worldX, final) {
    const c = K.ctx, P = S.pal;
    const sx = worldX - S.cam;
    if (sx < -120 || sx > K.W + 120) return;
    const base = K.GROUND;
    const breathe = Math.sin(S.time * 1.25 + worldX * 0.01) * 0.7;
    const robe = '#403a52';
    const robeLight = '#544b6b';
    const hat = '#2e293a';
    const skin = '#caa17c';
    const beard = '#eadfc9';
    const holdsKey = !final && !S.metDervish;

    c.save();
    c.globalAlpha = 0.18;
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(sx, base + 3, 46, 8, 0, 0, K.TAU);
    c.fill();
    c.restore();

    c.save();
    c.translate(sx, base + breathe);

    if (final) {
      c.strokeStyle = K.rgba(P.ink, 0.55);
      c.lineWidth = 3.5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-27, 0);
      c.lineTo(-40, -74);
      c.stroke();
      c.fillStyle = K.rgba(P.glow, 0.65);
      c.beginPath();
      c.arc(-43, -78, 2.2, 0, K.TAU);
      c.fill();
      const fg = c.createRadialGradient(-43, -78, 1, -43, -78, 30);
      fg.addColorStop(0, K.rgba(P.glow, 0.25));
      fg.addColorStop(1, K.rgba(P.glow, 0));
      c.fillStyle = fg;
      c.fillRect(-73, -108, 60, 60);
    }

    c.fillStyle = robe;
    c.beginPath();
    c.moveTo(-31, 0);
    c.quadraticCurveTo(-27, -15, -17, -35);
    c.quadraticCurveTo(-9, -47, 0, -47);
    c.quadraticCurveTo(10, -47, 18, -35);
    c.quadraticCurveTo(28, -14, 32, 0);
    c.quadraticCurveTo(2, 8, -31, 0);
    c.closePath();
    c.fill();

    c.fillStyle = robe;
    c.beginPath();
    c.ellipse(-13, -5, 17, 10, 0.12, 0, K.TAU);
    c.fill();
    c.beginPath();
    c.ellipse(13, -6, 16, 9, -0.1, 0, K.TAU);
    c.fill();
    c.strokeStyle = K.rgba('#241f30', 0.55);
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-2, -10);
    c.quadraticCurveTo(0, -4, 2, -10);
    c.stroke();
    c.strokeStyle = K.rgba(robeLight, 0.45);
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-27, -2);
    c.quadraticCurveTo(-14, -11, -2, -6);
    c.stroke();
    c.fillStyle = K.rgba('#8a6b3d', 0.85);
    c.beginPath();
    c.ellipse(24, -3, 7, 3, -0.15, 0, K.TAU);
    c.fill();

    c.fillStyle = K.rgba(robeLight, 0.55);
    c.beginPath();
    c.moveTo(-19, -8);
    c.quadraticCurveTo(-12, -2, -2, 2);
    c.quadraticCurveTo(13, -3, 22, -10);
    c.quadraticCurveTo(12, -1, -1, 4);
    c.quadraticCurveTo(-13, 0, -19, -8);
    c.fill();

    c.strokeStyle = K.rgba('#241f30', 0.7);
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(-14, -6);
    c.quadraticCurveTo(-6, -22, -2, -34);
    c.moveTo(12, -8);
    c.quadraticCurveTo(9, -22, 6, -33);
    c.stroke();

    c.fillStyle = K.rgba('#5c5272', 0.7);
    c.beginPath();
    c.moveTo(-15, -39);
    c.quadraticCurveTo(0, -48, 15, -39);
    c.quadraticCurveTo(0, -42, -15, -39);
    c.fill();

    c.fillStyle = skin;
    c.beginPath();
    c.arc(0, -55, 8.6, 0, K.TAU);
    c.fill();

    c.fillStyle = beard;
    c.beginPath();
    c.moveTo(-8.5, -56);
    c.quadraticCurveTo(-10, -40, 0, -34);
    c.quadraticCurveTo(10, -40, 8.5, -56);
    c.quadraticCurveTo(0, -50, -8.5, -56);
    c.fill();

    c.strokeStyle = K.rgba('#3b2a24', 0.9);
    c.lineWidth = 1.1;
    c.beginPath();
    c.arc(-3.2, -58.5, 1.4, 0.2, Math.PI - 0.2);
    c.stroke();
    c.beginPath();
    c.arc(3.2, -58.5, 1.4, 0.2, Math.PI - 0.2);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -57);
    c.quadraticCurveTo(1.5, -54.5, 0, -53);
    c.stroke();

    c.fillStyle = hat;
    c.beginPath();
    c.moveTo(-9.5, -61);
    c.quadraticCurveTo(-7, -76, -5, -88);
    c.quadraticCurveTo(0, -93, 5, -88);
    c.quadraticCurveTo(7, -76, 9.5, -61);
    c.quadraticCurveTo(0, -57, -9.5, -61);
    c.fill();
    c.fillStyle = K.rgba(beard, 0.75);
    c.fillRect(-9, -67, 18, 2.2);

    if (holdsKey) {
      c.strokeStyle = K.rgba(robe, 1);
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(7, -42);
      c.quadraticCurveTo(14, -39, 17, -34);
      c.stroke();
      c.fillStyle = skin;
      c.beginPath();
      c.arc(18, -33, 3, 0, K.TAU);
      c.fill();
      K.drawKey(21, -34, 0.5, S.time * 0.7, '#c07a4c', 1, 7);
      const g = 0.5 + Math.sin(S.time * 1.7) * 0.5;
      K.sparkle(30, -40, 3, K.rgba(P.cream, 0.95), g * 0.8);
    } else {
      c.strokeStyle = robe;
      c.lineWidth = 5;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(7, -41);
      c.quadraticCurveTo(13, -37, 16, -31);
      c.stroke();
      c.strokeStyle = K.rgba(skin, 0.95);
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(19, -30);
      c.lineTo(21, -27);
      c.moveTo(17, -31);
      c.lineTo(17, -27);
      c.stroke();
    }

    c.fillStyle = '#8a6b3d';
    c.beginPath();
    c.ellipse(-33, -2, 8, 3.2, 0, 0, K.TAU);
    c.fill();
    c.fillStyle = K.rgba('#5f4728', 0.7);
    c.beginPath();
    c.ellipse(-33, -3, 6, 2, 0, 0, K.TAU);
    c.fill();

    c.restore();
  };

  /* ------------------------------------------------------------------ */
  K.drawProp = function (S, p) {
    const c = K.ctx, P = S.pal;
    const sx = p.x - S.cam;
    if (sx < -100 || sx > K.W + 100) return;
    const base = K.GROUND;

    if (p.type === 'well') {
      c.save();
      c.globalAlpha = 0.15;
      c.fillStyle = P.ink;
      c.beginPath();
      c.ellipse(sx, base + 3, 42, 7, 0, 0, K.TAU);
      c.fill();
      c.restore();

      c.fillStyle = P.wallDark;
      c.beginPath();
      c.ellipse(sx, base - 30, 32, 10, 0, 0, K.TAU);
      c.fill();
      c.fillRect(sx - 32, base - 30, 64, 28);
      c.beginPath();
      c.ellipse(sx, base - 2, 32, 10, 0, 0, K.TAU);
      c.fill();
      c.fillStyle = K.rgba(P.ink, 0.7);
      c.beginPath();
      c.ellipse(sx, base - 30, 25, 7.5, 0, 0, K.TAU);
      c.fill();
      c.strokeStyle = K.rgba(P.wallLight, 0.5);
      c.lineWidth = 1.2;
      c.beginPath();
      c.ellipse(sx, base - 30, 32, 10, 0, Math.PI, K.TAU);
      c.stroke();
      c.strokeStyle = K.rgba(P.wallDark, 0.5);
      for (let i = -2; i <= 2; i++) {
        c.beginPath();
        c.moveTo(sx + i * 12, base - 26);
        c.lineTo(sx + i * 12, base - 2);
        c.stroke();
      }

      c.fillStyle = P.woodDark;
      c.fillRect(sx - 26, base - 84, 4, 54);
      c.fillRect(sx + 22, base - 84, 4, 54);
      c.fillRect(sx - 30, base - 86, 60, 4);
      c.strokeStyle = K.rgba(P.ink, 0.6);
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(sx, base - 84);
      c.lineTo(sx, base - 56);
      c.stroke();
      c.fillStyle = P.wood;
      c.fillRect(sx - 7, base - 54, 14, 11);
      c.strokeStyle = K.rgba(P.woodDark, 0.8);
      c.lineWidth = 1;
      c.strokeRect(sx - 7, base - 54, 14, 11);
    }

    if (p.type === 'cat') {
      const br = 1 + Math.sin(S.time * 1.1 + 1) * 0.015;
      c.save();
      c.globalAlpha = 0.15;
      c.fillStyle = P.ink;
      c.beginPath();
      c.ellipse(sx, base + 2, 24, 5, 0, 0, K.TAU);
      c.fill();
      c.restore();
      c.save();
      c.translate(sx, base);
      c.scale(br, br);
      c.fillStyle = '#4a3b34';
      c.beginPath();
      c.ellipse(-1, -8, 16, 8, 0, 0, K.TAU);
      c.fill();
      c.beginPath();
      c.arc(12, -12, 6.8, 0, K.TAU);
      c.fill();
      c.beginPath();
      c.moveTo(7, -17);
      c.lineTo(7, -23);
      c.lineTo(12, -19);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(14, -18);
      c.lineTo(17, -23);
      c.lineTo(18, -17);
      c.closePath();
      c.fill();
      c.strokeStyle = '#4a3b34';
      c.lineWidth = 3.4;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-15, -6);
      c.quadraticCurveTo(-25, -8 + Math.sin(S.time * 1.5) * 2, -22, -16 + Math.sin(S.time * 1.5) * 2);
      c.stroke();
      c.strokeStyle = K.rgba(P.ink, 0.75);
      c.lineWidth = 1.1;
      c.beginPath();
      c.arc(14, -12, 2, 0.15, Math.PI - 0.15);
      c.stroke();
      c.fillStyle = K.rgba('#d8b58f', 0.8);
      c.beginPath();
      c.arc(6, -14.5, 1.4, 0, K.TAU);
      c.fill();
      c.restore();
    }

    if (p.type === 'jar') {
      c.save();
      c.globalAlpha = 0.14;
      c.fillStyle = P.ink;
      c.beginPath();
      c.ellipse(sx, base + 2, 20, 5, 0, 0, K.TAU);
      c.fill();
      c.restore();
      c.save();
      c.translate(sx, base);
      c.fillStyle = '#a56642';
      c.beginPath();
      c.moveTo(-8, -34);
      c.quadraticCurveTo(-5, -20, -15, -12);
      c.quadraticCurveTo(-18, -2, -9, 0);
      c.lineTo(9, 0);
      c.quadraticCurveTo(18, -2, 15, -12);
      c.quadraticCurveTo(5, -20, 8, -34);
      c.closePath();
      c.fill();
      c.fillStyle = '#b87950';
      c.fillRect(-9, -38, 18, 6);
      c.fillStyle = '#8a4f31';
      c.beginPath();
      c.ellipse(0, -39, 9, 2.5, 0, 0, K.TAU);
      c.fill();
      c.strokeStyle = '#8a4f31';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(11, -27, 7, -1.4, 1.4);
      c.stroke();
      c.beginPath();
      c.arc(-11, -27, 7, 1.7, 4.5);
      c.stroke();
      c.strokeStyle = K.rgba('#5f3520', 0.8);
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(-5, -22);
      c.lineTo(-2, -14);
      c.lineTo(-4, -7);
      c.stroke();
      c.restore();
    }
  };

  /* ------------------------------------------------------------------ */
  K.drawDroppedKey = function (S) {
    const c = K.ctx, P = S.pal;
    const k = S.droppedKey;
    const sx = k.x - S.cam;
    if (sx < -60 || sx > K.W + 60) return;
    c.save();
    c.globalAlpha = 0.2;
    c.fillStyle = P.ink;
    c.beginPath();
    c.ellipse(sx, K.GROUND + 1, 20, 4, 0, 0, K.TAU);
    c.fill();
    c.restore();
    K.drawKey(sx, K.GROUND - 8, 0.64, -0.3 + Math.sin(S.time * 0.6) * 0.04, '#d18e5b', 0.98, 11);
    const g = Math.max(0, Math.sin(S.time * 1.2));
    if (g > 0.75) K.sparkle(sx + 19, K.GROUND - 12, 3.4, K.rgba(P.cream, 0.9), (g - 0.75) * 3);
  };

  /* ------------------------------------------------------------------ */
  K.parts = [];

  K.spawnPuff = function (x, y, n, color) {
    for (let i = 0; i < n; i++) {
      K.parts.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 18,
        vy: -6 - Math.random() * 10,
        life: 0.5 + Math.random() * 0.5,
        max: 1,
        size: 1.5 + Math.random() * 3,
        color: color,
        glow: false,
        grav: 0
      });
    }
  };

  K.spawnLight = function (x, y, n, color) {
    for (let i = 0; i < n; i++) {
      K.parts.push({
        x: x + (Math.random() - 0.5) * 70,
        y: y + (Math.random() - 0.5) * 110,
        vx: (Math.random() - 0.5) * 26,
        vy: -10 - Math.random() * 26,
        life: 1.2 + Math.random() * 1.6,
        max: 2.8,
        size: 1 + Math.random() * 2.4,
        color: color,
        glow: true,
        grav: -4
      });
    }
  };

  K.puffAtFeet = function (S) {
    const x = S.player.x - S.cam - S.player.dir * 7;
    K.spawnPuff(x, K.GROUND - 1, 1, K.rgba(S.pal.streetDark, 0.55));
  };

  K.updateParts = function (dt) {
    for (let i = K.parts.length - 1; i >= 0; i--) {
      const p = K.parts[i];
      p.life -= dt;
      if (p.life <= 0) { K.parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      p.vx *= (1 - dt * 0.7);
    }
  };

  K.drawParticles = function (S) {
    const c = K.ctx;
    for (let i = 0; i < K.parts.length; i++) {
      const p = K.parts[i];
      const a = K.clamp(p.life / Math.max(0.001, p.max), 0, 1);
      c.save();
      if (p.glow) {
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = a * 0.8;
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, K.TAU);
        c.fill();
      } else {
        c.globalAlpha = a * 0.55;
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(p.x, p.y, p.size, 0, K.TAU);
        c.fill();
      }
      c.restore();
    }
  };

  K.drawMotes = function (S) {
    const c = K.ctx, P = S.pal;
    c.save();
    for (let i = 0; i < 46; i++) {
      const sp = 2 + K.rand(i * 2.3) * 6;
      const x = ((K.rand(i * 3.7) * K.W + S.time * sp) % (K.W + 60)) - 30;
      const y = 70 + K.rand(i * 5.1) * 380 + Math.sin(S.time * 0.5 + i) * 9;
      const a = (0.1 + K.rand(i * 7.7) * 0.3) * (0.65 + S.dayT * 0.7);
      const r = 0.6 + K.rand(i * 9.3) * 1.4;
      c.globalAlpha = K.clamp(a, 0, 1);
      c.fillStyle = P.cream;
      c.beginPath();
      c.arc(x, y, r, 0, K.TAU);
      c.fill();
    }
    c.restore();
  };
})(window.K = window.K || {});
