/* ATOMRISE — WebAudio synth score + SFX. No external assets. */
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var sfx = null;
  var ambient = null;
  var menuAmbient = null;
  var menuWanted = false;
  var noiseBuf = null;
  var muted = false;

  try { muted = localStorage.getItem('utopia:omf:muted') === '1'; } catch (e) { /* private mode */ }

  function ensure() {
    if (muted) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(ctx.destination);
      sfx = ctx.createGain();
      sfx.gain.value = 2.0;   // SFX make-up so effects cut through the music mix
      sfx.connect(master);
    }
    if (ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) { /* ignore */ }
    }
    return ctx;
  }

  function tone(f0, f1, dur, type, vol) {
    var c = ensure();
    if (!c) return;
    var now = c.currentTime;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(Math.max(20, f0), now);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g);
    g.connect(sfx || master);
    o.start(now);
    o.stop(now + dur + 0.03);
  }

  function noise(dur, vol, cutoff) {
    var c = ensure();
    if (!c) return;
    if (!noiseBuf) {
      noiseBuf = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    var now = c.currentTime;
    var src = c.createBufferSource();
    var filter = c.createBiquadFilter();
    var g = c.createGain();
    src.buffer = noiseBuf;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff || 1200, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, (cutoff || 1200) * 0.3), now + dur);
    g.gain.setValueAtTime(vol || 0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfx || master);
    src.start(now);
    src.stop(now + dur + 0.03);
  }

  // ------------------------------------------------------------------
  // Music theme: "MONOLITH OVERDRIVE" — 128 BPM cyber synth score in D minor.
  // The original 16-bar energy arc now opens a 30-phrase (120-bar, ≈3:45)
  // deterministic suite: Ignition/Monolith Overdrive, Gravity Loop, Neon Spire,
  // The Long Drop, Afterglow, Ascend, the key-lifted Overdrive Finale and a
  // Coda that hands back to phrase 0. Each phrase carries its own progression,
  // drum style, bass groove, arp and lead; the main theme keeps the original
  // three-layer overdrive bass (sub sine + detuned saw/square stack -> shaper
  // -> low shelf -> hard sidechain pump). The menu plays a 32-bar low-passed
  // half-time "blur" mix of the same theme at 66 BPM.
  // ------------------------------------------------------------------

  var MUSIC_BPM = 128;
  var STEP_DUR = 60 / MUSIC_BPM / 4;
  var MUSIC_GAIN = 0.78;
  var BASS_ROOT = [38, 34, 31, 33]; // D2, Bb1, G1, A1
  var BASS_PAT = [
    [0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 7, 12, 7, 12],
    [0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 10, 12, 10, 12],
    [0, 0, 12, 0, 0, 12, 0, 12, 0, 0, 12, 0, 7, 12, 10, 15],
    [0, 0, 12, 0, 0, 12, 0, 12, 7, 12, 10, 12, 12, 12, 10, 7]
  ];
  var PAD_CHORDS = [
    [50, 57, 62, 65], // Dm
    [46, 58, 62, 65], // Bb
    [43, 55, 62, 67], // Gm
    [45, 61, 64, 69]  // A (harmonic minor V)
  ];
  var STAB_CHORDS = PAD_CHORDS.map(function (chord) {
    return chord.map(function (n) { return n + 12; });
  });
  var ARP_NOTES = [
    [74, 81, 77, 81, 74, 76, 77, 81, 86, 81, 77, 74, 69, 74, 77, 81],
    [70, 77, 74, 77, 70, 72, 74, 77, 82, 77, 74, 70, 65, 70, 74, 77],
    [79, 74, 70, 74, 67, 72, 74, 79, 82, 79, 74, 70, 67, 70, 74, 79],
    [69, 76, 73, 76, 69, 71, 73, 76, 81, 76, 73, 69, 64, 69, 73, 76]
  ];
  var ARP_VEL = [1, 0.62, 0.82, 0.66, 0.95, 0.62, 0.82, 0.68, 1, 0.64, 0.8, 0.66, 0.92, 0.64, 0.82, 0.72];
  var LEAD_NOTES = [
    [0, 81, 6], [6, 77, 2], [8, 74, 6], [14, 76, 2],
    [16, 77, 6], [22, 74, 2], [24, 70, 6], [30, 72, 2],
    [32, 79, 6], [38, 77, 2], [40, 74, 6], [46, 70, 2],
    [48, 76, 6], [54, 73, 2], [56, 69, 6], [62, 73, 2]
  ];

  // ------------------------------------------------------------------
  // "MONOLITH OVERDRIVE" — extended 120-bar ascent (3:45 at 128 BPM).
  // 30 four-bar phrases across eight movements: Ignition / Monolith Overdrive,
  // Gravity Loop, Neon Spire, The Long Drop, Afterglow, Ascend, the key-lifted
  // Overdrive Finale and a Coda that hands back to bar 1. Each phrase carries its
  // own progression, drum style, bass groove, arp pattern and lead melody.
  // ------------------------------------------------------------------

  var PROG = {
    A: ['Dm', 'Bb', 'Gm', 'A'],
    B1: ['Dm', 'C', 'Bb', 'A'],
    B2: ['F', 'C', 'Dm', 'Bb'],
    B3: ['Bb', 'C', 'Dm', 'A'],
    C1: ['Bb', 'C', 'Dm', 'F'],
    C2: ['Bb', 'C', 'F', 'A'],
    E1: ['Dm9', 'Em7', 'Fmaj7', 'Cadd9'],
    F1: ['Dm', 'F', 'Bb', 'C'],
    F2: ['Dm', 'F', 'Bb', 'A']
  };

  var CHORDS = {
    Dm: { root: 38, pad: [50, 57, 62, 65] },
    Dm9: { root: 38, pad: [50, 53, 57, 60, 64] },
    Bb: { root: 34, pad: [46, 58, 62, 65] },
    Bbmaj7: { root: 34, pad: [46, 53, 57, 62, 65] },
    Gm: { root: 31, pad: [43, 55, 62, 67] },
    A: { root: 33, pad: [45, 61, 64, 69] },
    A7sus: { root: 33, pad: [45, 52, 57, 62, 64] },
    Am: { root: 33, pad: [45, 52, 57, 60, 64] },
    C: { root: 36, pad: [48, 55, 60, 64, 67] },
    Cadd9: { root: 36, pad: [48, 55, 62, 64, 67] },
    F: { root: 41, pad: [53, 57, 60, 65] },
    Fmaj7: { root: 41, pad: [53, 57, 60, 64, 69] },
    Em7: { root: 40, pad: [52, 55, 59, 62, 67] }
  };

  // 16-step bass grooves. Only root / fourth / fifth / octave so any groove fits
  // every chord of its phrase; "val:durSteps" tokens are parsed into note events.
  function parseGroove(str) {
    var tk = str.split(' ');
    var out = [];
    for (var i = 0; i < 16; i += 1) {
      var tok = tk[i];
      if (!tok || tok === '-') { out.push(null); continue; }
      var p = tok.split(':');
      out.push({ n: parseInt(p[0], 10), d: p[1] ? parseFloat(p[1]) : 0.86 });
    }
    return out;
  }
  var BASS_G = {
    B1: [
      '0 0 12 0 0 12 0 12 0 0 12 0 7 12 7 12',
      '0 0 12 0 0 12 0 12 0 0 12 0 5 12 7 12',
      '0 0 12 0 0 7 12 0 0 12 7 12 12 7 12 7',
      '0 0 12 0 0 12 0 12 7 12 7 12 5 7 12 7'
    ],
    B2: [
      '0 - 0 12 - 0 12 - 0 - 0 12 - 7 12 7',
      '0 - 0 12 - 0 12 - 0 - 12 7 - 12 7 5',
      '0 - 0 12 - 0 12 - 7 - 7 12 - 5 7 12',
      '0 - 12 0 - 7 12 0 - 12 7 12 5 7 12 7'
    ],
    C: [
      '0 0 0 12 0 0 0 12 0 0 0 12 7 12 7 12',
      '0 0 0 12 0 0 0 12 0 0 0 12 5 12 7 12',
      '0 0 0 12 0 0 0 12 7 7 7 12 12 12 7 5',
      '0 0 0 12 0 0 0 12 7 12 5 12 7 12 12 12'
    ],
    E: [
      '0:2 - - 12:2 - - 7:2 - 0:2 - - 12:2 - - 7:2 -',
      '0:2 - - 12:2 - - 7:2 - 0:2 - - 12:2 - - 5:2 -',
      '0:2 - - 12:2 - - 7:2 - 5:2 - - 7:2 - - 12:2 -',
      '0:2 - - 12:2 - - 7:2 - 12:2 - - 7:2 - - 5:2 -'
    ],
    F: [
      '0 12 0 12 7 12 0 12 0 12 0 12 7 12 5 12',
      '0 12 0 12 7 12 0 12 0 12 0 12 5 12 7 12',
      '0 12 0 12 7 12 0 12 7 12 7 12 12 7 12 7',
      '0 12 0 12 7 12 0 12 7 12 5 12 7 12 5 7'
    ]
  };
  var BASS_ROWS = {};
  for (var bg in BASS_G) {
    if (Object.prototype.hasOwnProperty.call(BASS_G, bg)) BASS_ROWS[bg] = BASS_G[bg].map(parseGroove);
  }

  // arp index patterns over the chord tone pool; -1 rests (used by the bell arp)
  var ARP_STYLES = {
    wave: [0, 2, 4, 2, 1, 3, 5, 3, 2, 4, 6, 4, 3, 5, 4, 2],
    drive: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 6, 5],
    spark: [4, 2, 0, 2, 5, 3, 1, 3, 4, 2, 0, 2, 5, 3, 2, 1],
    gallop: [0, 2, 2, 1, 3, 3, 2, 4, 4, 3, 5, 5, 4, 6, 6, 5],
    bells: [0, -1, 2, -1, 4, -1, 2, -1, 1, -1, 3, -1, 5, -1, 4, -1]
  };

  // four-bar lead motifs (64 sixteenth steps, D minor; transposed by phrase key)
  var LEADS = {
    A: LEAD_NOTES,
    A0: [
      [0, 74, 6], [6, 77, 2], [8, 81, 6], [14, 79, 2],
      [16, 77, 6], [22, 74, 2], [24, 70, 6], [30, 74, 2],
      [32, 74, 6], [38, 79, 2], [40, 77, 6], [46, 74, 2],
      [48, 76, 6], [54, 73, 2], [56, 69, 10]
    ],
    B1: [
      [0, 74, 6], [6, 77, 2], [8, 81, 4], [12, 79, 4],
      [16, 76, 6], [22, 79, 2], [24, 84, 6], [30, 79, 2],
      [32, 77, 6], [38, 74, 2], [40, 70, 6], [46, 74, 2],
      [48, 76, 6], [54, 73, 2], [56, 69, 6], [62, 76, 2]
    ],
    B2: [
      [0, 74, 3], [3, 74, 3], [6, 77, 2], [8, 81, 6], [14, 79, 2],
      [16, 76, 3], [19, 76, 3], [22, 79, 2], [24, 84, 4], [28, 81, 4],
      [32, 77, 3], [35, 77, 3], [38, 74, 2], [40, 70, 6], [46, 72, 2],
      [48, 73, 4], [52, 76, 4], [56, 81, 4], [60, 76, 4]
    ],
    B3: [
      [0, 77, 4], [4, 81, 2], [6, 84, 4], [10, 81, 2], [12, 79, 4],
      [16, 79, 4], [20, 76, 2], [22, 84, 4], [26, 79, 2], [28, 76, 4],
      [32, 77, 4], [36, 74, 2], [38, 81, 4], [42, 77, 2], [44, 74, 4],
      [48, 74, 4], [52, 77, 2], [54, 82, 6], [60, 77, 4]
    ],
    B4: [
      [0, 82, 4], [4, 77, 2], [6, 74, 2], [8, 77, 4], [12, 82, 4],
      [16, 79, 4], [20, 84, 2], [22, 79, 2], [24, 76, 4], [28, 79, 4],
      [32, 81, 4], [36, 77, 2], [38, 74, 2], [40, 77, 4], [44, 81, 4],
      [48, 76, 4], [52, 73, 2], [54, 76, 2], [56, 81, 6], [62, 76, 2]
    ],
    C1: [
      [0, 74, 2], [2, 77, 2], [4, 82, 6], [10, 81, 2], [12, 79, 4],
      [16, 76, 2], [18, 79, 2], [20, 84, 6], [26, 82, 2], [28, 79, 4],
      [32, 77, 2], [34, 81, 2], [36, 86, 6], [42, 84, 2], [44, 81, 4],
      [48, 81, 2], [50, 84, 2], [52, 89, 6], [58, 84, 2], [60, 81, 4]
    ],
    C2: [
      [0, 82, 4], [4, 77, 2], [6, 74, 2], [8, 77, 4], [12, 82, 4],
      [16, 84, 4], [20, 79, 2], [22, 76, 2], [24, 79, 4], [28, 84, 4],
      [32, 86, 4], [36, 81, 2], [38, 77, 2], [40, 81, 4], [44, 86, 4],
      [48, 84, 4], [52, 81, 2], [54, 84, 2], [56, 89, 8]
    ],
    C3: [
      [0, 74, 2], [2, 77, 2], [4, 82, 6], [10, 81, 2], [12, 79, 4],
      [16, 76, 2], [18, 79, 2], [20, 84, 6], [26, 82, 2], [28, 79, 4],
      [32, 81, 2], [34, 84, 2], [36, 89, 6], [42, 86, 2], [44, 84, 4],
      [48, 76, 2], [50, 73, 2], [52, 81, 4], [56, 85, 4], [60, 81, 4]
    ],
    C4: [
      [0, 82, 4], [4, 86, 2], [6, 82, 2], [8, 77, 4], [12, 82, 4],
      [16, 84, 4], [20, 88, 2], [22, 84, 2], [24, 79, 4], [28, 84, 4],
      [32, 81, 4], [36, 84, 2], [38, 89, 4], [42, 84, 2], [44, 81, 4],
      [48, 85, 4], [52, 81, 2], [54, 76, 2], [56, 85, 4], [60, 81, 4]
    ],
    D1: [
      [0, 81, 8], [8, 77, 4], [12, 74, 4],
      [16, 76, 8], [24, 77, 8],
      [32, 74, 8], [40, 77, 4], [44, 81, 4],
      [48, 84, 8], [56, 81, 8]
    ],
    D2: [
      [0, 82, 6], [6, 81, 2], [8, 77, 8],
      [16, 79, 6], [22, 84, 2], [24, 79, 8],
      [32, 81, 6], [38, 76, 2], [40, 74, 8],
      [48, 73, 4], [52, 76, 4], [56, 81, 4], [60, 76, 4]
    ],
    E1: [
      [0, 74, 6], [6, 76, 2], [8, 77, 8],
      [16, 79, 6], [22, 83, 2], [24, 79, 8],
      [32, 81, 6], [38, 84, 2], [40, 81, 8],
      [48, 79, 6], [54, 84, 2], [56, 86, 8]
    ],
    E2: [
      [0, 77, 4], [4, 81, 4], [8, 84, 4], [12, 81, 4],
      [16, 83, 4], [20, 79, 4], [24, 74, 4], [28, 79, 4],
      [32, 84, 4], [36, 81, 4], [40, 88, 4], [44, 84, 4],
      [48, 86, 4], [52, 84, 4], [56, 79, 4], [60, 74, 4]
    ],
    F1: [
      [0, 81, 4], [4, 84, 2], [6, 86, 2], [8, 81, 4], [12, 77, 4],
      [16, 81, 4], [20, 84, 2], [22, 86, 2], [24, 84, 4], [28, 81, 4],
      [32, 82, 4], [36, 86, 2], [38, 89, 2], [40, 86, 4], [44, 82, 4],
      [48, 84, 4], [52, 88, 2], [54, 91, 2], [56, 88, 4], [60, 84, 4]
    ],
    F2: [
      [0, 81, 4], [4, 84, 2], [6, 86, 2], [8, 81, 4], [12, 77, 4],
      [16, 81, 4], [20, 84, 2], [22, 86, 2], [24, 84, 4], [28, 81, 4],
      [32, 82, 4], [36, 86, 2], [38, 89, 2], [40, 86, 4], [44, 82, 4],
      [48, 85, 4], [52, 81, 2], [54, 76, 2], [56, 81, 4], [60, 85, 4]
    ],
    F3: [
      [0, 86, 4], [4, 84, 2], [6, 81, 2], [8, 77, 4], [12, 81, 4],
      [16, 86, 4], [20, 84, 2], [22, 81, 2], [24, 77, 4], [28, 84, 4],
      [32, 89, 4], [36, 86, 2], [38, 82, 2], [40, 77, 4], [44, 82, 4],
      [48, 88, 4], [52, 84, 2], [54, 79, 2], [56, 84, 4], [60, 88, 4]
    ],
    F4: [
      [0, 86, 4], [4, 84, 2], [6, 81, 2], [8, 77, 4], [12, 81, 4],
      [16, 86, 4], [20, 84, 2], [22, 81, 2], [24, 77, 4], [28, 84, 4],
      [32, 89, 4], [36, 86, 2], [38, 82, 2], [40, 77, 4], [44, 82, 4],
      [48, 85, 4], [52, 81, 2], [54, 76, 2], [56, 81, 4], [60, 85, 4]
    ]
  };

  var PHRASES = [
    // I — Ignition -> Monolith Overdrive (bars 0-15)
    { chords: ['Dm', 'Dm', 'Bb', 'A'], drums: 'ignite', bass: 'B2', bassVel: 0.85, arp: 'wave', arpGain: 0.85, pad: 1.0, energy: 0, crash: 1.0 },
    { chords: PROG.A, drums: 'drive', bass: 'A', arp: 'A', arpGain: 0.95, lead: 'A0', leadGain: 0.95, energy: 1, crash: 0.8, fill: 0.8 },
    { chords: PROG.A, drums: 'drive', bass: 'A', arp: 'A', arpGain: 1.0, lead: 'A', energy: 2, crash: 0.95, fill: 1.0 },
    { chords: PROG.A, drums: 'drive', bass: 'A', arp: 'A', arpGain: 1.05, lead: 'A', leadOct: true, leadSub: true, energy: 3, crash: 0.8, fill: 1.1, toms: true, riser: 0.95 },
    // II — Gravity Loop (bars 16-31)
    { chords: PROG.B1, drums: 'driveB', bass: 'B1', bassVel: 0.95, arp: 'drive', arpGain: 0.9, lead: 'B1', energy: 1, crash: 0.85, fill: 0.7 },
    { chords: PROG.B1, drums: 'driveB', bass: 'B1', arp: 'drive', arpGain: 1.0, lead: 'B2', energy: 2, crash: 0.55, fill: 1.0 },
    { chords: PROG.B2, drums: 'driveB', bass: 'B2', arp: 'spark', arpGain: 0.98, lead: 'B3', energy: 2, crash: 0.8, fill: 0.9 },
    { chords: PROG.B3, drums: 'driveB', bass: 'B2', arp: 'spark', arpGain: 1.05, lead: 'B4', leadOct: true, energy: 3, crash: 0.9, fill: 1.1, toms: true, riser: 0.85 },
    // III — Neon Spire (bars 32-47)
    { chords: PROG.C1, drums: 'spire', bass: 'C', arp: 'gallop', arpGain: 0.95, lead: 'C1', energy: 2, crash: 1.0, fill: 0.8 },
    { chords: PROG.C1, drums: 'spire', bass: 'C', arp: 'gallop', arpGain: 1.0, lead: 'C2', energy: 2, crash: 0.6, fill: 1.0 },
    { chords: PROG.C2, drums: 'spire', bass: 'C', arp: 'wave', arpGain: 1.0, lead: 'C3', leadSub: true, energy: 2, crash: 0.8, fill: 1.0 },
    { chords: PROG.C2, drums: 'spire', bass: 'C', arp: 'gallop', arpGain: 1.05, lead: 'C4', leadOct: true, leadFifth: true, energy: 3, crash: 1.0, fill: 1.15, toms: true, riser: 1.0 },
    // IV — The Long Drop (bars 48-55)
    { chords: ['Dm9', 'Dm9', 'Bbmaj7', 'Bbmaj7'], drums: 'air', bass: 'sub', bassVel: 0.9, arp: 'bells', arpGain: 0.62, pad: 1.15, lead: 'D1', leadGain: 0.86, energy: 0, crash: 0.5 },
    { chords: ['Bb', 'C', 'A7sus', 'A'], drums: 'climb', bass: 'sub', bassVel: 0.95, arp: 'bells', arpGain: 0.8, pad: 1.05, lead: 'D2', leadGain: 0.9, energy: 1, crash: 0.4, fill: 1.05, riser: 1.15 },
    // V — Afterglow (bars 56-71)
    { chords: PROG.E1, drums: 'half', bass: 'E', bassVel: 0.92, arp: 'bells', arpGain: 0.85, pad: 1.05, lead: 'E1', leadGain: 0.9, energy: 1, crash: 0.6 },
    { chords: PROG.E1, drums: 'half', bass: 'E', arp: 'spark', arpGain: 0.9, pad: 1.0, lead: 'E2', leadGain: 0.9, leadSub: true, energy: 2, crash: 0.45 },
    { chords: PROG.E1, drums: 'half', bass: 'E', arp: 'bells', arpGain: 0.95, pad: 1.0, lead: 'E1', leadGain: 0.92, leadOct: true, energy: 2, crash: 0.7 },
    { chords: PROG.E1, drums: 'half', bass: 'E', arp: 'spark', arpGain: 1.0, pad: 1.0, lead: 'E2', leadGain: 0.95, leadOct: true, leadSub: true, energy: 3, crash: 0.7, fill: 1.0, riser: 0.9 },
    // VI — Ascend (bars 72-87)
    { chords: PROG.F1, drums: 'spire', bass: 'F', arp: 'gallop', arpGain: 0.98, lead: 'F1', energy: 2, crash: 1.0, fill: 0.85 },
    { chords: PROG.F1, drums: 'spire', bass: 'F', arp: 'gallop', arpGain: 1.05, lead: 'F3', leadSub: true, energy: 3, crash: 0.75, fill: 1.05 },
    { chords: PROG.F2, drums: 'spire', bass: 'F', arp: 'drive', arpGain: 1.02, lead: 'F2', energy: 2, crash: 0.9, fill: 0.95 },
    { chords: PROG.F2, drums: 'spire', bass: 'F', arp: 'drive', arpGain: 1.08, lead: 'F4', leadOct: true, leadFifth: true, energy: 3, crash: 1.0, fill: 1.2, toms: true, riser: 1.1 },
    // VII — Overdrive Finale; last 8 bars lift a whole tone into E minor (bars 88-103)
    { chords: PROG.A, drums: 'reprise', bass: 'A', arp: 'A', arpGain: 1.05, lead: 'A', energy: 2, crash: 1.0, fill: 0.9 },
    { chords: PROG.A, drums: 'reprise', bass: 'A', arp: 'A', arpGain: 1.1, lead: 'A0', leadOct: true, leadSub: true, energy: 3, crash: 0.75, fill: 1.1, riser: 0.7 },
    { chords: PROG.A, key: 2, drums: 'reprise', bass: 'A', arp: 'A', arpGain: 1.1, lead: 'A', leadFifth: true, energy: 3, crash: 1.0, fill: 1.0 },
    { chords: PROG.A, key: 2, drums: 'reprise', bass: 'A', arp: 'A', arpGain: 1.15, lead: 'A', leadOct: true, leadSub: true, leadFifth: true, energy: 3, crash: 1.0, fill: 1.25, toms: true, riser: 1.25 },
    // VIII — Coda & hand-off (bars 104-119)
    { chords: ['Dm', 'Bb', 'Gm', 'A'], drums: 'air', bass: 'sub', bassVel: 0.95, arp: 'bells', arpGain: 0.7, pad: 1.15, lead: 'A0', leadGain: 0.86, energy: 0, crash: 0.65 },
    { chords: ['Dm', 'Bb', 'Gm', 'A'], drums: 'climb', bass: 'sub', bassVel: 0.95, arp: 'drive', arpGain: 0.8, pad: 1.05, lead: 'A0', leadGain: 0.9, energy: 1, crash: 0.4, fill: 1.0, riser: 1.05 },
    { chords: PROG.A, drums: 'drive', bass: 'A', arp: 'A', arpGain: 1.0, lead: 'A', energy: 2, crash: 0.9, fill: 1.0 },
    { chords: PROG.A, drums: 'drive', bass: 'A', arp: 'A', arpGain: 1.05, lead: 'A', leadOct: true, energy: 3, crash: 0.9, fill: 1.15, toms: true, riser: 1.05 }
  ];
  var PHRASE_COUNT = PHRASES.length;
  var LOOP_STEPS = PHRASE_COUNT * 64;

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function mod(n, m) { return ((n % m) + m) % m; }

  function panTo(c, dest, pan) {
    if (pan && typeof c.createStereoPanner === 'function') {
      var p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(dest);
      return p;
    }
    return dest;
  }

  function distCurve(amount, n) {
    var curve = new Float32Array(n);
    var k = amount;
    var norm = Math.tanh(k);
    for (var i = 0; i < n; i += 1) {
      var x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * k) / norm;
    }
    return curve;
  }

  function mNoise(eng, t, dur, vol, type, f0, f1, q, pan, dest) {
    var c = ctx;
    var src = c.createBufferSource();
    src.buffer = eng.noise;
    src.loop = true;
    var fl = c.createBiquadFilter();
    fl.type = type || 'highpass';
    fl.Q.value = q || 0.7;
    fl.frequency.setValueAtTime(Math.max(30, f0), t);
    if (f1) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    var g = c.createGain();
    var atk = Math.min(0.012, dur * 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(panTo(c, dest || eng.sum, pan));
    src.start(t, Math.random() * 0.6);
    src.stop(t + dur + 0.03);
  }

  function pump(eng, t, low, high, rel) {
    var dl = eng.duckLow.gain;
    var dh = eng.duck.gain;
    dl.cancelScheduledValues(t);
    dh.cancelScheduledValues(t);
    dl.setValueAtTime(low, t);
    dl.setValueAtTime(low, t + 0.02);
    dl.linearRampToValueAtTime(1, t + rel);
    dh.setValueAtTime(high, t);
    dh.setValueAtTime(high, t + 0.02);
    dh.linearRampToValueAtTime(1, t + rel * 0.9);
  }

  function mKick(eng, t, vel) {
    var c = ctx;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(210, t);
    o.frequency.exponentialRampToValueAtTime(58, t + 0.075);
    o.frequency.exponentialRampToValueAtTime(43, t + 0.25);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(1.05 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.42 * vel, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.31);
    o.connect(g);
    g.connect(eng.drums);
    o.start(t);
    o.stop(t + 0.34);
    // click transient + mid thump so the kick punches through the distorted bass
    mNoise(eng, t, 0.024, 0.2 * vel, 'highpass', 3200, 2200, 0.9, 0, eng.drums);
    var ck = c.createOscillator();
    var cg = c.createGain();
    ck.type = 'triangle';
    ck.frequency.setValueAtTime(155, t);
    ck.frequency.exponentialRampToValueAtTime(70, t + 0.045);
    cg.gain.setValueAtTime(0.0001, t);
    cg.gain.exponentialRampToValueAtTime(0.38 * vel, t + 0.003);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    ck.connect(cg);
    cg.connect(eng.drums);
    ck.start(t);
    ck.stop(t + 0.08);
  }

  function mClap(eng, t, vel) {
    mNoise(eng, t, 0.035, 0.15 * vel, 'bandpass', 1500, 1000, 1.1, -0.08, eng.drums);
    mNoise(eng, t + 0.018, 0.035, 0.14 * vel, 'bandpass', 1650, 1100, 1.1, 0.08, eng.drums);
    mNoise(eng, t + 0.036, 0.16, 0.2 * vel, 'bandpass', 1700, 900, 0.9, 0, eng.drums);
  }

  function mSnare(eng, t, vel) {
    var c = ctx;
    mNoise(eng, t, 0.2, 0.3 * vel, 'bandpass', 2100, 900, 0.72, 0.05, eng.drums);
    mNoise(eng, t, 0.1, 0.15 * vel, 'highpass', 4500, 6500, 0.7, -0.12, eng.drums);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(138, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.24 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    o.connect(g);
    g.connect(eng.drums);
    o.start(t);
    o.stop(t + 0.15);
  }

  function mHat(eng, t, vel, open, pan) {
    if (open) mNoise(eng, t, 0.18, 0.125 * vel, 'highpass', 7600, 9200, 0.7, pan, eng.drums);
    else mNoise(eng, t, 0.04, 0.07 * vel, 'highpass', 8600, 8200, 0.7, pan, eng.drums);
  }

  function mTom(eng, t, freq, vel) {
    var c = ctx;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.16);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.46 * vel, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g);
    g.connect(eng.drums);
    o.start(t);
    o.stop(t + 0.22);
    mNoise(eng, t, 0.035, 0.05 * vel, 'bandpass', 900, 500, 0.8, 0, eng.drums);
  }

  function mCrash(eng, t, vel) {
    mNoise(eng, t, 0.85, 0.105 * vel, 'highpass', 5200, 6800, 0.6, -0.15, eng.drums);
    mNoise(eng, t, 0.55, 0.075 * vel, 'bandpass', 7600, 5200, 0.8, 0.2, eng.drums);
  }

  // layered overdrive bass: pure sub sine + detuned saw/square growl -> shaper
  function mBass(eng, t, midi, dur, vel) {
    var c = ctx;
    var f = mtof(midi);
    var stopT = t + dur + 0.07;

    var sub = c.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(f, t);
    var subG = c.createGain();
    subG.gain.setValueAtTime(0.0001, t);
    subG.gain.exponentialRampToValueAtTime(0.44 * vel, t + 0.008);
    subG.gain.setValueAtTime(0.44 * vel, t + Math.max(0.02, dur * 0.7));
    subG.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    sub.connect(subG);
    subG.connect(eng.bassMix);

    var o1 = c.createOscillator();
    var o2 = c.createOscillator();
    var o3 = c.createOscillator();
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o3.type = 'square';
    o1.frequency.setValueAtTime(f, t);
    o2.frequency.setValueAtTime(f, t);
    o3.frequency.setValueAtTime(f, t);
    o1.detune.value = 9;
    o2.detune.value = -9;
    o3.detune.value = 4;
    var m1 = c.createGain(); m1.gain.value = 0.5;
    var m2 = c.createGain(); m2.gain.value = 0.5;
    var m3 = c.createGain(); m3.gain.value = 0.24;
    var fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 7;
    fl.frequency.setValueAtTime(250, t);
    fl.frequency.exponentialRampToValueAtTime(2500, t + 0.022);
    fl.frequency.exponentialRampToValueAtTime(540, t + 0.1);
    fl.frequency.exponentialRampToValueAtTime(380, t + Math.max(0.12, dur));
    var vca = c.createGain();
    vca.gain.setValueAtTime(0.0001, t);
    vca.gain.exponentialRampToValueAtTime(0.86 * vel, t + 0.006);
    vca.gain.setValueAtTime(0.86 * vel, t + Math.max(0.03, dur * 0.62));
    vca.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.015);
    o1.connect(m1); o2.connect(m2); o3.connect(m3);
    m1.connect(fl); m2.connect(fl); m3.connect(fl);
    fl.connect(vca);
    vca.connect(eng.bassPre);

    o1.start(t); o2.start(t); o3.start(t); sub.start(t);
    o1.stop(stopT); o2.stop(stopT); o3.stop(stopT); sub.stop(stopT);
  }

  function mPad(eng, t, midis, dur, vel) {
    var c = ctx;
    for (var n = 0; n < midis.length; n += 1) {
      var f = mtof(midis[n]);
      var pan = (n % 2 ? 1 : -1) * (0.28 + (n % 3) * 0.08);
      var g = c.createGain();
      var atk = 0.36;
      var rel = 0.52;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.04 * vel, t + atk);
      g.gain.setValueAtTime(0.04 * vel, t + dur - 0.05);
      g.gain.linearRampToValueAtTime(0.0001, t + dur + rel);
      g.connect(panTo(c, eng.padFilter, pan));
      for (var k = 0; k < 2; k += 1) {
        var o = c.createOscillator();
        o.type = k === 0 ? 'sawtooth' : 'triangle';
        o.frequency.setValueAtTime(f * (k === 0 ? 1 : 0.5), t);
        o.detune.value = (k === 0 ? 8 : -6) * (n % 2 ? 1 : -1);
        o.connect(g);
        o.start(t);
        o.stop(t + dur + rel + 0.06);
      }
    }
  }

  function mArp(eng, t, midi, vel, pan) {
    var c = ctx;
    var f = mtof(midi);
    var o = c.createOscillator();
    var o2 = c.createOscillator();
    o.type = 'sawtooth';
    o2.type = 'square';
    o.frequency.setValueAtTime(f, t);
    o2.frequency.setValueAtTime(f * 1.003, t);
    var g2 = c.createGain();
    g2.gain.value = 0.35;
    var fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 3.2;
    fl.frequency.setValueAtTime(700, t);
    fl.frequency.exponentialRampToValueAtTime(4800, t + 0.012);
    fl.frequency.exponentialRampToValueAtTime(950, t + 0.19);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07 * vel, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(fl);
    o2.connect(g2);
    g2.connect(fl);
    fl.connect(g);
    g.connect(panTo(c, eng.arpBus, pan));
    o.start(t);
    o2.start(t);
    o.stop(t + 0.25);
    o2.stop(t + 0.25);
  }

  // glassy FM lead: sine carrier with a decaying x2 modulator + soft sub triangle
  function mLead(eng, t, midi, dur, vel, pan) {
    var c = ctx;
    var f = mtof(midi);
    var hold = Math.max(0.1, dur);
    var carrier = c.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(f, t);
    var modOsc = c.createOscillator();
    modOsc.type = 'sine';
    modOsc.frequency.setValueAtTime(f * 2, t);
    var modG = c.createGain();
    modG.gain.setValueAtTime(f * 1.4, t);
    modG.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.22), t + Math.min(0.6, hold + 0.15));
    modOsc.connect(modG);
    modG.connect(carrier.frequency);
    var sub = c.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(f * 0.5, t);
    var subG = c.createGain();
    subG.gain.value = 0.35;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.105 * vel, t + 0.03);
    g.gain.linearRampToValueAtTime(0.072 * vel, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.22);
    carrier.connect(g);
    sub.connect(subG);
    subG.connect(g);
    g.connect(panTo(c, eng.leadBus, pan || 0));
    var end = t + hold + 0.27;
    carrier.start(t);
    modOsc.start(t);
    sub.start(t);
    carrier.stop(end);
    modOsc.stop(end);
    sub.stop(end);
  }

  // supersaw chord stab: detuned saw pairs with a snappy filter envelope
  function mStab(eng, t, midis, dur, vel) {
    var c = ctx;
    for (var n = 0; n < midis.length; n += 1) {
      var f = mtof(midis[n]);
      for (var k = 0; k < 2; k += 1) {
        var o = c.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(f * (k ? 1.006 : 0.994), t);
        var fl = c.createBiquadFilter();
        fl.type = 'lowpass';
        fl.Q.value = 2.4;
        fl.frequency.setValueAtTime(700, t);
        fl.frequency.exponentialRampToValueAtTime(4600, t + 0.014);
        fl.frequency.exponentialRampToValueAtTime(900, t + dur);
        var g = c.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.032 * vel, t + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(fl);
        fl.connect(g);
        g.connect(panTo(c, eng.stabBus, (n % 2 ? 1 : -1) * 0.35));
        o.start(t);
        o.stop(t + dur + 0.03);
      }
    }
  }

  function mImpact(eng, t, vel) {
    var c = ctx;
    var v = vel === undefined ? 1 : vel;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(104, t);
    o.frequency.exponentialRampToValueAtTime(32, t + 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.46 * v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
    o.connect(g);
    g.connect(eng.sum);
    o.start(t);
    o.stop(t + 0.74);
    mNoise(eng, t, 0.55, 0.075 * v, 'highpass', 3200, 5000, 0.6, 0, eng.drums);
  }

  function mRiser(eng, t, dur, vel) {
    var c = ctx;
    var v = vel === undefined ? 1 : vel;
    var src = c.createBufferSource();
    src.buffer = eng.noise;
    src.loop = true;
    var fl = c.createBiquadFilter();
    fl.type = 'bandpass';
    fl.Q.value = 1.5;
    fl.frequency.setValueAtTime(240, t);
    fl.frequency.exponentialRampToValueAtTime(6400, t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.105 * v, t + dur * 0.92);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(eng.sum);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  // One-off "boot-up" flourish that only fires on step 0 of a freshly started engine.
  // It gives every match the exact same unmistakable opening signature.
  function mIgnite(eng, t) {
    var c = ctx;
    var o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(440, t + 0.16);
    o.frequency.exponentialRampToValueAtTime(880, t + 0.3);
    var fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.Q.value = 3.2;
    fl.frequency.setValueAtTime(380, t);
    fl.frequency.exponentialRampToValueAtTime(4800, t + 0.3);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.055, t + 0.17);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    o.connect(fl);
    fl.connect(g);
    g.connect(eng.sum);
    o.start(t);
    o.stop(t + 0.38);
    // bright in-key chime (D6) marking the top of the track
    var ch = c.createOscillator();
    ch.type = 'triangle';
    ch.frequency.setValueAtTime(1174.66, t + 0.05);
    var cg = c.createGain();
    cg.gain.setValueAtTime(0.0001, t + 0.05);
    cg.gain.exponentialRampToValueAtTime(0.045, t + 0.068);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
    ch.connect(cg);
    cg.connect(eng.leadBus);
    ch.start(t + 0.05);
    ch.stop(t + 0.48);
  }

  // pure sub/triangle bass for breakdowns and the Afterglow section (bypasses the overdrive)
  function mSub(eng, t, midi, dur, vel) {
    var c = ctx;
    var f = mtof(midi);
    var o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    var o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f * 2, t);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.34 * vel, t + 0.05);
    g.gain.setValueAtTime(0.34 * vel, t + Math.max(0.08, dur * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.28);
    var g2 = c.createGain();
    g2.gain.value = 0.16;
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(eng.bassMix);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.34); o2.stop(t + dur + 0.34);
  }

  // crisp rim click for the two-step Gravity Loop and half-time sections
  function mRim(eng, t, vel, pan) {
    var c = ctx;
    var o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(840, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.03);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.13 * vel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    o.connect(g);
    g.connect(panTo(c, eng.drums, pan || 0));
    o.start(t);
    o.stop(t + 0.07);
    mNoise(eng, t, 0.028, 0.085 * vel, 'bandpass', 2500, 1900, 1.4, pan || 0, eng.drums);
  }

  // slow filtered noise swell: the "breathing tower" air in airy sections
  function mAir(eng, t, dur, vol) {
    var c = ctx;
    var src = c.createBufferSource();
    src.buffer = eng.noise;
    src.loop = true;
    var fl = c.createBiquadFilter();
    fl.type = 'bandpass';
    fl.Q.value = 0.9;
    fl.frequency.setValueAtTime(260, t);
    fl.frequency.exponentialRampToValueAtTime(1900, t + dur * 0.62);
    fl.frequency.exponentialRampToValueAtTime(520, t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    src.connect(fl);
    fl.connect(g);
    g.connect(eng.sum);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  function fillRoll(eng, P, bar, i, t) {
    if (bar !== 3 || !P.fill) return;
    var amt = P.fill;
    if (i >= 12) mSnare(eng, t + STEP_DUR * 0.5, (0.32 + (i - 12) * 0.1) * amt);
    if (P.energy >= 2 && i >= 12) mSnare(eng, t + STEP_DUR * 0.25, (0.2 + (i - 12) * 0.05) * amt);
    if (P.toms && i >= 8) {
      var tf = [0, 1, 2, 0, 1, 2, 1, 0][i - 8];
      mTom(eng, t, [210, 165, 126][tf], (0.55 + (i - 8) * 0.06) * amt);
      mSnare(eng, t + STEP_DUR * 0.5, (0.3 + (i - 8) * 0.08) * amt);
    }
  }

  function scheduleMusicStep(eng, step, t) {
    var s = mod(step, 64);
    var bar = Math.floor(s / 16);
    var i = s % 16;
    var pIdx = mod(Math.floor(step / 64), PHRASE_COUNT);
    var P = PHRASES[pIdx];
    var energy = P.energy || 0;
    var hot = energy >= 2;
    var maxed = energy >= 3;
    var key = P.key || 0;
    var style = P.drums || 'drive';
    var chord = CHORDS[P.chords[bar]];
    var lastBar = bar === 3;
    var pad = [];
    for (var pn = 0; pn < chord.pad.length; pn += 1) pad.push(chord.pad[pn] + key);

    // ---- drums: one groove vocabulary per movement, fills at every phrase end
    if (style === 'ignite') {
      // opening groove: four-on-the-floor with hats, snare joins in the second bar
      if (i % 4 === 0) { mKick(eng, t, 1); pump(eng, t, 0.4, 0.58, 0.25); }
      else if (lastBar && i === 14) { mKick(eng, t, 0.6); pump(eng, t, 0.68, 0.8, 0.13); }
      if (i % 4 === 2) mHat(eng, t, 0.9, true, 0.24);
      else if (i % 2 === 1) mHat(eng, t, 0.52, false, -0.26);
      else mHat(eng, t, 0.64, false, 0.12);
      if ((i === 4 || i === 12) && bar >= 1) {
        mSnare(eng, t, bar >= 2 ? 0.95 : 0.72);
        if (bar >= 2) mClap(eng, t, 0.72);
      }
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'drive') {
      // main groove: four-on-the-floor, ghost pickups, 16th hats, snare + clap
      if (i % 4 === 0) { mKick(eng, t, 1); pump(eng, t, hot ? 0.34 : 0.38, hot ? 0.5 : 0.56, 0.25); }
      else if ((energy >= 1 && i === 14) || (hot && i === 10) || (maxed && i === 6)) {
        mKick(eng, t, 0.6);
        pump(eng, t, 0.68, 0.8, 0.13);
      }
      if (maxed && lastBar && i >= 12 && i % 2 === 0) mKick(eng, t, 0.42);
      if (i % 4 === 2) mHat(eng, t, 1.0, true, 0.24);
      else if (i % 2 === 1) mHat(eng, t, 0.62, false, -0.26);
      else mHat(eng, t, hot ? 0.74 : 0.6, false, 0.12);
      if (energy >= 1 && i % 2 === 1) mHat(eng, t + STEP_DUR * 0.5, 0.36, false, -0.34);
      if (hot && i % 2 === 0) mHat(eng, t + STEP_DUR * 0.25, 0.22, false, 0.36);
      if (i === 4 || i === 12) {
        mSnare(eng, t, 1);
        if (hot) mClap(eng, t, 0.9);
      }
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'driveB') {
      // Gravity Loop: syncopated two-step kick, open hat on the "and" of 3, rim answers
      if (i === 0 || i === 8) { mKick(eng, t, 1); pump(eng, t, 0.34, 0.5, 0.24); }
      else if (i === 6 && energy >= 1) { mKick(eng, t, 0.62); pump(eng, t, 0.68, 0.8, 0.12); }
      else if (i === 14 && energy >= 2) { mKick(eng, t, 0.58); pump(eng, t, 0.68, 0.8, 0.12); }
      else if (i === 3 && maxed) { mKick(eng, t, 0.42); pump(eng, t, 0.76, 0.86, 0.1); }
      if (i === 10) mHat(eng, t, 0.88, true, -0.2);
      else if (i % 2 === 0) mHat(eng, t, i % 4 === 0 ? 0.72 : 0.6, false, 0.14);
      else mHat(eng, t, 0.46, false, -0.28);
      if (hot && i % 2 === 0) mHat(eng, t + STEP_DUR * 0.25, 0.2, false, 0.36);
      if (i === 4 || i === 12) {
        mSnare(eng, t, 1);
        if (hot) mClap(eng, t, 0.86);
      }
      if (i === 7 || i === 15) mRim(eng, t, hot ? 0.9 : 0.72, i === 7 ? -0.3 : 0.3);
      if (i === 2) mRim(eng, t, 0.42, 0.18);
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'spire') {
      // Neon Spire / Ascend: driving four-on-the-floor with offbeat fills and claps
      if (i % 4 === 0) { mKick(eng, t, 1); pump(eng, t, hot ? 0.34 : 0.38, hot ? 0.5 : 0.56, 0.24); }
      else if (i === 10 || (i === 14 && energy >= 2) || (i === 6 && maxed)) {
        mKick(eng, t, 0.6);
        pump(eng, t, 0.68, 0.8, 0.13);
      }
      if (i % 4 === 2 || (maxed && i === 15)) mHat(eng, t, 1.0, true, 0.24);
      else if (i % 2 === 1) mHat(eng, t, 0.6, false, -0.26);
      else mHat(eng, t, 0.74, false, 0.12);
      if (i % 2 === 0) mHat(eng, t + STEP_DUR * 0.25, maxed ? 0.26 : 0.2, false, 0.36);
      if (i === 4 || i === 12) {
        mSnare(eng, t, 1);
        mClap(eng, t, 0.86);
      }
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'reprise') {
      // Overdrive Finale: densest groove, ghost kicks on every offbeat, claps + rim
      if (i % 4 === 0) { mKick(eng, t, 1); pump(eng, t, 0.33, 0.48, 0.24); }
      else if (i === 6 || i === 10 || i === 14) {
        mKick(eng, t, 0.58);
        pump(eng, t, 0.68, 0.8, 0.12);
      }
      if (i % 4 === 2 || i === 15) mHat(eng, t, 1.05, true, 0.24);
      else if (i % 2 === 1) mHat(eng, t, 0.64, false, -0.26);
      else mHat(eng, t, 0.76, false, 0.12);
      if (i % 2 === 0) mHat(eng, t + STEP_DUR * 0.25, 0.24, false, 0.36);
      if (i === 4 || i === 12) {
        mSnare(eng, t, 1);
        mClap(eng, t, 0.95);
      }
      if (i === 3 || i === 11) mRim(eng, t, 0.55, i === 3 ? -0.3 : 0.3);
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'half') {
      // Afterglow: half-time kick, backbeat on step 8, rim ticks and open hat lift
      if (i === 0) { mKick(eng, t, 0.95); pump(eng, t, 0.42, 0.58, 0.3); }
      else if (i === 10) { mKick(eng, t, 0.55); pump(eng, t, 0.72, 0.84, 0.16); }
      else if (hot && i === 6) { mKick(eng, t, 0.38); pump(eng, t, 0.82, 0.9, 0.1); }
      if (i === 8) {
        mSnare(eng, t, 0.85);
        if (energy >= 2) mClap(eng, t, 0.8);
      }
      if (i === 14) mHat(eng, t, 0.8, true, 0.22);
      else if (i % 4 === 2) mHat(eng, t, 0.62, false, 0.12);
      else if (i % 2 === 1) mHat(eng, t, 0.4, false, -0.24);
      else mHat(eng, t, 0.5, false, 0.1);
      if (hot && i % 2 === 0) mHat(eng, t + STEP_DUR * 0.5, 0.2, false, 0.32);
      if (i === 4 || i === 12) mRim(eng, t, 0.72, i === 4 ? -0.28 : 0.28);
      fillRoll(eng, P, bar, i, t);
    } else if (style === 'air') {
      // The Long Drop: heartbeat kick, barely-there hats, air noise handles the rest
      if (i === 0) { mKick(eng, t, 0.42); pump(eng, t, 0.62, 0.78, 0.32); }
      if (i === 8 && bar >= 2) mHat(eng, t, 0.5, true, 0.2);
      if (bar >= 1 && i === 4) mRim(eng, t, 0.38, -0.25);
    } else if (style === 'climb') {
      // build-up: heartbeat in bars 1-2, four-on-the-floor + snare roll in bars 3-4
      if (bar < 2) {
        if (i === 0) { mKick(eng, t, 0.72); pump(eng, t, 0.48, 0.64, 0.28); }
        if (i === 8) { mKick(eng, t, 0.46); pump(eng, t, 0.72, 0.84, 0.16); }
        if (i % 4 === 2) mHat(eng, t, 0.55, false, 0.16);
        if (i === 4) mRim(eng, t, 0.55, -0.25);
      } else {
        if (i % 4 === 0) {
          mKick(eng, t, 0.92);
          pump(eng, t, bar === 2 ? 0.46 : 0.38, bar === 2 ? 0.62 : 0.52, 0.24);
        }
        if (i % 4 === 2) mHat(eng, t, bar === 2 ? 0.72 : 0.9, true, 0.22);
        else if (i % 2 === 1) mHat(eng, t, 0.48, false, -0.24);
        else mHat(eng, t, 0.58, false, 0.12);
        if (i === 4 || i === 12) mSnare(eng, t, bar === 2 ? 0.6 : 0.85);
        if (bar === 3 && i >= 8) {
          mSnare(eng, t, 0.3 + (i - 8) * 0.065);
          mSnare(eng, t + STEP_DUR * 0.5, 0.2 + (i - 8) * 0.045);
        }
      }
    }

    // ---- pads: one wide chord per bar, plus high shimmer once the energy lifts
    if (i === 0) {
      mPad(eng, t, pad, STEP_DUR * 16, P.pad || 0.95);
      if (hot) {
        mPad(eng, t, [pad[pad.length - 2] + 12, pad[pad.length - 1] + 12], STEP_DUR * 16, 0.44);
      }
      if (style === 'air' || style === 'climb' || style === 'half') {
        mAir(eng, t, STEP_DUR * 48, style === 'air' ? 0.046 : 0.028);
      }
    }

    // ---- supersaw chord stabs (left out of airy breakdown bars)
    if (style !== 'air' && style !== 'climb' && !(style === 'half' && energy < 2)) {
      var stab = [];
      for (var sn = 0; sn < pad.length; sn += 1) stab.push(pad[sn] + 12);
      var sg = P.stab || 0.9;
      if (i === 0) mStab(eng, t, stab, 0.24, sg + energy * 0.04);
      else if (i === 6 && energy >= 1) mStab(eng, t, stab, 0.17, 0.58 + energy * 0.05);
      else if (i === 10 && hot) mStab(eng, t, stab, 0.15, 0.56);
      else if (i === 14 && maxed) mStab(eng, t, stab, 0.15, 0.6);
    }

    // ---- bass: legacy overdrive groove for the main theme, safe interval grooves elsewhere
    if (P.bass === 'sub') {
      var bvSub = P.bassVel || 0.95;
      if (i === 0) mSub(eng, t, chord.root + key, STEP_DUR * 10, bvSub * 0.95);
      else if (i === 8) mSub(eng, t, chord.root + key + 7, STEP_DUR * 6, bvSub * 0.62);
      if (style === 'climb' && bar >= 2 && i % 4 === 0) {
        mBass(eng, t, chord.root + key + (i === 0 ? 0 : 12), STEP_DUR * 0.9, 0.7);
      }
    } else if (P.bass === 'A') {
      var bpat = BASS_PAT[bar];
      mBass(eng, t, chord.root + key + bpat[i], STEP_DUR * (i % 4 === 0 ? 1.0 : 0.86),
        (i % 4 === 0 ? 1 : (i % 4 === 2 ? 0.94 : 0.82)) * (P.bassVel || 1));
    } else if (P.bass) {
      var row = BASS_ROWS[P.bass] && BASS_ROWS[P.bass][bar];
      var bev = row ? row[i] : null;
      if (bev) {
        var bdur = STEP_DUR * bev.d * 0.94;
        var bvv = (i % 4 === 0 ? 1.0 : (i % 4 === 2 ? 0.92 : 0.82)) * (P.bassVel || 1);
        mBass(eng, t, chord.root + key + bev.n, bdur, bvv);
      }
    }

    // ---- delayed arps: legacy hook arp for the main theme, chord pools for the rest
    if (P.arp) {
      var arpNote = -1;
      var baseGain = P.arpGain || 1;
      var arpPan = Math.sin(i * 1.9 + bar * 0.7 + pIdx * 0.31) * 0.55;
      if (P.arp === 'A') {
        arpNote = ARP_NOTES[bar][i] + key;
      } else {
        var pat = ARP_STYLES[P.arp];
        var ai = pat ? pat[i] : 0;
        if (ai >= 0) {
          var pool = [];
          for (var pn2 = 0; pn2 < pad.length; pn2 += 1) pool.push(pad[pn2] + 12);
          pool.push(pad[0] + 24, pad[1] + 24, pad[2] + 24, pad[3] + 24);
          arpNote = pool[ai % pool.length];
        }
      }
      if (arpNote >= 0) {
        mArp(eng, t, arpNote, ARP_VEL[i] * (0.88 + energy * 0.05) * baseGain, arpPan);
        if ((energy >= 1 && i % 4 === 2) || (maxed && i % 4 === 0)) mArp(eng, t, arpNote + 12, 0.44 * baseGain, -arpPan);
        if (energy >= 2 && i % 2 === 1) mArp(eng, t, arpNote + 7, 0.38 * baseGain, -arpPan * 0.8);
        if (energy >= 3 && i % 4 === 1) mArp(eng, t, arpNote + 12, 0.3 * baseGain, arpPan * 0.6);
      }
      // bell phrases echo odd steps an octave higher with the glassy FM lead voice
      if ((style === 'air' || style === 'half') && P.arp === 'bells' && arpNote >= 0 && i % 2 === 1) {
        mLead(eng, t, arpNote + 12, STEP_DUR * 3.2, 0.26 * baseGain, -arpPan * 0.8);
      }
    }

    // ---- glassy FM lead (+ octave double, sub-octave drive, fifth on peak phrases)
    if (P.lead && LEADS[P.lead]) {
      var memo = LEADS[P.lead];
      var lg = P.leadGain || 1;
      for (var k = 0; k < memo.length; k += 1) {
        var ln = memo[k];
        if (ln[0] !== s) continue;
        var ld = ln[2] * STEP_DUR * 0.94;
        var lv = (0.98 + energy * 0.03) * lg;
        mLead(eng, t, ln[1] + key, ld, lv, 0.14);
        if (P.leadOct) mLead(eng, t, ln[1] + key + 12, ld * 0.94, 0.42 * lg, -0.24);
        if (P.leadSub) mLead(eng, t, ln[1] + key - 12, ld, 0.48 * lg, -0.1);
        if (P.leadFifth && maxed) mLead(eng, t, ln[1] + key + 7, ld * 0.9, 0.3 * lg, 0.3);
      }
    }

    // ---- crashes, impacts, risers and the opening flourish
    if (s === 0) {
      mCrash(eng, t, P.crash === undefined ? 0.72 : P.crash);
      if (pIdx === 0) mImpact(eng, t, 1);
      else if (energy >= 2) mImpact(eng, t, 0.6);
    }
    if (maxed && bar === 2 && i === 0) mCrash(eng, t, 0.55);
    if (s === 48 && P.riser) mRiser(eng, t, STEP_DUR * 16, P.riser * 0.8);
    if (s === 56 && P.fill) mRiser(eng, t, STEP_DUR * 8, 0.55 + 0.35 * P.fill);
    // step 0 only ever happens at the very start of a fresh engine — never on loop wraps
    if (step === 0) mIgnite(eng, t);
  }

  // ------------------------------------------------------------------
  // Menu mix: "MONOLITH (HALF-REMEMBERED)" — the same theme slowed to 66 BPM,
  // drenched in a low-pass "blur", long dotted delay wash and slow filter drift.
  // 32 bars: pad + sub + glass hook, then arps and shimmer bloom in later sections.
  // ------------------------------------------------------------------

  var MENU_BPM = 66;
  var MENU_STEP_DUR = 60 / MENU_BPM / 4;
  var MENU_BARS = 32;
  var MENU_STEPS = MENU_BARS * 16;
  var MENU_GAIN = 0.72;
  var MENU_PROG = ['Dm9', 'Bbmaj7', 'Gm', 'A7sus', 'Dm9', 'Fmaj7', 'Bbmaj7', 'A7sus'];
  var MENU_MELODY = [
    // bars 1-4: the main hook, slowed and hazy (A5 F5 D5 E5 / F5 D5 Bb4 D5 / D5 G5 F5 D5 / E5 D5 A4)
    [0, 81, 6], [6, 77, 2], [8, 74, 6], [14, 76, 2],
    [16, 77, 6], [22, 74, 2], [24, 70, 6], [30, 74, 2],
    [32, 74, 6], [38, 79, 2], [40, 77, 6], [46, 74, 2],
    [48, 76, 6], [54, 74, 2], [56, 69, 8],
    // bars 5-8: it opens upward and drifts back to the tonic colour
    [64, 81, 4], [68, 84, 4], [72, 86, 6], [78, 84, 2],
    [80, 81, 6], [86, 84, 2], [88, 88, 6], [94, 84, 2],
    [96, 82, 6], [102, 86, 2], [104, 89, 6], [110, 86, 2],
    [112, 84, 4], [116, 79, 4], [120, 76, 4], [124, 74, 4]
  ];

  function mMenuPad(eng, t, midis, dur, vel) {
    var c = ctx;
    for (var n = 0; n < midis.length; n += 1) {
      var f = mtof(midis[n]);
      var g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.036 * vel, t + 1.15);
      g.gain.setValueAtTime(0.036 * vel, t + Math.max(1.25, dur - 0.3));
      g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.7);
      g.connect(panTo(c, eng.sum, Math.sin(n * 1.7) * 0.4));
      for (var k = 0; k < 2; k += 1) {
        var o = c.createOscillator();
        o.type = k === 0 ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(f, t);
        o.detune.value = (k === 0 ? 4 : -7) * (n % 2 ? 1 : -1);
        var og = c.createGain();
        og.gain.value = k === 0 ? 0.75 : 0.3;
        o.connect(og);
        og.connect(g);
        o.start(t);
        o.stop(t + dur + 1.8);
      }
    }
  }

  function mMenuBell(eng, t, midi, dur, vel, pan) {
    var c = ctx;
    var f = mtof(midi);
    var hold = Math.max(0.25, dur);
    var carrier = c.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(f, t);
    var mod = c.createOscillator();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(f * 2, t);
    var modG = c.createGain();
    modG.gain.setValueAtTime(f * 1.1, t);
    modG.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.16), t + Math.min(0.7, hold + 0.2));
    mod.connect(modG);
    modG.connect(carrier.frequency);
    var sub = c.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(f * 0.5, t);
    var subG = c.createGain();
    subG.gain.value = 0.24;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.095 * vel, t + 0.045);
    g.gain.linearRampToValueAtTime(0.065 * vel, t + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + hold + 0.9);
    carrier.connect(g);
    sub.connect(subG);
    subG.connect(g);
    g.connect(panTo(c, eng.sum, pan || 0));
    var end = t + hold + 1.0;
    carrier.start(t); mod.start(t); sub.start(t);
    carrier.stop(end); mod.stop(end); sub.stop(end);
  }

  function mMenuBass(eng, t, midi, dur, vel) {
    var c = ctx;
    var f = mtof(midi);
    var o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t);
    var o2 = c.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(f, t);
    var g2 = c.createGain();
    g2.gain.value = 0.3;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.26 * vel, t + 0.08);
    g.gain.setValueAtTime(0.26 * vel, t + Math.max(0.2, dur * 0.6));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(eng.sum);
    o.start(t); o2.start(t);
    o.stop(t + dur + 0.4); o2.stop(t + dur + 0.4);
  }

  function mMenuPluck(eng, t, midi, vel, pan) {
    var c = ctx;
    var f = mtof(midi);
    var o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t);
    var o2 = c.createOscillator();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(f * 2, t);
    var g2 = c.createGain();
    g2.gain.value = 0.22;
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05 * vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    o.connect(g);
    o2.connect(g2);
    g2.connect(g);
    g.connect(panTo(c, eng.sum, pan || 0));
    o.start(t); o2.start(t);
    o.stop(t + 0.7); o2.stop(t + 0.7);
  }

  function mMenuThump(eng, t, vel) {
    var c = ctx;
    var o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(72, t);
    o.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.28 * vel, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g);
    g.connect(eng.sum);
    o.start(t);
    o.stop(t + 0.45);
  }

  function createMenuEngine(c) {
    var out = c.createGain();
    out.gain.setValueAtTime(0.0001, c.currentTime);
    out.gain.exponentialRampToValueAtTime(MENU_GAIN, c.currentTime + 1.8);
    out.connect(master);

    var hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 85;
    hp.Q.value = 0.6;
    hp.connect(out);

    // two-stage low-pass "blur" with slow filter drift
    var blur = c.createBiquadFilter();
    blur.type = 'lowpass';
    blur.frequency.value = 1150;
    blur.Q.value = 0.55;
    blur.connect(hp);
    var blur2 = c.createBiquadFilter();
    blur2.type = 'lowpass';
    blur2.frequency.value = 1900;
    blur2.Q.value = 0.5;
    blur2.connect(blur);

    var sum = c.createGain();
    sum.gain.value = 1;
    sum.connect(blur2);

    var lfo = c.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.055;
    var lfoG = c.createGain();
    lfoG.gain.value = 360;
    lfo.connect(lfoG);
    lfoG.connect(blur.frequency);
    lfo.start();

    // long dotted delay wash: the hazy tail that makes the menu mix "blurred"
    var delay = c.createDelay(2.0);
    delay.delayTime.value = MENU_STEP_DUR * 3;
    var fb = c.createGain();
    fb.gain.value = 0.52;
    var damp = c.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1200;
    damp.Q.value = 0.6;
    var wet = c.createGain();
    wet.gain.value = 0.42;
    sum.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(blur);

    var dlfo = c.createOscillator();
    dlfo.frequency.value = 0.07;
    var dG = c.createGain();
    dG.gain.value = 0.012;
    dlfo.connect(dG);
    dG.connect(delay.delayTime);
    dlfo.start();

    var buf = c.createBuffer(1, Math.floor(c.sampleRate * 1.0), c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

    return {
      out: out, hp: hp, blur: blur, blur2: blur2, sum: sum,
      delay: delay, fb: fb, damp: damp, wet: wet, noise: buf,
      lfo: lfo, dlfo: dlfo, step: 0, nextTime: 0, timer: 0,
      stopped: false, paused: false, menu: true
    };
  }

  function scheduleMenu(eng) {
    if (!eng || eng.stopped || eng.paused || !ctx) return;
    var now = ctx.currentTime;
    if (eng.nextTime < now - 0.2) eng.nextTime = now + 0.05;
    while (eng.nextTime < now + 0.14) {
      scheduleMenuStep(eng, eng.step, eng.nextTime);
      eng.nextTime += MENU_STEP_DUR;
      eng.step += 1;
    }
  }

  function scheduleMenuStep(eng, step, t) {
    var s16 = mod(step, MENU_STEPS);
    var bar = Math.floor(s16 / 16);
    var i = s16 % 16;
    var bar8 = bar % 8;
    var sec = Math.floor(bar / 8); // 0 pad+bells, 1 adds arp + pulse, 2 shimmer, 3 full haze
    var chord = CHORDS[MENU_PROG[bar8]];

    if (i === 0) {
      mMenuPad(eng, t, chord.pad, MENU_STEP_DUR * 16, sec === 0 ? 1.08 : sec === 1 ? 1.18 : sec === 2 ? 1.24 : 1.14);
      if (sec >= 2) {
        mMenuPad(eng, t, [chord.pad[chord.pad.length - 1] + 12, chord.pad[chord.pad.length - 2] + 12], MENU_STEP_DUR * 16, 0.52);
      }
      mMenuBass(eng, t, chord.root, MENU_STEP_DUR * 12, 0.95);
      if (bar8 % 2 === 1) mMenuBass(eng, t + MENU_STEP_DUR * 10, chord.root + 7, MENU_STEP_DUR * 5, 0.6);
      if (sec === 3) mMenuBass(eng, t + MENU_STEP_DUR * 14, chord.root + 12, MENU_STEP_DUR * 3, 0.45);
      if (sec >= 1) mMenuThump(eng, t, sec === 3 ? 0.85 : 0.7);
      if (sec >= 2) mMenuThump(eng, t + MENU_STEP_DUR * 10, 0.42);
      if (bar % 4 === 0) mAir(eng, t, MENU_STEP_DUR * 64, sec === 2 ? 0.04 : 0.03);
      if (bar8 === 0) mMenuBell(eng, t, 98, MENU_STEP_DUR * 5, 0.3, 0.25);
    }

    var m16 = s16 % 128;
    for (var k = 0; k < MENU_MELODY.length; k += 1) {
      var ln = MENU_MELODY[k];
      if ((ln[0] % 128) !== m16) continue;
      var hold = ln[2] * MENU_STEP_DUR * 0.94;
      var bellVel = (sec === 0 ? 0.92 : 1.0) * (ln[0] >= 64 ? 0.9 : 1.0);
      mMenuBell(eng, t, ln[1], hold, bellVel, Math.sin(ln[0] * 0.7) * 0.3);
      if (sec >= 2) mMenuBell(eng, t + MENU_STEP_DUR * 0.5, ln[1] + 12, hold * 0.8, 0.32, -0.35);
    }

    if ((sec === 1 && i % 2 === 0) || sec === 3) {
      var pool = [];
      for (var n = 0; n < chord.pad.length; n += 1) pool.push(chord.pad[n] + 24);
      pool.push(chord.pad[0] + 36, chord.pad[1] + 36);
      var pat = sec === 1 ? [0, -1, 2, -1, 4, -1, 3, -1, 0, -1, 2, -1, 4, -1, 5, -1] : [0, 2, 4, 2, 1, 3, 5, 3, 0, 2, 4, 2, 1, 3, 5, 4];
      var ix = pat[i];
      if (ix >= 0) {
        mMenuPluck(eng, t, pool[ix % pool.length], (i % 4 === 0 ? 0.9 : 0.62) * (sec === 1 ? 0.75 : 0.95), Math.sin(i * 1.3 + bar) * 0.5);
      }
    }
  }

  function createMusic(c) {
    var out = c.createGain();
    out.gain.setValueAtTime(0.0001, c.currentTime);
    out.gain.exponentialRampToValueAtTime(MUSIC_GAIN, c.currentTime + 0.9);
    out.connect(master);

    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.13;
    comp.connect(out);

    var sum = c.createGain();
    sum.gain.value = 1;
    sum.connect(comp);

    // drum bus (not sidechained)
    var drums = c.createGain();
    drums.gain.value = 1.05;
    drums.connect(sum);

    // melodic sidechain bus (pads / arps / lead / stabs)
    var duck = c.createGain();
    duck.gain.value = 1;
    duck.connect(sum);

    // bass bus: sub + overdriven growl -> low shelf -> hard sidechain pump
    var bassPre = c.createGain();
    bassPre.gain.value = 0.3;
    var bassShaper = c.createWaveShaper();
    bassShaper.curve = distCurve(3.3, 2048);
    bassShaper.oversample = '2x';
    var bassPost = c.createGain();
    bassPost.gain.value = 2.15;
    var bassMix = c.createGain();
    bassMix.gain.value = 1;
    var bassShelf = c.createBiquadFilter();
    bassShelf.type = 'lowshelf';
    bassShelf.frequency.value = 92;
    bassShelf.gain.value = 6.5;
    bassPre.connect(bassShaper);
    bassShaper.connect(bassPost);
    bassPost.connect(bassMix);
    bassMix.connect(bassShelf);
    var duckLow = c.createGain();
    duckLow.gain.value = 1;
    bassShelf.connect(duckLow);
    duckLow.connect(sum);

    // pad bus
    var padFilter = c.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.value = 860;
    padFilter.Q.value = 0.7;
    var padBus = c.createGain();
    padFilter.connect(padBus);
    padBus.connect(duck);
    var padLfo = c.createOscillator();
    padLfo.frequency.value = 0.09;
    var padLfoG = c.createGain();
    padLfoG.gain.value = 300;
    padLfo.connect(padLfoG);
    padLfoG.connect(padFilter.frequency);
    padLfo.start();

    var arpBus = c.createGain();
    arpBus.connect(duck);
    var stabBus = c.createGain();
    stabBus.connect(duck);
    var leadBus = c.createGain();
    leadBus.connect(duck);

    // dotted-eighth feedback delay shared by arp + lead
    var delay = c.createDelay(1.0);
    delay.delayTime.value = STEP_DUR * 3;
    var fb = c.createGain();
    fb.gain.value = 0.34;
    var damp = c.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 2300;
    var wet = c.createGain();
    wet.gain.value = 0.4;
    arpBus.connect(delay);
    leadBus.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(duck);

    var buf = c.createBuffer(1, Math.floor(c.sampleRate * 1.0), c.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

    return {
      out: out, comp: comp, sum: sum, drums: drums,
      duck: duck, duckLow: duckLow,
      bassPre: bassPre, bassShaper: bassShaper, bassPost: bassPost, bassMix: bassMix, bassShelf: bassShelf,
      padFilter: padFilter, padBus: padBus, padLfo: padLfo,
      arpBus: arpBus, stabBus: stabBus, leadBus: leadBus,
      delay: delay, fb: fb, damp: damp, wet: wet,
      noise: buf, step: 0, nextTime: 0, timer: 0, stopped: false, paused: false
    };
  }

  function scheduleMusic(eng) {
    if (eng.stopped || eng.paused || !ctx) return;
    var now = ctx.currentTime;
    // if the timer stalled (background tab, debugger) resume from now instead of bursting notes
    if (eng.nextTime < now - 0.2) eng.nextTime = now + 0.04;
    while (eng.nextTime < now + 0.14) {
      scheduleMusicStep(eng, eng.step, eng.nextTime);
      eng.nextTime += STEP_DUR;
      eng.step += 1;
    }
  }

  function disposeEngine(eng) {
    try { eng.padLfo.stop(); } catch (e) { /* ignore */ }
    var nodes = [
      eng.arpBus, eng.stabBus, eng.leadBus, eng.delay, eng.fb, eng.damp, eng.wet,
      eng.padFilter, eng.padBus, eng.bassShelf, eng.bassMix, eng.bassPost, eng.bassShaper,
      eng.bassPre, eng.duckLow, eng.duck, eng.drums, eng.sum, eng.comp, eng.out
    ];
    for (var i = 0; i < nodes.length; i += 1) {
      try { nodes[i].disconnect(); } catch (e) { /* ignore */ }
    }
  }

  function fadeOutEngine(eng, fade) {
    var now = ctx.currentTime;
    try {
      eng.out.gain.cancelScheduledValues(now);
      eng.out.gain.setValueAtTime(Math.max(0.0001, eng.out.gain.value), now);
      eng.out.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    } catch (e) { /* ignore */ }
    window.setTimeout(function () { disposeEngine(eng); }, Math.round(fade * 1000) + 120);
  }

  function launchEngine(c) {
    var eng = createMusic(c);
    ambient = eng;
    eng.nextTime = c.currentTime + 0.06;
    scheduleMusic(eng);
    eng.timer = window.setInterval(function () { scheduleMusic(eng); }, 28);
    return eng;
  }

  function cutGame(fade) {
    var old = ambient;
    ambient = null;
    if (!old || !ctx) return;
    old.stopped = true;
    try { window.clearInterval(old.timer); } catch (e) { /* ignore */ }
    fadeOutEngine(old, fade);
  }

  function disposeMenuEngine(eng) {
    try { eng.lfo.stop(); } catch (e) { /* ignore */ }
    try { eng.dlfo.stop(); } catch (e) { /* ignore */ }
    var nodes = [eng.delay, eng.fb, eng.damp, eng.wet, eng.sum, eng.blur2, eng.blur, eng.hp, eng.out];
    for (var i = 0; i < nodes.length; i += 1) {
      try { nodes[i].disconnect(); } catch (e) { /* ignore */ }
    }
  }

  function fadeMenuEngine(eng, fade) {
    if (!ctx) return;
    var now = ctx.currentTime;
    try {
      eng.out.gain.cancelScheduledValues(now);
      eng.out.gain.setValueAtTime(Math.max(0.0001, eng.out.gain.value), now);
      eng.out.gain.exponentialRampToValueAtTime(0.0001, now + fade);
    } catch (e) { /* ignore */ }
    window.setTimeout(function () { disposeMenuEngine(eng); }, Math.round(fade * 1000) + 140);
  }

  function launchMenuEngine(c) {
    var eng = createMenuEngine(c);
    menuAmbient = eng;
    eng.nextTime = c.currentTime + 0.08;
    scheduleMenu(eng);
    eng.timer = window.setInterval(function () { scheduleMenu(eng); }, 40);
    return eng;
  }

  function cutMenu(fade) {
    var old = menuAmbient;
    menuAmbient = null;
    if (!old || !ctx) return;
    old.stopped = true;
    try { window.clearInterval(old.timer); } catch (e) { /* ignore */ }
    fadeMenuEngine(old, fade);
  }

  // ------------------------------------------------------------------
  // Custom music: the player's own tracks replace the synth score while
  // every SFX still runs through the WebAudio sfx bus untouched.
  // ------------------------------------------------------------------

  var custom = {
    el: null,
    node: null,
    gainNode: null,
    tracks: [],
    index: 0,
    enabled: false,
    volume: 0.8,
    gain: 0,
    wanted: null,
    paused: false,
    blocked: false,
    fadeSeq: 0,
    pauseTimer: 0,
    failCount: 0
  };
  var gameWanted = false;

  try {
    custom.enabled = localStorage.getItem('utopia:omf:musicsrc') === 'custom';
    var savedVol = parseFloat(localStorage.getItem('utopia:omf:musicvol'));
    if (isFinite(savedVol)) custom.volume = Math.min(1, Math.max(0, savedVol));
    var savedIdx = parseInt(localStorage.getItem('utopia:omf:musicidx'), 10);
    if (isFinite(savedIdx) && savedIdx >= 0) custom.index = savedIdx;
  } catch (e) { /* private mode */ }

  function notifyMusic() {
    try { window.dispatchEvent(new CustomEvent('omfmusic')); } catch (e) { /* ignore */ }
  }

  function customActive() {
    return custom.enabled && custom.tracks.length > 0;
  }

  function customTrack() {
    if (!custom.tracks.length) return null;
    if (custom.index < 0 || custom.index >= custom.tracks.length) custom.index = 0;
    return custom.tracks[custom.index];
  }

  function persistMusic() {
    try {
      localStorage.setItem('utopia:omf:musicsrc', custom.enabled ? 'custom' : 'game');
      localStorage.setItem('utopia:omf:musicvol', String(Math.round(custom.volume * 100) / 100));
      localStorage.setItem('utopia:omf:musicidx', String(custom.index));
    } catch (e) { /* ignore */ }
  }

  function customEl() {
    if (!custom.el) {
      var el = new Audio();
      el.preload = 'auto';
      el.addEventListener('ended', function () {
        if (custom.wanted && !custom.paused) customAdvance(1);
      });
      el.addEventListener('playing', function () {
        custom.blocked = false;
        custom.failCount = 0;
        notifyMusic();
      });
      el.addEventListener('pause', function () { notifyMusic(); });
      el.addEventListener('error', function () {
        if (!custom.wanted || !custom.tracks.length) return;
        custom.failCount += 1;
        if (custom.failCount >= custom.tracks.length) {
          custom.blocked = true;
          notifyMusic();
          return;
        }
        customAdvance(1, true);
      });
      custom.el = el;
    }
    return custom.el;
  }

  function customApplyGain() {
    var v = Math.max(0, Math.min(1, custom.volume * custom.gain));
    if (custom.gainNode && ctx) {
      try {
        var t = ctx.currentTime;
        custom.gainNode.gain.cancelScheduledValues(t);
        custom.gainNode.gain.setValueAtTime(v * 0.9, t);
      } catch (e) { /* ignore */ }
    } else if (custom.el) {
      try { custom.el.volume = v; } catch (e) { /* ignore */ }
    }
  }

  // Ramp custom-music gain through WebAudio so volume/mute work on iOS too
  // (HTMLMediaElement.volume is read-only there).
  function customFade(target, seconds, onDone) {
    var seq = ++custom.fadeSeq;
    custom.gain = target;
    if (custom.gainNode && ctx) {
      try {
        var t = ctx.currentTime;
        var g = custom.gainNode.gain;
        var v = Math.max(0, Math.min(1, custom.volume * target)) * 0.9;
        g.cancelScheduledValues(t);
        g.setValueAtTime(Math.max(0, Math.min(1, g.value)), t);
        g.linearRampToValueAtTime(v, t + Math.max(0.02, seconds));
      } catch (e) { customApplyGain(); }
    } else {
      customApplyGain();
    }
    if (onDone) {
      try { window.clearTimeout(custom.pauseTimer); } catch (e) { /* ignore */ }
      custom.pauseTimer = window.setTimeout(function () {
        if (seq !== custom.fadeSeq) return;
        onDone();
      }, Math.max(0, Math.round(seconds * 1000)) + 40);
    }
  }

  function customNodes() {
    var el = customEl();
    if (!ctx || custom.node) return;
    try {
      custom.node = ctx.createMediaElementSource(el);
      custom.gainNode = ctx.createGain();
      custom.gainNode.gain.value = 0;
      custom.node.connect(custom.gainNode);
      custom.gainNode.connect(ctx.destination);
    } catch (e) {
      custom.node = null;
      custom.gainNode = null;
    }
  }

  function customStart(which, fromStart) {
    if (muted || !customActive()) return false;
    var el = customEl();
    var tr = customTrack();
    if (!tr) return false;
    var prevWanted = custom.wanted;
    custom.wanted = which;
    if (!ctx) {
      // No AudioContext yet (before the first gesture): wake() will start playback.
      custom.paused = false;
      custom.blocked = true;
      notifyMusic();
      return false;
    }
    customNodes();
    var same = el.dataset.trackId === tr.id;
    if (same && !fromStart && !el.paused && prevWanted === which && !custom.paused) {
      if (custom.gain !== 1) customFade(1, 0.2);
      notifyMusic();
      return true;
    }
    custom.paused = false;
    if (!same) {
      el.dataset.trackId = tr.id;
      el.src = tr.url;
      fromStart = true;
    }
    if (fromStart || prevWanted !== which) {
      try { el.currentTime = 0; } catch (e) { /* ignore */ }
    }
    try { window.clearTimeout(custom.pauseTimer); } catch (e) { /* ignore */ }
    custom.blocked = false;
    custom.gain = 0;
    customApplyGain();
    var p = el.play();
    if (p && typeof p.then === 'function') {
      p.catch(function () { custom.blocked = true; notifyMusic(); });
    }
    customFade(1, 0.28);
    notifyMusic();
    return true;
  }

  function customStop(fade, clearWanted) {
    if (clearWanted) custom.wanted = null;
    custom.paused = false;
    custom.blocked = false;
    var el = custom.el;
    if (!el) { custom.fadeSeq += 1; return; }
    if (el.paused) {
      custom.fadeSeq += 1;
      custom.gain = 0;
      customApplyGain();
      return;
    }
    customFade(0, fade, function () {
      if (custom.wanted) return;
      try { custom.el.pause(); } catch (e) { /* ignore */ }
      custom.gain = 0;
      customApplyGain();
    });
  }

  function customAdvance(dir, keepFail) {
    if (!custom.tracks.length) return;
    var n = custom.tracks.length;
    custom.index = ((custom.index + (dir || 1)) % n + n) % n;
    if (!keepFail) custom.failCount = 0;
    persistMusic();
    if (custom.wanted && customActive() && !muted) customStart(custom.wanted, true);
    else notifyMusic();
  }

  function musicContext() {
    return menuWanted ? 'menu' : (gameWanted ? 'game' : null);
  }

  function applyMusicSource() {
    if (muted) { notifyMusic(); return; }
    var which = musicContext();
    if (customActive()) {
      cutMenu(0.18);
      cutGame(0.18);
      if (which) customStart(which, false);
    } else {
      customStop(0.2, true);
      if (which === 'menu') {
        if (ctx && !menuAmbient) { cutMenu(0.18); launchMenuEngine(ctx); }
      } else if (which === 'game') {
        if (ctx && !ambient) { cutMenu(0.05); cutGame(0.05); launchEngine(ctx); }
      }
    }
    notifyMusic();
  }

  function setMusicTracks(list) {
    var next = [];
    if (list && list.length) {
      for (var i = 0; i < list.length; i += 1) {
        var t = list[i];
        if (!t || !t.url) continue;
        next.push({
          id: String(t.id || ('track-' + i)),
          name: String(t.name || ('Track ' + (i + 1))),
          url: String(t.url)
        });
      }
    }
    var cur = customTrack();
    var curId = cur ? cur.id : null;
    custom.tracks = next;
    var found = -1;
    for (var j = 0; j < next.length; j += 1) {
      if (next[j].id === curId) { found = j; break; }
    }
    if (found >= 0) custom.index = found;
    else if (custom.index >= next.length) custom.index = 0;
    custom.failCount = 0;
    persistMusic();
    applyMusicSource();
  }

  function setMusicSource(useCustom) {
    custom.enabled = !!useCustom;
    persistMusic();
    applyMusicSource();
  }

  function selectMusicTrack(i) {
    if (!custom.tracks.length) return;
    var n = custom.tracks.length;
    i = parseInt(i, 10);
    if (!isFinite(i)) i = 0;
    custom.index = ((i % n) + n) % n;
    custom.failCount = 0;
    persistMusic();
    var which = musicContext();
    if (customActive() && which && !muted) customStart(which, true);
    else notifyMusic();
  }

  function setMusicVolume(v) {
    v = parseFloat(v);
    if (!isFinite(v)) return;
    custom.volume = Math.max(0, Math.min(1, v));
    persistMusic();
    if (custom.el && !custom.el.paused && custom.wanted && !muted) {
      if (custom.gainNode && ctx) {
        try {
          var t = ctx.currentTime;
          var g = custom.gainNode.gain;
          g.cancelScheduledValues(t);
          g.setValueAtTime(Math.max(0, g.value), t);
          g.linearRampToValueAtTime(custom.volume * custom.gain * 0.9, t + 0.08);
        } catch (e) { customApplyGain(); }
      } else {
        customApplyGain();
      }
    } else {
      customApplyGain();
    }
  }

  function musicState() {
    var tr = customTrack();
    var el = custom.el;
    return {
      enabled: custom.enabled,
      active: customActive(),
      wanted: custom.wanted,
      paused: custom.paused,
      blocked: custom.blocked,
      playing: !!(el && !el.paused && custom.wanted && customActive() && !muted && !custom.paused),
      index: custom.index,
      volume: custom.volume,
      position: el && isFinite(el.currentTime) ? Math.round(el.currentTime * 100) / 100 : 0,
      duration: el && isFinite(el.duration) ? Math.round(el.duration * 100) / 100 : 0,
      track: tr ? { id: tr.id, name: tr.name } : null,
      tracks: custom.tracks.map(function (t) { return { id: t.id, name: t.name }; })
    };
  }

  // A new match always begins the track at step 0: whatever engine was left over is cut
  // immediately and replaced by a brand-new one, so every run opens on the same first bar.
  function startAmbient() {
    menuWanted = false;
    gameWanted = true;
    if (muted) { stopAmbient(); return; }
    if (customActive()) {
      cutMenu(0.24);
      cutGame(0.05);
      customStart('game', true);
      return;
    }
    customStop(0.2, true);
    var c = ensure();
    if (!c) return;
    cutMenu(0.24);
    cutGame(0.05);
    launchEngine(c);
  }

  // Menu: the blur mix takes over. Before the first user gesture the AudioContext does not
  // exist yet, so remember the intent and let wake() start it on the first tap / key press.
  function startMenuAmbient() {
    menuWanted = true;
    gameWanted = false;
    if (muted) { cutGame(0.2); cutMenu(0.2); customStop(0.2, true); return; }
    if (customActive()) {
      cutGame(0.22);
      cutMenu(0.22);
      customStart('menu', false);
      return;
    }
    customStop(0.2, true);
    if (!ctx) { cutGame(0.2); return; }
    ensure();
    cutGame(0.22);
    if (menuAmbient) return;
    launchMenuEngine(ctx);
  }

  function stopMenuAmbient() {
    menuWanted = false;
    cutMenu(0.2);
    if (custom.wanted === 'menu') customStop(0.2, true);
  }

  // End of a run / mute: every engine is gone, so the next start* begins at its own step 0.
  function stopAmbient() {
    menuWanted = false;
    gameWanted = false;
    cutGame(0.24);
    cutMenu(0.24);
    customStop(0.24, true);
  }

  var waking = false;
  function flushCustom() {
    if (!customActive() || !custom.wanted || muted) return;
    var el = customEl();
    if (el.paused) customStart(custom.wanted, false);
  }
  function flushMenu() {
    flushCustom();
    if (!menuWanted || muted || ambient || menuAmbient || !ctx) return;
    if (customActive()) return;
    launchMenuEngine(ctx);
  }
  function wake() {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    if (c.state === 'running') { flushMenu(); return; }
    if (waking) return;
    waking = true;
    var done = function () { waking = false; flushMenu(); };
    try {
      var p = c.resume();
      if (p && typeof p.then === 'function') p.then(done, function () { waking = false; });
      else window.setTimeout(done, 70);
    } catch (e) {
      waking = false;
      window.setTimeout(flushMenu, 100);
    }
    window.setTimeout(function () { waking = false; flushMenu(); }, 220);
  }

  // Pause holds the exact loop position: the engine goes silent but keeps its step counter,
  // and resumeAmbient continues from the same bar instead of restarting the track.
  function pauseAmbient() {
    if (customActive() && custom.wanted === 'game' && custom.el && !custom.el.paused) {
      custom.paused = true;
      customFade(0, 0.14, function () {
        if (!custom.paused) return;
        try { custom.el.pause(); } catch (e) { /* ignore */ }
      });
      notifyMusic();
      return;
    }
    if (!ambient || !ctx || ambient.paused) return;
    var eng = ambient;
    eng.paused = true;
    try { window.clearInterval(eng.timer); } catch (e) { /* ignore */ }
    eng.timer = 0;
    var now = ctx.currentTime;
    try {
      eng.out.gain.cancelScheduledValues(now);
      eng.out.gain.setValueAtTime(Math.max(0.0001, eng.out.gain.value), now);
      eng.out.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    } catch (e) { /* ignore */ }
  }

  function resumeAmbient() {
    if (muted) return;
    if (customActive()) {
      if (custom.wanted === 'game') {
        custom.paused = false;
        var cel = custom.el;
        if (!cel) { customStart('game', false); return; }
        if (cel.paused) {
          if (!ctx) { custom.blocked = true; notifyMusic(); return; }
          customNodes();
          custom.gain = 0;
          customApplyGain();
          var cp = cel.play();
          if (cp && typeof cp.then === 'function') cp.catch(function () { custom.blocked = true; });
        }
        customFade(1, 0.22);
        notifyMusic();
        return;
      }
      customStart('game', true);
      return;
    }
    var c = ensure();
    if (!c) return;
    if (ambient && ambient.paused) {
      var eng = ambient;
      eng.paused = false;
      var now = c.currentTime;
      eng.nextTime = now + 0.05;
      try {
        eng.out.gain.cancelScheduledValues(now);
        eng.out.gain.setValueAtTime(0.0001, now);
        eng.out.gain.exponentialRampToValueAtTime(MUSIC_GAIN, now + 0.2);
      } catch (e) { /* ignore */ }
      scheduleMusic(eng);
      eng.timer = window.setInterval(function () { scheduleMusic(eng); }, 28);
      return;
    }
    startAmbient();
  }

  function setMuted(value) {
    muted = !!value;
    try { localStorage.setItem('utopia:omf:muted', muted ? '1' : '0'); } catch (e) { /* ignore */ }
    if (muted) stopAmbient();
    else {
      if (custom.el) customApplyGain();
      notifyMusic();
    }
    return muted;
  }

  window.OMFAudio = {
    isMuted: function () { return muted; },
    setMuted: setMuted,
    unlock: function () { ensure(); },
    wake: wake,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    startMenuAmbient: startMenuAmbient,
    stopMenuAmbient: stopMenuAmbient,
    pauseAmbient: pauseAmbient,
    resumeAmbient: resumeAmbient,
    // custom music (player's tracks replace the synth score; SFX untouched)
    setMusicTracks: setMusicTracks,
    setMusicSource: setMusicSource,
    selectMusicTrack: selectMusicTrack,
    setMusicVolume: setMusicVolume,
    nextMusicTrack: function () { customAdvance(1); },
    prevMusicTrack: function () { customAdvance(-1); },
    musicState: musicState,
    bounce: function (combo) {
      var f = 300 + Math.min(combo || 0, 9) * 26;
      tone(f, f * 1.5, 0.085, 'triangle', 0.045);
    },
    grab: function () {
      noise(0.07, 0.04, 950);
      tone(175, 135, 0.055, 'triangle', 0.032);
    },
    spring: function () {
      tone(210, 820, 0.24, 'sine', 0.085);
      tone(420, 1240, 0.18, 'triangle', 0.03);
    },
    spark: function (combo) {
      var f = 780 + Math.min(combo || 0, 9) * 55;
      tone(f, f * 1.42, 0.11, 'sine', 0.05);
    },
    break: function () {
      noise(0.2, 0.06, 1600);
      tone(120, 55, 0.18, 'square', 0.03);
    },
    death: function () {
      tone(240, 48, 0.65, 'sawtooth', 0.07);
      noise(0.45, 0.08, 900);
    },
    milestone: function () {
      tone(523.25, 523.25, 0.14, 'sine', 0.055);
      window.setTimeout(function () { tone(783.99, 783.99, 0.2, 'sine', 0.05); }, 105);
    },
    zoneUp: function () {
      // rising arpeggio + airy swell when a new sector of the tower opens
      var notes = [50, 57, 62, 65, 69, 74, 77, 81];
      for (var i = 0; i < notes.length; i += 1) {
        (function (n, d) {
          window.setTimeout(function () {
            var f = 440 * Math.pow(2, (n - 69) / 12);
            tone(f, f * 1.01, 0.26, 'sawtooth', 0.036);
            tone(f * 2, f * 2, 0.2, 'triangle', 0.024);
          }, d);
        })(notes[i], i * 52);
      }
      noise(0.75, 0.06, 3400);
    },
    storyStep: function (index) {
      // soft rising page-turn shimmer while walking the opening archive
      var lift = 1 + Math.min(4, Math.max(0, index || 0)) * 0.045;
      tone(392 * lift, 587 * lift, 0.2, 'sine', 0.04);
      tone(587 * lift, 880 * lift, 0.26, 'triangle', 0.024);
      noise(0.26, 0.028, 3200);
    },
    ending: function () {
      // breaking out of the fifth zone: one bright ascending run over a warm pad
      var arp = [72, 76, 79, 83, 86, 88, 91, 95, 98];
      for (var i = 0; i < arp.length; i += 1) {
        (function (n, d) {
          window.setTimeout(function () {
            var f = 440 * Math.pow(2, (n - 69) / 12);
            tone(f, f * 1.004, 0.34, 'sine', 0.05);
            tone(f * 2, f * 2, 0.22, 'triangle', 0.022);
          }, d);
        })(arp[i], i * 92);
      }
      var pad = [48, 55, 60, 64, 67, 74];
      for (var p = 0; p < pad.length; p += 1) {
        var pf = 440 * Math.pow(2, (pad[p] - 69) / 12);
        tone(pf, pf, 2.3, p === 0 ? 'sine' : 'triangle', p === 0 ? 0.05 : 0.022);
      }
      noise(0.85, 0.05, 5200);
      window.setTimeout(function () { noise(0.5, 0.03, 6400); }, 420);
    },
    click: function () {
      tone(190, 150, 0.05, 'square', 0.035);
    },
    toggle: function () {
      tone(440, 660, 0.07, 'square', 0.04);
    }
  };
})();
