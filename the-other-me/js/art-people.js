/* THE OTHER ME — pixel portraits (Arda, Lena, the man at 4C). */
(function () {
  'use strict';

  var A = window.MD_ART, C = A.C, px = A.px, glow = A.glow, bands = A.bands;

  var P = {
    arda: { skin: C.skinA, sh: C.skinAs, deep: C.skinAd, hair: C.hairD, hairHi: C.hairM, iris: '#4a3d23', mouth: '#67542e' },
    lena: { skin: C.skinL, sh: C.skinLs, deep: C.skinLd, hair: C.hairM, hairHi: C.hairL, iris: '#4c3e22', mouth: '#886f3d' },
    subject: { skin: C.skinS, sh: C.skinSs, deep: C.skinSd, hair: C.hairD, hairHi: C.hairM, iris: '#413c32', mouth: '#6e5b34' }
  };

  function background(ctx, id, t) {
    if (id === 'arda') {
      bands(ctx, 0, 0, 96, 96, ['#15130f', '#1a1814', '#221d15', '#1b1914']);
      // payphone booth frame behind him
      px(ctx, 8, 10, 2, 70, '#2e281d'); px(ctx, 86, 10, 2, 70, '#2e281d'); px(ctx, 8, 10, 80, 2, '#2e281d');
      glow(ctx, 18, 16, 18, 26, C.teal2, 0.10); px(ctx, 22, 20, 8, 10, '#29241a'); px(ctx, 25, 24, 2, 6, '#423a2a');
      // rain streaks on glass
      for (var i = 0; i < 9; i++) {
        var xx = 12 + i * 9, yy = ((i * 23 + t * (26 + i * 3)) % 76) + 8;
        px(ctx, xx, yy, 1, 5 + (i % 3), 'rgba(186,186,117,0.22)');
      }
      glow(ctx, 76, 8, 14, 20, C.amber2, 0.10);
    } else if (id === 'lena') {
      bands(ctx, 0, 0, 96, 96, ['#151412', '#24211c', '#2a2721', '#23201b']);
      for (var y = 6; y < 96; y += 10) {
        for (var x = (y % 20 === 6 ? 6 : 11); x < 96; x += 10) {
          px(ctx, x, y, 2, 2, '#3a362d'); px(ctx, x - 1, y + 1, 4, 1, '#3a362d');
        }
      }
      glow(ctx, 66, 2, 30, 34, C.amber3, 0.11);
      px(ctx, 66, 2, 30, 2, '#473a20');
      px(ctx, 8, 12, 16, 2, '#403c33');
      px(ctx, 12, 18, 10, 2, '#403c33'); // crooked picture frame
    } else {
      bands(ctx, 0, 0, 96, 96, ['#14120f', '#1a1813', '#201c15', '#191713']);
      for (var gx = 0; gx < 96; gx += 12) px(ctx, gx, 0, 1, 96, '#28231a');
      for (var gy = 0; gy < 96; gy += 12) px(ctx, 0, gy, 96, 1, '#28231a');
      // window light patch
      glow(ctx, 60, 6, 26, 28, C.cyan, 0.10);
      px(ctx, 60, 6, 26, 2, '#3a3326'); px(ctx, 60, 6, 2, 28, '#3a3326');
      px(ctx, 72, 6, 1, 28, '#312b20'); px(ctx, 60, 20, 26, 1, '#312b20');
    }
  }

  function body(ctx, id) {
    if (id === 'arda') {
      px(ctx, 24, 78, 48, 18, '#736240'); px(ctx, 18, 84, 60, 12, '#736240'); px(ctx, 13, 90, 70, 6, '#615337');
      px(ctx, 13, 93, 70, 3, '#423926');
      px(ctx, 27, 76, 20, 3, '#86734c'); px(ctx, 56, 78, 14, 2, '#86734c');
      // shirt
      px(ctx, 41, 76, 14, 4, '#bcb29d'); px(ctx, 45, 80, 6, 16, '#aca087'); px(ctx, 47, 84, 2, 12, '#8f8678');
    } else if (id === 'lena') {
      px(ctx, 22, 80, 52, 16, '#7d7465'); px(ctx, 16, 86, 64, 10, '#7d7465'); px(ctx, 12, 92, 72, 4, '#6d6659');
      px(ctx, 26, 78, 18, 3, '#a79a7e'); px(ctx, 58, 82, 12, 2, '#a79a7e');
      // blouse
      px(ctx, 39, 76, 18, 5, '#cec7b8'); px(ctx, 43, 81, 10, 9, '#c2baa7'); px(ctx, 46, 90, 4, 6, '#b2a892');
      px(ctx, 38, 76, 2, 20, '#6d6659'); px(ctx, 56, 76, 2, 20, '#6d6659'); px(ctx, 40, 76, 1, 20, '#a79a7e');
      px(ctx, 47, 83, 2, 2, C.amber3); px(ctx, 46, 86, 4, 1, '#bfa572');
    } else {
      px(ctx, 24, 78, 48, 18, '#6b6b4f'); px(ctx, 18, 84, 60, 12, '#6b6b4f'); px(ctx, 13, 90, 70, 6, '#403a30');
      px(ctx, 13, 93, 70, 3, '#312c23');
      px(ctx, 27, 76, 18, 3, '#808061'); px(ctx, 56, 78, 12, 2, '#808061');
      // neat buttoned shirt
      px(ctx, 40, 74, 16, 5, '#d6d0c4'); px(ctx, 46, 79, 4, 17, '#c8c0b0');
      px(ctx, 44, 75, 2, 12, '#3c362a'); px(ctx, 50, 75, 2, 12, '#3c362a');
      px(ctx, 47, 83, 2, 2, '#bfa572'); px(ctx, 47, 89, 2, 2, '#bfa572');
    }
  }

  function neck(ctx, id) {
    var p = P[id];
    px(ctx, 42, 59, 12, 13, p.skin); px(ctx, 48, 66, 6, 6, p.sh); px(ctx, 44, 70, 8, 3, p.sh);
  }

  function headBase(ctx, id) {
    var p = P[id];
    px(ctx, 37, 19, 22, 2, p.skin); px(ctx, 34, 21, 28, 3, p.skin); px(ctx, 32, 24, 32, 36, p.skin);
    px(ctx, 34, 60, 28, 3, p.skin); px(ctx, 38, 63, 20, 3, p.skin);
    // ears
    px(ctx, 29, 38, 3, 9, p.skin); px(ctx, 64, 38, 3, 9, p.skin);
    px(ctx, 30, 41, 1, 4, p.sh); px(ctx, 65, 41, 1, 4, p.sh);
    // side shading
    px(ctx, 61, 32, 3, 26, p.sh); px(ctx, 57, 59, 6, 3, p.sh); px(ctx, 44, 64, 9, 2, p.sh);
    px(ctx, 35, 30, 2, 6, p.sh);
    // forehead highlight
    px(ctx, 38, 28, 8, 2, '#ffffff'); // overlaid at low alpha below
    ctx.save(); ctx.globalAlpha = 0.10; ctx.fillStyle = '#efebe2'; ctx.fillRect(39, 27, 9, 3); ctx.restore();
  }

  function hairBack(ctx, id) {
    if (id !== 'lena') return;
    px(ctx, 30, 18, 36, 42, P.lena.hair); px(ctx, 26, 30, 8, 40, P.lena.hair); px(ctx, 62, 30, 8, 40, P.lena.hair);
    px(ctx, 24, 52, 8, 34, P.lena.hair); px(ctx, 64, 52, 8, 32, P.lena.hair);
    // wavy ends
    px(ctx, 22, 74, 6, 10, P.lena.hair); px(ctx, 68, 72, 6, 10, P.lena.hair);
    px(ctx, 28, 40, 2, 26, P.lena.hairHi); px(ctx, 66, 42, 2, 24, P.lena.hairHi);
    px(ctx, 26, 66, 2, 12, P.lena.hairHi); px(ctx, 68, 66, 2, 10, P.lena.hairHi);
  }

  function hairFront(ctx, id) {
    if (id === 'arda') {
      px(ctx, 36, 14, 24, 5, P.arda.hair); px(ctx, 32, 17, 8, 10, P.arda.hair); px(ctx, 58, 17, 7, 10, P.arda.hair);
      px(ctx, 41, 11, 9, 3, P.arda.hair); px(ctx, 52, 12, 6, 2, P.arda.hair); px(ctx, 30, 24, 4, 14, P.arda.hair); px(ctx, 63, 24, 3, 12, P.arda.hair);
      // messy fringe
      px(ctx, 36, 21, 8, 5, P.arda.hair); px(ctx, 45, 20, 6, 6, P.arda.hair); px(ctx, 53, 21, 5, 4, P.arda.hair);
      px(ctx, 59, 23, 3, 5, P.arda.hair); px(ctx, 33, 24, 4, 4, P.arda.hair);
      // stray strands
      px(ctx, 44, 9, 2, 3, P.arda.hair); px(ctx, 57, 10, 2, 3, P.arda.hair); px(ctx, 49, 10, 2, 2, P.arda.hair);
      // highlights
      px(ctx, 39, 15, 8, 1, P.arda.hairHi); px(ctx, 50, 16, 6, 1, P.arda.hairHi); px(ctx, 34, 22, 2, 5, P.arda.hairHi);
      px(ctx, 48, 21, 3, 1, P.arda.hairHi); px(ctx, 61, 26, 1, 4, P.arda.hairHi);
    } else if (id === 'lena') {
      px(ctx, 34, 15, 28, 6, P.lena.hair); px(ctx, 30, 20, 8, 12, P.lena.hair); px(ctx, 58, 20, 8, 14, P.lena.hair);
      // side-swept fringe
      px(ctx, 35, 23, 14, 6, P.lena.hair); px(ctx, 46, 24, 10, 4, P.lena.hair); px(ctx, 54, 25, 6, 4, P.lena.hair);
      px(ctx, 33, 27, 4, 9, P.lena.hair); px(ctx, 60, 27, 4, 12, P.lena.hair);
      // highlights
      px(ctx, 38, 16, 10, 1, P.lena.hairHi); px(ctx, 52, 18, 6, 1, P.lena.hairHi);
      px(ctx, 40, 21, 8, 1, P.lena.hairHi); px(ctx, 32, 30, 2, 8, P.lena.hairHi); px(ctx, 63, 32, 2, 10, P.lena.hairHi);
      // small hair clip
      px(ctx, 61, 24, 3, 2, C.amber3); px(ctx, 62, 23, 1, 1, C.amber4);
    } else {
      // neat, parted, very tidy
      px(ctx, 36, 14, 24, 5, P.subject.hair); px(ctx, 32, 18, 32, 7, P.subject.hair); px(ctx, 31, 24, 4, 9, P.subject.hair); px(ctx, 62, 24, 3, 7, P.subject.hair);
      px(ctx, 35, 24, 22, 4, P.subject.hair); px(ctx, 55, 26, 8, 2, P.subject.hair); px(ctx, 33, 27, 3, 5, P.subject.hair);
      // comb highlights
      px(ctx, 39, 16, 16, 1, P.subject.hairHi); px(ctx, 37, 20, 20, 1, P.subject.hairHi); px(ctx, 36, 25, 13, 1, P.subject.hairHi);
      px(ctx, 57, 23, 5, 1, P.subject.hairHi);
    }
  }

  function brows(ctx, p, mood) {
    if (mood === 'tense') {
      px(ctx, 37, 31, 8, 2, p.hair); px(ctx, 53, 31, 8, 2, p.hair);
      px(ctx, 44, 30, 2, 1, p.hair); px(ctx, 52, 30, 2, 1, p.hair);
    } else if (mood === 'sad') {
      px(ctx, 37, 34, 5, 2, p.hair); px(ctx, 42, 32, 5, 2, p.hair);
      px(ctx, 51, 32, 5, 2, p.hair); px(ctx, 56, 34, 5, 2, p.hair);
    } else if (mood === 'smile') {
      px(ctx, 38, 32, 8, 2, p.hair); px(ctx, 52, 32, 8, 2, p.hair);
      px(ctx, 36, 33, 2, 1, p.hair); px(ctx, 60, 33, 2, 1, p.hair);
    } else {
      px(ctx, 38, 33, 8, 2, p.hair); px(ctx, 52, 33, 8, 2, p.hair);
    }
  }

  function eyes(ctx, id, p, mood, blink) {
    if (blink) {
      px(ctx, 38, 38, 8, 1, p.sh); px(ctx, 38, 39, 8, 2, p.deep);
      px(ctx, 52, 38, 8, 1, p.sh); px(ctx, 52, 39, 8, 2, p.deep);
      return;
    }
    var wide = mood === 'tense';
    var low = mood === 'sad';
    var eh = wide ? 5 : (low ? 2 : 3);
    var ey = wide ? 35 : (low ? 38 : 37);
    var ew = wide ? 8 : 6;
    var exs = [wide ? 38 : 39, wide ? 52 : 53];
    for (var k = 0; k < 2; k++) {
      var ex = exs[k];
      px(ctx, ex, ey, ew, eh, C.white);
      if (!wide) { px(ctx, ex, ey, ew, 1, '#d6d1c5'); }
      var ix = ex + 2, iy = ey + (wide || low ? 1 : 0);
      px(ctx, ix, iy, 2, wide ? 3 : (low ? 2 : 3), p.iris);
      px(ctx, ix, iy + 1, 1, 1, '#0d0c0a');
      if (id === 'subject') {
        // catchlight sits in the wrong corner, like a photograph pasted on a face
        px(ctx, ix + 1, iy + (wide ? 2 : 2), 1, 1, '#e4e4c9');
      } else {
        px(ctx, ix, iy, 1, 1, '#ffffff');
      }
    }
    if (wide) {
      px(ctx, 39, 36, 2, 1, p.sh); px(ctx, 53, 36, 2, 1, p.sh);
    }
  }

  function mouth(ctx, p, mood, id) {
    if (mood === 'tense') {
      px(ctx, 44, 54, 9, 2, p.mouth); px(ctx, 45, 56, 7, 1, p.sh);
    } else if (mood === 'sad') {
      px(ctx, 42, 55, 2, 1, p.mouth); px(ctx, 44, 56, 9, 2, p.mouth); px(ctx, 53, 55, 2, 1, p.mouth);
      px(ctx, 46, 58, 5, 1, p.sh);
    } else if (mood === 'smile') {
      var w = id === 'subject' ? 4 : 2;
      px(ctx, 43 - w, 53, 2, 1, p.mouth); px(ctx, 45 - w, 54, 5, 2, p.mouth); px(ctx, 50, 54, 4, 2, p.mouth); px(ctx, 53 + w, 53, 2, 1, p.mouth);
      px(ctx, 45, 56, 7, 1, p.sh);
      if (id === 'subject') { px(ctx, 40, 52, 2, 1, p.sh); px(ctx, 58, 52, 2, 1, p.sh); }
    } else {
      px(ctx, 43, 54, 11, 2, p.mouth); px(ctx, 45, 56, 7, 1, p.sh);
    }
  }

  function face(ctx, id, p, mood, blink) {
    brows(ctx, p, mood);
    eyes(ctx, id, p, mood, blink);
    // nose
    px(ctx, 48, 41, 2, 9, p.sh); px(ctx, 46, 50, 5, 2, p.sh);
    px(ctx, 47, 42, 1, 6, '#ede8de'); px(ctx, 45, 51, 1, 1, p.deep); px(ctx, 50, 51, 1, 1, p.deep);
    mouth(ctx, p, mood, id);
    // cheek / chin shading
    px(ctx, 35, 47, 3, 6, p.sh); px(ctx, 58, 47, 3, 6, p.sh);
    if (id === 'arda') {
      // stubble
      var r = A.rng(11);
      for (var i = 0; i < 130; i++) {
        var sx = 35 + Math.floor(r() * 27), sy = 55 + Math.floor(r() * 10);
        var dx = (sx - 48.5) / 14, dy = (sy - 57) / 8.6;
        if (dx * dx + dy * dy > 1) continue;
        if (sx > 41 && sx < 55 && sy < 59) continue;
        if (r() < 0.5) px(ctx, sx, sy, 1, 1, r() < 0.5 ? p.deep : p.sh);
      }
      // tired lines under eyes
      px(ctx, 39, 42, 6, 1, p.sh); px(ctx, 53, 42, 6, 1, p.sh);
      px(ctx, 40, 43, 4, 1, 'rgba(108,88,49,0.55)'); px(ctx, 54, 43, 4, 1, 'rgba(108,88,49,0.55)');
    }
    if (id === 'lena') {
      px(ctx, 39, 42, 5, 1, p.sh); px(ctx, 54, 42, 5, 1, p.sh);
      px(ctx, 39, 43, 1, 1, p.deep); px(ctx, 57, 43, 1, 1, p.deep);
    }
    if (id === 'subject') {
      // no lines, no shadows. perfectly rested.
      px(ctx, 37, 46, 2, 2, '#eee9e0'); px(ctx, 59, 46, 2, 2, '#eee9e0');
    }
    if (mood === 'tense') {
      px(ctx, 67, 31, 2, 4, C.cyanHi); px(ctx, 67, 35, 1, 1, C.cyan); px(ctx, 68, 32, 1, 1, '#ffffff');
    }
    if (mood === 'sad' && id === 'lena') {
      px(ctx, 41, 43, 1, 3, C.cyanHi); px(ctx, 41, 46, 1, 1, C.cyan);
    }
  }

  function finish(ctx, id, t) {
    // scanlines
    for (var y = 0; y < 96; y += 4) { ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(0, y, 96, 1); }
    // subtle top & bottom frames
    ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(0, 0, 96, 2); ctx.fillRect(0, 94, 96, 2);
    // corner ticks
    ctx.fillStyle = 'rgba(198,198,150,0.35)';
    ctx.fillRect(2, 2, 6, 1); ctx.fillRect(2, 2, 1, 6);
    ctx.fillRect(88, 2, 6, 1); ctx.fillRect(93, 2, 1, 6);
    ctx.fillRect(2, 93, 6, 1); ctx.fillRect(2, 88, 1, 6);
    ctx.fillRect(88, 93, 6, 1); ctx.fillRect(93, 88, 1, 6);
  }

  function drawPortrait(ctx, env) {
    var id = (env.id === 'lena' || env.id === 'subject') ? env.id : 'arda';
    var mood = env.mood || 'neutral';
    var t = env.t || 0;
    var p = P[id];
    var blink = id === 'subject' ? (((t + 2.1) % 11) < 0.11)
      : id === 'lena' ? (((t + 0.9) % 5.2) < 0.12)
      : (((t + 0.37) % 4.5) < 0.12);
    background(ctx, id, t);
    hairBack(ctx, id);
    body(ctx, id);
    // raised collar for Arda (behind jaw)
    if (id === 'arda') { px(ctx, 33, 67, 11, 10, '#615337'); px(ctx, 52, 67, 11, 10, '#615337'); px(ctx, 34, 67, 8, 3, '#86734c'); px(ctx, 54, 67, 8, 3, '#86734c'); }
    neck(ctx, id);
    headBase(ctx, id);
    hairFront(ctx, id);
    face(ctx, id, p, mood, blink);
    if (id === 'arda') {
      // lapels over shirt
      px(ctx, 40, 74, 3, 20, '#54472d'); px(ctx, 53, 74, 3, 20, '#54472d');
      px(ctx, 42, 76, 1, 16, '#86734c'); px(ctx, 52, 76, 1, 16, '#86734c');
    }
    finish(ctx, id, t);
  }

  A.register('portrait', { W: 96, H: 96, animated: true, draw: drawPortrait });

  /* Tiny 16x20 portrait for ID cards, drawn at integer scale s. */
  function miniHead(ctx, id, x, y, s) {
    function q(u, v, w, h, c) { px(ctx, x + u * s, y + v * s, w * s, h * s, c); }
    var p = P[id] || P.arda;
    var coat = id === 'arda' ? '#615337' : id === 'lena' ? '#7d7465' : '#433d32';
    var shirt = id === 'arda' ? '#bcb29d' : id === 'lena' ? '#cec7b8' : '#d6d0c4';
    var bg = id === 'arda' ? '#1a1814' : id === 'lena' ? '#28251f' : '#1b1914';
    q(0, 0, 16, 20, bg);
    q(1, 16, 14, 4, coat); q(2, 16, 12, 1, coat); q(5, 17, 6, 3, shirt);
    q(6, 12, 4, 5, p.sh); q(6, 12, 4, 2, p.skin);
    // head
    q(5, 2, 6, 1, p.skin); q(4, 3, 8, 8, p.skin); q(5, 11, 6, 2, p.skin);
    q(3, 6, 1, 3, p.skin); q(12, 6, 1, 3, p.skin);
    q(10, 4, 2, 8, p.sh); q(6, 11, 4, 1, p.sh);
    // hair
    if (id === 'lena') {
      q(3, 2, 10, 4, p.hair); q(2, 4, 2, 11, p.hair); q(12, 4, 2, 11, p.hair);
      q(4, 5, 4, 2, p.hair); q(9, 6, 3, 1, p.hair); q(4, 3, 4, 1, p.hairHi); q(3, 8, 1, 6, p.hairHi);
    } else if (id === 'arda') {
      q(4, 1, 8, 3, p.hair); q(3, 3, 2, 3, p.hair); q(11, 3, 2, 3, p.hair);
      q(5, 3, 2, 2, p.hair); q(8, 3, 2, 2, p.hair); q(3, 6, 1, 4, p.hair); q(12, 6, 1, 3, p.hair);
      q(5, 2, 3, 1, p.hairHi);
    } else {
      q(4, 1, 8, 3, p.hair); q(3, 3, 10, 2, p.hair); q(3, 5, 1, 3, p.hair); q(12, 5, 1, 2, p.hair);
      q(4, 4, 5, 1, p.hair); q(5, 2, 4, 1, p.hairHi);
    }
    // features
    q(5, 6, 2, 1, '#191610'); q(9, 6, 2, 1, '#191610');
    q(5, 5, 2, 1, p.hair); q(9, 5, 2, 1, p.hair);
    if (id === 'arda') { q(5, 10, 1, 1, p.deep); q(10, 10, 1, 1, p.deep); q(6, 11, 4, 1, p.deep); }
    else if (id === 'subject') { q(6, 9, 4, 1, p.mouth); q(5, 8, 1, 1, p.mouth); q(10, 8, 1, 1, p.mouth); }
    else { q(6, 9, 4, 1, p.mouth); }
    // scanline
    ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#000';
    for (var yy = 0; yy < 20; yy += 2) ctx.fillRect(x, y + yy * s, 16 * s, Math.max(1, s - 1));
    ctx.restore();
  }

  A.miniHead = miniHead;
})();
