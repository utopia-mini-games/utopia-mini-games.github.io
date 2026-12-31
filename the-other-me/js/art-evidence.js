/* THE OTHER ME — evidence artifacts, drawn on a 640x400 scan bed (logical 320x200 at 2x). */
(function () {
  'use strict';

  var A = window.MD_ART, C = A.C, px = A.px, glow = A.glow, bands = A.bands, disc = A.disc, line = A.line;
  var F_DISPLAY = '"Silkscreen", "Courier New", monospace';
  var F_TYPE = '"Special Elite", "Courier New", monospace';
  var F_MONO = '"IBM Plex Mono", "Courier New", monospace';

  function txt(ctx, str, lx, ly, size, color, weight, align, font) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    var fam = font === 'display' ? F_DISPLAY : font === 'type' ? F_TYPE : F_MONO;
    ctx.font = (weight || '600') + ' ' + Math.max(7, Math.round(size * 2)) + 'px ' + fam;
    ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, Math.round(lx * 2), Math.round(ly * 2));
    ctx.restore();
  }

  function squiggle(ctx, x, y, len, amp, seed, color) {
    var r = A.rng(seed || 5); var cur = 0;
    ctx.fillStyle = color;
    while (cur < len) {
      var w = 2 + Math.floor(r() * 4);
      var dy = Math.round((r() - 0.5) * 2 * amp);
      ctx.fillRect(x + cur, y + dy, Math.min(w, len - cur), 1);
      cur += w;
      if (r() < 0.22 && cur < len) { ctx.fillRect(x + cur, y + dy - 2, 1, 2); cur += 1; }
    }
  }

  function barcode(ctx, x, y, w, h, seed, color, bg) {
    var r = A.rng(seed || 9); var cur = x;
    if (bg) px(ctx, x - 2, y - 2, w + 4, h + 4, bg);
    while (cur < x + w) {
      var bw = r() < 0.3 ? 1 : (r() < 0.6 ? 2 : 3);
      if (cur + bw > x + w) bw = x + w - cur;
      px(ctx, cur, y, Math.max(1, bw - 1), h, color);
      cur += bw + 1;
    }
  }

  function scanBed(ctx, env, t) {
    bands(ctx, 0, 0, 640, 400, ['#110f0c', '#0e0d0b', '#110f0c']);
    ctx.save(); ctx.scale(2, 2);
    for (var y = 10; y < 186; y += 8) for (var x = 8; x < 320; x += 8) px(ctx, x, y, 1, 1, '#201c14');
    // corner brackets
    px(ctx, 7, 7, 11, 1, C.amber2); px(ctx, 7, 7, 1, 11, C.amber2);
    px(ctx, 302, 7, 11, 1, C.amber2); px(ctx, 312, 7, 1, 11, C.amber2);
    px(ctx, 7, 192, 11, 1, C.amber2); px(ctx, 7, 182, 1, 11, C.amber2);
    px(ctx, 302, 192, 11, 1, C.amber2); px(ctx, 312, 182, 1, 11, C.amber2);
    px(ctx, 12, 21, 296, 1, '#322c20');
    px(ctx, 12, 185, 296, 1, '#322c20');
    ctx.restore();
    // header
    txt(ctx, 'EVIDENCE SCAN', 14, 15.8, 5.6, C.cyan, '700', 'left', 'display');
    var code = env.id === 'intake_call' ? 'EV-01 \u00b7 AUDIO' : env.id === 'subject_id' ? 'EV-02 \u00b7 DOCUMENT'
      : env.id === 'reporter_id' ? 'EV-03 \u00b7 DOCUMENT' : env.id === 'apartment_photo' ? 'EV-04 \u00b7 PHOTO'
      : env.id === 'witness_statement' ? 'EV-05 \u00b7 DOCUMENT' : 'EV-06 \u00b7 DOCUMENT';
    txt(ctx, code, 306, 15.8, 5.6, C.amber3, '700', 'right', 'display');
    txt(ctx, 'THE GREYFIELD BUREAU \u00b7 NIGHT INTAKE \u00b7 DESK 3-C', 14, 194.2, 4.0, '#7a7868', '500', 'left', 'display');
    txt(ctx, 'CASE 0147', 306, 194.2, 4.0, '#76765b', '500', 'right', 'display');
    // moving scan glint (real pixels)
    var sx = ((t * 46) % 760) - 60;
    ctx.save(); ctx.globalAlpha = 0.055; ctx.fillStyle = C.cyan; ctx.fillRect(sx, 44, 44, 326); ctx.restore();
    // faint grain
    var r = A.rng(3);
    for (var i = 0; i < 60; i++) {
      ctx.fillStyle = 'rgba(160,200,210,' + (0.02 + r() * 0.04).toFixed(3) + ')';
      ctx.fillRect(Math.floor(r() * 640), Math.floor(r() * 400), 2, 1);
    }
  }

  /* ---- EV-02: Subject's municipal ID (Bureau provisional stock) ---- */
  function subjectId(ctx, env, t) {
    glow(ctx, 208, 42, 70, 110, C.cyan, 0.05);
    px(ctx, 43, 37, 240, 140, '#070605');
    px(ctx, 40, 34, 240, 140, '#312b20');
    px(ctx, 40, 34, 240, 1, '#787942');
    px(ctx, 40, 34, 240, 5, '#4d4331');
    px(ctx, 40, 39, 240, 1, '#231e16');
    // portrait box
    px(ctx, 48, 60, 64, 76, '#dcd7ce');
    px(ctx, 51, 63, 58, 70, '#1a1813');
    A.miniHead(ctx, 'subject', 56, 68, 3);
    // header row
    txt(ctx, 'HALDEN MUNICIPAL IDENTITY', 48, 52, 4.9, C.amberPale, '700', 'left', 'display');
    txt(ctx, 'CLASS C', 272, 52, 4.0, '#d0d19e', '700', 'right', 'display');
    // name + fields
    txt(ctx, 'MEHRAN, ARDA', 120, 75, 7.6, '#e5ded0', '700', 'left', 'mono');
    px(ctx, 120, 79, 148, 1, 'rgba(208,209,158,0.25)');
    txt(ctx, 'DOB', 120, 91, 4.2, '#afa590', '600', 'left', 'display');
    txt(ctx, '12.05.1986', 158, 91.5, 5.4, '#d8d8ca', '600');
    txt(ctx, 'ISSUED', 120, 104, 4.2, '#afa590', '600', 'left', 'display');
    txt(ctx, '12.05.1975', 158, 104.5, 5.4, C.amber3, '700');
    txt(ctx, 'ADDRESS', 120, 117, 4.0, '#afa590', '600', 'left', 'display');
    txt(ctx, '14 ASHGROVE ST \u00b7 APT 4C', 158, 117.4, 4.4, '#dcd7cc', '600');
    // signature + barcode
    txt(ctx, 'SIGNATURE', 120, 130, 3.8, '#a3977f', '600', 'left', 'display');
    squiggle(ctx, 120, 136, 38, 1.6, 12, '#dcd7ce');
    squiggle(ctx, 120, 139, 24, 1, 14, '#dcd7ce');
    barcode(ctx, 172, 124, 60, 13, 7, '#12110e', '#dcd7ce');
    txt(ctx, '7841 0147 1975', 202, 144.5, 3.8, '#bbb3a2', '600', 'center');
    // microprint strip
    px(ctx, 40, 152, 240, 1, 'rgba(35,30,22,0.9)');
    txt(ctx, 'THE GREYFIELD BUREAU \u00b7 REPLACEMENT IDENTITY \u00b7 PROVISIONAL 0147', 46, 162, 3.3, '#a49a86', '500', 'left', 'mono');
    // seal
    for (var a = 0; a < 360; a += 12) {
      var rad = a * Math.PI / 180;
      px(ctx, Math.round(258 + Math.cos(rad) * 8), Math.round(156 + Math.sin(rad) * 8), 1, 1, 'rgba(187,159,103,0.65)');
    }
    txt(ctx, 'TGB', 258, 157.4, 3.4, 'rgba(203,166,127,0.9)', '700', 'center', 'display');
    // lamination highlight
    ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(212, 40); ctx.lineTo(262, 40); ctx.lineTo(226, 172); ctx.lineTo(192, 172); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  /* ---- EV-03: Reporter's archive staff card ---- */
  function reporterId(ctx, env, t) {
    px(ctx, 45, 39, 236, 136, '#070605');
    px(ctx, 42, 36, 236, 136, '#403d37');
    px(ctx, 42, 36, 236, 1, '#73735a');
    px(ctx, 42, 36, 236, 5, '#5c5c50');
    // peeled top-right corner
    for (var i = 0; i < 11; i++) px(ctx, 278 - (i + 1) * 2, 36 + i * 2, (i + 1) * 2, 2, '#110f0c');
    px(ctx, 246, 44, 13, 8, '#d3c9b2'); px(ctx, 251, 43, 5, 2, '#aea083'); px(ctx, 246, 44, 13, 1, '#e5ded0');
    // portrait
    px(ctx, 50, 62, 62, 74, '#dcd3c0');
    px(ctx, 53, 65, 56, 68, '#1c1a15');
    A.miniHead(ctx, 'arda', 57, 69, 3);
    // header
    txt(ctx, 'HALDEN MUNICIPAL ARCHIVE', 50, 53, 4.7, '#e5ded0', '700', 'left', 'display');
    txt(ctx, 'STAFF', 270, 53, 4.0, '#c6c6b1', '700', 'right', 'display');
    txt(ctx, 'MEHRAN, ARDA', 118, 76, 7.4, '#e5ded0', '700', 'left', 'mono');
    px(ctx, 118, 80, 150, 1, 'rgba(198,198,177,0.25)');
    txt(ctx, 'DOB', 118, 91, 4.0, '#a6a68e', '600', 'left', 'display');
    txt(ctx, '12.05.1986', 150, 91.5, 5.0, '#dcd3c0', '600');
    txt(ctx, 'ISSUED', 118, 103, 4.0, '#a6a68e', '600', 'left', 'display');
    txt(ctx, '03.11.2019', 150, 103.5, 5.0, '#dcd3c0', '600');
    txt(ctx, 'POST', 118, 115, 4.0, '#a6a68e', '600', 'left', 'display');
    txt(ctx, 'CLERK II \u00b7 STACKS', 150, 115.5, 4.6, '#dcd3c0', '600');
    txt(ctx, 'BADGE', 118, 127, 4.0, '#a6a68e', '600', 'left', 'display');
    txt(ctx, '7841', 150, 127.5, 5.6, C.amber3, '700');
    txt(ctx, 'SIGNATURE', 118, 138, 3.6, '#968e7f', '600', 'left', 'display');
    squiggle(ctx, 118, 145, 38, 1.5, 21, '#d8d8ca');
    barcode(ctx, 164, 134, 54, 12, 19, '#171711', '#d8d8ca');
    txt(ctx, '7841 7841 2019', 191, 153, 3.6, '#bcbca3', '600', 'center');
    // footer
    px(ctx, 42, 158, 236, 1, 'rgba(30,30,23,0.55)');
    txt(ctx, 'NOT VALID WITHOUT PHOTOGRAPH \u00b7 HALDEN MUNICIPAL ARCHIVE', 46, 165.5, 3.2, '#a6a68e', '500', 'left', 'mono');
    // wear: scratches, crease, smudge
    var r = A.rng(33);
    for (var s = 0; s < 10; s++) {
      var wx = 48 + Math.floor(r() * 210), wy = 44 + Math.floor(r() * 120);
      px(ctx, wx, wy, 5 + Math.floor(r() * 14), 1, 'rgba(23,23,19,0.30)');
    }
    px(ctx, 154, 42, 1, 128, 'rgba(23,23,19,0.22)'); px(ctx, 155, 42, 1, 128, 'rgba(222,222,196,0.08)');
    for (var j = 0; j < 18; j++) px(ctx, 46 + Math.floor(r() * 224), 46 + Math.floor(r() * 118), 2, 1, 'rgba(18,18,15,0.14)');
    for (var k = 0; k < 7; k++) px(ctx, 46 + Math.floor(r() * 214), 44 + Math.floor(r() * 112), 3, 2, 'rgba(203,203,179,0.07)');
  }

  /* ---- EV-04: Apartment photograph (telephoto, 4C window) ---- */
  function photo(ctx, env, t) {
    // print border
    px(ctx, 38, 30, 250, 146, '#070605');
    px(ctx, 40, 30, 244, 140, '#1c1a16');
    px(ctx, 40, 30, 244, 1, '#363128');
    ctx.save();
    ctx.beginPath(); ctx.rect(44, 34, 236, 132); ctx.clip();
    // night wall
    bands(ctx, 44, 34, 236, 132, ['#0e0d0b', '#12110e', '#151310']);
    for (var by = 41; by < 166; by += 7) {
      px(ctx, 44, by, 236, 1, '#171512');
      for (var bx = 50 + (Math.floor(by / 7) % 2 ? 8 : 0); bx < 280; bx += 16) px(ctx, bx, by - 6, 1, 6, '#171512');
    }
    // window
    px(ctx, 121, 41, 104, 99, '#29241c'); px(ctx, 121, 41, 104, 1, '#433d31');
    px(ctx, 126, 46, 94, 86, '#bb9f67');
    bands(ctx, 126, 46, 94, 86, ['#cbb68c', '#bb9f67', '#b3705a', '#9c6552']);
    // curtains
    px(ctx, 126, 46, 17, 86, '#8d5543'); px(ctx, 130, 46, 3, 86, '#764b3c'); px(ctx, 137, 46, 2, 86, '#a36956');
    px(ctx, 203, 46, 17, 86, '#8d5543'); px(ctx, 207, 46, 3, 86, '#764b3c'); px(ctx, 214, 46, 2, 86, '#a36956');
    px(ctx, 126, 46, 94, 3, '#6a4134');
    // second shadow on the curtain, a moment early
    px(ctx, 133, 62, 5, 26, 'rgba(68,41,32,0.55)'); px(ctx, 134, 57, 3, 5, 'rgba(68,41,32,0.55)');
    // the man at 4C — cardigan, neat, calm, facing straight out
    px(ctx, 168, 88, 33, 36, '#3c362a'); px(ctx, 172, 84, 25, 6, '#474033');
    px(ctx, 180, 86, 9, 38, '#d6d0c4'); px(ctx, 182, 93, 1, 1, '#bfa572'); px(ctx, 182, 100, 1, 1, '#bfa572');
    px(ctx, 174, 86, 3, 34, '#312b21'); px(ctx, 192, 86, 3, 34, '#312b21');
    // neck
    px(ctx, 180, 79, 10, 8, '#a38750');
    // head
    px(ctx, 176, 58, 18, 23, C.skinS); px(ctx, 178, 80, 14, 3, C.skinS); px(ctx, 190, 61, 4, 19, C.skinSs);
    px(ctx, 174, 67, 3, 6, C.skinS); px(ctx, 194, 67, 3, 6, C.skinSs);
    // warm rim light from the room behind his ears
    px(ctx, 197, 68, 2, 3, '#eee9e0'); px(ctx, 172, 68, 2, 3, '#eee9e0');
    // hair — tidy, parted
    px(ctx, 175, 53, 20, 6, C.hairD); px(ctx, 173, 57, 4, 8, C.hairD); px(ctx, 193, 57, 4, 6, C.hairD);
    px(ctx, 176, 58, 14, 4, C.hairD); px(ctx, 188, 60, 6, 2, C.hairD);
    px(ctx, 179, 54, 9, 1, '#483e2b'); px(ctx, 177, 57, 10, 1, '#383021');
    // face: steady eyes without catchlights, too-calm smile
    px(ctx, 179, 68, 4, 2, '#eae5db'); px(ctx, 187, 68, 4, 2, '#eae5db');
    px(ctx, 180, 68, 2, 2, '#3f3a30'); px(ctx, 188, 68, 2, 2, '#3f3a30');
    px(ctx, 181, 69, 1, 1, '#0d0c0a'); px(ctx, 189, 69, 1, 1, '#0d0c0a');
    px(ctx, 178, 65, 5, 1, '#25231f'); px(ctx, 186, 65, 5, 1, '#25231f');
    px(ctx, 183, 70, 2, 7, C.skinSs); px(ctx, 181, 76, 4, 2, C.skinSs); px(ctx, 181, 77, 1, 1, C.skinSd); px(ctx, 185, 77, 1, 1, C.skinSd);
    px(ctx, 180, 79, 2, 1, '#6e5b34'); px(ctx, 182, 80, 6, 2, '#6e5b34'); px(ctx, 187, 79, 2, 1, '#6e5b34'); px(ctx, 182, 82, 5, 1, '#b89b62');
    // right arm raised to the curtain — new watch, no crack, RIGHT wrist (viewer's left)
    px(ctx, 159, 91, 17, 9, '#3c362a'); px(ctx, 155, 95, 11, 8, '#474033'); px(ctx, 156, 100, 9, 7, C.skinS);
    px(ctx, 157, 103, 12, 4, '#e1e1c3'); px(ctx, 157, 103, 12, 1, '#ffffff'); px(ctx, 162, 102, 3, 6, '#2a251b');
    glow(ctx, 148, 98, 35, 17, C.cyanHi, 0.35);
    // fingertips at the curtain
    px(ctx, 151, 92, 8, 5, C.skinS); px(ctx, 149, 90, 3, 2, C.skinS); px(ctx, 153, 89, 3, 2, C.skinS);
    // left arm down, bare wrist
    px(ctx, 199, 92, 10, 31, '#312b21'); px(ctx, 201, 119, 8, 6, C.skinS);
    // sill + wedding photograph turned to face the wall
    px(ctx, 119, 127, 110, 6, '#3b3529'); px(ctx, 119, 127, 110, 1, '#75754e'); px(ctx, 119, 133, 110, 3, '#0f0e0c');
    px(ctx, 134, 117, 15, 11, '#4b3e25'); px(ctx, 134, 117, 15, 1, '#735f38'); px(ctx, 134, 127, 15, 1, '#392f1c'); px(ctx, 140, 119, 3, 2, '#bfa572');
    line(ctx, 145, 128, 150, 131, '#392f1c', 1); line(ctx, 138, 128, 135, 131, '#392f1c', 1);
    // fire escape foreground
    line(ctx, 258, 84, 282, 124, '#070706', 3); line(ctx, 208, 146, 286, 124, '#070706', 2);
    line(ctx, 236, 152, 251, 100, '#070706', 2); line(ctx, 214, 152, 236, 104, '#070706', 2);
    line(ctx, 244, 152, 262, 112, '#0f0e0c', 1);
    // rain on the glass
    A.rain(ctx, 44, 34, 236, 132, t, 18, 17, 'rgba(204,205,143,0.34)', 70, 3);
    // grain
    var r = A.rng(55);
    for (var i = 0; i < 150; i++) {
      ctx.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.10)';
      ctx.fillRect(44 + Math.floor(r() * 236), 34 + Math.floor(r() * 132), 1, 1);
    }
    // focus brackets around the window
    var fb = 'rgba(203,182,140,0.72)';
    px(ctx, 115, 35, 12, 1, fb); px(ctx, 115, 35, 1, 11, fb); px(ctx, 230, 35, 12, 1, fb); px(ctx, 241, 35, 1, 11, fb);
    px(ctx, 115, 148, 12, 1, fb); px(ctx, 115, 138, 1, 11, fb); px(ctx, 230, 148, 12, 1, fb); px(ctx, 241, 138, 1, 11, fb);
    ctx.restore();
    // timestamp overlay
    txt(ctx, '21:41', 272, 157, 5.0, C.amber3, '700', 'right', 'display');
    txt(ctx, '4C \u00b7 4TH FLOOR \u00b7 160MM', 54, 45.5, 3.4, C.amber3, '700', 'left', 'display');
    px(ctx, 40, 30, 244, 1, '#3c372d'); px(ctx, 40, 30, 1, 140, '#312c24');
  }

  /* ---- EV-05: Witness statement (torn utility bill) ---- */
  function statement(ctx, env, t) {
    px(ctx, 59, 25, 206, 156, '#070605');
    px(ctx, 56, 21, 206, 156, C.paper);
    // torn left edge
    var r = A.rng(8);
    for (var ty = 24; ty < 174; ty += 8) {
      px(ctx, 56, ty, 2 + Math.floor(r() * 4), 4 + Math.floor(r() * 3), '#110f0c');
      px(ctx, 55, ty + 3, 1 + Math.floor(r() * 2), 2, C.paper);
    }
    px(ctx, 56, 21, 206, 1, '#e5ded0'); px(ctx, 56, 176, 206, 1, '#aea083');
    // ruled lines
    for (var ly = 55; ly < 176; ly += 8.5) px(ctx, 66, Math.round(ly), 190, 1, '#b9ab8f');
    // fold shadow
    px(ctx, 160, 21, 1, 156, 'rgba(83,73,52,0.18)'); px(ctx, 161, 21, 1, 156, 'rgba(255,255,255,0.25)');
    // coffee ring
    ctx.save(); ctx.globalAlpha = 0.24; ctx.strokeStyle = C.amber0; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(220, 148, 11, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    // header
    txt(ctx, 'STATEMENT', 70, 39, 5.4, '#211d17', '700', 'left', 'display');
    txt(ctx, '4B \u00b7 14 ASHGROVE ST', 252, 39, 3.4, '#534b3c', '700', 'right', 'display');
    px(ctx, 70, 43, 182, 1, '#211d17');
    txt(ctx, 'NAME: FARAH, M.', 70, 52, 3.7, '#35332e', '700', 'left', 'display');
    txt(ctx, 'TAKEN BY: DESK 3-C', 252, 52, 3.4, '#35332e', '700', 'right', 'display');
    // typed lines
    txt(ctx, 'I saw Arda asleep on the stairwell. No coat.', 71, 64, 4.7, '#312b21', '400', 'left', 'type');
    txt(ctx, 'He said: she doesn\u2019t know me anymore.', 71, 73, 4.7, '#312b21', '400', 'left', 'type');
    squiggle(ctx, 71, 81, 118, 1.2, 3, '#312b21');
    squiggle(ctx, 71, 89.5, 142, 1.2, 4, '#312b21');
    squiggle(ctx, 71, 98, 104, 1.2, 6, '#312b21');
    squiggle(ctx, 71, 106.5, 134, 1.2, 7, '#312b21');
    squiggle(ctx, 71, 115, 86, 1.2, 9, '#312b21');
    // margin note, blue ink
    txt(ctx, 'The one on the stairs: cracked watch, LEFT.', 71, 131.5, 4.5, '#6f6f3f', '400', 'left', 'type');
    txt(ctx, 'The one at 4C: new watch, RIGHT.', 71, 140.5, 4.5, '#6f6f3f', '400', 'left', 'type');
    txt(ctx, 'I know what I saw.', 71, 149.5, 4.7, '#6f6f3f', '400', 'left', 'type');
    squiggle(ctx, 71, 144.5, 98, 0.8, 15, 'rgba(111,111,63,0.55)');
    squiggle(ctx, 71, 153.5, 62, 0.8, 16, 'rgba(111,111,63,0.55)');
    // signature
    squiggle(ctx, 196, 163, 34, 2.4, 19, '#6f6f3f');
    squiggle(ctx, 188, 168, 56, 1.6, 22, '#6f6f3f');
    txt(ctx, 'SIGNED', 252, 173, 3.2, '#615a4f', '600', 'right', 'display');
    // scuffs
    for (var i = 0; i < 20; i++) px(ctx, 66 + Math.floor(r() * 188), 26 + Math.floor(r() * 146), 3, 1, 'rgba(66,57,38,0.10)');
  }

  /* ---- EV-06: Archive after-hours access log (carbon copy) ---- */
  function archiveLog(ctx, env, t) {
    px(ctx, 49, 24, 230, 158, '#070605');
    px(ctx, 46, 21, 230, 158, '#221f1a');
    px(ctx, 46, 21, 230, 1, '#443e32');
    px(ctx, 46, 21, 230, 4, '#363128');
    px(ctx, 46, 175, 230, 4, '#171613');
    for (var ry = 30; ry < 172; ry += 11) px(ctx, 50, ry, 222, 1, 'rgba(173,173,149,0.10)');
    // column guides
    px(ctx, 76, 46, 1, 78, 'rgba(173,173,149,0.18)');
    px(ctx, 102, 46, 1, 78, 'rgba(173,173,149,0.18)');
    txt(ctx, 'HALDEN MUNICIPAL ARCHIVE', 54, 32.5, 4.4, C.amberPale, '700', 'left', 'display');
    txt(ctx, 'AFTER-HOURS ACCESS LOG \u00b7 CARBON COPY', 54, 39.5, 2.9, '#a2a389', '600', 'left', 'display');
    txt(ctx, 'SHEET 14', 268, 32.5, 3.6, C.amber3, '700', 'right', 'display');
    px(ctx, 54, 43, 214, 1, '#6e6e57');
    txt(ctx, 'TIME', 56, 50, 2.9, '#9fa085', '700', 'left', 'display');
    txt(ctx, 'BADGE', 80, 50, 2.9, '#9fa085', '700', 'left', 'display');
    txt(ctx, 'LOCATION / NOTE', 107, 50, 2.9, '#9fa085', '700', 'left', 'display');
    var rows = [
      ['22:58', '7841', 'STACKS 3 \u2014 CART RETURNED', '#c2c3ab'],
      ['23:04', '2210', 'READING ROOM \u2014 LIGHTS OUT', '#c2c3ab'],
      ['23:12', '7841', 'SUB-LEVEL 2 \u2014 DISCREPANCY HOLD', '#cbb68c', 'hl'],
      ['23:41', '\u2014', 'CORRECTION ORDER 0147 OPENED', '#cbb68c', 'hl'],
      ['23:42', '\u2014', 'REPLACEMENT IDENTITY: A. MEHRAN', '#cbb68c', 'hl'],
      ['23:42', '\u2014', 'ORIGINAL STATUS: RETIRE', '#cbb68c', 'hl'],
      ['00:10', '7841', '\u2014\u2014 NO EXIT RECORDED \u2014\u2014', '#d6c5a3', 'red']
    ];
    rows.forEach(function (rw, i) {
      var y = 59 + i * 11;
      if (rw[3] === 'hl') { px(ctx, 52, y - 7, 218, 9, 'rgba(187,159,103,0.18)'); px(ctx, 52, y - 7, 2, 9, C.amber2); }
      if (rw[3] === 'red') { px(ctx, 52, y - 7, 218, 9, 'rgba(160,98,78,0.20)'); px(ctx, 52, y - 7, 2, 9, C.rust2); }
      txt(ctx, rw[0], 56, y, 3.7, rw[2], '600');
      txt(ctx, rw[1], 80, y, 3.7, rw[2], '600');
      txt(ctx, rw[2], 107, y, 3.7, rw[2], '600');
    });
    // blank rows
    txt(ctx, '\u2014', 56, 138, 3.6, '#686852', '500');
    txt(ctx, '\u2014', 56, 146.5, 3.6, '#686852', '500');
    // red stamp across the right side
    ctx.save(); ctx.translate(230, 89); ctx.rotate(-0.16);
    ctx.strokeStyle = 'rgba(184,114,91,0.85)'; ctx.lineWidth = 2; ctx.strokeRect(-37, -11, 74, 22);
    ctx.fillStyle = 'rgba(184,114,91,0.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 10px "Silkscreen", "Courier New", monospace';
    ctx.fillText('SUB-LEVEL 2', 0, 1);
    ctx.restore();
    // authorization block
    txt(ctx, 'AUTHORIZED BY: NIGHT INTAKE \u2014 DESK 3-C', 54, 157.5, 3.7, C.amber3, '700', 'left', 'mono');
    txt(ctx, 'SIGNATURE:', 54, 167, 3.1, '#9fa085', '600', 'left', 'display');
    px(ctx, 92, 167.5, 78, 1, '#8f9072');
    txt(ctx, 'REQUESTED 3 DAYS BEFORE REPORT', 268, 167, 2.7, '#b07865', '600', 'right', 'display');
    // carbon grain
    var r = A.rng(44);
    for (var i = 0; i < 60; i++) px(ctx, 48 + Math.floor(r() * 226), 26 + Math.floor(r() * 150), 1, 1, 'rgba(0,0,0,0.14)');
  }

  /* ---- EV-01: Intake call — tape deck & waveform ---- */
  function intakeCall(ctx, env, t) {
    var playing = !!env.audioPlaying;
    px(ctx, 38, 38, 250, 136, '#070605');
    px(ctx, 36, 34, 250, 136, '#15130f');
    px(ctx, 36, 34, 250, 2, '#2a251b');
    px(ctx, 36, 34, 250, 1, '#3e3627');
    // header
    txt(ctx, 'FRONT DESK LINE \u2014 21:04', 38, 29.5, 4.0, C.amber3, '700', 'left', 'display');
    txt(ctx, 'CALLER: ARDA MEHRAN \u00b7 00:47', 284, 29.5, 3.4, '#bbb3a2', '600', 'right', 'display');
    // reels
    [[64, 52], [94, 52]].forEach(function (c, ci) {
      disc(ctx, c[0], c[1], 12, '#29241a'); disc(ctx, c[0], c[1], 10, '#14120f');
      disc(ctx, c[0], c[1], 4, '#2f291e'); disc(ctx, c[0], c[1], 2, C.amber2);
      for (var k = 0; k < 3; k++) {
        var ang = (playing ? t * 3.4 : 0.4) + k * 2.094 + ci * 0.6;
        px(ctx, Math.round(c[0] + Math.cos(ang) * 7), Math.round(c[1] + Math.sin(ang) * 7), 2, 2, '#696945');
      }
    });
    // tape path
    ctx.save(); ctx.globalAlpha = 0.65; ctx.strokeStyle = '#696945'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(70, 64); ctx.lineTo(88, 64); ctx.stroke(); ctx.restore();
    px(ctx, 78, 62, 4, 4, '#2f291e');
    // tape label + counter
    txt(ctx, 'TAPE 01', 114, 44, 3.3, '#a3977f', '700', 'left', 'display');
    px(ctx, 114, 48, 36, 11, '#0e0d0a'); px(ctx, 114, 48, 36, 1, '#29241a');
    var secs = playing ? Math.floor((((t * 0.105) % 1.06) * 47)) : 0;
    var counter = '00:' + (secs < 10 ? '0' : '') + Math.min(47, secs);
    txt(ctx, counter, 132, 56.2, 4.0, playing ? C.cyanHi : '#94946b', '600', 'center');
    // status LED
    px(ctx, 270, 42, 3, 3, playing ? C.rust3 : '#383225');
    if (playing) glow(ctx, 266, 38, 11, 11, C.rust3, 0.35);
    // waveform window
    px(ctx, 42, 76, 238, 46, '#0e0d0a');
    px(ctx, 42, 76, 238, 1, '#29241a'); px(ctx, 42, 121, 238, 1, '#29241a');
    px(ctx, 42, 99, 238, 1, 'rgba(186,186,117,0.18)');
    for (var g = 0; g < 12; g++) px(ctx, 42 + g * 20, 77, 1, 44, 'rgba(186,186,117,0.07)');
    var bars = 64;
    var progress = playing ? ((t * 0.105) % 1.06) : 0;
    var r = A.rng(29);
    for (var i = 0; i < bars; i++) {
      var bx = 44 + i * 3.7;
      var base = 0.18 + r() * 0.55 + (i > 43 && i < 50 ? 0.25 : 0);
      var wob = playing ? (0.55 + 0.45 * Math.sin(t * 13 + i * 0.7) * Math.sin(t * 3.1 + i * 0.21)) : 1;
      var h = Math.max(1, Math.round(base * 20 * wob));
      var played = playing && (i / bars) < progress;
      var c = played ? C.cyanHi : (i > 43 && i < 50 ? '#907540' : '#423a2a');
      px(ctx, Math.round(bx), 99 - h, 2, h * 2, c);
    }
    // 00:38 marker (where the second voice sits)
    var mx = 44 + (38 / 47) * 234;
    for (var dy = 71; dy < 126; dy += 4) px(ctx, Math.round(mx), dy, 1, 2, 'rgba(188,161,107,0.85)');
    txt(ctx, '00:38', mx, 70.5, 3.2, C.rust3, '700', 'center', 'display');
    // playhead
    if (playing) {
      var pxx = 42 + Math.min(1, progress) * 238;
      px(ctx, Math.round(pxx), 73, 2, 52, C.amber3);
      glow(ctx, Math.round(pxx) - 2, 72, 5, 54, C.amber3, 0.22);
    }
    txt(ctx, '00:00', 42, 131, 3.2, '#94946b', '600', 'left', 'display');
    txt(ctx, '00:47', 280, 131, 3.2, '#94946b', '600', 'right', 'display');
    // footer controls (decorative; the HTML button below drives playback)
    [['PLAY', 46, 30], ['REW', 80, 24], ['FF', 108, 20]].forEach(function (b, bi) {
      var on = bi === 0 && playing;
      px(ctx, b[1], 140, b[2], 12, on ? '#494a31' : '#211d15');
      px(ctx, b[1], 140, b[2], 1, on ? '#84845a' : '#3c3527');
      txt(ctx, b[0], b[1] + b[2] / 2, 147.6, 3.1, on ? '#d7d7a7' : '#afaf88', '700', 'center', 'display');
    });
    txt(ctx, playing ? '\u25b6 PLAYBACK \u00b7 LISTEN' : 'ANALYZE \u25b8 LISTEN CLOSELY', 280, 147.4, 3.2, playing ? C.amber3 : '#94946b', '700', 'right', 'display');
  }

  var ART = {
    intake_call: intakeCall, subject_id: subjectId, reporter_id: reporterId,
    apartment_photo: photo, witness_statement: statement, archive_log: archiveLog
  };

  A.register('evidence', {
    W: 640, H: 400,
    animated: function (id) { return id === 'intake_call'; },
    draw: function (ctx, env) {
      var t = env.t || 0;
      scanBed(ctx, env, t);
      ctx.save(); ctx.scale(2, 2);
      var fn = ART[env.id] || subjectId;
      fn(ctx, env, t);
      ctx.restore();
      // scanline shimmer over everything
      ctx.save(); ctx.globalAlpha = 0.035; ctx.fillStyle = '#000';
      for (var y = 0; y < 400; y += 4) ctx.fillRect(0, y, 640, 1);
      ctx.restore();
    }
  });
})();
