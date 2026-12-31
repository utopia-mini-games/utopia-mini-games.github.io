/* THE OTHER ME — office hub scene (384x216) and dispatch city map (640x400). */
(function () {
  'use strict';

  var A = window.MD_ART, C = A.C, px = A.px, glow = A.glow, bands = A.bands, disc = A.disc, line = A.line;

  /* ============================ OFFICE ============================ */
  function drawOffice(ctx, env) {
    var t = env.t || 0;
    var minutes = env.minutes || (21 * 60 + 5);
    var alert = !!env.alert;

    // ---- wall ----
    px(ctx, 0, 0, 384, 154, C.wall0);
    for (var sx = 0; sx < 384; sx += 16) px(ctx, sx, 0, 1, 154, '#12110e');
    px(ctx, 0, 112, 384, 42, '#14120f');
    px(ctx, 0, 110, 384, 2, '#2d271d');
    px(ctx, 0, 152, 384, 2, '#0c0b09');

    // ---- floor ----
    px(ctx, 0, 154, 384, 62, '#0f0e0b');
    for (var fy = 166; fy < 216; fy += 14) px(ctx, 0, fy, 384, 1, '#151310');
    for (var fx = 0; fx < 384; fx += 48) px(ctx, fx + ((fx / 48) % 2 ? 16 : 0), 164, 1, 52, '#13120f');
    // rug under desk
    px(ctx, 122, 170, 190, 36, '#191713'); px(ctx, 122, 170, 190, 2, '#2c261c'); px(ctx, 122, 204, 190, 2, '#2c261c');
    px(ctx, 126, 174, 182, 28, '#161410');
    for (var rx = 134; rx < 304; rx += 14) px(ctx, rx, 186, 4, 4, '#241f17');

    // ---- window ----
    px(ctx, 20, 16, 132, 88, C.wall3);
    px(ctx, 20, 16, 132, 2, C.wall4);
    bands(ctx, 26, 22, 120, 76, ['#12110e', '#171511', '#201c14', '#282319']);
    // skyline
    var bld = [
      [30, 58, 22], [54, 46, 16], [72, 64, 22], [98, 50, 26], [126, 66, 18]
    ];
    var r = A.rng(23);
    bld.forEach(function (b, bi) {
      px(ctx, b[0], b[1], b[2], 98 - b[1], '#110f0c');
      px(ctx, b[0], b[1], b[2], 1, '#1f1b14');
      for (var wy = b[1] + 5; wy < 94; wy += 7) {
        for (var wx = b[0] + 3; wx < b[0] + b[2] - 3; wx += 6) {
          if (r() < 0.28) px(ctx, wx, wy, 2, 3, r() < 0.7 ? '#a76650' : '#7f804d');
        }
      }
    });
    // neon sign on the archive building across the street
    var neonOn = Math.sin(t * 1.3) > -0.82 && !(Math.sin(t * 17.3) > 0.96);
    px(ctx, 104, 56, 14, 3, neonOn ? C.redHi : '#563a30');
    px(ctx, 106, 61, 3, 12, neonOn ? C.red : '#42361d');
    px(ctx, 111, 61, 3, 8, neonOn ? C.red : '#42361d');
    if (neonOn) glow(ctx, 98, 50, 26, 30, C.red, 0.10);
    // rain
    A.rain(ctx, 26, 22, 120, 76, t, 22, 5, 'rgba(195,195,134,0.34)', 72, 4);
    // passing headlights on the street below
    var carX = 26 + ((t * 26) % 150) - 20;
    px(ctx, carX, 91, 8, 2, '#0d0c0a'); px(ctx, carX + 6, 90, 2, 1, 'rgba(203,182,140,0.8)');
    // figure on the roof — appears every 37s for a couple of seconds
    var cyc = t % 37;
    if (cyc > 33.4 && cyc < 35.5) {
      px(ctx, 81, 56, 8, 8, '#090807'); disc(ctx, 85, 54, 2, '#090807'); px(ctx, 82, 64, 6, 2, '#090807');
    }
    // glass reflections
    glow(ctx, 30, 26, 4, 60, C.cyan, 0.05); glow(ctx, 58, 30, 2, 44, C.cyan, 0.04);
    // mullions
    px(ctx, 84, 22, 3, 76, C.wall2); px(ctx, 84, 22, 1, 76, C.wall3);
    px(ctx, 26, 60, 120, 3, C.wall2); px(ctx, 26, 60, 120, 1, C.wall3);
    // sill + plant
    px(ctx, 18, 102, 136, 5, C.wall3); px(ctx, 18, 102, 136, 1, C.wall4); px(ctx, 22, 107, 128, 2, '#0e0d0b');
    px(ctx, 28, 93, 11, 9, C.amber1); px(ctx, 27, 92, 13, 2, C.amber2); px(ctx, 31, 95, 2, 5, '#603c30');
    var sway = Math.round(Math.sin(t * 0.9) * 1);
    px(ctx, 31 + sway, 80, 3, 13, C.teal2); px(ctx, 27 + sway, 86, 5, 3, C.teal3); px(ctx, 35, 84, 3, 9, C.teal1);
    px(ctx, 38 + sway, 88, 3, 4, C.teal2); px(ctx, 32 + sway, 82, 1, 5, C.teal3);

    // ---- radiator ----
    px(ctx, 34, 116, 104, 4, '#2d271d');
    px(ctx, 38, 120, 96, 26, '#252118');
    for (var rx2 = 42; rx2 < 132; rx2 += 8) {
      px(ctx, rx2, 122, 4, 22, '#312b20'); px(ctx, rx2, 122, 1, 22, '#443c2c'); px(ctx, rx2 + 3, 122, 1, 22, '#1a1813');
    }
    px(ctx, 130, 128, 7, 7, C.amber1); px(ctx, 138, 128, 2, 8, '#2d271d');
    px(ctx, 38, 146, 96, 3, '#0a0907');

    // ---- wall clock ----
    disc(ctx, 176, 38, 16, C.wall3); disc(ctx, 176, 38, 14, C.cream); disc(ctx, 176, 38, 13, C.paper);
    for (var h = 0; h < 12; h++) {
      var ta = h / 12 * Math.PI * 2 - Math.PI / 2;
      px(ctx, Math.round(176 + Math.cos(ta) * 11), Math.round(38 + Math.sin(ta) * 11), h % 3 === 0 ? 2 : 1, h % 3 === 0 ? 2 : 1, '#302a1d');
    }
    var minA = (minutes % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    var hourA = ((minutes / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2;
    line(ctx, 176, 38, 176 + Math.cos(hourA) * 7, 38 + Math.sin(hourA) * 7, '#201c16', 2);
    line(ctx, 176, 38, 176 + Math.cos(minA) * 10, 38 + Math.sin(minA) * 10, '#201c16', 1);
    var secA = (Math.floor(t) % 60) / 60 * Math.PI * 2 - Math.PI / 2;
    line(ctx, 176, 38, 176 + Math.cos(secA) * 11, 38 + Math.sin(secA) * 11, C.red, 1);
    px(ctx, 175, 37, 3, 3, '#201c16');

    // ---- notice board ----
    px(ctx, 206, 18, 94, 70, C.wall3); px(ctx, 206, 18, 94, 1, C.wall4);
    px(ctx, 210, 22, 86, 62, '#1b1914');
    for (var by = 28; by < 82; by += 8) for (var bx = 214; bx < 294; bx += 8) px(ctx, bx, by, 1, 1, '#242019');
    // orientation sheet
    px(ctx, 214, 27, 22, 29, C.cream); px(ctx, 216, 30, 12, 2, C.amber1);
    for (var ly = 35; ly < 52; ly += 4) px(ctx, 217, ly, 15 - ((ly * 7) % 5), 1, '#8f8676');
    px(ctx, 222, 26, 2, 2, C.red);
    // poster: THE BUREAU IS NEVER LATE
    px(ctx, 241, 26, 30, 42, '#dad5ca'); px(ctx, 243, 29, 26, 6, '#262219'); px(ctx, 245, 31, 22, 1, C.amber3);
    for (var pl = 0; pl < 5; pl++) px(ctx, 244, 39 + pl * 4, 22 - (pl % 3) * 4, 1, '#6c6d55');
    px(ctx, 256, 55, 9, 8, 'rgba(160,98,78,0.85)'); px(ctx, 258, 57, 5, 4, '#dad5ca');
    px(ctx, 254, 25, 3, 3, C.red);
    // roster with one empty photograph
    px(ctx, 275, 27, 18, 26, '#29241c');
    px(ctx, 277, 30, 4, 5, '#d7d2c6'); px(ctx, 283, 30, 4, 5, '#928a7b'); px(ctx, 277, 38, 4, 5, '#191712');
    px(ctx, 277, 38, 4, 1, C.rust3); px(ctx, 277, 42, 4, 1, C.rust3); px(ctx, 281, 38, 1, 5, C.rust3);
    px(ctx, 284, 39, 6, 1, '#6c6d55'); px(ctx, 284, 42, 4, 1, '#6c6d55');
    // note pinned lower-left
    px(ctx, 214, 60, 22, 20, '#bfa572'); px(ctx, 216, 63, 18, 1, '#645332');
    for (var n1 = 67; n1 < 77; n1 += 4) px(ctx, 217, n1, 15 - (n1 % 3) * 2, 1, '#645332');
    px(ctx, 224, 59, 2, 2, C.amber2);
    // small clipping
    px(ctx, 241, 72, 20, 9, C.paper); px(ctx, 244, 74, 12, 1, '#615a4f'); px(ctx, 244, 77, 8, 1, '#615a4f'); px(ctx, 250, 71, 2, 2, C.red);

    // ---- door ----
    px(ctx, 314, 38, 62, 132, C.wall3); px(ctx, 314, 38, 2, 132, C.wall4);
    px(ctx, 320, 44, 50, 126, '#252017');
    px(ctx, 326, 50, 38, 34, '#1f1b14'); px(ctx, 326, 50, 38, 1, '#2f291e');
    px(ctx, 326, 90, 38, 52, '#1f1b14'); px(ctx, 326, 90, 38, 1, '#2f291e');
    px(ctx, 332, 56, 26, 22, '#3b3426');
    bands(ctx, 334, 58, 22, 18, ['#4d4434', '#453d2e', '#3e3729']);
    glow(ctx, 330, 54, 30, 26, C.cyan, 0.12);
    px(ctx, 361, 108, 4, 4, C.amber2); px(ctx, 362, 109, 1, 1, C.amber4);
    // EXIT sign
    var exitOn = Math.sin(t * 2.2) > -0.9;
    px(ctx, 330, 23, 30, 11, '#0e0d0b'); px(ctx, 330, 23, 30, 1, '#322a1a');
    px(ctx, 335, 26, 4, 5, exitOn ? C.redHi : '#56382e'); px(ctx, 341, 26, 4, 5, exitOn ? C.redHi : '#56382e');
    px(ctx, 347, 26, 4, 5, exitOn ? C.redHi : '#56382e'); px(ctx, 353, 26, 4, 5, exitOn ? C.redHi : '#56382e');
    if (exitOn) glow(ctx, 328, 26, 34, 14, C.red, 0.12);
    // light under the door
    px(ctx, 320, 170, 50, 2, '#a76650'); glow(ctx, 312, 172, 66, 8, C.amber3, 0.10);
    // umbrella stand
    px(ctx, 303, 150, 10, 20, '#1b1915'); px(ctx, 303, 150, 10, 1, '#312b21');
    px(ctx, 305, 136, 2, 15, '#383227'); px(ctx, 309, 141, 2, 10, '#302a20'); px(ctx, 304, 134, 4, 3, C.amber2);

    // ---- desk ----
    px(ctx, 96, 138, 232, 12, '#332a17'); px(ctx, 96, 138, 232, 2, '#483b21'); px(ctx, 96, 150, 232, 3, '#201a0f');
    px(ctx, 102, 153, 220, 27, '#1b170f');
    px(ctx, 112, 157, 32, 18, '#241e11'); px(ctx, 112, 157, 32, 1, '#2e2718'); px(ctx, 124, 165, 8, 2, C.amber1);
    px(ctx, 248, 157, 32, 18, '#241e11'); px(ctx, 248, 157, 32, 1, '#2e2718'); px(ctx, 260, 165, 8, 2, C.amber1);
    px(ctx, 104, 180, 10, 26, '#14110a'); px(ctx, 310, 180, 10, 26, '#14110a');
    px(ctx, 104, 207, 214, 3, '#090807');

    // radio scanner (left of desk)
    px(ctx, 100, 126, 16, 12, '#1d1a15'); px(ctx, 100, 126, 16, 1, '#363024');
    for (var g1 = 0; g1 < 3; g1++) for (var g2 = 0; g2 < 3; g2++) px(ctx, 103 + g1 * 3, 129 + g2 * 3, 2, 1, '#373125');
    px(ctx, 113, 128, 2, 2, Math.sin(t * 2.4) > 0 ? C.green3 : '#312c23');
    line(ctx, 113, 126, 117, 108, '#433c30', 1);

    // folder & papers
    px(ctx, 118, 131, 46, 9, '#645332'); px(ctx, 122, 128, 16, 4, '#75623c'); px(ctx, 118, 131, 46, 1, '#7d6941');
    px(ctx, 132, 134, 14, 3, 'rgba(160,98,78,0.85)');
    px(ctx, 158, 134, 24, 6, C.cream); px(ctx, 162, 136, 12, 1, '#8f8676');
    px(ctx, 120, 140, 36, 3, '#423824'); px(ctx, 120, 140, 36, 1, '#5f5237');

    // monitor
    var flick = Math.sin(t * 11.7) > 0.93 ? 0.55 : 1;
    px(ctx, 194, 84, 60, 50, '#2a251c'); px(ctx, 194, 84, 60, 2, '#3b3529'); px(ctx, 194, 132, 60, 2, '#1b1915');
    px(ctx, 199, 89, 50, 34, '#0d0c0a'); px(ctx, 202, 92, 44, 28, '#151310');
    glow(ctx, 198, 88, 54, 38, C.cyan, 0.05);
    // terminal lines
    for (var sl = 0; sl < 5; sl++) {
      if (sl === 2 && Math.sin(t * 7.1) > 0.8) continue;
      var ly2 = 95 + sl * 5;
      var w1 = 10 + ((sl * 13 + 5) % 18);
      px(ctx, 205, ly2, w1, 2, sl === 0 ? C.amber3 : (sl === 4 ? C.cyan : C.teal3));
      if (sl !== 0) px(ctx, 205 + w1 + 3, ly2, (sl * 5) % 9 + 2, 2, C.teal1);
      if (sl === 3 && Math.sin(t * 3.3) > 0) px(ctx, 205 + w1 + 5, ly2, 2, 2, C.cyan);
    }
    if (flick < 1) glow(ctx, 202, 92, 44, 28, '#000000', 0.35);
    px(ctx, 200, 93, 44, 1, 'rgba(208,209,158,0.25)');
    px(ctx, 246, 126, 2, 2, Math.sin(t * 4) > 0 ? C.amber3 : C.amber1);
    px(ctx, 214, 128, 20, 10, '#221e16'); px(ctx, 204, 136, 40, 4, '#2a251c'); px(ctx, 204, 139, 40, 1, '#1b1915');

    // keyboard
    px(ctx, 186, 143, 58, 7, '#1b1915'); px(ctx, 186, 143, 58, 1, '#363024');
    for (var ky = 0; ky < 2; ky++) for (var kx = 190; kx < 240; kx += 5) px(ctx, kx, 145 + ky * 2, 3, 1, '#373125');
    px(ctx, 204, 148, 20, 1, '#453e30');

    // mug + steam
    px(ctx, 168, 128, 10, 9, C.pale); px(ctx, 175, 129, 3, 7, '#c9c1b1'); px(ctx, 178, 130, 3, 5, C.pale); px(ctx, 179, 132, 1, 1, '#13120f');
    px(ctx, 169, 128, 8, 1, '#3b2821');
    for (var st2 = 0; st2 < 2; st2++) {
      var sy2 = 125 - ((t * 6 + st2 * 6) % 12);
      px(ctx, 170 + st2 * 4 + Math.round(Math.sin(t * 2 + st2) * 2), sy2, 1, 3, 'rgba(216,216,202,0.30)');
    }

    // phone
    px(ctx, 262, 130, 24, 8, '#1b1914'); px(ctx, 262, 130, 24, 1, '#312b21');
    px(ctx, 260, 125, 28, 5, '#27231a'); px(ctx, 259, 125, 5, 8, '#27231a'); px(ctx, 284, 125, 5, 8, '#27231a');
    px(ctx, 264, 132, 3, 2, '#453e30'); px(ctx, 269, 132, 3, 2, '#453e30'); px(ctx, 274, 132, 3, 2, '#453e30');
    for (var c3 = 0; c3 < 3; c3++) px(ctx, 256 - c3 * 2, 133 + ((c3 % 2) ? 2 : 0), 2, 2, '#13120f');
    var ledOn = alert && (Math.sin(t * 7) > 0);
    px(ctx, 281, 131, 2, 2, ledOn ? C.redHi : '#483b21');
    if (ledOn) glow(ctx, 276, 126, 12, 12, C.red, 0.25);

    // lamp
    var lampFlick = (Math.sin(t * 13.1) > 0.9 || (t % 23) > 22.7) ? 0.82 : 1;
    px(ctx, 296, 130, 16, 6, '#312816'); px(ctx, 303, 96, 3, 34, '#483b21'); px(ctx, 296, 92, 26, 3, '#483b21');
    px(ctx, 286, 88, 32, 4, C.amber2); px(ctx, 288, 92, 28, 4, C.amber1); px(ctx, 284, 96, 36, 2, '#603c30');
    ctx.save(); ctx.globalAlpha = (0.075 * lampFlick); ctx.fillStyle = C.amber3;
    ctx.beginPath(); ctx.moveTo(286, 98); ctx.lineTo(318, 98); ctx.lineTo(332, 142); ctx.lineTo(248, 142); ctx.closePath(); ctx.fill();
    ctx.restore();
    glow(ctx, 238, 136, 88, 8, C.amber3, 0.10 * lampFlick);
    px(ctx, 296, 98, 12, 3, 'rgba(251,233,189,' + (0.75 * lampFlick) + ')');

    // chair (foreground, seen from behind)
    px(ctx, 224, 168, 56, 8, '#0d0c0a'); px(ctx, 214, 174, 76, 8, '#0c0b09'); px(ctx, 208, 182, 88, 34, '#0a0907');
    px(ctx, 224, 168, 56, 1, '#262118'); px(ctx, 214, 174, 76, 1, '#221e16'); px(ctx, 212, 184, 80, 2, '#1d1a15');
    px(ctx, 222, 190, 60, 22, '#0e0d0b'); px(ctx, 222, 190, 60, 1, '#191713');

    // filing cabinet (left foreground)
    px(ctx, 4, 102, 58, 5, '#363024'); px(ctx, 6, 106, 54, 108, '#241f17'); px(ctx, 6, 106, 2, 108, '#312b20');
    for (var dr = 0; dr < 3; dr++) {
      var dy = 110 + dr * 34;
      px(ctx, 11, dy, 44, 28, '#2b261c'); px(ctx, 11, dy, 44, 1, '#3b3427'); px(ctx, 11, dy + 27, 44, 1, '#13110e');
      px(ctx, 29, dy + 5, 8, 4, C.paper); px(ctx, 30, dy + 6, 6, 1, '#615a4f');
      px(ctx, 25, dy + 14, 16, 3, C.amber1); px(ctx, 25, dy + 14, 16, 1, C.amber2);
    }
    px(ctx, 10, 94, 34, 8, '#54472d'); px(ctx, 14, 88, 28, 6, '#645332'); px(ctx, 8, 98, 42, 4, C.cream);
    px(ctx, 4, 212, 60, 4, '#070706');

    // shadows & atmosphere (kept light so the room stays readable)
    glow(ctx, 0, 0, 384, 22, '#050504', 0.16);
    A.vignette(ctx, 384, 216, 0.14);
    for (var sy3 = 0; sy3 < 216; sy3 += 3) { ctx.fillStyle = 'rgba(0,0,0,0.028)'; ctx.fillRect(0, sy3, 384, 1); }

    // occasional frame glitch
    var gc = t % 19;
    if (gc > 18.80) {
      var gr = A.rng(Math.floor(t * 5) + 3);
      for (var gi = 0; gi < 3; gi++) {
        var gy = Math.floor(gr() * 190) + 10, gh = 2 + Math.floor(gr() * 6), gdx = Math.round((gr() - 0.5) * 22);
        try { ctx.drawImage(ctx.canvas, 0, gy, 384, gh, gdx, gy, 384, gh); } catch (e) { /* ignore */ }
      }
      glow(ctx, 0, 40, 384, 2, C.red, 0.22); glow(ctx, 0, 130, 384, 1, C.cyan, 0.20);
    }
  }

  /* ============================ CITY MAP ============================ */
  function drawMap(ctx, env) {
    var t = env.t || 0;
    var W = 640, H = 400;
    px(ctx, 0, 0, W, H, '#0e0d0a');

    // subtle grid
    for (var gx = 0; gx < W; gx += 40) px(ctx, gx, 0, 1, H, '#12100d');
    for (var gy = 0; gy < H; gy += 40) px(ctx, 0, gy, W, 1, '#12100d');

    // ---- river (enters at right edge, sweeps to bottom) ----
    function riverX(y) { return Math.round(640 - y * 0.48 + 70); }
    for (var ry = 140; ry < H; ry++) {
      var xl = riverX(ry);
      if (xl >= W) continue;
      px(ctx, xl, ry, W - xl, 1, '#1b1914');
      px(ctx, xl, ry, 2, 1, '#2e281d');
    }
    for (var ry2 = 150; ry2 < H; ry2 += 9) {
      var xl2 = riverX(ry2);
      if (xl2 >= W - 10) continue;
      var off = Math.round(Math.sin(t * 0.8 + ry2 * 0.3) * 5);
      px(ctx, Math.max(xl2 + 8, xl2 + 8 + off), ry2, 14 + ((ry2 * 7) % 20), 1, '#2c261c');
      px(ctx, Math.max(xl2 + 20, xl2 + 34 - off), ry2 + 4, 8, 1, '#252017');
    }

    // ---- roads ----
    function roadH(y, h) { px(ctx, 0, y, W, h, '#221e16'); px(ctx, 0, y, W, 1, '#312c22'); px(ctx, 0, y + h - 1, W, 1, '#13110e'); }
    function roadV(x, w, y0, y1) { px(ctx, x, y0, w, y1 - y0, '#221e16'); px(ctx, x, y0, 1, y1 - y0, '#312c22'); px(ctx, x + w - 1, y0, 1, y1 - y0, '#13110e'); }
    roadH(86, 12); roadH(212, 14); roadH(334, 12);
    roadV(70, 14, 0, H); roadV(372, 14, 0, H);
    // road B crosses the river as a bridge
    for (var bx2 = 560; bx2 < W; bx2++) {
      if (bx2 > riverX(212)) {
        px(ctx, bx2, 208, 1, 3, '#393327'); px(ctx, bx2, 208, 1, 1, '#696a4c');
        px(ctx, bx2, 227, 1, 3, '#393327'); px(ctx, bx2, 229, 1, 1, '#696a4c');
        if (bx2 % 22 === 0) { px(ctx, bx2, 202, 2, 5, C.amber2); glow(ctx, bx2 - 4, 198, 10, 10, C.amber3, 0.16); }
      }
    }
    // lane dashes
    function dashesH(y, x0, x1, c) { for (var x = x0; x < x1; x += 26) px(ctx, x, y, 10, 1, c); }
    function dashesV(x, y0, y1, c) { for (var y = y0; y < y1; y += 26) px(ctx, x, y, 1, 10, c); }
    dashesH(91, 84, 372, '#5e4d2a'); dashesH(91, 386, 640, '#5e4d2a');
    dashesH(218, 0, 70, '#5e4d2a'); dashesH(218, 84, 372, '#5e4d2a'); dashesH(218, 386, 640, '#5e4d2a');
    dashesH(339, 0, 640, '#5e4d2a');
    dashesV(76, 0, 212, '#5e4d2a'); dashesV(76, 226, 400, '#5e4d2a');
    dashesV(378, 0, 86, '#5e4d2a'); dashesV(378, 98, 212, '#5e4d2a'); dashesV(378, 226, 400, '#5e4d2a');

    // crosswalks
    function zebraH(x, y) { for (var i = 0; i < 5; i++) px(ctx, x + i * 4, y, 2, 8, '#b0a48b'); }
    function zebraV(x, y) { for (var i = 0; i < 5; i++) px(ctx, x, y + i * 4, 8, 2, '#b0a48b'); }
    zebraV(82, 74); zebraV(358, 74); zebraV(82, 202); zebraV(358, 202); zebraV(82, 326); zebraV(358, 326);

    // ---- generic 2.5D building ----
    function building(x, y, w, h, o) {
      o = o || {};
      var dx = o.dx == null ? 9 : o.dx, dy = o.dy == null ? -8 : o.dy;
      var front = o.front || '#1b1915', side = o.side || '#13120f', roof = o.roof || '#2b261c';
      var lit = o.lit == null ? 0.26 : o.lit;
      var rnd = A.rng((x * 131 + y * 17 + w * 7 + 3) >>> 0);
      // front
      px(ctx, x, y, w, h, front);
      px(ctx, x, y, w, 1, '#2e281e');
      px(ctx, x, y + h - 2, w, 2, '#0a0907');
      // side
      ctx.fillStyle = side;
      ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w + dx, y + h + dy); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
      // roof
      ctx.fillStyle = roof;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.lineTo(x + w + dx, y + dy); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
      px(ctx, x + dx, y + dy, w, 1, '#393226');
      // windows
      if (o.windows !== false) {
        var pad = 5, cw = 8, ch = 10;
        var cols = Math.max(1, Math.floor((w - pad * 2) / 12));
        var rows = Math.max(1, Math.floor((h - pad - 6) / 14));
        var gapX = (w - pad * 2 - cols * cw) / Math.max(1, cols - 1);
        for (var rI = 0; rI < rows; rI++) {
          for (var cI = 0; cI < cols; cI++) {
            var wx = Math.round(x + pad + cI * (cw + (cols > 1 ? gapX - cw : 0)));
            var wy = y + pad + rI * 14;
            if (wy + ch > y + h - 5) continue;
            var lr = rnd();
            if (lr < lit) {
              px(ctx, wx, wy, cw - 1, ch - 2, lr < lit * 0.3 ? '#7f804d' : C.amber2);
              px(ctx, wx, wy, cw - 1, 1, lr < lit * 0.3 ? C.cyan : C.amber3);
              if (rnd() < 0.35) px(ctx, wx + 2, wy + 3, 2, ch - 5, '#221e16');
            } else {
              px(ctx, wx, wy, cw - 1, ch - 2, '#12100d');
              px(ctx, wx, wy, cw - 1, 1, '#241f17');
            }
          }
        }
      }
      if (o.awning) {
        for (var ax = x + 2; ax < x + w - 2; ax += 8) px(ctx, ax, y + h - 12, 4, 5, o.awning);
      }
      if (o.door) {
        px(ctx, x + Math.floor(w / 2) - 5, y + h - 20, 10, 18, '#12100d'); px(ctx, x + Math.floor(w / 2) - 5, y + h - 20, 10, 1, '#302a20');
        px(ctx, x + Math.floor(w / 2) + 2, y + h - 11, 1, 2, C.amber2);
      }
    }

    // ---- district ground pads (sidewalk plates) ----
    function pad(x, y, w, h) {
      px(ctx, x, y, w, h, '#12110e'); px(ctx, x, y, w, 1, '#231e16'); px(ctx, x, y + h - 1, w, 1, '#0d0c0a');
      px(ctx, x, y, 1, h, '#201c14'); px(ctx, x + w - 1, y, 1, h, '#0d0c0a');
    }

    // ---- Row 1 (top) ----
    pad(86, 8, 284, 76);
    building(96, 22, 48, 60, { front: '#201c14', lit: 0.22, door: true });
    building(154, 12, 60, 70, { front: '#231f17', roof: '#302a20', lit: 0.2, dx: 10, dy: -9 });
    building(224, 30, 54, 52, { front: '#1b1914', lit: 0.3, awning: '#564627', door: true });
    building(288, 16, 68, 66, { front: '#221e16', lit: 0.24, roof: '#2f291e' });
    pad(388, 8, 218, 76);
    building(398, 26, 56, 56, { front: '#1c1a15', lit: 0.22, door: true });
    building(466, 14, 58, 68, { front: '#231e16', roof: '#302a1f', lit: 0.18, dx: 10, dy: -9 });
    building(536, 30, 56, 52, { front: '#1a1814', lit: 0.32, awning: '#3d382e', door: true });

    // ---- Row 2 ----
    // Col 1 left sliver
    pad(0, 100, 68, 110);
    building(6, 118, 52, 86, { front: '#1b1915', lit: 0.22, door: true });
    building(12, 106, 34, 14, { front: '#252017', windows: false, roof: '#302a20' });

    // Col 2: Ashgrove Street block + HQ
    pad(86, 100, 284, 110);
    // Ashgrove row houses (three joined facades)
    px(ctx, 94, 138, 40, 68, '#1e1b16'); px(ctx, 134, 126, 44, 80, '#23201a'); px(ctx, 178, 134, 42, 72, '#1e1b16');
    // step roofs
    px(ctx, 94, 134, 40, 4, '#2f2a22'); px(ctx, 134, 122, 44, 4, '#3c362a'); px(ctx, 178, 130, 42, 4, '#2f2a22');
    px(ctx, 146, 112, 8, 10, '#2f2a22');
    // brick specks
    var rb = A.rng(77);
    for (var bsp = 0; bsp < 80; bsp++) {
      var spx = 94 + Math.floor(rb() * 126), spy = 128 + Math.floor(rb() * 76);
      px(ctx, spx, spy, 2, 1, 'rgba(13,12,10,0.5)');
    }
    // dark windows rows
    [[102, 148], [120, 152], [150, 138], [166, 140], [190, 146], [208, 150], [150, 170], [190, 172], [102, 170], [120, 174], [208, 174]].forEach(function (p) {
      px(ctx, p[0], p[1], 8, 10, '#12100d'); px(ctx, p[0], p[1], 8, 1, '#262118');
    });
    // 4C — the lit window (pin lands at 141,176)
    px(ctx, 130, 164, 24, 22, '#3e382e'); px(ctx, 132, 166, 20, 18, C.amber3);
    px(ctx, 132, 166, 3, 18, '#8d5543'); px(ctx, 149, 166, 3, 18, '#8d5543');
    px(ctx, 141, 169, 4, 4, '#332f26'); px(ctx, 139, 173, 8, 8, '#332f26'); // man watching
    px(ctx, 143, 171, 1, 1, '#1b1914');
    px(ctx, 135, 174, 3, 8, '#594928'); // someone half a step behind
    glow(ctx, 122, 156, 40, 36, C.amber3, 0.14);
    // doors & awning
    px(ctx, 106, 190, 10, 16, '#12100d'); px(ctx, 158, 190, 10, 16, '#12100d'); px(ctx, 200, 190, 10, 16, '#12100d');
    px(ctx, 92, 204, 130, 3, '#0f0e0c');

    // small municipal building
    building(230, 160, 40, 46, { front: '#201c14', lit: 0.2, windows: true, door: true, dx: 7, dy: -6 });

    // Bureau HQ (pin at 320,200)
    px(ctx, 290, 166, 56, 40, '#29241a'); px(ctx, 284, 160, 68, 7, '#3b3426'); px(ctx, 288, 157, 60, 3, '#463d2d');
    for (var col = 0; col < 4; col++) px(ctx, 297 + col * 13, 172, 4, 28, '#3e3628');
    px(ctx, 293, 172, 50, 2, '#696944');
    px(ctx, 290, 202, 56, 4, '#171511');
    px(ctx, 308, 196, 12, 10, '#0f0e0c'); px(ctx, 313, 198, 2, 4, C.cyan);
    px(ctx, 301, 165, 26, 4, C.cyan); glow(ctx, 294, 158, 40, 16, C.cyan, 0.14);
    // antenna
    line(ctx, 320, 157, 320, 130, '#696944', 1);
    var bl = Math.sin(t * 3) > 0;
    px(ctx, 319, 128, 2, 2, bl ? C.redHi : C.red); if (bl) glow(ctx, 314, 123, 12, 12, C.red, 0.25);

    // Col 3: Diner Row (pin at 435,120)
    pad(388, 100, 190, 110);
    // filler blocks behind
    building(486, 132, 42, 72, { front: '#1c1a15', lit: 0.2, door: true, dx: 7, dy: -6 });
    building(534, 118, 44, 86, { front: '#221e16', lit: 0.24, roof: '#302a1f', dx: 8, dy: -7 });
    // Blue Star Diner
    px(ctx, 404, 118, 66, 34, '#272219'); px(ctx, 398, 110, 78, 8, '#383226'); px(ctx, 400, 108, 72, 2, '#4b4233');
    px(ctx, 408, 124, 58, 12, C.amber3); px(ctx, 410, 126, 54, 8, '#cbb68c'); px(ctx, 409, 124, 4, 12, '#8d5543'); px(ctx, 461, 124, 4, 12, '#8d5543');
    px(ctx, 424, 128, 4, 6, '#392f1c'); px(ctx, 448, 127, 5, 7, '#392f1c');
    // awning stripes
    for (var aw = 402; aw < 470; aw += 8) px(ctx, aw, 147, 4, 5, '#7f804d'); px(ctx, 402, 147, 70, 1, '#baba75');
    px(ctx, 402, 152, 72, 3, '#0f0e0c'); px(ctx, 430, 152, 12, 4, '#12100d');
    glow(ctx, 398, 118, 82, 30, C.amber3, 0.13);
    // neon star on the roof
    var starOn = Math.sin(t * 2.1 + 1) > -0.86;
    var sx0 = 435, sy0 = 104;
    px(ctx, sx0 - 2, sy0 - 2, 4, 4, starOn ? C.cyan : '#312b20');
    px(ctx, sx0 - 6, sy0 - 1, 12, 2, starOn ? C.cyan : '#312b20'); px(ctx, sx0 - 1, sy0 - 6, 2, 12, starOn ? C.cyanHi : '#312b20');
    px(ctx, sx0 - 4, sy0 - 4, 2, 2, starOn ? C.cyanHi : '#363024'); px(ctx, sx0 + 3, sy0 + 3, 2, 2, starOn ? C.cyanHi : '#363024');
    px(ctx, sx0 - 4, sy0 + 3, 2, 2, starOn ? C.cyanHi : '#363024'); px(ctx, sx0 + 3, sy0 - 4, 2, 2, starOn ? C.cyanHi : '#363024');
    if (starOn) glow(ctx, sx0 - 12, sy0 - 12, 24, 24, C.cyan, 0.16);

    // ---- Row 3 ----
    // Col 1 & 2: neighbour block (pin at 230,248)
    pad(0, 228, 68, 104);
    building(6, 250, 54, 78, { front: '#1c1a15', lit: 0.24, door: true, dx: 7, dy: -6 });
    pad(86, 228, 284, 104);
    building(92, 264, 22, 64, { front: '#1f1b14', lit: 0.2, dx: 5, dy: -5, windows: false });
    // tenement with lit doorway
    px(ctx, 122, 240, 108, 88, '#211d16'); px(ctx, 118, 236, 116, 5, '#322d23');
    var rn = A.rng(91);
    for (var tb = 0; tb < 60; tb++) px(ctx, 122 + Math.floor(rn() * 106), 242 + Math.floor(rn() * 84), 2, 1, 'rgba(12,11,9,0.55)');
    for (var wr = 0; wr < 3; wr++) {
      for (var wc = 0; wc < 4; wc++) {
        var nwx = 128 + wc * 25, nwy = 250 + wr * 22;
        if (wc === 4) continue;
        var lr2 = rn();
        px(ctx, nwx, nwy, 10, 12, '#12100d'); px(ctx, nwx, nwy, 10, 1, '#28231a');
        if (lr2 < 0.2) { px(ctx, nwx + 1, nwy + 2, 8, 9, C.amber2); px(ctx, nwx + 1, nwy + 2, 8, 1, C.amber3); }
      }
    }
    // doorway 4B lit with a figure peeking (pin lands near 230,248 above this)
    px(ctx, 166, 296, 18, 32, '#392f1c'); px(ctx, 169, 300, 12, 28, C.amber3);
    px(ctx, 172, 306, 6, 14, '#655e52'); px(ctx, 173, 302, 4, 4, '#c2baaa');
    glow(ctx, 158, 292, 34, 40, C.amber3, 0.16);
    px(ctx, 118, 328, 116, 3, '#0f0e0c');
    building(240, 268, 58, 60, { front: '#1c1a15', lit: 0.22, door: true, dx: 7, dy: -6, awning: '#534d41' });
    building(308, 252, 54, 76, { front: '#221e16', lit: 0.25, roof: '#302a20', dx: 8, dy: -7, door: true });

    // Col 3: Archive Quarter (pin at 461,272)
    pad(388, 228, 186, 104);
    // Halden Municipal Archive
    px(ctx, 410, 256, 104, 62, '#1b1915'); px(ctx, 404, 246, 116, 11, '#2a261e'); px(ctx, 408, 242, 108, 4, '#393329');
    px(ctx, 410, 256, 104, 2, '#342e24');
    for (var ac = 0; ac < 5; ac++) px(ctx, 419 + ac * 20, 264, 6, 40, '#2f2a21');
    px(ctx, 419, 264, 6, 2, '#443d31');
    px(ctx, 410, 306, 104, 5, '#342e24'); px(ctx, 404, 311, 116, 5, '#28241c'); px(ctx, 398, 316, 128, 3, '#0f0e0c');
    px(ctx, 454, 294, 16, 24, '#0d0c09'); px(ctx, 458, 300, 8, 14, '#494a34');
    px(ctx, 428, 250, 32, 4, C.green3); glow(ctx, 420, 244, 48, 14, C.green3, 0.16);
    glow(ctx, 458, 292, 8, 22, C.amber3, 0.16);
    // loading dock & crates
    px(ctx, 520, 300, 30, 18, '#201c16'); px(ctx, 524, 294, 18, 8, '#29241c'); px(ctx, 534, 288, 12, 8, '#342f25');

    // Row 4 bottom strip
    pad(86, 348, 284, 50);
    building(96, 362, 60, 36, { front: '#191713', lit: 0.25, roof: '#272219', dx: 7, dy: -6, windows: true });
    building(170, 356, 72, 42, { front: '#201c14', lit: 0.2, roof: '#2e291e', dx: 8, dy: -7 });
    building(256, 364, 56, 34, { front: '#1b1915', lit: 0.25, dx: 6, dy: -5, door: true });
    // small park left-bottom
    px(ctx, 8, 356, 54, 40, '#100f0c'); px(ctx, 8, 356, 54, 1, '#1b1914');
    for (var tr = 0; tr < 6; tr++) { disc(ctx, 18 + tr * 8, 368 + (tr % 2) * 10, 4, '#1c1a15'); px(ctx, 17 + tr * 8, 360 + (tr % 2) * 10, 2, 8, '#13120f'); }

    // ---- street lamps & moving cars ----
    function lamp(x, y) { px(ctx, x, y, 2, 2, C.amber3); glow(ctx, x - 4, y - 4, 10, 10, C.amber3, 0.22); }
    for (var lx = 30; lx < 640; lx += 62) { if (lx > 70 && lx < 86) continue; lamp(lx, 84); lamp(lx, 228); lamp(lx, 332); }
    // traffic signals
    var sig = Math.sin(t * 1.6) > 0;
    px(ctx, 84, 98, 2, 2, sig ? C.green3 : C.red); px(ctx, 370, 226, 2, 2, sig ? C.red : C.green3);
    // cars on road B
    for (var ci = 0; ci < 3; ci++) {
      var dir = ci % 2 === 0 ? 1 : -1;
      var cx2 = dir > 0 ? ((t * (32 + ci * 9) + ci * 190) % 700) - 30 : 660 - ((t * (28 + ci * 7) + ci * 160) % 700);
      var cy2 = dir > 0 ? 221 : 215;
      px(ctx, cx2, cy2, 10, 4, ci === 1 ? '#383226' : '#312c23'); px(ctx, cx2 + 2, cy2 - 1, 6, 1, '#242018');
      if (dir > 0) { px(ctx, cx2 + 9, cy2 + 1, 2, 1, C.amberPale); glow(ctx, cx2 + 8, cy2 - 2, 8, 8, C.amber3, 0.2); px(ctx, cx2, cy2 + 1, 1, 1, C.red); }
      else { px(ctx, cx2 - 1, cy2 + 1, 2, 1, C.amberPale); glow(ctx, cx2 - 6, cy2 - 2, 8, 8, C.amber3, 0.2); px(ctx, cx2 + 9, cy2 + 1, 1, 1, C.red); }
    }

    // ---- rain & fog ----
    A.rain(ctx, 0, 0, W, H, t, 48, 21, 'rgba(195,196,142,0.20)', 130, 5);
    glow(ctx, 0, 0, W, 18, '#060605', 0.18);

    // ---- map chrome: grid crosshairs, compass, scale ----
    ctx.strokeStyle = '#312b1f'; ctx.lineWidth = 1;
    for (var cgx = 80; cgx < W; cgx += 160) for (var cgy = 100; cgy < H; cgy += 100) {
      ctx.beginPath(); ctx.moveTo(cgx - 3, cgy + 0.5); ctx.lineTo(cgx + 3, cgy + 0.5); ctx.moveTo(cgx + 0.5, cgy - 3); ctx.lineTo(cgx + 0.5, cgy + 3); ctx.stroke();
    }
    px(ctx, 4, 4, W - 8, 1, '#393225'); px(ctx, 4, H - 5, W - 8, 1, '#393225'); px(ctx, 4, 4, 1, H - 8, '#393225'); px(ctx, W - 5, 4, 1, H - 8, '#393225');
    px(ctx, 4, 4, 14, 2, C.amber2); px(ctx, 4, 4, 2, 14, C.amber2); px(ctx, W - 18, 4, 14, 2, C.amber2); px(ctx, W - 6, 4, 2, 14, C.amber2);
    px(ctx, 4, H - 6, 14, 2, C.amber2); px(ctx, 4, H - 18, 2, 14, C.amber2); px(ctx, W - 18, H - 6, 14, 2, C.amber2); px(ctx, W - 6, H - 18, 2, 14, C.amber2);
    // compass
    px(ctx, 600, 20, 24, 24, 'rgba(12,11,9,0.7)'); px(ctx, 600, 20, 24, 1, '#393225'); px(ctx, 600, 43, 24, 1, '#393225'); px(ctx, 600, 20, 1, 24, '#393225'); px(ctx, 623, 20, 1, 24, '#393225');
    ctx.fillStyle = C.amber3; ctx.beginPath(); ctx.moveTo(612, 24); ctx.lineTo(616, 34); ctx.lineTo(612, 32); ctx.lineTo(608, 34); ctx.closePath(); ctx.fill();
    px(ctx, 611, 36, 2, 4, '#7f7f5e');
    // scale bar
    for (var sb = 0; sb < 6; sb++) px(ctx, 16 + sb * 8, 382, 8, 3, sb % 2 ? '#161410' : '#a2977e');
    px(ctx, 16, 380, 48, 1, '#a2977e'); px(ctx, 16, 386, 48, 1, '#a2977e');
    // scan sweep
    var sweepY = Math.floor((t * 26) % H);
    glow(ctx, 6, sweepY, W - 12, 2, C.cyan, 0.055);
  }

  A.register('office', { W: 384, H: 216, animated: true, draw: drawOffice });
  A.register('map', { W: 640, H: 400, animated: true, draw: drawMap });
})();
