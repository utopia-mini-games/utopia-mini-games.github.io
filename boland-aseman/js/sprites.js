/* ==================================================================
   بلند آسمان — pixel art, backgrounds, bosses
   ================================================================== */
(function (BA) {
  'use strict';

  const W = BA.W, H = BA.H;

  /* ---------------------------- helpers ----------------------------- */

  function rgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function rgba(hex, a) {
    const c = rgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function mix(a, b, t) {
    const A = rgb(a), B = rgb(b);
    return 'rgb(' + Math.round(BA.lerp(A[0], B[0], t)) + ',' +
      Math.round(BA.lerp(A[1], B[1], t)) + ',' +
      Math.round(BA.lerp(A[2], B[2], t)) + ')';
  }

  function poly(ctx, pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw || 1;
      ctx.lineJoin = 'miter';
      ctx.stroke();
    }
  }

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function circle(ctx, x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, BA.TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ellipse(ctx, x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, BA.TAU);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function bands(ctx, stops, y0, y1, n) {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      let a = stops[0], b = stops[stops.length - 1];
      for (let s = 0; s < stops.length - 1; s++) {
        if (t >= stops[s][0] && t <= stops[s + 1][0]) {
          a = stops[s]; b = stops[s + 1]; break;
        }
      }
      const local = (t - a[0]) / Math.max(0.0001, b[0] - a[0]);
      ctx.fillStyle = mix(a[1], b[1], local);
      const y = y0 + (y1 - y0) * (i / n);
      ctx.fillRect(0, Math.floor(y), W, Math.ceil((y1 - y0) / n) + 1);
    }
  }

  function wrapX(x, span) {
    const m = ((x % span) + span) % span;
    return m - 120;
  }

  /* ==================================================================
     Player jets
     ================================================================== */

  function flame(ctx, x, y, len, w, color1, color2, t, seed) {
    const f = 0.72 + 0.28 * Math.sin(t * 38 + seed * 7.3);
    const l = len * f;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    poly(ctx, [[x, y - w], [x - l, y], [x, y + w]], color1);
    poly(ctx, [[x, y - w * 0.55], [x - l * 0.62, y], [x, y + w * 0.55]], color2);
    ctx.restore();
  }

  function drawJet(ctx, jet, x, y, t, opts) {
    opts = opts || {};
    const p = jet.palette;
    const tilt = opts.tilt || 0;
    const scale = opts.scale || 1;
    const id = jet.id;
    const inv = opts.invuln ? (Math.sin(t * 42) > 0 ? 0.35 : 1) : 1;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(scale, scale);
    ctx.globalAlpha *= inv;

    const outline = p.outline;

    if (id === 'tomcat') {
      /* far wing */
      poly(ctx, [[-1, -4], [-13, -18], [-22, -16], [-8, -2]], p.bodyDark, outline, 1);
      /* twin tail fins */
      poly(ctx, [[-12, -5], [-18, -15], [-23, -14], [-18, -3]], p.bodyDark, outline, 1);
      poly(ctx, [[-17, -4], [-23, -12], [-27, -11], [-22, -2]], p.body, outline, 1);
      poly(ctx, [[-18, -13], [-23, -14], [-22, -10]], p.trim);
      /* rear stabilizer */
      poly(ctx, [[-15, 0], [-26, -4], [-28, -2], [-18, 2]], p.bodyDark, outline, 1);
      /* near wing */
      poly(ctx, [[3, 1], [-10, 13], [-19, 12], [-7, 1]], p.body, outline, 1);
      poly(ctx, [[-10, 12], [-19, 12], [-13, 8]], p.bodyDark);
      /* fuselage */
      poly(ctx, [[26, 0], [18, -2], [11, -4], [2, -5], [-12, -5], [-21, -3], [-22, 1], [-14, 4], [2, 4], [13, 3], [19, 2]], p.body, outline, 1);
      poly(ctx, [[26, 0], [17, -2], [15, 0], [17, 2]], p.bodyLight);
      poly(ctx, [[-1, 3], [-14, 4], [-21, 1], [-13, 2]], p.bodyDark);
      /* canopy */
      poly(ctx, [[12, -3], [6, -6], [-1, -5], [-4, -2], [7, -1]], p.glass, outline, 0.8);
      poly(ctx, [[10, -3], [6, -4.5], [2, -4], [5, -2.5]], 'rgba(255,255,255,0.45)');
      /* trim + panel lines */
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(18, 1.5); ctx.lineTo(-17, 1.5); ctx.stroke();
      ctx.strokeStyle = rgba('#000000', 0.35);
      ctx.beginPath(); ctx.moveTo(2, -4); ctx.lineTo(2, 3.5); ctx.moveTo(-9, -4); ctx.lineTo(-9, 3); ctx.stroke();
      /* roundel */
      circle(ctx, -9, -0.5, 3.1, '#2f6b52');
      circle(ctx, -9, -0.5, 2.1, '#efe7d4');
      circle(ctx, -9, -0.5, 1.1, '#c94b4b');
      /* engines */
      rect(ctx, -23, -2.5, 3, 2, '#2b3346');
      rect(ctx, -23, 0.5, 3, 2, '#2b3346');
      flame(ctx, -23, -1.5, 10, 1.8, p.engine, p.flame, t, 1);
      flame(ctx, -23, 1.5, 10, 1.8, p.engine, p.flame, t, 2);
    } else if (id === 'tiger') {
      /* far wing */
      poly(ctx, [[0, -3], [-8, -12], [-15, -10], [-6, -1]], p.bodyDark, outline, 1);
      /* tail */
      poly(ctx, [[-10, -4], [-16, -12], [-20, -10], [-16, -2]], p.body, outline, 1);
      poly(ctx, [[-16, -11], [-20, -10], [-18, -7]], p.trim);
      poly(ctx, [[-13, 0], [-21, -3], [-22, -1], [-15, 2]], p.bodyDark, outline, 1);
      /* near wing */
      poly(ctx, [[3, 1], [-7, 10], [-14, 9], [-5, 1]], p.body, outline, 1);
      /* fuselage */
      poly(ctx, [[22, 0], [15, -2], [9, -4], [1, -4], [-11, -4], [-17, -2], [-18, 1], [-11, 3], [1, 3.5], [11, 3], [16, 1.5]], p.body, outline, 1);
      poly(ctx, [[22, 0], [14, -1.8], [13, 0], [15, 1.6]], p.bodyLight);
      poly(ctx, [[0, 3], [-11, 3], [-17, 1], [-10, 2]], p.bodyDark);
      /* canopy */
      poly(ctx, [[10, -3], [5, -5], [0, -4], [-2, -2], [6, -1]], p.glass, outline, 0.8);
      rect(ctx, 4, -4, 3, 1, 'rgba(255,255,255,0.4)');
      /* trim */
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.moveTo(15, 1.2); ctx.lineTo(-14, 1.2); ctx.stroke();
      /* roundel */
      circle(ctx, -7, -0.2, 2.7, '#2f6b52');
      circle(ctx, -7, -0.2, 1.8, '#efe7d4');
      circle(ctx, -7, -0.2, 0.9, '#c94b4b');
      /* engine */
      rect(ctx, -18, -1, 2.5, 2, '#2b2f3a');
      flame(ctx, -18, 0, 8, 1.5, p.engine, p.flame, t, 3);
    } else {
      /* phantom */
      /* far wing */
      poly(ctx, [[-2, -3], [-13, -15], [-21, -13], [-8, -1]], p.bodyDark, outline, 1);
      /* tail fin */
      poly(ctx, [[-12, -4], [-18, -13], [-24, -12], [-18, -2]], p.bodyDark, outline, 1);
      poly(ctx, [[-18, -12], [-24, -12], [-21, -7]], p.trim);
      /* tailplane */
      poly(ctx, [[-14, 0], [-25, -4], [-27, -2], [-18, 2]], p.bodyDark, outline, 1);
      /* near wing */
      poly(ctx, [[4, 1], [-9, 12], [-18, 11], [-7, 1]], p.body, outline, 1);
      poly(ctx, [[-9, 11], [-18, 11], [-12, 7]], p.bodyDark);
      /* fuselage */
      poly(ctx, [[24, 0], [17, -2], [10, -4], [1, -5], [-13, -5], [-21, -3], [-22, 1], [-14, 4], [1, 4], [12, 3], [18, 2]], p.body, outline, 1);
      poly(ctx, [[24, 0], [16, -2], [14, 0], [16, 2]], p.bodyLight);
      poly(ctx, [[0, 3.5], [-13, 4], [-21, 1], [-12, 2]], p.bodyDark);
      /* canopy */
      poly(ctx, [[11, -3], [5, -5], [-1, -4], [-4, -2], [6, -1]], p.glass, outline, 0.8);
      rect(ctx, 4, -3.8, 3, 1, 'rgba(255,255,255,0.42)');
      /* trim + panels */
      ctx.strokeStyle = p.trim;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(17, 1.3); ctx.lineTo(-18, 1.3); ctx.stroke();
      ctx.strokeStyle = rgba('#000000', 0.3);
      ctx.beginPath(); ctx.moveTo(1, -4); ctx.lineTo(1, 3.5); ctx.moveTo(-9, -4); ctx.lineTo(-9, 3); ctx.stroke();
      /* roundel */
      circle(ctx, -9, -0.5, 3.1, '#2f6b52');
      circle(ctx, -9, -0.5, 2.1, '#efe7d4');
      circle(ctx, -9, -0.5, 1.1, '#c94b4b');
      /* engines */
      rect(ctx, -22, -2.5, 3, 2, '#2b2420');
      rect(ctx, -22, 0.5, 3, 2, '#2b2420');
      flame(ctx, -22, -1.5, 9, 1.7, p.engine, p.flame, t, 4);
      flame(ctx, -22, 1.5, 9, 1.7, p.engine, p.flame, t, 5);
    }

    ctx.restore();
  }

  /* ==================================================================
     Enemies
     ================================================================== */

  function drawEnemy(ctx, e, t) {
    const x = e.x, y = e.y;
    const phase = e.phase || 0;
    const alpha = e.alpha == null ? 1 : e.alpha;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha *= alpha;
    if (e.angle) ctx.rotate(e.angle);

    if (e.type === 'kite') {
      const flap = Math.sin(t * 7 + phase) * 3.2;
      /* tail ribbon */
      ctx.strokeStyle = 'rgba(240,194,123,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, 1);
      ctx.quadraticCurveTo(11, 4 + flap, 16, 1);
      ctx.stroke();
      /* wings */
      poly(ctx, [[0, 0], [-8, -8 - flap], [-15, -6 - flap], [-7, 0]], '#c9a25e', '#3c2b18', 1);
      poly(ctx, [[0, 1], [-8, 9 + flap], [-15, 7 + flap], [-7, 1]], '#8f6f3f', '#3c2b18', 1);
      /* body diamond */
      poly(ctx, [[7, 0], [0, -4], [-8, 0], [0, 4]], '#d8b16a', '#3c2b18', 1);
      poly(ctx, [[4, 0], [0, -2], [-3, 0], [0, 2]], '#f0d49a');
      /* eye */
      rect(ctx, 2, -1, 2, 1, '#2a1b0e');
      rect(ctx, -1, 0, 1, 1, '#e86a7a');
    } else if (e.type === 'skiff') {
      /* wake */
      ctx.strokeStyle = 'rgba(160,200,210,0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(10, 6); ctx.lineTo(20, 7); ctx.moveTo(12, 9); ctx.lineTo(22, 10); ctx.stroke();
      /* mast + sail */
      rect(ctx, 0, -17, 1, 17, '#4a3a2c');
      poly(ctx, [[0, -16], [-13, -4], [0, -4]], '#b07a4a', '#3a2a20', 1);
      poly(ctx, [[0, -14], [8, -5], [0, -5]], '#8a5c38', '#3a2a20', 1);
      /* hull */
      poly(ctx, [[-15, 0], [12, 0], [16, 5], [-12, 6], [-18, 3]], '#7a4a35', '#2e1d16', 1);
      poly(ctx, [[-14, 1], [10, 1], [12, 3], [-13, 3]], '#a46a45');
      rect(ctx, -10, 4, 20, 1, '#4a2c20');
      /* cannon */
      rect(ctx, -18, -1, 7, 2, '#3c3a36');
      rect(ctx, -20, -2, 3, 4, '#262521');
      /* lantern */
      rect(ctx, 6, -6, 2, 3, '#f0c27b');
    } else if (e.type === 'wasp') {
      const flap = Math.sin(t * 28 + phase) * 2;
      /* wings */
      poly(ctx, [[0, -2], [-8, -7 - flap], [-13, -3 - flap], [-4, 0]], 'rgba(200,240,255,0.5)', 'rgba(140,210,235,0.7)', 0.7);
      poly(ctx, [[0, 2], [-8, 7 + flap], [-13, 3 + flap], [-4, 0]], 'rgba(200,240,255,0.5)', 'rgba(140,210,235,0.7)', 0.7);
      /* body */
      ellipse(ctx, 0, 0, 6.5, 3.4, '#bfe8f2');
      ellipse(ctx, 1, -0.6, 4.6, 1.8, '#eafaff');
      /* stripes */
      rect(ctx, -3, -2.5, 1.5, 5, '#5a8fa8');
      rect(ctx, 0, -2.8, 1.5, 5.5, '#5a8fa8');
      /* stinger */
      poly(ctx, [[-6, 0], [-11, 0], [-6, 1.4]], '#8fd0e2');
      /* eye */
      rect(ctx, 3.5, -1.4, 1.6, 1.6, '#1a3a4a');
    } else if (e.type === 'mirror') {
      const spin = Math.sin(t * 2 + phase) * 0.25;
      ctx.rotate(spin);
      /* orbiting shard */
      const ox = Math.cos(t * 2.4 + phase) * 12;
      const oy = Math.sin(t * 2.4 + phase) * 9;
      poly(ctx, [[ox, oy - 3], [ox + 3, oy], [ox, oy + 3], [ox - 3, oy]], 'rgba(200,235,255,0.7)', 'rgba(150,210,235,0.9)', 0.6);
      /* diamond */
      poly(ctx, [[0, -10], [8, 0], [0, 10], [-8, 0]], '#8fc7df', '#284a66', 1);
      poly(ctx, [[0, -7], [5, 0], [0, 7], [-5, 0]], '#dff8ff');
      poly(ctx, [[0, -7], [0, 7], [-5, 0]], 'rgba(160,220,245,0.7)');
      rect(ctx, -2, -2, 4, 1, 'rgba(255,255,255,0.9)');
      /* frame */
      ctx.strokeStyle = '#b9a2ff';
      ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(0, -10); ctx.lineTo(8, 0); ctx.lineTo(0, 10); ctx.closePath(); ctx.stroke();
    } else if (e.type === 'falcon') {
      const flap = Math.sin(t * 14 + phase) * 4;
      /* wings */
      poly(ctx, [[0, -2], [-7, -10 - flap], [-16, -7 - flap], [-5, 0]], '#c9a25e', '#3a2b1a', 1);
      poly(ctx, [[0, 2], [-7, 10 + flap], [-16, 7 + flap], [-5, 0]], '#8f6f3f', '#3a2b1a', 1);
      /* body */
      poly(ctx, [[8, 0], [2, -3], [-8, -2], [-11, 0], [-8, 2], [2, 3]], '#d8b16a', '#3a2b1a', 1);
      /* head + beak */
      poly(ctx, [[8, 0], [12, -1], [9, 2]], '#f0d49a', '#3a2b1a', 0.8);
      /* gear eye */
      circle(ctx, 3, -0.5, 2, '#4a3a2c');
      circle(ctx, 3, -0.5, 1, '#e86a7a');
      /* tail */
      poly(ctx, [[-10, 0], [-17, -3], [-15, 0], [-17, 3]], '#8f6f3f', '#3a2b1a', 0.8);
      rect(ctx, -2, -2, 1, 4, '#6a4f2e');
    } else if (e.type === 'mech') {
      /* hover jets */
      ctx.globalCompositeOperation = 'lighter';
      poly(ctx, [[-5, 9], [-2, 16], [0, 9]], 'rgba(255,134,200,0.55)');
      poly(ctx, [[4, 9], [7, 15], [9, 9]], 'rgba(108,231,216,0.5)');
      ctx.globalCompositeOperation = 'source-over';
      /* legs */
      poly(ctx, [[-6, 7], [-2, 14], [1, 13], [-2, 6]], '#2a2f3d', '#0e1118', 1);
      poly(ctx, [[6, 7], [2, 14], [5, 15], [9, 8]], '#2a2f3d', '#0e1118', 1);
      /* torso */
      poly(ctx, [[-11, -6], [-5, -12], [7, -11], [12, -4], [9, 7], [-8, 8], [-13, 1]], '#3a4255', '#10131b', 1);
      poly(ctx, [[-8, -4], [-2, -8], [7, -7], [8, -2], [5, 3], [-6, 4]], '#4d5870');
      /* shoulder + gun arm */
      poly(ctx, [[-11, -6], [-17, -8], [-19, -4], [-13, 0]], '#2a2f3d', '#0e1118', 1);
      rect(ctx, -24, -6, 8, 2, '#1b202b');
      rect(ctx, -26, -7, 3, 4, '#0e1118');
      /* core eye */
      circle(ctx, 1, -2, 3.2, 'rgba(255,134,200,0.22)');
      circle(ctx, 1, -2, 1.8, '#ff86c8');
      circle(ctx, 1, -2, 0.8, '#ffe3f3');
      /* antenna */
      rect(ctx, 5, -15, 1, 5, '#6ce7d8');
      rect(ctx, 4, -16, 3, 1, '#6ce7d8');
    } else if (e.type === 'mine') {
      const blink = Math.sin(t * 6 + phase) > 0;
      /* spikes */
      ctx.strokeStyle = '#6b3a4a';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * BA.TAU + t * 0.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
        ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
        ctx.stroke();
      }
      circle(ctx, 0, 0, 5, '#4a2432');
      circle(ctx, 0, 0, 3.4, '#7a3a4a');
      circle(ctx, 0, 0, blink ? 2 : 1.4, blink ? '#ff6a8a' : '#8a3a50');
      if (blink) {
        ctx.globalAlpha *= 0.35;
        circle(ctx, 0, 0, 6, 'rgba(255,106,138,0.4)');
      }
    } else if (e.type === 'drone') {
      /* rotors */
      ctx.strokeStyle = 'rgba(160,200,210,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(10, -5); ctx.moveTo(-9, 5); ctx.lineTo(9, 5); ctx.stroke();
      rect(ctx, -11, -6, 3, 2, '#2a2f3d');
      rect(ctx, 8, -6, 3, 2, '#2a2f3d');
      /* body */
      poly(ctx, [[7, 0], [3, -4], [-5, -4], [-9, 0], [-5, 4], [3, 4]], '#3a4255', '#10131b', 1);
      circle(ctx, 2, 0, 2.4, '#ff86c8');
      circle(ctx, 2, 0, 1, '#ffe3f3');
      rect(ctx, -1, 3, 5, 1, '#2a2f3d');
    } else if (e.type === 'turret') {
      /* base */
      poly(ctx, [[-10, 4], [10, 4], [7, 9], [-7, 9]], '#2a2f3d', '#0e1118', 1);
      poly(ctx, [[-7, -2], [7, -2], [10, 4], [-10, 4]], '#3a4255', '#0e1118', 1);
      /* barrel */
      const aim = e.aim == null ? Math.PI : e.aim;
      ctx.save();
      ctx.rotate(aim);
      rect(ctx, 0, -1.6, 17, 3.2, '#1b202b');
      rect(ctx, 14, -2.2, 3, 4.4, '#0e1118');
      ctx.restore();
      circle(ctx, 0, 0, 3, '#0e1118');
      circle(ctx, 0, 0, 1.8, '#6ce7d8');
    }

    ctx.restore();
  }

  /* ==================================================================
     Bosses
     ================================================================== */

  function bossFlash(ctx, boss) {
    /* Hit feedback is handled by the additive silhouette in Game.drawBossUnit.
       A white ellipse here would wash out the boss colors. */
    return;
  }

  function drawWhale(ctx, boss, t) {
    const p = boss.phase || 1;
    const bob = Math.sin(t * 0.9) * 3;
    ctx.translate(0, bob);

    /* storm aura */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 12, 0, 0, 92);
    g.addColorStop(0, 'rgba(120,180,220,0.14)');
    g.addColorStop(0.6, 'rgba(80,110,180,0.06)');
    g.addColorStop(1, 'rgba(40,60,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 92, 54, 0, 0, BA.TAU); ctx.fill();
    ctx.restore();

    /* tail */
    const tail = Math.sin(t * 1.8) * 0.25;
    ctx.save();
    ctx.translate(54, 0);
    ctx.rotate(tail);
    poly(ctx, [[0, -4], [16, -16], [22, -12], [10, -2], [22, 12], [16, 16], [0, 4]], '#2a3652', '#0e1524', 1);
    ctx.restore();

    /* body */
    poly(ctx, [
      [-58, 0], [-52, -15], [-38, -23], [-16, -27], [8, -25], [30, -18], [46, -9], [52, 0],
      [46, 10], [30, 18], [8, 24], [-16, 26], [-38, 22], [-52, 14]
    ], '#3a4a6b', '#0c1322', 1.2);
    /* belly */
    poly(ctx, [
      [-54, 4], [-44, 16], [-22, 23], [4, 22], [28, 16], [42, 8], [28, 9], [4, 12], [-22, 11], [-42, 7]
    ], '#26324c');
    /* back highlight */
    poly(ctx, [[-40, -19], [-16, -24], [10, -22], [32, -15], [20, -16], [-4, -18], [-26, -16]], '#5a7098');
    /* gold ridge */
    ctx.strokeStyle = 'rgba(240,194,123,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-40, -19);
    ctx.lineTo(-10, -25);
    ctx.lineTo(22, -21);
    ctx.stroke();

    /* fins */
    const fin = Math.sin(t * 2.1) * 0.18;
    ctx.save();
    ctx.translate(-16, 19);
    ctx.rotate(0.5 + fin);
    poly(ctx, [[0, 0], [-6, 16], [10, 10], [16, 2]], '#2a3652', '#0c1322', 1);
    ctx.restore();
    ctx.save();
    ctx.translate(2, -20);
    ctx.rotate(-0.5 - fin);
    poly(ctx, [[0, 0], [-8, -12], [8, -10], [16, -2]], '#2a3652', '#0c1322', 1);
    ctx.restore();

    /* mouth + eye */
    ctx.strokeStyle = '#0c1322';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-56, 7);
    ctx.quadraticCurveTo(-38, 12, -24, 8);
    ctx.stroke();
    /* eye */
    const eyeGlow = 0.55 + 0.45 * Math.sin(t * 4);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    circle(ctx, -38, -8, 8 + eyeGlow * 2, 'rgba(255,190,90,0.12)');
    ctx.restore();
    circle(ctx, -38, -8, 4.4, '#0c1322');
    circle(ctx, -38, -8, 3.1, '#ffcf6b');
    circle(ctx, -38, -8, 1.5, '#fff4c9');

    /* barnacles */
    const barn = [[-24, -12], [-8, 10], [12, -14], [24, 9], [38, -5], [-46, 8]];
    for (let i = 0; i < barn.length; i++) {
      circle(ctx, barn[i][0], barn[i][1], 1.6, '#8a9ab8');
      circle(ctx, barn[i][0], barn[i][1], 0.7, '#c9d8ea');
    }

    /* lightning arcs */
    const arcs = p > 1 ? 3 : 2;
    ctx.strokeStyle = 'rgba(160,220,255,0.7)';
    ctx.lineWidth = 0.8;
    for (let a = 0; a < arcs; a++) {
      const sx = -20 + a * 26;
      const sy = -20 + (a % 2) * 36;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      let px = sx, py = sy;
      for (let k = 0; k < 4; k++) {
        px += (BA.rand(a * 9 + k + Math.floor(t * 5)) - 0.5) * 14;
        py += (k % 2 ? 1 : -1) * 7;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    bossFlash(ctx, boss);
  }

  function drawQueen(ctx, boss, t) {
    const bob = Math.sin(t * 1.1) * 3;
    ctx.translate(0, bob);

    /* halo shards */
    for (let i = 0; i < 6; i++) {
      const a = t * 0.55 + i / 6 * BA.TAU;
      const rx = 28, ry = 17;
      const x = Math.cos(a) * rx, y = Math.sin(a) * ry - 20;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a * 1.6);
      poly(ctx, [[0, -4], [3, 0], [0, 4], [-3, 0]], 'rgba(190,225,255,0.55)', 'rgba(185,162,255,0.8)', 0.6);
      ctx.restore();
    }

    /* cloak */
    const sway = Math.sin(t * 1.4) * 2;
    poly(ctx, [[-2, -18], [12, -12], [18, 18 + sway], [6, 28], [-12, 24], [-18, 8], [-14, -8]], '#4a3a78', '#18122c', 1);
    poly(ctx, [[-10, -10], [8, -10], [12, 14], [2, 22], [-12, 16]], '#6a55a0');
    /* body */
    poly(ctx, [[-4, -22], [8, -20], [12, -4], [8, 12], [-6, 12], [-12, -4], [-10, -18]], '#d8e6f2', '#241a40', 1);
    /* sash */
    poly(ctx, [[-8, -2], [10, -4], [11, 2], [-7, 4]], '#b9a2ff');
    /* head */
    circle(ctx, 0, -28, 7.5, '#e8f2fa');
    circle(ctx, -2, -28, 5.5, '#c9d8ea');
    /* mask */
    poly(ctx, [[-6, -31], [2, -33], [4, -27], [-4, -25]], '#2a2140', '#0e0a18', 0.8);
    rect(ctx, -3, -30, 4, 1, '#a9e2ea');
    /* crown */
    poly(ctx, [[-6, -35], [-3, -42], [0, -36], [3, -43], [6, -35]], 'rgba(240,194,123,0.9)', '#6a4a2a', 0.6);
    /* staff */
    ctx.strokeStyle = '#b9a2ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-22, 24); ctx.stroke();
    circle(ctx, -18, -8, 3.2, 'rgba(185,162,255,0.9)');
    circle(ctx, -18, -8, 1.4, '#f0e8ff');

    /* shard beam telegraph glow */
    if (boss.telegraph) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      circle(ctx, -18, -8, 7 + Math.sin(t * 20) * 2, 'rgba(185,162,255,0.35)');
      ctx.restore();
    }

    bossFlash(ctx, boss);
  }

  function drawKing(ctx, boss, t) {
    const p = boss.phase || 1;
    const bob = Math.sin(t * 0.7) * 2;
    ctx.translate(0, bob);

    /* storm aura */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 110);
    g.addColorStop(0, 'rgba(255,134,200,0.12)');
    g.addColorStop(0.6, 'rgba(108,231,216,0.05)');
    g.addColorStop(1, 'rgba(40,20,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, 110, 62, 0, 0, BA.TAU); ctx.fill();
    ctx.restore();

    /* propellers */
    const prop = Math.sin(t * 18) * 5;
    ctx.save();
    ctx.translate(58, -4);
    ctx.strokeStyle = 'rgba(160,220,235,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-2, -prop); ctx.lineTo(2, prop); ctx.moveTo(-prop, -2); ctx.lineTo(prop, 2); ctx.stroke();
    ctx.restore();

    /* banners */
    for (let i = 0; i < 2; i++) {
      const bx = 10 + i * 18;
      ctx.strokeStyle = '#6a4a2a';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(bx, -30); ctx.lineTo(bx, -6); ctx.stroke();
      poly(ctx, [[bx, -28], [bx - 12, -24], [bx, -20]], i ? '#6ce7d8' : '#ff86c8', '#2a1830', 0.6);
    }

    /* hull */
    poly(ctx, [
      [-66, -8], [-56, -22], [-28, -30], [10, -28], [38, -20], [58, -12], [64, -4],
      [58, 10], [34, 22], [4, 28], [-28, 26], [-56, 18], [-66, 6]
    ], '#2a2f3d', '#0a0c12', 1.2);
    /* deck highlight */
    poly(ctx, [[-52, -17], [-28, -25], [8, -23], [34, -16], [20, -17], [-6, -19], [-30, -18]], '#4a5268');
    /* belly */
    poly(ctx, [[-54, 14], [-28, 22], [4, 24], [34, 18], [50, 10], [30, 13], [2, 16], [-28, 16]], '#1b202b');

    /* armor plates */
    ctx.strokeStyle = 'rgba(108,231,216,0.28)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-38 + i * 18, -22);
      ctx.lineTo(-32 + i * 18, 18);
      ctx.stroke();
    }

    /* turrets */
    for (let i = 0; i < 3; i++) {
      const tx = -30 + i * 26, ty = -16;
      poly(ctx, [[tx - 5, ty], [tx + 5, ty], [tx + 7, ty + 7], [tx - 7, ty + 7]], '#3a4255', '#0a0c12', 1);
      rect(ctx, tx - 1.5, ty - 8, 3, 8, '#0a0c12');
      circle(ctx, tx, ty + 3, 1.5, '#ff86c8');
    }

    /* core */
    const core = 0.6 + 0.4 * Math.sin(t * 5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    circle(ctx, -10, 6, 10 + core * 3, 'rgba(108,231,216,0.15)');
    ctx.restore();
    circle(ctx, -10, 6, 6, '#0a0c12');
    circle(ctx, -10, 6, 4.2, '#6ce7d8');
    circle(ctx, -10, 6, 2, '#e8fffb');

    /* phase 2 cracks */
    if (p > 1) {
      ctx.strokeStyle = 'rgba(255,134,200,0.65)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-44, -14); ctx.lineTo(-34, -4); ctx.lineTo(-40, 8); ctx.lineTo(-28, 18);
      ctx.moveTo(12, -24); ctx.lineTo(18, -10); ctx.lineTo(10, 2); ctx.lineTo(20, 16);
      ctx.stroke();
    }

    /* lightning */
    ctx.strokeStyle = 'rgba(255,134,200,0.55)';
    ctx.lineWidth = 0.8;
    for (let a = 0; a < 2; a++) {
      ctx.beginPath();
      ctx.moveTo(-30 + a * 40, -26);
      ctx.lineTo(-24 + a * 40, -34);
      ctx.lineTo(-18 + a * 40, -28);
      ctx.stroke();
    }

    bossFlash(ctx, boss);
  }

  function drawVulture(ctx, boss, t) {
    const flap = Math.sin(t * 5) * 4;
    /* wings */
    poly(ctx, [[0, -2], [-14, -14 - flap], [-28, -10 - flap], [-10, 0]], '#c9a25e', '#3a2b1a', 1);
    poly(ctx, [[0, 2], [-14, 14 + flap], [-28, 10 + flap], [-10, 0]], '#8f6f3f', '#3a2b1a', 1);
    /* body */
    poly(ctx, [[16, 0], [6, -6], [-12, -5], [-18, 0], [-12, 5], [6, 6]], '#d8b16a', '#3a2b1a', 1);
    /* head + beak */
    poly(ctx, [[16, 0], [24, -2], [19, 3]], '#f0d49a', '#3a2b1a', 0.9);
    /* eye */
    circle(ctx, 7, -1, 2.4, '#3a2b1a');
    circle(ctx, 7, -1, 1.1, '#ff6a8a');
    /* tail */
    poly(ctx, [[-16, 0], [-26, -5], [-23, 0], [-26, 5]], '#8f6f3f', '#3a2b1a', 0.9);
    /* cannon */
    rect(ctx, 14, 3, 12, 2.5, '#3c3a36');
    rect(ctx, 24, 2, 3, 4.5, '#262521');
    bossFlash(ctx, boss);
  }

  function drawWarden(ctx, boss, t) {
    const bob = Math.sin(t * 1.5) * 2;
    ctx.translate(0, bob);
    /* mirror halo */
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + i / 4 * BA.TAU;
      const x = Math.cos(a) * 22, y = Math.sin(a) * 12 - 6;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      poly(ctx, [[0, -3], [2, 0], [0, 3], [-2, 0]], 'rgba(200,235,255,0.7)', '#6a8fa8', 0.5);
      ctx.restore();
    }
    /* cloak */
    poly(ctx, [[-2, -16], [10, -10], [13, 15], [2, 22], [-11, 16], [-13, 2]], '#3a4a66', '#101a2a', 1);
    /* body */
    poly(ctx, [[-4, -18], [7, -17], [9, -2], [5, 10], [-6, 10], [-10, -2], [-8, -15]], '#8fa8c0', '#101a2a', 1);
    /* shield */
    poly(ctx, [[-12, -6], [-2, -10], [2, 0], [-4, 8], [-13, 4]], '#b9d8e8', '#2a4a66', 1);
    rect(ctx, -9, -4, 6, 1, 'rgba(255,255,255,0.7)');
    /* head */
    circle(ctx, 0, -23, 6.5, '#c9d8ea');
    poly(ctx, [[-5, -26], [5, -26], [3, -21], [-3, -21]], '#2a3a52');
    rect(ctx, -3, -25, 5, 1, '#a9e2ea');
    /* spear */
    ctx.strokeStyle = '#b9a2ff';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(8, -12); ctx.lineTo(20, 18); ctx.stroke();
    bossFlash(ctx, boss);
  }

  function drawStonewright(ctx, boss, t) {
    const bob = Math.sin(t * 1.2) * 1.5;
    ctx.translate(0, bob);
    /* hover dust */
    ctx.globalAlpha *= 0.7;
    circle(ctx, -14, 20, 8, 'rgba(255,134,200,0.08)');
    circle(ctx, 12, 22, 10, 'rgba(108,231,216,0.06)');
    ctx.globalAlpha = boss.alpha == null ? 1 : boss.alpha;
    /* arms */
    poly(ctx, [[-18, -6], [-28, 0], [-26, 14], [-18, 10]], '#5a5262', '#1a1620', 1);
    poly(ctx, [[18, -4], [26, 2], [24, 16], [16, 10]], '#4a4452', '#1a1620', 1);
    /* torso */
    poly(ctx, [[-16, -18], [-4, -24], [12, -20], [18, -8], [14, 12], [-10, 14], [-18, 2]], '#6a6070', '#1a1620', 1);
    poly(ctx, [[-10, -14], [0, -18], [10, -14], [12, -4], [6, 6], [-6, 6], [-12, -4]], '#8a7f90');
    /* cracks */
    ctx.strokeStyle = '#2a2430';
    ctx.lineWidth = 0.8;
    ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(-2, -6); ctx.lineTo(-8, 2); ctx.moveTo(6, -12); ctx.lineTo(3, -2); ctx.lineTo(9, 8); ctx.stroke();
    /* core */
    circle(ctx, 0, -4, 5, 'rgba(255,134,200,0.18)');
    circle(ctx, 0, -4, 3, '#ff86c8');
    circle(ctx, 0, -4, 1.3, '#ffe3f3');
    /* head */
    poly(ctx, [[-8, -22], [8, -22], [10, -16], [4, -12], [-6, -12], [-10, -16]], '#7a7080', '#1a1620', 1);
    rect(ctx, -5, -18, 10, 2, '#6ce7d8');
    bossFlash(ctx, boss);
  }

  function drawBoss(ctx, boss, t) {
    ctx.save();
    ctx.translate(boss.x, boss.y);
    if (boss.alpha != null) ctx.globalAlpha *= boss.alpha;
    if (boss.type === 'whale') drawWhale(ctx, boss, t);
    else if (boss.type === 'queen') drawQueen(ctx, boss, t);
    else if (boss.type === 'king') drawKing(ctx, boss, t);
    else if (boss.type === 'vulture') drawVulture(ctx, boss, t);
    else if (boss.type === 'warden') drawWarden(ctx, boss, t);
    else if (boss.type === 'stonewright') drawStonewright(ctx, boss, t);
    ctx.restore();
  }

  /* ==================================================================
     Backgrounds
     ================================================================== */

  function drawCloud(ctx, x, y, s, color, alpha, shade) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    const c = color;
    const d = shade || rgba('#000000', 0.18);
    rect(ctx, x - 20 * s, y, 40 * s, 4 * s, c);
    rect(ctx, x - 28 * s, y + 3 * s, 56 * s, 4 * s, c);
    rect(ctx, x - 16 * s, y - 4 * s, 24 * s, 4 * s, c);
    rect(ctx, x + 4 * s, y - 2 * s, 18 * s, 4 * s, c);
    rect(ctx, x - 22 * s, y + 7 * s, 12 * s, 2 * s, d);
    rect(ctx, x + 8 * s, y + 7 * s, 18 * s, 2 * s, d);
    rect(ctx, x - 12 * s, y - 4 * s, 12 * s, 1.5 * s, 'rgba(255,255,255,0.22)');
    ctx.restore();
  }

  function drawGlass(ctx, scroll, t, thumb) {
    /* sky */
    bands(ctx, [
      [0, '#120f2a'],
      [0.34, '#352044'],
      [0.58, '#7a3648'],
      [0.76, '#c46348'],
      [1, '#f2b06a']
    ], 0, 176, 26);

    /* sun glow */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(352, 118, 4, 352, 118, 88);
    g.addColorStop(0, 'rgba(255,220,150,0.55)');
    g.addColorStop(0.35, 'rgba(255,170,100,0.18)');
    g.addColorStop(1, 'rgba(255,120,80,0)');
    ctx.fillStyle = g;
    ctx.fillRect(250, 20, 210, 190);
    ctx.restore();

    /* sun disc with scanline cuts */
    circle(ctx, 352, 118, 31, '#ffd08a');
    circle(ctx, 352, 118, 25, '#ffe3a8');
    ctx.fillStyle = 'rgba(122,54,72,0.55)';
    for (let y = 96; y < 150; y += 6) ctx.fillRect(318, y, 68, 2);

    /* clouds far */
    for (let i = 0; i < BA.Sprites.clouds.length; i++) {
      const c = BA.Sprites.clouds[i];
      const x = wrapX(c.x - scroll * 0.12, 720);
      if (x > -80 && x < W + 80) drawCloud(ctx, x, c.y, c.s, '#6a3a56', 0.5, 'rgba(40,20,40,0.35)');
    }

    /* horizon islands */
    ctx.fillStyle = '#2a1a33';
    ctx.beginPath();
    ctx.moveTo(0, 176);
    for (let i = 0; i <= 16; i++) {
      const x = i / 16 * W;
      const h = 6 + Math.sin(i * 1.7 + 2) * 5 + BA.rand(i + 9) * 7;
      ctx.lineTo(x, 176 - Math.max(0, h));
    }
    ctx.lineTo(W, 176);
    ctx.closePath();
    ctx.fill();

    /* sea */
    bands(ctx, [
      [0, '#7a3a4a'],
      [0.2, '#4a2438'],
      [0.55, '#22162a'],
      [1, '#0d0b18']
    ], 176, H, 20);

    /* horizon line */
    rect(ctx, 0, 176, W, 1, 'rgba(255,200,140,0.35)');

    /* sea glints */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 36; i++) {
      const y = 184 + (i % 12) * 6;
      const speed = 6 + (i % 5) * 4;
      const x = ((i * 73 + t * speed) % 520) - 20;
      const w = 2 + (i % 4) * 3;
      rect(ctx, x, y, w, 1, 'rgba(255,180,110,' + (0.12 + (i % 3) * 0.06) + ')');
    }
    ctx.restore();

    /* floating glass shards */
    for (let i = 0; i < BA.Sprites.shards.length; i++) {
      const s = BA.Sprites.shards[i];
      const x = wrapX(s.x - scroll * 0.5, 640);
      const y = s.y + Math.sin(t * 0.7 + s.ph) * 4;
      if (x < -30 || x > W + 30) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.rot + Math.sin(t * 0.5 + s.ph) * 0.08);
      poly(ctx, [[0, -s.h], [s.w, 0], [0, s.h], [-s.w * 0.7, 0]], 'rgba(150,230,235,0.18)', 'rgba(190,250,255,0.55)', 0.7);
      poly(ctx, [[0, -s.h], [0, s.h], [-s.w * 0.7, 0]], 'rgba(110,200,215,0.14)');
      ctx.restore();
    }

    if (!thumb) {
      /* embers */
      for (let i = 0; i < 22; i++) {
        const x = ((i * 47 + t * (8 + i % 5)) % 520) - 20;
        const y = 210 - ((i * 31 + t * (10 + i % 7)) % 210);
        rect(ctx, x, y, 1.5, 1.5, 'rgba(255,180,110,' + (0.2 + (i % 4) * 0.08) + ')');
      }
    }
  }

  function drawSalt(ctx, scroll, t, thumb) {
    /* sky */
    bands(ctx, [
      [0, '#070b1c'],
      [0.35, '#152046'],
      [0.62, '#3a3a68'],
      [0.82, '#8a6a96'],
      [1, '#d8a0a8']
    ], 0, 190, 26);

    /* stars */
    for (let i = 0; i < BA.Sprites.stars.length; i++) {
      const s = BA.Sprites.stars[i];
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + s.ph));
      if (s.y > 140) continue;
      rect(ctx, s.x, s.y, s.s, s.s, 'rgba(220,240,255,' + (0.25 + tw * 0.55) + ')');
    }

    /* moon */
    circle(ctx, 82, 46, 18, 'rgba(220,240,255,0.1)');
    circle(ctx, 82, 46, 12, '#dfeffa');
    circle(ctx, 86, 43, 11, 'rgba(21,32,70,0.9)');
    circle(ctx, 82, 46, 10, '#dfeffa');
    rect(ctx, 76, 42, 4, 2, 'rgba(160,200,230,0.35)');
    rect(ctx, 84, 50, 5, 2, 'rgba(160,200,230,0.3)');

    /* aurora ribbons */
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ribbons = [
      { c: 'rgba(108,231,216,0.13)', y: 58, amp: 18, ph: 0.2 },
      { c: 'rgba(185,162,255,0.12)', y: 78, amp: 24, ph: 1.7 },
      { c: 'rgba(169,226,234,0.09)', y: 40, amp: 14, ph: 3.1 }
    ];
    for (let r = 0; r < ribbons.length; r++) {
      const rb = ribbons[r];
      ctx.beginPath();
      ctx.moveTo(0, rb.y + Math.sin(t * 0.35 + rb.ph) * rb.amp);
      for (let x = 0; x <= W; x += 12) {
        const y = rb.y + Math.sin(x * 0.018 + t * 0.35 + rb.ph) * rb.amp + Math.sin(x * 0.05 + t * 0.2) * 6;
        ctx.lineTo(x, y);
      }
      for (let x = W; x >= 0; x -= 12) {
        const y = rb.y + 26 + Math.sin(x * 0.018 + t * 0.35 + rb.ph) * rb.amp * 0.6;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = rb.c;
      ctx.fill();
    }
    /* aurora curtain lines */
    for (let i = 0; i < 18; i++) {
      const x = (i * 29 + t * 6) % W;
      const y = 48 + Math.sin(x * 0.03 + t * 0.4) * 18;
      rect(ctx, x, y, 1, 16, 'rgba(180,255,240,0.07)');
    }
    ctx.restore();

    /* frozen ground */
    bands(ctx, [
      [0, '#16203a'],
      [0.45, '#0d1426'],
      [1, '#05070f']
    ], 188, H, 16);
    rect(ctx, 0, 188, W, 1, 'rgba(200,235,245,0.14)');

    /* distant peaks */
    ctx.fillStyle = '#1a2340';
    ctx.beginPath();
    ctx.moveTo(0, 210);
    for (let i = 0; i <= 20; i++) {
      const x = i / 20 * W;
      const h = 18 + Math.sin(i * 1.3 + 1) * 10 + BA.rand(i + 30) * 22;
      ctx.lineTo(x, 210 - h);
    }
    ctx.lineTo(W, 210);
    ctx.closePath();
    ctx.fill();

    /* snow on the highest distant peaks */
    ctx.fillStyle = '#bcd8e8';
    for (let i = 2; i < 20; i += 4) {
      const x = i / 20 * W;
      const h = 18 + Math.sin(i * 1.3 + 1) * 10 + BA.rand(i + 30) * 22;
      const y = 210 - h;
      poly(ctx, [[x, y], [x + 6, y + 7], [x + 2, y + 5], [x - 4, y + 8]], '#dff2fb');
    }

    /* salt towers */
    for (let i = 0; i < BA.Sprites.towers.length; i++) {
      const s = BA.Sprites.towers[i];
      const x = wrapX(s.x - scroll * 0.55, 640);
      if (x < -40 || x > W + 40) continue;
      const base = s.base;
      const h = s.h;
      const w = s.w;
      poly(ctx, [[x - w, base], [x - w * 0.6, base - h], [x, base - h - 8], [x + w * 0.7, base - h * 0.8], [x + w, base]], '#5a7a96', '#243a52', 0.9);
      poly(ctx, [[x - w * 0.6, base - h], [x, base - h - 8], [x + w * 0.2, base - h * 0.6], [x - w * 0.2, base]], 'rgba(200,235,245,0.22)');
      poly(ctx, [[x - w * 0.2, base - h * 0.8], [x + w * 0.7, base - h * 0.8], [x + w, base], [x + w * 0.2, base]], 'rgba(20,40,60,0.28)');
      rect(ctx, x - w * 0.5, base - h * 0.55, w, 1, 'rgba(220,245,255,0.25)');
    }

    /* snow */
    if (!thumb) {
      for (let i = 0; i < 38; i++) {
        const x = ((i * 41 + t * (6 + i % 6)) % 520) - 20;
        const y = ((i * 53 + t * (14 + i % 9)) % 300) - 20;
        rect(ctx, x, y, 1.5, 1.5, 'rgba(220,245,255,' + (0.18 + (i % 4) * 0.07) + ')');
      }
    }
  }

  function cityTower(ctx, x, base, w, h, colors) {
    rect(ctx, x, base - h, w, h, colors[0]);
    rect(ctx, x, base - h, 2, h, colors[1]);
    rect(ctx, x + w - 2, base - h, 2, h, 'rgba(0,0,0,0.25)');
    /* windows */
    const cols = Math.max(1, Math.floor(w / 7));
    const rows = Math.max(1, Math.floor(h / 9));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (BA.rand(x * 0.13 + r * 3.1 + c * 7.7) > 0.42) {
          const lit = BA.rand(x + r * 1.7 + c * 3.3) > 0.55;
          rect(ctx, x + 3 + c * 7, base - h + 4 + r * 9, 2, 3, lit ? colors[2] : 'rgba(120,160,190,0.18)');
        }
      }
    }
    /* antenna */
    rect(ctx, x + w / 2 - 0.5, base - h - 8, 1, 8, colors[1]);
    rect(ctx, x + w / 2 - 2, base - h - 9, 4, 1, colors[2]);
  }

  function drawCity(ctx, scroll, t, thumb) {
    /* sky */
    bands(ctx, [
      [0, '#080512'],
      [0.4, '#1a0e2a'],
      [0.7, '#3a1838'],
      [0.9, '#6a2a44'],
      [1, '#b04a4a']
    ], 0, H, 26);

    /* stars */
    for (let i = 0; i < BA.Sprites.stars.length; i++) {
      const s = BA.Sprites.stars[i];
      if (s.y > 120) continue;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.1 + s.ph));
      rect(ctx, s.x, s.y, s.s, s.s, 'rgba(220,220,255,' + (0.18 + tw * 0.42) + ')');
    }

    /* storm clouds */
    for (let i = 0; i < BA.Sprites.clouds.length; i++) {
      const c = BA.Sprites.clouds[i];
      const x = wrapX(c.x - scroll * 0.08, 760);
      if (x > -90 && x < W + 90) drawCloud(ctx, x, 20 + c.y * 0.32, c.s * 1.1, '#2a1a38', 0.7, 'rgba(10,5,20,0.4)');
    }

    /* lightning flash */
    const flash = Math.max(0, Math.sin(t * 0.63 + 2.1) - 0.992) * 40;
    if (flash > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(190,220,255,' + Math.min(0.3, flash) + ')';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    /* distant city silhouette */
    ctx.fillStyle = '#1a1228';
    for (let i = 0; i < 22; i++) {
      const x = (i * 26 + 10) % W;
      const h = 16 + BA.rand(i + 70) * 40;
      rect(ctx, x, 200 - h, 18, h, '#1a1228');
      if (i % 3 === 0) rect(ctx, x + 5, 200 - h - 8, 1, 8, '#1a1228');
    }

    /* low cloud sea */
    for (let i = 0; i < 7; i++) {
      const cx = wrapX(i * 132 - scroll * 0.22, 820);
      if (cx < -90 || cx > W + 90) continue;
      const cy = 224 + (i % 3) * 13;
      drawCloud(ctx, cx, cy, 1.3 + (i % 2) * 0.5, '#2a1830', 0.42, 'rgba(10,5,20,0.3)');
    }

    /* floating platforms + towers */
    for (let i = 0; i < BA.Sprites.platforms.length; i++) {
      const p = BA.Sprites.platforms[i];
      const x = wrapX(p.x - scroll * p.par, 680);
      if (x < -120 || x > W + 120) continue;
      const y = p.y;
      /* underside */
      poly(ctx, [[x - p.w / 2, y], [x + p.w / 2, y], [x + p.w * 0.28, y + 22], [x - p.w * 0.18, y + 26], [x - p.w * 0.4, y + 12]], '#1a1424', '#0a0710', 0.8);
      /* platform top */
      rect(ctx, x - p.w / 2, y - 3, p.w, 4, '#3a2a44');
      rect(ctx, x - p.w / 2, y - 3, p.w, 1, 'rgba(255,134,200,0.4)');
      /* buildings */
      const n = p.towers.length;
      for (let k = 0; k < n; k++) {
        const tw = p.towers[k];
        cityTower(ctx, x - p.w / 2 + tw.ox, y - 2, tw.w, tw.h, tw.colors);
      }
      /* hanging lanterns */
      for (let k = 0; k < 4; k++) {
        const lx = x - p.w / 2 + 12 + k * (p.w - 24) / 3;
        const ly = y + 8 + (k % 2) * 6;
        rect(ctx, lx, y + 2, 1, ly - y - 2, 'rgba(240,194,123,0.35)');
        circle(ctx, lx, ly, 2, 'rgba(255,180,100,0.65)');
        circle(ctx, lx, ly, 3.5, 'rgba(255,150,90,0.12)');
      }
    }

    /* rain */
    if (!thumb) {
      ctx.strokeStyle = 'rgba(160,200,230,0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 34; i++) {
        const x = ((i * 37 + t * 26) % 520) - 20;
        const y = ((i * 53 + t * 60) % 300) - 20;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 2, y + 7);
        ctx.stroke();
      }
      /* drifting sparks */
      for (let i = 0; i < 18; i++) {
        const x = ((i * 61 + t * 9) % 520) - 20;
        const y = 230 - ((i * 43 + t * 15) % 230);
        rect(ctx, x, y, 1.5, 1.5, 'rgba(255,134,200,' + (0.15 + (i % 3) * 0.08) + ')');
      }
    }
  }

  function drawBackground(ctx, mission, scroll, t, opts) {
    opts = opts || {};
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    if (mission.bg === 'salt') drawSalt(ctx, scroll, t, opts.thumb);
    else if (mission.bg === 'city') drawCity(ctx, scroll, t, opts.thumb);
    else drawGlass(ctx, scroll, t, opts.thumb);
    ctx.restore();
  }

  /* ==================================================================
     Public API
     ================================================================== */

  const Sprites = {
    init: function () {
      const rnd = BA.seeded(1979);

      this.stars = [];
      for (let i = 0; i < 60; i++) {
        this.stars.push({ x: rnd() * W, y: rnd() * 150, s: rnd() > 0.8 ? 1.5 : 1, ph: rnd() * 10 });
      }

      this.clouds = [];
      for (let i = 0; i < 10; i++) {
        this.clouds.push({
          x: rnd() * 760,
          y: 24 + rnd() * 90,
          s: 0.7 + rnd() * 0.9
        });
      }

      this.shards = [];
      for (let i = 0; i < 12; i++) {
        this.shards.push({
          x: rnd() * 640,
          y: 150 + rnd() * 100,
          w: 3 + rnd() * 7,
          h: 8 + rnd() * 16,
          rot: (rnd() - 0.5) * 0.8,
          ph: rnd() * 10
        });
      }

      this.towers = [];
      for (let i = 0; i < 9; i++) {
        this.towers.push({
          x: rnd() * 640,
          base: 226 + rnd() * 30,
          h: 44 + rnd() * 70,
          w: 8 + rnd() * 12
        });
      }

      this.platforms = [];
      const cols = [
        ['#2a1a34', '#6a2a4a', '#ff86c8'],
        ['#1a2234', '#2a5a5a', '#6ce7d8'],
        ['#2a2034', '#5a3a2a', '#f0c27b']
      ];
      for (let i = 0; i < 6; i++) {
        const w = 80 + rnd() * 90;
        const towers = [];
        const n = 2 + Math.floor(rnd() * 3);
        for (let k = 0; k < n; k++) {
          towers.push({
            ox: 8 + k * (w - 20) / n + rnd() * 6,
            w: 10 + rnd() * 16,
            h: 20 + rnd() * 55,
            colors: cols[Math.floor(rnd() * cols.length)]
          });
        }
        this.platforms.push({
          x: rnd() * 680,
          y: 130 + rnd() * 95,
          w: w,
          par: 0.25 + rnd() * 0.45,
          towers: towers
        });
      }
      this.platforms.sort(function (a, b) { return a.par - b.par; });
    },

    drawBackground: drawBackground,
    drawJet: drawJet,
    drawEnemy: drawEnemy,
    drawBoss: drawBoss,

    renderMissionThumb: function (canvas, mission) {
      if (!canvas) return;
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.scale(160 / W, 90 / H);
      drawBackground(ctx, mission, 30, 1.8, { thumb: true });
      /* a couple of silhouettes */
      const jet = BA.JET_BY_ID[mission.jet];
      if (jet) drawJet(ctx, jet, 92, 146, 1.4, { scale: 1.05 });
      if (mission.bg === 'glass') {
        drawEnemy(ctx, { type: 'kite', x: 320, y: 70, phase: 1, alpha: 0.85 }, 1.2);
        drawEnemy(ctx, { type: 'skiff', x: 400, y: 160, phase: 2, alpha: 0.75 }, 1.2);
      } else if (mission.bg === 'salt') {
        drawEnemy(ctx, { type: 'wasp', x: 320, y: 90, phase: 1, alpha: 0.85 }, 1.2);
        drawEnemy(ctx, { type: 'mirror', x: 402, y: 160, phase: 2, alpha: 0.8 }, 1.2);
      } else {
        drawEnemy(ctx, { type: 'falcon', x: 320, y: 80, phase: 1, alpha: 0.85 }, 1.2);
        drawEnemy(ctx, { type: 'mech', x: 400, y: 165, phase: 2, alpha: 0.8 }, 1.2);
      }
      ctx.restore();
      /* vignette */
      const g = ctx.createLinearGradient(0, 0, 0, 90);
      g.addColorStop(0, 'rgba(5,6,10,0.05)');
      g.addColorStop(1, 'rgba(5,6,10,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 90);
    },

    renderJetThumb: function (canvas, jet) {
      if (!canvas || !jet) return;
      canvas.width = 160;
      canvas.height = 90;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      const g = ctx.createLinearGradient(0, 0, 0, 90);
      g.addColorStop(0, '#0c101b');
      g.addColorStop(1, '#05060b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 160, 90);
      /* runway lines */
      ctx.strokeStyle = 'rgba(240,194,123,0.12)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 20 + i * 18);
        ctx.lineTo(160, 14 + i * 18);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(80, 48);
      ctx.scale(2.1, 2.1);
      drawJet(ctx, jet, 0, 0, 1.3, { scale: 1 });
      ctx.restore();
      /* corner ticks */
      ctx.strokeStyle = 'rgba(240,194,123,0.3)';
      ctx.strokeRect(3.5, 3.5, 153, 83);
    }
  };

  BA.Sprites = Sprites;
})(window.BA = window.BA || {});
