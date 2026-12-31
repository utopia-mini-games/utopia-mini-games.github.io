/* THE OTHER ME — field report scene illustrations (logical 320x150, rendered 2x). */
(function () {
  'use strict';

  var A = window.MD_ART, C = A.C, px = A.px, glow = A.glow, bands = A.bands, disc = A.disc, line = A.line;

  /* ---------------- BLUE STAR DINER ---------------- */
  function diner(ctx, t) {
    bands(ctx, 0, 0, 320, 100, ['#191713', '#201c15', '#262118']);
    // tile wainscot
    for (var ty = 72; ty < 98; ty += 9) for (var tx = 0; tx < 196; tx += 10) px(ctx, tx, ty, 9, 8, ((tx / 10 + ty / 9) % 2) ? '#29241a' : '#241f17');
    // floor checker
    for (var fy = 98; fy < 150; fy += 6) for (var fx = 0; fx < 320; fx += 8) px(ctx, fx, fy, 7, 5, ((fx / 8 + fy / 6) % 2) ? '#1e1b15' : '#23201a');
    // window
    px(ctx, 194, 10, 118, 80, '#302b22'); px(ctx, 194, 10, 118, 2, '#443d31');
    bands(ctx, 200, 16, 106, 68, ['#12110e', '#171512', '#201c15', '#29241a']);
    px(ctx, 204, 56, 20, 28, '#110f0c'); px(ctx, 228, 46, 18, 38, '#110f0c'); px(ctx, 250, 60, 22, 24, '#110f0c'); px(ctx, 276, 50, 24, 34, '#110f0c');
    var r = A.rng(31);
    for (var i = 0; i < 18; i++) {
      var wx = 206 + Math.floor(r() * 92), wy = 52 + Math.floor(r() * 26);
      px(ctx, wx, wy, 2, 2, r() < 0.6 ? '#a76650' : '#7f804d');
    }
    // neon star in window
    var on = Math.sin(t * 1.9) > -0.85;
    px(ctx, 282, 30, 6, 2, on ? C.cyan : '#2b251b'); px(ctx, 284, 28, 2, 6, on ? C.cyan : '#2b251b');
    px(ctx, 278, 25, 14, 1, on ? C.cyanHi : '#2b251b'); px(ctx, 278, 34, 14, 1, on ? C.cyanHi : '#2b251b');
    if (on) glow(ctx, 272, 20, 26, 22, C.cyan, 0.16);
    A.rain(ctx, 200, 16, 106, 68, t, 16, 3, 'rgba(195,195,134,0.4)', 80, 4);
    px(ctx, 252, 16, 3, 68, '#2d2920'); px(ctx, 200, 46, 106, 2, '#2d2920');
    px(ctx, 194, 86, 118, 4, '#3b3529'); px(ctx, 198, 90, 110, 2, '#0e0d0b');

    // counter & stools (mid-ground left)
    px(ctx, 0, 88, 196, 10, '#392e19'); px(ctx, 0, 88, 196, 2, '#564627');
    px(ctx, 0, 98, 196, 16, '#282112');
    for (var cx = 8; cx < 196; cx += 24) px(ctx, cx, 100, 2, 12, '#1b170e');
    // coffee machine on the counter
    px(ctx, 150, 56, 36, 32, '#2d2920'); px(ctx, 150, 56, 36, 2, '#453e32'); px(ctx, 154, 62, 12, 8, '#1c1a15'); px(ctx, 170, 62, 12, 8, '#1c1a15');
    px(ctx, 160, 72, 16, 12, '#1c1a15'); px(ctx, 165, 74, 6, 4, C.amber3); px(ctx, 152, 84, 32, 4, '#221e16');
    var stoolXs = [34, 92, 148];
    stoolXs.forEach(function (sx) {
      px(ctx, sx - 9, 110, 18, 4, '#714a3d'); px(ctx, sx - 9, 110, 18, 1, '#915f4e'); px(ctx, sx - 1, 114, 3, 20, '#35312b'); px(ctx, sx - 7, 134, 15, 2, '#292621');
    });

    // payphone on the wall
    px(ctx, 16, 36, 24, 32, '#242018'); px(ctx, 16, 36, 24, 2, '#363025');
    px(ctx, 18, 40, 20, 5, '#15130f'); px(ctx, 20, 40, 4, 8, '#15130f'); px(ctx, 32, 40, 4, 8, '#15130f');
    for (var k1 = 0; k1 < 3; k1++) for (var k2 = 0; k2 < 3; k2++) px(ctx, 21 + k1 * 5, 51 + k2 * 4, 3, 2, '#453e30');
    px(ctx, 34, 54, 3, 3, '#483b21');
    for (var c = 0; c < 5; c++) px(ctx, 28 - c * 2, 68 + (c % 2) * 2, 4, 1, '#15130f');

    // pendant lamps
    [[96, 24], [176, 18]].forEach(function (L) {
      var lx = L[0], ly = L[1];
      px(ctx, lx - 1, 0, 2, ly, '#0e0d0b');
      px(ctx, lx - 14, ly, 28, 4, C.amber2); px(ctx, lx - 10, ly + 4, 20, 4, C.amber1); px(ctx, lx - 4, ly + 8, 8, 3, C.amberPale);
      ctx.save(); ctx.globalAlpha = 0.085; ctx.fillStyle = C.amber3;
      ctx.beginPath(); ctx.moveTo(lx - 12, ly + 10); ctx.lineTo(lx + 12, ly + 10); ctx.lineTo(lx + 40, 110); ctx.lineTo(lx - 40, 110); ctx.closePath(); ctx.fill();
      ctx.restore();
      glow(ctx, lx - 22, ly - 2, 44, 18, C.amber3, 0.14);
    });

    // booth (foreground)
    px(ctx, 8, 70, 128, 10, '#564627'); px(ctx, 8, 70, 128, 2, '#715c33');
    px(ctx, 8, 80, 128, 34, '#3f341d');
    for (var tx2 = 20; tx2 < 130; tx2 += 20) for (var ty2 = 86; ty2 < 110; ty2 += 12) px(ctx, tx2, ty2, 2, 2, '#564627');

    // Arda, hunched in the booth
    px(ctx, 62, 84, 46, 34, '#736240'); px(ctx, 68, 76, 34, 10, '#736240'); px(ctx, 62, 84, 46, 2, '#86734c');
    px(ctx, 66, 66, 9, 14, '#615337'); px(ctx, 97, 66, 9, 14, '#615337');
    px(ctx, 82, 80, 12, 8, '#bcb29d'); px(ctx, 86, 88, 4, 16, '#aca087');
    px(ctx, 80, 80, 3, 24, '#54472d'); px(ctx, 93, 80, 3, 24, '#54472d');
    // neck
    px(ctx, 85, 70, 10, 8, '#987c44');
    // head
    px(ctx, 82, 54, 16, 18, C.skinA); px(ctx, 84, 71, 12, 4, C.skinA); px(ctx, 94, 57, 4, 14, C.skinAs);
    px(ctx, 79, 61, 3, 6, C.skinA); px(ctx, 98, 61, 3, 6, C.skinA); px(ctx, 79, 64, 1, 2, C.skinAs); px(ctx, 99, 64, 1, 2, C.skinAs);
    // messy hair
    px(ctx, 78, 48, 24, 7, C.hairD); px(ctx, 76, 44, 12, 6, C.hairD); px(ctx, 90, 42, 10, 6, C.hairD); px(ctx, 75, 52, 5, 11, C.hairD); px(ctx, 100, 51, 4, 9, C.hairD);
    px(ctx, 81, 52, 7, 5, C.hairD); px(ctx, 90, 52, 8, 4, C.hairD); px(ctx, 78, 44, 4, 2, C.hairM); px(ctx, 92, 43, 5, 1, C.hairM); px(ctx, 82, 49, 6, 1, C.hairM);
    // tired face looking down
    px(ctx, 84, 59, 6, 2, C.hairD); px(ctx, 92, 59, 6, 2, C.hairD);
    px(ctx, 84, 63, 5, 1, '#28241d'); px(ctx, 92, 63, 5, 1, '#28241d');
    px(ctx, 84, 65, 5, 1, C.skinAs); px(ctx, 92, 65, 5, 1, C.skinAs);
    px(ctx, 89, 64, 2, 6, C.skinAs); px(ctx, 88, 69, 4, 1, C.skinAd);
    // stubble
    for (var sb = 0; sb < 26; sb++) { var srx = 83 + ((sb * 7) % 15), sry = 70 + ((sb * 5) % 5); if (sry < 74 || srx < 86 || srx > 93) px(ctx, srx, sry, 1, 1, C.skinAd); }
    px(ctx, 85, 72, 3, 1, '#67542e'); px(ctx, 88, 73, 5, 2, '#67542e'); px(ctx, 93, 72, 3, 1, '#67542e');
    // arm to mug
    px(ctx, 96, 94, 18, 10, '#736240'); px(ctx, 108, 99, 12, 6, '#635538'); px(ctx, 115, 102, 6, 5, C.skinA);
    px(ctx, 64, 96, 18, 8, '#635538'); px(ctx, 64, 96, 18, 2, '#86734c');

    // table
    px(ctx, 18, 108, 146, 8, '#4a3d22'); px(ctx, 18, 108, 146, 2, '#645332'); px(ctx, 18, 116, 146, 4, '#2d2516');
    px(ctx, 84, 120, 7, 30, '#241e13'); px(ctx, 64, 144, 46, 4, '#19150e');
    // mug + steam
    px(ctx, 119, 97, 11, 10, C.pale); px(ctx, 130, 99, 3, 6, C.pale); px(ctx, 131, 101, 1, 2, '#13120f'); px(ctx, 120, 97, 9, 1, '#3b2821');
    for (var s2 = 0; s2 < 2; s2++) {
      var sy = 94 - ((t * 6 + s2 * 6) % 12);
      px(ctx, 122 + s2 * 4 + Math.round(Math.sin(t * 2 + s2) * 2), sy, 1, 3, 'rgba(216,216,202,0.32)');
    }
    // napkin dispenser, sugar, newspaper
    px(ctx, 34, 97, 13, 11, '#8f8678'); px(ctx, 34, 97, 13, 2, '#b9af9a'); px(ctx, 38, 101, 5, 4, C.pale);
    px(ctx, 52, 102, 5, 6, '#d7d2c6'); px(ctx, 54, 100, 1, 2, '#d7d2c6');
    px(ctx, 24, 104, 28, 4, C.paper); px(ctx, 27, 105, 12, 1, '#8f8676');

    // foreground empty booth back (right)
    px(ctx, 250, 112, 70, 5, '#292318'); px(ctx, 256, 117, 58, 33, '#1f1b13'); px(ctx, 250, 112, 70, 1, '#4a3d24');
    px(ctx, 250, 104, 60, 8, '#39301e');
    A.vignette(ctx, 320, 150, 0.18);
  }

  /* ---------------- 14 ASHGROVE ST ---------------- */
  function ashgrove(ctx, t) {
    bands(ctx, 0, 0, 320, 150, ['#100f0c', '#151310', '#1b1914']);
    // distant skyline
    px(ctx, 0, 66, 34, 84, '#110f0c'); px(ctx, 4, 52, 20, 98, '#110f0c'); px(ctx, 280, 44, 40, 106, '#110f0c'); px(ctx, 290, 28, 22, 122, '#100f0c');
    var rr = A.rng(13);
    for (var i = 0; i < 16; i++) px(ctx, 2 + Math.floor(rr() * 28), 56 + Math.floor(rr() * 70), 2, 3, rr() < 0.5 ? '#63512c' : '#373125');
    for (var j = 0; j < 14; j++) px(ctx, 286 + Math.floor(rr() * 30), 36 + Math.floor(rr() * 92), 2, 3, rr() < 0.5 ? '#63512c' : '#373125');
    A.rain(ctx, 0, 0, 320, 150, t, 34, 9, 'rgba(190,190,133,0.26)', 95, 5);

    // facade
    px(ctx, 40, 14, 224, 128, '#1e1b16');
    for (var my = 22; my < 142; my += 7) {
      px(ctx, 40, my, 224, 1, '#181612');
      for (var mx = 44 + (my % 14 ? 0 : 12); mx < 262; mx += 24) px(ctx, mx, my + 1, 1, 6, '#191713');
    }
    px(ctx, 38, 8, 228, 8, '#29251e'); px(ctx, 34, 4, 236, 6, '#312d25'); px(ctx, 34, 4, 236, 1, '#403b31');
    px(ctx, 40, 14, 2, 128, '#2b2720'); px(ctx, 262, 14, 2, 128, '#171511');

    // windows: 3 cols x 3 rows
    var cols = [64, 136, 208], rows = [22, 54, 86];
    rows.forEach(function (wy, ri) {
      cols.forEach(function (wx, ci) {
        px(ctx, wx - 3, wy - 3, 44, 32, '#322d24'); px(ctx, wx - 3, wy - 3, 44, 1, '#453e32');
        px(ctx, wx, wy, 38, 26, '#12100d');
        if (ci === 2 && ri === 0) {
          // the lit window — Apt 4C
          px(ctx, wx, wy, 38, 26, C.amber3);
          bands(ctx, wx, wy, 38, 26, ['#cbb68c', '#bb9f67', '#b3705a']);
          // curtains
          px(ctx, wx, wy, 9, 26, '#8d5543'); px(ctx, wx + 2, wy, 3, 26, '#764b3c'); px(ctx, wx + 29, wy, 9, 26, '#8d5543'); px(ctx, wx + 33, wy, 3, 26, '#764b3c');
          // Lena half a step behind, in the curtain shadow
          px(ctx, wx + 8, wy + 11, 8, 15, '#594928'); px(ctx, wx + 10, wy + 7, 5, 5, '#493c21'); px(ctx, wx + 9, wy + 6, 6, 3, '#392f1c');
          // the man at 4C — calm, tidy, watching the street
          px(ctx, wx + 20, wy + 15, 14, 11, '#403a30'); px(ctx, wx + 22, wy + 13, 10, 5, '#3c362a'); px(ctx, wx + 24, wy + 16, 6, 8, '#d6d0c4'); px(ctx, wx + 26, wy + 18, 2, 2, '#bfa572');
          px(ctx, wx + 23, wy + 4, 8, 9, C.skinS); px(ctx, wx + 28, wy + 6, 3, 6, C.skinSs);
          px(ctx, wx + 22, wy + 2, 10, 4, C.hairD); px(ctx, wx + 23, wy + 5, 4, 2, C.hairD);
          px(ctx, wx + 25, wy + 8, 2, 1, '#1e1b15'); px(ctx, wx + 28, wy + 8, 2, 1, '#1e1b15');
          px(ctx, wx + 26, wy + 11, 3, 1, '#6e5b34');
          // new watch on his right wrist (viewer's left)
          px(ctx, wx + 19, wy + 20, 3, 2, C.cyanPale); glow(ctx, wx + 17, wy + 18, 7, 6, C.cyan, 0.4);
          // glass sheen
          px(ctx, wx + 1, wy + 1, 36, 1, 'rgba(255,255,255,0.22)');
          glow(ctx, wx - 14, wy - 10, 66, 48, C.amber3, 0.14);
        } else if (ci === 1 && ri === 1) {
          // television flicker behind curtains
          var tvOn = Math.sin(t * 5.3) > 0.3;
          px(ctx, wx + 9, wy + 8, 20, 14, tvOn ? '#413829' : '#29241b');
          px(ctx, wx, wy, 5, 26, '#1c1a16'); px(ctx, wx + 33, wy, 5, 26, '#1c1a16');
          if (tvOn) glow(ctx, wx, wy, 38, 26, C.cyan, 0.10);
        } else {
          // dark / curtained windows
          px(ctx, wx, wy, 38, 26, '#12110e');
          if (rr() < 0.5) { px(ctx, wx, wy, 6, 26, '#191713'); px(ctx, wx + 32, wy, 6, 26, '#191713'); }
          px(ctx, wx, wy, 38, 1, '#211d15');
        }
        // mullions + sill
        px(ctx, wx + 18, wy, 2, 26, '#2d2920'); px(ctx, wx, wy + 12, 38, 2, '#2d2920');
        px(ctx, wx - 5, wy + 28, 48, 3, '#3b3529'); px(ctx, wx - 5, wy + 31, 48, 2, '#0f0e0b');
      });
    });

    // fire escape (right side)
    px(ctx, 198, 52, 72, 4, '#100f0c'); px(ctx, 198, 56, 3, 46, '#100f0c'); px(ctx, 267, 56, 3, 50, '#100f0c');
    for (var fr = 206; fr < 268; fr += 9) px(ctx, fr, 40, 2, 12, '#100f0c');
    px(ctx, 198, 40, 72, 2, '#13120f');
    // ladder down
    for (var ld = 0; ld < 9; ld++) px(ctx, 236 - ld * 2, 58 + ld * 4, 12, 2, '#100f0c');
    line(ctx, 252, 58, 230, 92, '#100f0c', 2); line(ctx, 262, 58, 240, 92, '#100f0c', 2);
    px(ctx, 128, 90, 74, 4, '#100f0c'); px(ctx, 128, 94, 3, 46, '#100f0c'); px(ctx, 199, 94, 3, 46, '#100f0c');
    line(ctx, 140, 120, 128, 140, '#100f0c', 2); line(ctx, 150, 120, 138, 140, '#100f0c', 2);
    px(ctx, 196, 64, 70, 1, '#2c271e');

    // ground floor
    px(ctx, 40, 124, 224, 18, '#211e18');
    for (var aw = 58; aw < 254; aw += 14) px(ctx, aw, 124, 8, 7, '#644237'); px(ctx, 58, 124, 196, 7, 'rgba(86,70,39,0.65)'); px(ctx, 58, 131, 196, 2, '#372d19');
    // entrance
    px(ctx, 216, 134, 26, 8, '#15130f');
    px(ctx, 132, 134, 28, 8, '#161410');
    px(ctx, 64, 134, 22, 8, '#1a1813');
    // building number plate
    px(ctx, 206, 132, 4, 2, '#bfae8d'); // tiny corner of the plate peeking from the awning
    // doorstep & wet pavement
    px(ctx, 0, 142, 320, 8, '#161410'); px(ctx, 0, 142, 320, 1, '#2a251b');
    // reflections of lamp + lit window
    for (var rf = 0; rf < 7; rf++) {
      px(ctx, 64 + rf * 2, 144 + (rf % 3) * 2, 2 + (rf % 2) * 2, 1, 'rgba(203,182,140,0.35)');
      px(ctx, 214 + rf * 3, 144 + ((rf + 1) % 3) * 2, 3, 1, 'rgba(203,182,140,0.28)');
    }
    // ripples
    for (var rp = 0; rp < 6; rp++) {
      var rx = 20 + rp * 52, rw = 4 + Math.round(Math.abs(Math.sin(t * 2 + rp)) * 6);
      px(ctx, rx, 146 + (rp % 2) * 2, rw, 1, 'rgba(175,175,116,0.35)');
    }

    // streetlamp
    px(ctx, 24, 36, 5, 108, '#231e16'); px(ctx, 24, 36, 1, 108, '#373125'); px(ctx, 24, 34, 38, 4, '#231e16'); px(ctx, 56, 34, 16, 7, '#373125');
    px(ctx, 58, 41, 12, 3, C.amberPale); glow(ctx, 50, 38, 28, 14, C.amber3, 0.30);
    ctx.save(); ctx.globalAlpha = 0.10 + Math.sin(t * 9) * 0.012; ctx.fillStyle = C.amber3;
    ctx.beginPath(); ctx.moveTo(56, 44); ctx.lineTo(74, 44); ctx.lineTo(100, 144); ctx.lineTo(20, 144); ctx.closePath(); ctx.fill();
    ctx.restore();
    glow(ctx, 24, 140, 76, 8, C.amber3, 0.12);
    px(ctx, 22, 142, 9, 3, '#110f0c');
    A.vignette(ctx, 320, 150, 0.16);
  }

  /* ---------------- 4B · MRS. FARAH ---------------- */
  function neighbor(ctx, t) {
    bands(ctx, 0, 0, 320, 120, ['#161512', '#1b1916', '#201d18']);
    for (var wx2 = 0; wx2 < 320; wx2 += 12) { px(ctx, wx2, 0, 2, 84, '#24211b'); px(ctx, wx2 + 6, 0, 1, 84, '#1e1b15'); }
    // wainscot
    px(ctx, 0, 84, 320, 36, '#151412'); px(ctx, 0, 82, 320, 3, '#2f2b24'); px(ctx, 0, 85, 320, 1, '#100f0d');
    for (var wp = 16; wp < 320; wp += 32) { px(ctx, wp, 88, 20, 28, '#1a1814'); px(ctx, wp, 88, 20, 1, '#231f19'); }
    // floor & runner
    px(ctx, 0, 120, 320, 30, '#191610');
    for (var fb = 0; fb < 320; fb += 40) px(ctx, fb, 120, 1, 30, '#110e09');
    px(ctx, 0, 128, 320, 20, '#483b21'); px(ctx, 0, 128, 320, 2, '#725d33'); px(ctx, 0, 146, 320, 2, '#725d33');
    for (var dpx = 8; dpx < 320; dpx += 22) { px(ctx, dpx, 134, 8, 8, '#6a562f'); px(ctx, dpx + 3, 136, 2, 4, '#846c3c'); }
    px(ctx, 0, 149, 320, 3, '#070706');

    // ceiling lamp
    px(ctx, 95, 0, 2, 14, '#0d0c0b'); px(ctx, 80, 14, 34, 4, '#2b2822'); px(ctx, 84, 18, 26, 4, '#23201a'); px(ctx, 90, 22, 14, 4, C.amberPale);
    glow(ctx, 84, 22, 26, 12, C.amber3, 0.28);
    ctx.save(); ctx.globalAlpha = 0.07; ctx.fillStyle = C.amber3;
    ctx.beginPath(); ctx.moveTo(84, 26); ctx.lineTo(110, 26); ctx.lineTo(150, 120); ctx.lineTo(44, 120); ctx.closePath(); ctx.fill(); ctx.restore();

    // stairwell (left) going down
    px(ctx, 0, 28, 62, 92, '#0f0e0c');
    for (var st = 0; st < 5; st++) {
      px(ctx, 0, 84 + st * 8, 54 - st * 9, 8, st % 2 ? '#181612' : '#141310');
      px(ctx, 0, 84 + st * 8, 54 - st * 9, 1, '#2b271f');
    }
    px(ctx, 4, 28, 34, 12, '#11100e'); px(ctx, 4, 28, 34, 1, '#28241e');
    px(ctx, 10, 31, 5, 6, C.green2); px(ctx, 18, 31, 5, 6, C.green2); px(ctx, 26, 31, 5, 6, C.green2); glow(ctx, 2, 26, 40, 18, C.green2, 0.14);
    // banister
    px(ctx, 60, 84, 5, 36, '#2d2922'); px(ctx, 58, 80, 9, 5, '#3a352c');
    line(ctx, 58, 82, 0, 86, '#2d2922', 2); line(ctx, 60, 100, 0, 104, '#26221b', 1);
    for (var bl = 8; bl < 56; bl += 9) px(ctx, bl, 84 + Math.round((58 - bl) * 0.06), 2, 32, '#26221b');

    // wall frames
    px(ctx, 72, 34, 30, 26, '#392f1c'); px(ctx, 75, 37, 24, 20, '#49443b');
    px(ctx, 80, 43, 6, 6, C.skinA); px(ctx, 82, 49, 10, 8, '#736240'); px(ctx, 90, 44, 5, 5, '#493c21'); px(ctx, 92, 49, 4, 8, '#7d7465');
    px(ctx, 106, 42, 24, 28, '#392f1c'); px(ctx, 109, 45, 18, 22, '#37332c');
    px(ctx, 114, 52, 6, 7, '#cec7b8'); px(ctx, 116, 59, 9, 8, '#4e4b43'); // the previous intake officer, maybe

    // console table with mail
    px(ctx, 72, 100, 46, 5, '#3a301c'); px(ctx, 72, 100, 46, 1, '#4b3e25'); px(ctx, 76, 105, 4, 22, '#292214'); px(ctx, 110, 105, 4, 22, '#292214'); px(ctx, 92, 105, 6, 18, '#292214');
    px(ctx, 80, 92, 20, 8, C.cream); px(ctx, 82, 93, 16, 1, '#9a8d73'); px(ctx, 84, 90, 12, 3, C.paper);
    px(ctx, 102, 92, 10, 8, '#aea083'); px(ctx, 103, 93, 8, 1, '#8f8676'); px(ctx, 102, 97, 10, 1, '#8f8676');

    // door 4B (ajar)
    px(ctx, 158, 22, 110, 120, '#2b2721'); px(ctx, 158, 22, 3, 120, '#3e3a31'); px(ctx, 265, 22, 3, 120, '#171613');
    px(ctx, 161, 25, 101, 115, '#0c0b0a');
    // warm interior gap
    px(ctx, 165, 30, 12, 106, C.amber3); bands(ctx, 165, 30, 12, 106, ['#cbb68c', '#bb9f67', '#b3705a', '#a76650']);
    glow(ctx, 160, 30, 26, 106, C.amber3, 0.25);
    // chain
    for (var ch = 166; ch < 176; ch += 3) px(ctx, ch, 54, 2, 2, '#bfae8d');
    px(ctx, 173, 55, 3, 4, '#80704f');
    // Mrs. Farah peeking through the gap
    px(ctx, 164, 60, 11, 22, '#655e52'); px(ctx, 165, 60, 9, 2, '#8f8676');
    px(ctx, 164, 41, 10, 17, C.skinL); px(ctx, 170, 45, 4, 11, C.skinLs);
    px(ctx, 161, 36, 10, 8, '#ada38d'); px(ctx, 159, 40, 5, 7, '#a1957b'); px(ctx, 163, 42, 10, 3, '#ada38d'); // grey bun
    px(ctx, 165, 49, 4, 2, '#e1e1c3'); px(ctx, 165, 51, 4, 1, '#584b31'); px(ctx, 170, 49, 3, 2, '#e1e1c3'); // glasses
    px(ctx, 169, 56, 4, 1, '#886f3d'); // worried mouth
    px(ctx, 174, 70, 4, 6, C.skinL); px(ctx, 169, 70, 5, 4, C.skinL); // fingers on the door edge
    // floor light spill from the gap
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = C.amber3;
    ctx.beginPath(); ctx.moveTo(165, 120); ctx.lineTo(180, 120); ctx.lineTo(150, 150); ctx.lineTo(96, 150); ctx.closePath(); ctx.fill(); ctx.restore();
    // door leaf
    px(ctx, 178, 25, 82, 115, '#332f28'); px(ctx, 178, 25, 82, 2, '#474238'); px(ctx, 178, 25, 2, 115, '#4a4439');
    px(ctx, 186, 34, 30, 36, '#2c2821'); px(ctx, 186, 34, 30, 1, '#3d382f'); px(ctx, 186, 84, 30, 46, '#2c2821'); px(ctx, 186, 84, 30, 1, '#3d382f');
    px(ctx, 222, 34, 30, 36, '#2c2821'); px(ctx, 222, 34, 30, 1, '#3d382f'); px(ctx, 222, 84, 30, 46, '#2c2821'); px(ctx, 222, 84, 30, 1, '#3d382f');
    px(ctx, 246, 86, 5, 5, C.amber2); px(ctx, 247, 87, 2, 2, C.amber4);
    // door plate 4B
    px(ctx, 228, 10, 22, 11, '#bfae8d'); px(ctx, 228, 10, 22, 1, '#ded6c6'); px(ctx, 228, 20, 22, 1, '#8f8676');
    px(ctx, 232, 12, 2, 5, '#1a1916'); px(ctx, 235, 12, 3, 2, '#1a1916'); px(ctx, 236, 15, 2, 2, '#1a1916'); px(ctx, 235, 17, 3, 1, '#1a1916');
    px(ctx, 241, 12, 2, 6, '#1a1916'); px(ctx, 243, 12, 3, 3, '#1a1916'); px(ctx, 243, 15, 3, 3, '#1a1916'); px(ctx, 244, 14, 1, 1, '#bfae8d'); px(ctx, 244, 16, 1, 1, '#bfae8d');
    // mat
    px(ctx, 184, 126, 72, 8, '#2f2b22'); px(ctx, 184, 126, 72, 1, '#534b3c'); px(ctx, 188, 130, 64, 1, '#221f18');
    // dust in lamp light
    for (var dm = 0; dm < 7; dm++) {
      var dx = 84 + ((dm * 17 + Math.sin(t * 0.7 + dm) * 10) % 46), dy = 34 + ((dm * 13 + t * 4) % 62);
      px(ctx, dx, dy, 1, 1, 'rgba(203,182,140,0.4)');
    }
    A.vignette(ctx, 320, 150, 0.18);
  }

  /* ---------------- HALDEN MUNICIPAL ARCHIVE ---------------- */
  function archive(ctx, t) {
    px(ctx, 0, 0, 320, 150, '#0f0e0b');
    px(ctx, 0, 0, 320, 16, '#0c0b09'); px(ctx, 0, 16, 320, 2, '#191713');
    // floor receding
    bands(ctx, 0, 112, 320, 38, ['#161411', '#1b1914', '#201c16']);
    px(ctx, 0, 112, 320, 2, '#0d0c0a');
    for (var fl = 0; fl < 320; fl += 20) { line(ctx, 160 + (fl - 160) * 0.28, 112, fl, 150, '#12110e', 1); }
    // back wall + sub-level 2 stairwell
    px(ctx, 110, 28, 98, 86, '#100f0c'); px(ctx, 110, 28, 98, 2, '#211d16');
    px(ctx, 182, 58, 26, 56, '#070706'); px(ctx, 182, 58, 26, 2, '#201c16');
    for (var sd = 0; sd < 5; sd++) px(ctx, 184 + sd * 2, 82 + sd * 6, 22 - sd * 4, 3, '#181612');
    // red warning lamp over the stairwell
    var warn = Math.sin(t * 2.3) > 0;
    px(ctx, 191, 51, 10, 4, warn ? C.rust2 : '#583a30'); if (warn) glow(ctx, 184, 46, 24, 16, C.rust2, 0.34);
    px(ctx, 183, 42, 26, 7, '#251f12'); px(ctx, 186, 44, 8, 3, warn ? C.rust3 : '#65532e'); px(ctx, 196, 44, 10, 3, '#4e4a43');
    // hazard line & chain
    for (var hz = 0; hz < 7; hz++) px(ctx, 184 + hz * 4, 64, 2, 2, hz % 2 ? C.amber1 : '#17140f');
    for (var ch2 = 182; ch2 < 208; ch2 += 4) px(ctx, ch2, 72 + (ch2 % 8 === 2 ? 1 : 0), 3, 1, '#423f39');

    // shelves (left and right) — boxes & binders
    function shelfBlock(x0, x1, y0, y1, cols, rowsY, seed) {
      px(ctx, x0, y0, x1 - x0, y1 - y0, '#161411');
      var rr = A.rng(seed);
      var cw = (x1 - x0 - 4) / cols;
      for (var ci = 0; ci < cols; ci++) {
        var cx = Math.round(x0 + 2 + ci * cw);
        px(ctx, cx - 2, y0, 3, y1 - y0, '#221e16'); px(ctx, cx - 2, y0, 1, y1 - y0, '#302b22');
      }
      for (var ri = 0; ri < rowsY.length - 1; ri++) {
        var top = rowsY[ri] + 3, bottom = rowsY[ri + 1];
        for (var ci2 = 0; ci2 < cols; ci2++) {
          var bx0 = Math.round(x0 + 4 + ci2 * cw), bx1 = Math.round(x0 + ci2 * cw + cw - 4);
          var cursor = bx0;
          while (cursor < bx1 - 3) {
            var bw = 4 + Math.floor(rr() * 5);
            if (rr() < 0.12) { cursor += 4; continue; }
            var bh = Math.min(bottom - top - 2, 10 + Math.floor(rr() * (bottom - top - 12)));
            var palette = ['#44443a', '#534832', '#3a3327', '#645332', '#4e4e43', '#483f2c', '#342f27'];
            var col = palette[Math.floor(rr() * palette.length)];
            if (cursor + bw > bx1) bw = bx1 - cursor;
            if (bw < 2) break;
            px(ctx, cursor, bottom - bh, bw, bh, col);
            px(ctx, cursor, bottom - bh, bw, 1, 'rgba(232,227,215,0.14)');
            px(ctx, cursor + Math.floor(bw / 2), bottom - bh + 4, Math.max(1, bw - 3), 2, 'rgba(204,186,151,0.55)');
            px(ctx, cursor + bw - 1, bottom - bh, 1, bh, 'rgba(0,0,0,0.25)');
            cursor += bw + 1;
          }
        }
      }
      rowsY.forEach(function (sy) { px(ctx, x0, sy, x1 - x0, 3, '#29241c'); px(ctx, x0, sy, x1 - x0, 1, '#393328'); px(ctx, x0, sy + 3, x1 - x0, 1, '#0d0c0a'); });
      px(ctx, x0, y0, 3, y1 - y0, '#242019'); px(ctx, x1 - 3, y0, 3, y1 - y0, '#11100e');
    }
    shelfBlock(0, 116, 22, 130, 3, [24, 48, 72, 96, 112, 126], 41);
    shelfBlock(218, 320, 16, 136, 3, [18, 44, 70, 96, 114, 132], 57);

    // rolling ladder (left)
    line(ctx, 68, 124, 44, 24, '#3e341f', 2); line(ctx, 80, 124, 56, 24, '#3e341f', 2);
    for (var rg = 0; rg < 6; rg++) {
      var ly = 36 + rg * 15; var lx1 = 46 + (124 - ly) * 0.24, lx2 = 46 + (124 - ly) * 0.24 + 12;
      px(ctx, Math.round(lx1), ly, 14, 2, '#30291a');
    }

    // hanging lamps
    [[96, 8], [232, 6]].forEach(function (L) {
      px(ctx, L[0], 0, 2, L[1], '#0c0b09'); px(ctx, L[0] - 12, L[1], 26, 4, '#27231c'); px(ctx, L[0] - 8, L[1] + 4, 18, 3, '#342f26');
      px(ctx, L[0] - 5, L[1] + 7, 12, 3, C.amberPale); glow(ctx, L[0] - 12, L[1] + 4, 26, 12, C.amber3, 0.25);
      ctx.save(); ctx.globalAlpha = 0.06; ctx.fillStyle = C.amber3;
      ctx.beginPath(); ctx.moveTo(L[0] - 8, L[1] + 10); ctx.lineTo(L[0] + 10, L[1] + 10); ctx.lineTo(L[0] + 32, 130); ctx.lineTo(L[0] - 30, 130); ctx.closePath(); ctx.fill(); ctx.restore();
    });

    // clerk silhouette behind the desk
    px(ctx, 148, 70, 30, 26, '#211d17'); px(ctx, 144, 78, 38, 18, '#1c1a15'); px(ctx, 150, 70, 4, 20, '#2e2920');
    px(ctx, 156, 52, 16, 17, '#5a4a2a'); px(ctx, 169, 56, 4, 11, '#463a21');
    px(ctx, 155, 47, 18, 6, '#8b8274'); px(ctx, 154, 51, 4, 9, '#6e675c'); px(ctx, 172, 51, 3, 7, '#6e675c');
    // glasses
    px(ctx, 158, 59, 5, 3, '#d7d2c6'); px(ctx, 166, 59, 5, 3, '#d7d2c6'); px(ctx, 163, 60, 3, 1, '#d7d2c6');
    px(ctx, 159, 60, 2, 1, '#28241d'); px(ctx, 167, 60, 2, 1, '#28241d');
    px(ctx, 162, 66, 4, 1, '#39301e');

    // desk
    px(ctx, 112, 94, 104, 6, '#3a2f1a'); px(ctx, 112, 94, 104, 2, '#4b3e23'); px(ctx, 118, 100, 92, 24, '#1c1a16'); px(ctx, 118, 100, 92, 1, '#2e2a22');
    px(ctx, 118, 124, 10, 16, '#12110e'); px(ctx, 200, 124, 10, 16, '#12110e');
    px(ctx, 126, 104, 34, 14, '#27231c'); px(ctx, 129, 112, 10, 2, C.amber1); px(ctx, 176, 104, 26, 14, '#27231c'); px(ctx, 180, 112, 8, 2, C.amber1);
    // open ledger
    px(ctx, 142, 90, 34, 7, C.paper); px(ctx, 144, 92, 13, 1, '#8f8676'); px(ctx, 160, 92, 13, 1, '#8f8676'); px(ctx, 144, 94, 8, 1, '#8f8676'); px(ctx, 160, 94, 11, 1, '#8f8676');
    // clerk's hand resting on the ledger
    px(ctx, 164, 88, 6, 4, '#5a4a2a');
    // banker's lamp
    px(ctx, 178, 88, 12, 4, '#1e1e17'); px(ctx, 182, 76, 3, 12, '#35352b');
    px(ctx, 168, 72, 30, 6, '#494a34'); px(ctx, 170, 70, 26, 2, '#757651'); px(ctx, 174, 78, 18, 3, 'rgba(223,215,199,0.9)');
    glow(ctx, 156, 70, 54, 40, C.green3, 0.16);
    ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#c2c394';
    ctx.beginPath(); ctx.moveTo(174, 80); ctx.lineTo(192, 80); ctx.lineTo(226, 122); ctx.lineTo(140, 122); ctx.closePath(); ctx.fill(); ctx.restore();
    // papers & stamp on the desk
    px(ctx, 128, 86, 14, 8, C.paper); px(ctx, 130, 88, 9, 1, '#8f8676'); px(ctx, 130, 91, 6, 1, '#8f8676');
    px(ctx, 198, 86, 8, 6, '#392f1c'); px(ctx, 200, 84, 4, 3, '#645332');

    // floor boxes
    px(ctx, 6, 122, 36, 22, '#4b3e25'); px(ctx, 6, 122, 36, 2, '#735f38'); px(ctx, 22, 122, 4, 22, '#80704f'); px(ctx, 10, 130, 12, 6, C.paper); px(ctx, 12, 132, 8, 1, '#615a4f');
    px(ctx, 10, 112, 26, 10, '#3e341f'); px(ctx, 10, 112, 26, 1, '#645332');
    px(ctx, 264, 126, 38, 20, '#423722'); px(ctx, 264, 126, 38, 2, '#675737'); px(ctx, 280, 126, 4, 20, '#746444'); px(ctx, 270, 120, 20, 6, '#645332');
    line(ctx, 274, 126, 286, 112, C.cream, 2); line(ctx, 280, 126, 292, 114, C.paper, 2);

    // dust motes in the lamp light
    for (var dm2 = 0; dm2 < 12; dm2++) {
      var dx2 = 136 + ((dm2 * 19 + Math.sin(t * 0.8 + dm2 * 1.7) * 14 + 60) % 96), dy2 = 62 + ((dm2 * 11 + t * 5) % 56);
      ctx.fillStyle = dm2 % 3 ? 'rgba(203,182,140,0.38)' : 'rgba(208,209,158,0.34)';
      ctx.fillRect(dx2 | 0, dy2 | 0, 1, 1);
    }
    A.vignette(ctx, 320, 150, 0.2);
  }

  var SCENES = { diner: diner, ashgrove: ashgrove, neighbor: neighbor, archive: archive };

  A.register('report', {
    W: 640, H: 300, animated: true,
    draw: function (ctx, env) {
      ctx.save(); ctx.scale(2, 2);
      var fn = SCENES[env.id] || SCENES.diner;
      fn(ctx, env.t || 0);
      ctx.restore();
    }
  });
})();
