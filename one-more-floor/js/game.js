/* ATOMRISE — endless tower arcade.
   Static, dependency-free canvas game. */
(function () {
  'use strict';

  var W = 540;
  var H = 960;
  var START_Y = 128;
  var WALL = 30;
  var GRAV = 2500;
  var JUMP = 1075;
  var MAX_VX = 505;
  var MOVE_ACC = 6900;
  var FRICTION = 4700;
  var STEP = 1 / 120;
  var TAU = Math.PI * 2;

  // Ledge-catch traversal: every slab is caught by its lip from below (never passed
  // through). Half the floors are a two-hand mantle, the other half a quick kip-up.
  var GRAB_REACH = 128;      // catch window: hands reach the lip with feet this far below the slab top
  var GRAB_MARGIN = 36;      // hands can reach this far past a slab's side edge
  var HANG_DROP = 133;       // logical feet drop below slab top in a dead hang
  var CLIMB_DEFS = {
    mantle: { dur: 0.55, arrive: 0.87, zoff: 0.04 },
    hop: { dur: 0.30, arrive: 0.84, zoff: 0.05 }
  };
  // u, feet drop below slab top (first value = drop at catch)
  var CLIMB_L = {
    mantle: [[0, -1], [0.16, 133], [0.34, 133], [0.62, 86], [0.74, 50], [0.87, 0], [1, 0]],
    hop: [[0, -1], [0.12, 133], [0.26, 133], [0.58, 86], [0.74, 46], [0.84, 0], [1, 0]]
  };

  var C = {
    ink: '#07060f',
    bone: '#f0e8ff',
    dim: 'rgba(226,214,255,0.60)',
    violet: '#b794ff',
    hot: '#8f6bff',
    magenta: '#e879f9',
    pink: '#ff6fa5',
    ice: '#9ad8ff'
  };

  // Zone maps: Endless switches environment every 20 floors and cycles through 5 zones.
  // Story Mode climbs five 45-floor strata in a straight line (225 floors to freedom).
  // The 2D lists mirror the 3D zone palettes defined in three-world.js.
  var ZONE_SIZE = 20;
  var STORY_ZONE_SIZE = 45;
  var STORY_ZONES = 5;
  var STORY_FLOORS = STORY_ZONE_SIZE * STORY_ZONES;
  var STORY_PANELS = 5;
  var ZONE_PT_GLOW = { solid: 9, start: 11, move: 13, vmove: 12, crumble: 12, spring: 15 };
  var ZONES2D = [
    {
      id: 'monolith', name: 'VIOLET MONOLITH', fa: 'ستون بنفش', css: '#b794ff',
      top: '#0a0818', bottom: '#05040c', glow: 'rgba(122,88,255,0.15)', rail: 'rgba(183,148,255,0.26)',
      wall: 'rgba(5,4,12,0.72)', hatch: 'rgba(196,166,255,0.055)', label: 'rgba(220,204,255,0.3)',
      pale: [222, 206, 255], dust: '#e6dcff', sheen: [196, 166, 255], outline: [196, 166, 255], strip: [255, 111, 165],
      bg: {
        twTop: [30, 22, 64], twMid: [15, 11, 34], twBot: [7, 5, 16], band: [150, 124, 246], winA: [186, 150, 255], winB: [255, 118, 196],
        drDark: [7, 5, 16], drHi: [27, 20, 58], drMid: [17, 12, 38], drBot: [5, 4, 12],
        col: [58, 44, 116], colDark: [10, 7, 24], colEdge: [170, 138, 255], liteA: [200, 165, 255], liteB: [255, 110, 190]
      },
      pt: {
        solid: { body: '#0d0a1b', edge: '#c4a6ff' }, start: { body: '#130f26', edge: '#f0e8ff' },
        move: { body: '#170a21', edge: '#e879f9' }, vmove: { body: '#0a1024', edge: '#8fa2ff' },
        crumble: { body: '#1c0a16', edge: '#ff6fa5' }, spring: { body: '#081826', edge: '#9ad8ff' }
      }
    },
    {
      id: 'reactor', name: 'REACTOR CORE', fa: 'قلب راکتور', css: '#45dcff',
      top: '#04121b', bottom: '#020609', glow: 'rgba(60,220,255,0.15)', rail: 'rgba(110,230,255,0.28)',
      wall: 'rgba(3,10,15,0.72)', hatch: 'rgba(110,226,255,0.055)', label: 'rgba(200,240,255,0.3)',
      pale: [214, 248, 255], dust: '#b4f1ff', sheen: [110, 226, 255], outline: [110, 226, 255], strip: [44, 255, 208],
      bg: {
        twTop: [12, 44, 62], twMid: [8, 26, 38], twBot: [4, 12, 18], band: [80, 200, 240], winA: [110, 230, 255], winB: [105, 255, 214],
        drDark: [3, 12, 18], drHi: [12, 44, 62], drMid: [8, 26, 38], drBot: [2, 8, 12],
        col: [18, 64, 88], colDark: [4, 16, 24], colEdge: [90, 210, 245], liteA: [140, 235, 255], liteB: [105, 255, 214]
      },
      pt: {
        solid: { body: '#06141f', edge: '#66e2ff' }, start: { body: '#0a2230', edge: '#e2fbff' },
        move: { body: '#06231f', edge: '#3cf2c8' }, vmove: { body: '#081830', edge: '#6f9bff' },
        crumble: { body: '#200b12', edge: '#ff6f8f' }, spring: { body: '#161f06', edge: '#d4ff6e' }
      }
    },
    {
      id: 'forge', name: 'FORGE HEART', fa: 'کورهٔ سرخ', css: '#ff8a5c',
      top: '#1a0709', bottom: '#080304', glow: 'rgba(255,100,50,0.16)', rail: 'rgba(255,138,92,0.28)',
      wall: 'rgba(12,4,5,0.74)', hatch: 'rgba(255,138,92,0.055)', label: 'rgba(255,214,196,0.3)',
      pale: [255, 230, 214], dust: '#ffb894', sheen: [255, 138, 92], outline: [255, 138, 92], strip: [255, 179, 71],
      bg: {
        twTop: [58, 20, 16], twMid: [34, 12, 10], twBot: [16, 6, 6], band: [255, 130, 80], winA: [255, 150, 90], winB: [255, 205, 90],
        drDark: [14, 5, 5], drHi: [52, 18, 14], drMid: [32, 11, 9], drBot: [10, 4, 4],
        col: [86, 32, 22], colDark: [24, 8, 7], colEdge: [255, 150, 100], liteA: [255, 180, 120], liteB: [255, 210, 100]
      },
      pt: {
        solid: { body: '#1a0807', edge: '#ff8a5c' }, start: { body: '#2a0f0b', edge: '#ffe8d8' },
        move: { body: '#261a06', edge: '#ffc24a' }, vmove: { body: '#230b16', edge: '#ff5fa2' },
        crumble: { body: '#2a080b', edge: '#ff4d5e' }, spring: { body: '#08202a', edge: '#5ce6ff' }
      }
    },
    {
      id: 'eclipse', name: 'ECLIPSE CATHEDRAL', fa: 'معبد کسوف', css: '#ffd166',
      top: '#171105', bottom: '#070502', glow: 'rgba(255,200,80,0.14)', rail: 'rgba(255,209,102,0.28)',
      wall: 'rgba(10,8,3,0.74)', hatch: 'rgba(255,209,102,0.055)', label: 'rgba(255,240,204,0.3)',
      pale: [255, 244, 214], dust: '#ffe9a8', sheen: [255, 209, 102], outline: [255, 209, 102], strip: [255, 184, 74],
      bg: {
        twTop: [54, 41, 14], twMid: [32, 24, 9], twBot: [15, 11, 4], band: [240, 200, 110], winA: [255, 214, 110], winB: [180, 140, 255],
        drDark: [13, 10, 4], drHi: [50, 38, 13], drMid: [30, 22, 8], drBot: [9, 7, 3],
        col: [84, 64, 22], colDark: [22, 17, 6], colEdge: [255, 215, 120], liteA: [255, 226, 140], liteB: [182, 150, 255]
      },
      pt: {
        solid: { body: '#171204', edge: '#ffd166' }, start: { body: '#251d08', edge: '#fff6dc' },
        move: { body: '#261505', edge: '#ff9a3d' }, vmove: { body: '#181126', edge: '#b48cff' },
        crumble: { body: '#260b12', edge: '#ff6f8f' }, spring: { body: '#071c26', edge: '#8fe8ff' }
      }
    },
    {
      id: 'void', name: 'VOID BLOOM', fa: 'شکوفهٔ تهی', css: '#63f5b8',
      top: '#05170f', bottom: '#020806', glow: 'rgba(80,245,175,0.14)', rail: 'rgba(99,245,184,0.28)',
      wall: 'rgba(3,12,9,0.74)', hatch: 'rgba(99,245,184,0.055)', label: 'rgba(212,255,236,0.3)',
      pale: [226, 255, 242], dust: '#b0ffd8', sheen: [99, 245, 184], outline: [99, 245, 184], strip: [213, 139, 255],
      bg: {
        twTop: [13, 46, 34], twMid: [8, 28, 21], twBot: [4, 14, 10], band: [100, 235, 180], winA: [110, 255, 190], winB: [205, 135, 255],
        drDark: [3, 13, 9], drHi: [12, 42, 31], drMid: [8, 26, 19], drBot: [2, 8, 6],
        col: [18, 62, 47], colDark: [4, 17, 12], colEdge: [110, 245, 190], liteA: [150, 255, 208], liteB: [214, 150, 255]
      },
      pt: {
        solid: { body: '#06160f', edge: '#63f5b8' }, start: { body: '#0b2419', edge: '#e6fff2' },
        move: { body: '#1d1027', edge: '#d58bff' }, vmove: { body: '#071b2c', edge: '#5fb8ff' },
        crumble: { body: '#220b16', edge: '#ff6f9a' }, spring: { body: '#1a2107', edge: '#d8ff6a' }
      }
    }
  ];

  // Floor silhouettes: every floor gets a different architectural hull under the always-flat
  // top lip (7 archetypes cycling, plus a grand dais for floor 0). Points are
  // [half-width multiple, depth below the top in world units]; `glow` lists profile edges
  // (point i -> i+1) traced with neon trim. Mirrored 1:1 by three-world.js.
  var PLAT_SHAPES = ['wedge', 'crystal', 'zig', 'slab', 'gate', 'anvil', 'lantern'];
  var PLAT_PROFILES = {
    slab: {
      pts: [[-1, 0], [1, 0], [1, -0.24], [0.86, -0.34], [-0.86, -0.34], [-1, -0.24]],
      glow: [2, 3, 4], decoW: 0.86
    },
    wedge: {
      pts: [[-1, 0], [1, 0], [1, -0.22], [0.72, -0.42], [0.18, -0.86], [-0.35, -0.52], [-0.8, -0.38], [-1, -0.24]],
      glow: [2, 3, 4, 5, 6], decoW: 0.66
    },
    crystal: {
      pts: [[-1, 0], [1, 0], [1, -0.16], [0.62, -0.3], [0.14, -0.92], [-0.14, -0.92], [-0.62, -0.3], [-1, -0.16]],
      glow: [2, 3, 4, 5, 6], decoW: 0.62
    },
    gate: {
      pts: [[-1, 0], [1, 0], [1, -0.52], [0.82, -0.7], [0.7, -0.7], [0.58, -0.3], [-0.58, -0.3], [-0.7, -0.7], [-0.82, -0.7], [-1, -0.52]],
      glow: [2, 3, 4, 5, 6, 7, 8], decoW: 0.78
    },
    zig: {
      pts: [[-1, 0], [1, 0], [1, -0.22], [0.56, -0.22], [0.56, -0.42], [0.06, -0.42], [0.06, -0.62], [-0.48, -0.62], [-0.48, -0.84], [-0.82, -0.84], [-0.82, -0.22], [-1, -0.22]],
      glow: [2, 3, 4, 5, 6, 7, 8, 9, 10], decoW: 0.7
    },
    anvil: {
      pts: [[-1, 0], [1, 0], [1, -0.2], [0.74, -0.44], [0.62, -0.44], [0.62, -0.62], [0.42, -0.72], [-0.42, -0.72], [-0.62, -0.62], [-0.62, -0.44], [-0.74, -0.44], [-1, -0.2]],
      glow: [2, 3, 4, 5, 6, 7, 8, 9, 10], decoW: 0.8
    },
    lantern: {
      pts: [[-1, 0], [1, 0], [1, -0.2], [0.42, -0.2], [0.16, -0.52], [0.36, -0.6], [0.36, -0.8], [0.18, -0.94], [-0.18, -0.94], [-0.36, -0.8], [-0.36, -0.6], [-0.16, -0.52], [-0.42, -0.2], [-1, -0.2]],
      glow: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], decoW: 0, tagX: 0.62
    },
    dais: {
      pts: [[-1, 0], [1, 0], [1, -0.26], [0.84, -0.26], [0.84, -0.44], [0.64, -0.58], [0.36, -0.58], [0.36, -0.76], [-0.36, -0.76], [-0.36, -0.58], [-0.64, -0.58], [-0.84, -0.44], [-0.84, -0.26], [-1, -0.26]],
      glow: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], decoW: 0.8
    }
  };

  function shapeForFloor(index) {
    if (index <= 0) return { shape: 'dais', flip: 1 };
    return {
      shape: PLAT_SHAPES[(index - 1) % PLAT_SHAPES.length],
      flip: (index * 7 + (index >> 2) * 3) % 2 ? 1 : -1
    };
  }

  var CLIMBERS = [
    {
      id: 'worker', name: 'WRAITH', role: 'شبح برج', roleEn: 'Tower Wraith',
      accent: '#c4a6ff', coat: '#33276a', coatDark: '#1c153e', trim: '#e6d6ff',
      pants: '#1b1538', pantsDark: '#0f0b21', skin: '#e9a6c8', skinDark: '#c586ae',
      hat: 'hood', hatColor: '#1c153e', hatDark: '#120d2b', goggles: false,
      pack: false, lamp: false, boots: '#0b0818', scarf: '#4a3590', bulk: 1.0, tall: 1
    },
    {
      id: 'courier', name: 'COURIER', role: 'پیک برج', roleEn: 'Tower Courier',
      accent: '#9ad8ff', coat: '#243a6a', coatDark: '#111d3a', trim: '#cfeaff',
      pants: '#161d33', pantsDark: '#0c1122', skin: '#e3a9c4', skinDark: '#bd84a2',
      hat: 'cap', hatColor: '#16264a', hatDark: '#0c1530', goggles: true,
      pack: true, lamp: false, boots: '#0a0f1c', scarf: '#3a5fa8', bulk: 0.94, tall: 1.02
    },
    {
      id: 'engineer', name: 'ENGINEER', role: 'مهندس سازه', roleEn: 'Structure Engineer',
      accent: '#f0a6ff', coat: '#3b2a6e', coatDark: '#1e143c', trim: '#f6ddff',
      pants: '#1a1730', pantsDark: '#0f0d1e', skin: '#e8a7bd', skinDark: '#c4869e',
      hat: 'helmet', hatColor: '#5b4a9a', hatDark: '#2e2460', goggles: true,
      pack: false, lamp: false, boots: '#0c0a18', scarf: '#6b44b8', bulk: 1.0, tall: 1.01
    },
    {
      id: 'watchman', name: 'WATCHMAN', role: 'نگهبان شب', roleEn: 'Night Watchman',
      accent: '#ff7fb0', coat: '#3d1f52', coatDark: '#200f30', trim: '#ffd0e6',
      pants: '#171329', pantsDark: '#0d0a1a', skin: '#e29ab8', skinDark: '#bc7898',
      hat: 'beanie', hatColor: '#221538', hatDark: '#120a20', goggles: false,
      pack: false, lamp: true, boots: '#0b0816', scarf: '#7a2d78', bulk: 1.02, tall: 0.99
    }
  ];

  var climberIndex = clamp(readNum('utopia:omf:climber', 0), 0, CLIMBERS.length - 1);

  // ------------------------------------------------------------------
  // Language (English / فارسی) — one active language at a time
  // ------------------------------------------------------------------

  var LANG_KEY = 'utopia:omf:lang';
  var RENDER_KEY = 'utopia:omf:render';
  function readLangPref() {
    try {
      return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'fa';
    } catch (e) { return 'fa'; }
  }
  var lang = readLangPref();
  function t(en, fa) { return lang === 'fa' ? fa : en; }
  function locDigits(v) { return lang === 'fa' ? faDigits(v) : String(v); }
  function loc2(n) { var s = pad2(n); return lang === 'fa' ? faDigits(s) : s; }

  function $(id) { return document.getElementById(id); }

  var tower = $('tower');
  var canvas = $('game');
  var view = $('fx2d');
  var ctx = view.getContext('2d');
  var els = {
    hud: $('hud'),
    floor: $('hud-floor'),
    floorWrap: document.querySelector('.hud-floor'),
    best: $('hud-best'),
    score: $('hud-score'),
    currency: $('hud-currency'),
    dailyFill: $('hud-daily-fill'),
    dailyText: $('hud-daily-text'),
    record: $('hud-record'),
    topPct: $('hud-top-pct'),
    rewardFloor: $('hud-reward-floor'),
    rewardBox: $('hud-reward-box'),
    marker: $('hud-marker'),
    sparks: $('hud-sparks'),
    combo: $('hud-combo'),
    hudZone: $('hud-zone'),
    hudZoneTag: $('hud-zone-tag'),
    hudZoneName: $('hud-zone-name'),
    banner: $('zone-banner'),
    zbTag: $('zb-tag'),
    zbName: $('zb-name'),
    zbFa: $('zb-fa'),
    menu: $('screen-menu'),
    dead: $('screen-dead'),
    pause: $('screen-pause'),
    menuBest: $('menu-best'),
    menuRuns: $('menu-runs'),
    climberRow: $('climber-row'),
    climberRole: $('climber-role'),
    deadFloor: $('dead-floor'),
    deadKicker: $('dead-kicker'),
    deadNote: $('dead-note'),
    deadScore: $('dead-score'),
    deadSparks: $('dead-sparks'),
    deadEdges: $('dead-edges'),
    newBest: $('dead-newbest'),
    startBtn: $('start-btn'),
    startFa: $('start-fa'),
    startEn: $('start-en'),
    modePick: $('mode-pick'),
    modeStory: $('mode-story'),
    modeEndless: $('mode-endless'),
    modeNote: $('mode-note'),
    menuStoryBtn: $('menu-story-btn'),
    retryBtn: $('retry-btn'),
    resumeBtn: $('resume-btn'),
    soundBtn: $('sound-btn'),
    pauseBtn: $('pause-btn'),
    deadStory: $('dead-story'),
    endScreen: $('screen-end'),
    endClimber: $('end-climber'),
    endFloor: $('end-floor'),
    endScore: $('end-score'),
    endMenuBtn: $('end-menu-btn'),
    endAgainBtn: $('end-again-btn'),
    story: $('story-intro'),
    storyCount: $('story-count'),
    storySkip: $('story-skip'),
    storyStage: $('story-stage'),
    storyBack: $('story-back'),
    storyDots: $('story-dots'),
    storyNext: $('story-next'),
    storyNextFa: $('story-next-fa'),
    storyNextEn: $('story-next-en'),
    menuMusicBtn: $('menu-music-btn'),
    musicPanel: $('music-panel'),
    musicClose: $('music-close'),
    musicNote: $('music-note'),
    musicSrc: $('music-src'),
    musicSrcGame: $('music-src-game'),
    musicSrcCustom: $('music-src-custom'),
    musicVol: $('music-vol'),
    musicVolOut: $('music-vol-out'),
    musicCount: $('music-count'),
    musicList: $('music-list'),
    musicAddBtn: $('music-add-btn'),
    musicFile: $('music-file'),
    menuSettingsBtn: $('menu-settings-btn'),
    pauseSettingsBtn: $('pause-settings-btn'),
    settingsPanel: $('settings-panel'),
    settingsClose: $('settings-close'),
    langPick: $('lang-pick'),
    langFa: $('lang-fa'),
    langEn: $('lang-en'),
    setSound: $('set-sound'),
    setSoundLabel: $('set-sound-label'),
    setMusic: $('set-music'),
    setMusicGroup: $('set-music-group'),
    renderPick: $('render-pick'),
    render3d: $('render-3d'),
    render2d: $('render-2d')
  };

  var mode = 'menu';
  var clock = 0;
  var runT = 0;
  var camY = 0;
  var shake = 0;
  var shakeX = 0;
  var shakeY = 0;
  var dyingT = 0;
  var floorReached = 0;
  var bonusScore = 0;
  var sparksGot = 0;
  var edgeCount = 0;
  var combo = 0;
  var comboTimer = 0;
  var newBest = false;
  var milestoneNum = 0;
  var milestonePulse = 0;
  var floorHitTimer = 0;
  var zoneBannerTimer = 0;
  var stallT = 0;
  var gameMode = 'story';
  var storyIndex = 0;
  var storyOpen = false;
  var storySeen = false;
  var storyDone = false;
  var ending = false;
  var endingT = 0;
  var musicOpen = false;
  var settingsOpen = false;
  var settingsReturnFocus = null;
  var music = [];
  var musicBusy = false;
  var musicDB = null;
  var musicNoteOverride = '';
  var musicNoteTimer = 0;
  var musicRefocusIndex = -1;
  var MUSIC_DB = 'omf-music';
  var MUSIC_STORE = 'tracks';
  var MUSIC_MAX = 60;

  var best = readNum('utopia:omf:best', 0);
  var bestScore = readNum('utopia:omf:score', 0);
  var runs = readNum('utopia:omf:runs', 0);
  var muted = window.OMFAudio ? window.OMFAudio.isMuted() : false;

  try {
    var savedMode = localStorage.getItem('utopia:omf:mode');
    if (savedMode === 'story' || savedMode === 'endless') gameMode = savedMode;
    storySeen = readNum('utopia:omf:storyseen', 0) > 0;
    storyDone = readNum('utopia:omf:storydone', 0) > 0;
  } catch (e) { /* ignore */ }

  var player = {
    x: W / 2,
    y: START_Y,
    vx: 0,
    vy: 0,
    prevFeet: START_Y,
    squash: 0,
    tilt: 0,
    climb: null
  };

  var platforms = [];
  var particles = [];
  var floaters = [];
  var dust = [];
  var gen = { index: 0, x: W / 2, y: START_Y, side: 1, lastType: '', prevW: 190, prevRange: 0, prevVRange: 0 };
  var input = { left: false, right: false, pointerId: null };
  var debug = {
    autopilot: /[?&]bot=1/.test(location.search),
    floor: -1
  };
  var lastHud = { floor: -1, best: -1, score: -1, sparks: -1, combo: -1, daily: -1, record: -1, reward: -1, marker: -1 };

  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  function pad3(n) {
    n = Math.max(0, Math.floor(n));
    return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n);
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function faDigits(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[+d]; });
  }
  function rgba(a, alpha) { return 'rgba(' + a[0] + ',' + a[1] + ',' + a[2] + ',' + alpha + ')'; }
  function readNum(key, fallback) {
    try {
      var v = parseInt(localStorage.getItem(key), 10);
      return isFinite(v) && v >= 0 ? v : fallback;
    } catch (e) { return fallback; }
  }
  function writeNum(key, value) {
    try { localStorage.setItem(key, String(Math.floor(value))); } catch (e) { /* ignore */ }
  }
  function score() { return floorReached * 100 + bonusScore; }
  function fmt(n) { return Math.floor(n).toLocaleString('en-US'); }
  function currentClimber() { return CLIMBERS[climberIndex] || CLIMBERS[0]; }

  // ------------------------------------------------------------------
  // Zone maps (story: 5 × 45 floors · endless: every 20 floors, cycling)
  // ------------------------------------------------------------------

  function zoneSize() { return gameMode === 'story' ? STORY_ZONE_SIZE : ZONE_SIZE; }
  function zoneIndexFor(floor) {
    var f = Math.max(0, floor);
    if (gameMode === 'story') return Math.min(STORY_ZONES - 1, Math.floor(f / STORY_ZONE_SIZE));
    return Math.floor(f / ZONE_SIZE) % ZONES2D.length;
  }
  function zoneCountFor(floor) {
    var f = Math.max(0, floor);
    if (gameMode === 'story') return Math.min(STORY_ZONES - 1, Math.floor(f / STORY_ZONE_SIZE));
    return Math.floor(f / ZONE_SIZE) % ZONES2D.length;
  }
  function currentZone() { return ZONES2D[zoneIndexFor(floorReached)]; }
  function currentTint() { return currentZone(); }

  function zoneTagFor(floor) {
    return 'ZONE ' + pad2(zoneCountFor(floor) + 1) + ' / 05';
  }
  function zoneTagText(floor) {
    if (lang !== 'fa') return zoneTagFor(floor);
    return 'منطقهٔ ' + faDigits(pad2(zoneCountFor(floor) + 1)) + ' / ۰۵';
  }
  function zoneNameText(z) { return lang === 'fa' ? z.fa : z.name; }

  function syncZoneHud(floor, silent) {
    var z = ZONES2D[zoneIndexFor(floor)];
    if (els.hudZone) {
      els.hudZone.style.setProperty('--zc', z.css);
      els.hudZoneTag.textContent = zoneTagText(floor);
      els.hudZoneName.textContent = zoneNameText(z);
    }
    if (els.banner) {
      els.banner.style.setProperty('--zc', z.css);
      if (els.zbTag) els.zbTag.textContent = zoneTagText(floor);
      if (els.zbName) els.zbName.textContent = zoneNameText(z);
      if (els.zbFa) {
        els.zbFa.textContent = '';
        els.zbFa.hidden = true;
      }
    }
    if (silent && els.banner) {
      window.clearTimeout(zoneBannerTimer);
      els.banner.classList.remove('is-on');
    }
    return z;
  }

  function enterZone(floor) {
    var z = syncZoneHud(floor, false);
    if (window.OMFAudio && window.OMFAudio.zoneUp) window.OMFAudio.zoneUp();
    if (els.banner) {
      els.banner.classList.remove('is-on');
      // compact toast sits right under the zone chip, never over the play field
      if (els.hudZone && els.banner.parentElement) {
        var zr = els.hudZone.getBoundingClientRect();
        var pr = els.banner.parentElement.getBoundingClientRect();
        els.banner.style.top = Math.round(zr.bottom - pr.top + 7) + 'px';
      }
      void els.banner.offsetWidth;
      els.banner.classList.add('is-on');
      window.clearTimeout(zoneBannerTimer);
      zoneBannerTimer = window.setTimeout(function () {
        els.banner.classList.remove('is-on');
      }, 2600);
    }
    shake = Math.max(shake, 4);
  }

  function advanceFloor(prev) {
    if (Math.floor(prev / 10) !== Math.floor(floorReached / 10)) milestone(floorReached);
    if (gameMode === 'story') {
      var prevZone = Math.min(STORY_ZONES - 1, Math.floor(prev / STORY_ZONE_SIZE));
      var nextZone = Math.min(STORY_ZONES - 1, Math.floor(floorReached / STORY_ZONE_SIZE));
      if (nextZone !== prevZone && floorReached < STORY_FLOORS) enterZone(floorReached);
      if (floorReached >= STORY_FLOORS) finishStory();
    } else if (Math.floor(prev / ZONE_SIZE) !== Math.floor(floorReached / ZONE_SIZE)) {
      enterZone(floorReached);
    }
  }

  // ------------------------------------------------------------------
  // World generation
  // ------------------------------------------------------------------

  function makePlatform(x, y, w, type, index) {
    var sh = shapeForFloor(index);
    return {
      x: x, baseX: x, y: y, baseY: y, w: w, h: 14,
      type: type, index: index,
      shape: sh.shape, flip: sh.flip,
      phase: Math.random() * TAU,
      speed: 0, range: 0,
      hasSpark: false, sparkTaken: false,
      breaking: false, breakT: 0, dead: false,
      style: 'hop'
    };
  }

  function smooth(k) {
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    return k * k * (3 - 2 * k);
  }

  function climbDropAt(type, u, drop0) {
    var pts = CLIMB_L[type] || CLIMB_L.hop;
    for (var i = 1; i < pts.length; i += 1) {
      if (u <= pts[i][0]) {
        var u0 = pts[i - 1][0];
        var u1 = pts[i][0];
        var v0 = pts[i - 1][1] < 0 ? drop0 : pts[i - 1][1];
        var v1 = pts[i][1] < 0 ? drop0 : pts[i][1];
        return v0 + (v1 - v0) * smooth((u - u0) / (u1 - u0));
      }
    }
    return 0;
  }

  function airTimeAbove(gap) {
    var disc = JUMP * JUMP - 2 * GRAV * gap;
    if (disc <= 0) return 0;
    return (JUMP + Math.sqrt(disc)) / GRAV;
  }

  function spawnPlatform() {
    gen.index += 1;
    var idx = gen.index;
    var d = clamp((idx - 6) / 84, 0, 1);
    var prevType = gen.lastType;

    // varied slab widths: broad low down, narrower up high, mixed with slim ledges and wide decks
    var w = 150 - d * 64 - Math.random() * 18;
    if (idx > 8) {
      var wr = Math.random();
      if (wr < 0.18) w *= 0.72;
      else if (wr > 0.86) w *= 1.16;
    }
    w = clamp(w, 52, 188);

    var roll = Math.random();
    var springP = 0.05;
    var crumbleP = idx > 12 ? 0.06 + d * 0.12 : 0;
    var vmoveP = idx > 22 ? 0.045 + d * 0.08 : 0;
    var moveP = idx > 4 ? 0.10 + d * 0.13 : 0;
    var type = 'solid';
    if (roll < springP) type = 'spring';
    else if (roll < springP + crumbleP) type = 'crumble';
    else if (roll < springP + crumbleP + vmoveP) type = 'vmove';
    else if (roll < springP + crumbleP + vmoveP + moveP) type = 'move';
    if (type === 'crumble' && prevType === 'crumble') type = 'solid';
    if (type === 'vmove' && prevType === 'vmove') type = 'solid';
    if (idx <= 3) type = 'solid';

    var range = 0;
    var speed = 0;
    if (type === 'move') {
      range = 18 + Math.random() * 32;
      speed = (0.55 + Math.random() * 0.75 + d * 0.3) * (Math.random() < 0.5 ? -1 : 1);
    } else if (type === 'vmove') {
      range = 10 + Math.random() * 12;
      speed = (0.65 + Math.random() * 0.6) * (Math.random() < 0.5 ? -1 : 1);
    }

    // Vertically stretched shaft: the floors sit further apart on Y, with irregular
    // spacing — long leaps mixed with noticeably shorter hops so the rhythm never settles.
    var gap;
    if (idx <= 4) {
      gap = 158 + Math.random() * 16;
    } else {
      var gr = Math.random();
      if (gr < 0.26) gap = 202 + Math.random() * 12;        // long leap
      else if (gr < 0.46) gap = 162 + Math.random() * 14;   // short hop
      else gap = 182 + Math.random() * 18 + d * 8;         // regular-but-varied
    }
    if (type === 'vmove') gap = Math.min(gap, 168);
    // A bobbing slab can sit up to `range` lower (takeoff) or higher (landing) than its
    // base line, so trim the gap by those offsets to keep the worst case under the jump apex.
    gap = Math.min(gap, 212 - (gen.prevVRange || 0) - range);
    gap = clamp(gap, 158, 214);
    gen.lastType = type;

    var edgePad = WALL + w / 2 + 4;
    var minX = edgePad + range;
    var maxX = W - edgePad - range;
    if (minX > maxX) { range = 0; minX = edgePad; maxX = W - edgePad; }

    // Keep every hop physically reachable. Worst case: the player stands on the far edge
    // of the previous slab, at rest, while the next slab bobs or drifts (gap + ranges).
    // The bounce must still stay above the next slab long enough to cover that distance.
    var prevX = gen.x;
    var worstGap = Math.min(212, gap + range + (gen.prevVRange || 0));
    var avail = MAX_VX * airTimeAbove(worstGap)
      - 0.5 * MAX_VX * MAX_VX / MOVE_ACC
      - 14;
    var hopMax = Math.max(48, avail - Math.max(0, (gen.prevW - w) * 0.5) - 4);
    var hopLo = Math.max(minX, prevX - hopMax);
    var hopHi = Math.min(maxX, prevX + hopMax);
    if (hopLo > hopHi) hopLo = hopHi = clamp(prevX, minX, maxX);

    var x = null;
    if (idx <= 4) {
      // opening sweep: already wide left/right so the long diagonal rhythm is obvious
      var openOff = [0, 98, 138, 172, 190][idx];
      var openSide = idx % 2 === 1 ? -1 : 1;
      var openX = W / 2 + openSide * (openOff + (Math.random() - 0.5) * 18);
      x = clamp(openX, hopLo, hopHi);
    } else {
      // long zig-zag across the shaft: most floors throw you far to the opposite side
      // (to the edge of what is physically reachable); a few shorter hops break the rhythm.
      var prevLeft = prevX < W / 2;
      var far = Math.random() < 0.82;
      var dirLeft = far ? !prevLeft : (Math.random() < 0.3 ? !prevLeft : prevLeft);
      if (far) {
        var spanRange = Math.max(0, hopHi - hopLo);
        var inset = 4 + Math.random() * Math.min(40, spanRange * 0.16);
        x = dirLeft ? hopLo + inset : hopHi - inset;
      } else {
        var step = hopMax * (0.34 + Math.random() * 0.34);
        x = clamp(prevX + (dirLeft ? -step : step), hopLo, hopHi);
      }
      // never stack a floor right above the one below
      var minStep = Math.min(76, hopMax * 0.5);
      if (Math.abs(x - prevX) < minStep) {
        var alt = clamp(prevX + (dirLeft ? -minStep : minStep), hopLo, hopHi);
        if (Math.abs(alt - prevX) > Math.abs(x - prevX)) x = alt;
      }
      gen.side = x < W / 2 ? 1 : -1;
    }
    x = clamp(x, minX, maxX);

    gen.y += gap;
    var p = makePlatform(x, gen.y, w, type, idx);
    p.baseX = x;
    p.range = range;
    p.speed = speed;
    // hand-over-hand mantle on odd floors, quick kip-up on even floors (50/50)
    p.style = idx % 2 === 1 ? 'mantle' : 'hop';
    if (type === 'vmove') p.baseY = gen.y;
    if (type !== 'spring' && (idx % 6 === 0 || Math.random() < 0.4)) p.hasSpark = true;

    platforms.push(p);
    gen.x = x;
    gen.prevW = w;
    gen.prevRange = range;
    gen.prevVRange = type === 'vmove' ? range : 0;
  }

  function resetWorld() {
    platforms.length = 0;
    particles.length = 0;
    floaters.length = 0;
    gen.index = 0;
    gen.x = W / 2;
    gen.y = START_Y;
    gen.side = 1;
    gen.lastType = '';
    gen.prevW = 190;
    gen.prevRange = 0;
    gen.prevVRange = 0;
    platforms.push(makePlatform(W / 2, START_Y, 190, 'start', 0));
    for (var i = 0; i < 11; i += 1) spawnPlatform();

    player.x = W / 2;
    player.y = START_Y;
    player.prevFeet = START_Y;
    player.vx = 0;
    player.vy = 0;
    player.squash = 0;
    player.tilt = 0;
    player.climb = null;
    camY = 0;
    shake = 0;
    dyingT = 0;
    floorReached = 0;
    bonusScore = 0;
    sparksGot = 0;
    edgeCount = 0;
    combo = 0;
    comboTimer = 0;
    newBest = false;
    milestoneNum = 0;
    milestonePulse = 0;
    stallT = 0;
    if (els.floorWrap) els.floorWrap.classList.remove('is-hit');
    input.left = false;
    input.right = false;
    input.pointerId = null;
    syncZoneHud(0, true);
    syncHud(true);
  }

  function seedDust() {
    dust.length = 0;
    for (var i = 0; i < 48; i += 1) {
      dust.push({
        x: Math.random() * W,
        y: Math.random() * H,
        speed: 8 + Math.random() * 26,
        size: 0.6 + Math.random() * 1.5,
        alpha: 0.05 + Math.random() * 0.2,
        phase: Math.random() * TAU
      });
    }
  }

  // ------------------------------------------------------------------
  // Update
  // ------------------------------------------------------------------

  function updatePlatforms(dt) {
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead) continue;
      if (p.type === 'move') {
        p.x = p.baseX + Math.sin(runT * p.speed + p.phase) * p.range;
      } else if (p.type === 'vmove') {
        p.y = p.baseY + Math.sin(runT * p.speed + p.phase) * p.range;
      }
      if (p.breaking) {
        p.breakT += dt;
        if (p.breakT > 0.3) {
          p.dead = true;
          shards(p.x, p.y, p.w);
        }
      }
    }
  }

  function updatePlayer(dt) {
    if (player.climb) { updateClimb(dt); return; }
    var accel = 0;
    if (input.left && !input.right) accel = -MOVE_ACC;
    else if (input.right && !input.left) accel = MOVE_ACC;

    if (accel) {
      player.vx += accel * dt;
      player.vx = clamp(player.vx, -MAX_VX, MAX_VX);
    } else {
      var fr = FRICTION * dt;
      if (Math.abs(player.vx) <= fr) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * fr;
    }

    player.x += player.vx * dt;
    var minX = WALL + 12;
    var maxX = W - WALL - 12;
    if (player.x < minX) { player.x = minX; player.vx = 0; }
    if (player.x > maxX) { player.x = maxX; player.vx = 0; }

    player.prevFeet = player.y;
    player.vy -= GRAV * dt;
    player.y += player.vy * dt;

    player.squash *= Math.exp(-10 * dt);
    player.tilt += ((player.vx / MAX_VX) * 0.26 - player.tilt) * Math.min(1, dt * 14);

    if (player.vy > 0) {
      if (tryLedgeCatch()) return;
    } else if (player.vy < 0) {
      collidePlatforms();
    }

    if (!player.climb && player.y < camY + 9) die();
  }

  function tryLedgeCatch() {
    var reachY = player.y + GRAB_REACH;
    var best = null;
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead || p.breaking) continue;
      if (p.y <= player.y + 30) continue;
      if (reachY < p.y) continue;
      if (Math.abs(player.x - p.x) > p.w / 2 + GRAB_MARGIN) continue;
      if (!best || p.y < best.y) best = p;
    }
    if (!best) return false;
    startClimb(best);
    return true;
  }

  function startClimb(p) {
    var type = p.style === 'mantle' ? 'mantle' : 'hop';
    var def = CLIMB_DEFS[type];
    var half = p.w / 2;
    var grabX = clamp(player.x, p.x - half + 12, p.x + half - 12);
    var drop0 = clamp(p.y - player.y, 30, GRAB_REACH);
    player.climb = {
      p: p,
      type: type,
      t: 0,
      dur: def.dur,
      arrive: def.arrive,
      offX: clamp(grabX - p.x, -half + 12, half - 12),
      fromX: player.x,
      drop0: drop0,
      arrived: false
    };
    player.x = p.x + player.climb.offX;
    player.y = p.y - drop0;
    player.vy = 0;
    player.squash = 0;
    if (window.OMFAudio.grab) window.OMFAudio.grab();
  }

  function updateClimb(dt) {
    var c = player.climb;
    var p = c.p;
    // vx keeps building from input while the hands are planted, so the leap off the top is responsive
    var accel = 0;
    if (input.left && !input.right) accel = -MOVE_ACC;
    else if (input.right && !input.left) accel = MOVE_ACC;
    if (accel) {
      player.vx = clamp(player.vx + accel * dt, -MAX_VX, MAX_VX);
    } else {
      var fr = FRICTION * dt;
      if (Math.abs(player.vx) <= fr) player.vx = 0;
      else player.vx -= Math.sign(player.vx) * fr;
    }

    c.t += dt;
    var u = Math.min(1, c.t / c.dur);
    // carried by moving slabs
    var minX = WALL + 12 - p.x;
    var maxX = W - WALL - 12 - p.x;
    if (minX <= maxX) c.offX = clamp(c.offX, Math.max(minX, -p.w / 2 + 12), Math.min(maxX, p.w / 2 - 12));
    player.x = p.x + c.offX;
    player.y = p.y - climbDropAt(c.type, u, c.drop0);
    player.tilt += ((player.vx / MAX_VX) * 0.26 - player.tilt) * Math.min(1, dt * 14);
    player.squash *= Math.exp(-10 * dt);

    if (!c.arrived && u >= c.arrive) {
      c.arrived = true;
      topOut(p);
      if (mode !== 'playing') { player.climb = null; return; }
    }
    if (u >= 1) {
      player.climb = null;
      player.y = p.y;
      launchFromClimb(p);
    }
  }

  function topOut(p) {
    if (p.index > floorReached) {
      var prev = floorReached;
      floorReached = p.index;
      stallT = 0;
      advanceFloor(prev);
      if (mode !== 'playing') return;
    }
    if (p.type === 'spring') {
      burst(p.x, p.y + 10, 12, C.ice, 190);
      shake = Math.max(shake, 4);
    } else {
      window.OMFAudio.bounce(combo);
      burst(player.x, p.y + 4, 5, C.bone, 90);
      shake = Math.max(shake, 2.5);
    }
    if (p.type === 'crumble') {
      p.breaking = true;
      p.breakT = 0;
      window.OMFAudio.break();
    }
    syncHud();
  }

  function launchFromClimb(p) {
    var boost = p.type === 'spring' ? 1.4 : 1;
    player.vy = JUMP * boost;
    player.squash = 0.44;
    if (p.type === 'spring') {
      window.OMFAudio.spring();
      burst(p.x, p.y + 12, 16, C.ice, 230);
      shake = Math.max(shake, 6);
    }
  }

  function collidePlatforms() {
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead || p.breaking) continue;
      if (Math.abs(player.x - p.x) > p.w / 2 + 16) continue;
      if (player.prevFeet >= p.y - 3 && player.y <= p.y + 0.5) {
        land(p);
        break;
      }
    }
  }

  function land(p) {
    player.climb = null;
    player.y = p.y;
    // Spring boost stays under the camera's follow room (apex < 0.58*H) so a high bounce
    // never lets the rising camera overtake the slab the player lands on next.
    var boost = p.type === 'spring' ? 1.4 : 1;
    player.vy = JUMP * boost;
    player.squash = 1;

    var edge = Math.min(player.x - (p.x - p.w / 2), (p.x + p.w / 2) - player.x);
    if (p.type !== 'start' && edge < 11) {
      bonusScore += 25;
      edgeCount += 1;
      floatText(player.x, p.y + 28, 'EDGE +25', C.ice, 11);
    }

    if (p.index > floorReached) {
      var prev = floorReached;
      floorReached = p.index;
      stallT = 0;
      advanceFloor(prev);
      if (mode !== 'playing') return;
    }

    if (p.type === 'spring') {
      window.OMFAudio.spring();
      burst(p.x, p.y + 12, 16, C.ice, 230);
      shake = Math.max(shake, 6);
    } else {
      window.OMFAudio.bounce(combo);
      burst(p.x, p.y + 4, 5, C.bone, 90);
      shake = Math.max(shake, 2.5);
    }

    if (p.type === 'crumble') {
      p.breaking = true;
      p.breakT = 0;
      window.OMFAudio.break();
    }

    syncHud();
  }

  function milestone(n) {
    milestoneNum = n;
    milestonePulse = 1;
    window.OMFAudio.milestone();
    floatText(player.x, player.y + 64, 'FLOOR ' + n, C.magenta, 16);
    shake = Math.max(shake, 5);
    if (els.floorWrap) {
      els.floorWrap.classList.add('is-hit');
      window.clearTimeout(floorHitTimer);
      floorHitTimer = window.setTimeout(function () {
        els.floorWrap.classList.remove('is-hit');
      }, 260);
    }
  }

  function updateCamera(dt) {
    var target = player.y - H * 0.58;
    if (target > camY) {
      camY += (target - camY) * Math.min(1, 1 - Math.exp(-11 * dt));
    }
    if (mode === 'playing') {
      stallT += dt;
      var speed = 22;
      if (stallT > 2.4) speed = 180 + (stallT - 2.4) * 55;
      camY += speed * dt;
    }
  }

  function updateParticles(dt) {
    for (var i = particles.length - 1; i >= 0; i -= 1) {
      var p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy -= 1500 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
    }
    for (var j = floaters.length - 1; j >= 0; j -= 1) {
      var f = floaters[j];
      f.life -= dt;
      if (f.life <= 0) floaters.splice(j, 1);
      else f.y += 34 * dt;
    }
  }

  function updateDust(dt) {
    for (var i = 0; i < dust.length; i += 1) {
      var d = dust[i];
      d.y += d.speed * dt;
      d.x += Math.sin(clock * 0.35 + d.phase) * 5 * dt;
      if (d.y > H + 6) {
        d.y = -6;
        d.x = Math.random() * W;
      }
    }
  }

  function updateSparks() {
    if (mode !== 'playing') return;
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (!p.hasSpark || p.sparkTaken || p.dead) continue;
      var sy = p.y + 42 + Math.sin(runT * 3 + p.phase) * 5;
      var dx = player.x - p.x;
      var dy = (player.y - 22) - sy;
      if (dx * dx + dy * dy < 27 * 27) {
        p.sparkTaken = true;
        sparksGot += 1;
        combo = Math.min(9, combo + 1);
        comboTimer = 2.4;
        var gain = 25 + combo * 5;
        bonusScore += gain;
        floatText(p.x, sy + 8, '+' + gain, C.magenta, 12);
        burst(p.x, sy, 10, C.violet, 150);
        window.OMFAudio.spark(combo);
        syncHud();
      }
    }
  }

  function autopilot() {
    // While hanging/pulling up on a slab, steer toward the NEXT slab so speed is
    // already built up when he springs off the top.
    var c = player.climb;
    var target = null;
    var targetIndex = 1e9;
    var minIndex = c ? c.p.index : floorReached;
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead || p.breaking) continue;
      if (p.index > minIndex && p.index < targetIndex) {
        targetIndex = p.index;
        target = p;
      }
    }
    input.left = false;
    input.right = false;
    if (!target) return;
    var dir = player.x < target.x ? -1 : 1;
    var aim = target.x + dir * Math.max(0, target.w * 0.5 - 14);
    if (target.type === 'move') {
      aim += Math.cos(runT * target.speed + target.phase) * target.range * target.speed * 0.16;
    }
    var dead = c ? 0 : 7;
    if (aim < player.x - dead) input.left = true;
    else if (aim > player.x + dead) input.right = true;
  }

  // ------------------------------------------------------------------
  // My Music — the player's own tracks replace the game score (SFX stay)
  // ------------------------------------------------------------------

  function getMusicState() {
    if (!window.OMFAudio || !window.OMFAudio.musicState) return null;
    try { return window.OMFAudio.musicState(); } catch (e) { return null; }
  }

  function musicPublic() {
    return music.map(function (t) { return { id: t.id, name: t.name, url: t.url }; });
  }

  function prettyTrackName(raw) {
    var s = String(raw || '');
    s = s.replace(/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm|mp4|aiff?|wma)$/i, '');
    s = s.replace(/_+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!s) s = t('Untitled track', 'آهنگ بی‌نام');
    if (s.length > 64) s = s.slice(0, 61) + '…';
    return s;
  }

  function fmtTime(sec) {
    if (!isFinite(sec) || sec <= 0) return '';
    var total = Math.round(sec);
    var m = Math.floor(total / 60);
    var s = total % 60;
    if (m >= 60) {
      var h = Math.floor(m / 60);
      m = m % 60;
      return h + ':' + pad2(m) + ':' + pad2(s);
    }
    return m + ':' + pad2(s);
  }

  function fmtBytes(n) {
    if (!isFinite(n) || n <= 0) return '';
    if (n >= 1048576) return (Math.round(n / 104857.6) / 10) + ' MB';
    return Math.max(1, Math.round(n / 1024)) + ' KB';
  }

  function openMusicDB() {
    return new Promise(function (resolve) {
      if (musicDB) { resolve(musicDB); return; }
      if (!window.indexedDB) { resolve(null); return; }
      var req;
      try { req = window.indexedDB.open(MUSIC_DB, 1); } catch (e) { resolve(null); return; }
      req.onupgradeneeded = function () {
        var db = req.result;
        try {
          if (!db.objectStoreNames.contains(MUSIC_STORE)) db.createObjectStore(MUSIC_STORE, { keyPath: 'id' });
        } catch (e) { /* ignore */ }
      };
      req.onsuccess = function () { musicDB = req.result; resolve(musicDB); };
      req.onerror = function () { resolve(null); };
      req.onblocked = function () { resolve(null); };
    });
  }

  function musicDBAll() {
    return openMusicDB().then(function (db) {
      if (!db) return [];
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MUSIC_STORE, 'readonly');
          var req = tx.objectStore(MUSIC_STORE).getAll();
          req.onsuccess = function () { resolve(req.result || []); };
          req.onerror = function () { resolve([]); };
        } catch (e) { resolve([]); }
      });
    });
  }

  function musicDBPut(rec) {
    return openMusicDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MUSIC_STORE, 'readwrite');
          tx.objectStore(MUSIC_STORE).put(rec);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
          tx.onabort = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function musicDBDelete(id) {
    return openMusicDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(MUSIC_STORE, 'readwrite');
          tx.objectStore(MUSIC_STORE).delete(id);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
          tx.onabort = function () { resolve(false); };
        } catch (e) { resolve(false); }
      });
    });
  }

  function probeDuration(blob) {
    return new Promise(function (resolve) {
      var url = URL.createObjectURL(blob);
      var a = new Audio();
      var done = false;
      function finish(v) {
        if (done) return;
        done = true;
        try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ }
        resolve(isFinite(v) && v > 0 ? v : 0);
      }
      a.preload = 'metadata';
      a.onloadedmetadata = function () { finish(a.duration); };
      a.onerror = function () { finish(0); };
      window.setTimeout(function () { finish(a.duration); }, 2500);
      a.src = url;
    });
  }

  function isAudioFile(f) {
    if (!f) return false;
    if (f.type && f.type.indexOf('audio/') === 0) return true;
    return /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|webm|mp4|aiff?|wma)$/i.test(f.name || '');
  }

  function musicNoteText(st) {
    if (musicNoteOverride) return musicNoteOverride;
    if (st && st.enabled && music.length) {
      if (st.blocked) return t('Tap or click anywhere once to let the music play.', 'برای پخش موسیقی یک‌بار روی صفحه ضربه بزن یا کلیک کن.');
      return t('My Music is on — your tracks are playing and game sound effects stay on.', '«موسیقی من» فعال است — آهنگ‌های تو پخش می‌شوند و افکت‌های بازی سر جایشان هستند.');
    }
    if (st && st.enabled) return t('My Music is on but you haven’t added any tracks yet; the game score is playing for now.', '«موسیقی من» روشن است ولی هنوز آهنگی اضافه نکرده‌ای؛ فعلاً موسیقی بازی پخش می‌شود.');
    return t('The game’s synth score is playing. Add tracks from your phone to take over.', 'موسیقی سینتی‌سایزر بازی پخش می‌شود. آهنگ‌های گوشیت را اضافه کن تا جایش را بگیرند.');
  }

  function setMusicNote(text, ms) {
    musicNoteOverride = text || '';
    if (musicNoteTimer) {
      window.clearTimeout(musicNoteTimer);
      musicNoteTimer = 0;
    }
    if (musicNoteOverride && ms) {
      musicNoteTimer = window.setTimeout(function () {
        musicNoteTimer = 0;
        musicNoteOverride = '';
        if (musicOpen) syncMusicPanel();
      }, ms);
    }
    if (musicOpen) syncMusicPanel();
  }

  function clearMusicNote(refresh) {
    if (musicNoteTimer) {
      window.clearTimeout(musicNoteTimer);
      musicNoteTimer = 0;
    }
    musicNoteOverride = '';
    if (refresh && musicOpen) syncMusicPanel();
  }

  function volText(v) {
    return lang === 'fa' ? faDigits(Math.round(v)) + '٪' : Math.round(v) + '%';
  }

  function syncMusicPanel() {
    if (!els.musicPanel) return;
    var st = getMusicState() || { enabled: false, active: false, playing: false, blocked: false, track: null, volume: 0.8 };
    var custom = !!st.enabled;
    [[els.musicSrcGame, !custom], [els.musicSrcCustom, custom]].forEach(function (pair) {
      var btn = pair[0];
      if (!btn) return;
      btn.classList.toggle('is-active', pair[1]);
      btn.setAttribute('aria-checked', pair[1] ? 'true' : 'false');
      btn.tabIndex = pair[1] ? 0 : -1;
    });
    var volPct = Math.round(clamp(st.volume, 0, 1) * 100);
    if (els.musicVol) els.musicVol.value = String(volPct);
    if (els.musicVolOut) els.musicVolOut.textContent = volText(volPct);
    if (els.musicCount) {
      els.musicCount.textContent = lang === 'fa'
        ? faDigits(pad2(music.length)) + ' آهنگ'
        : pad2(music.length) + ' TRACK' + (music.length === 1 ? '' : 'S');
    }
    if (els.musicList) {
      var rows = els.musicList.querySelectorAll('.music-row');
      for (var i = 0; i < rows.length; i += 1) {
        var on = !!(st.track && rows[i].getAttribute('data-id') === st.track.id);
        rows[i].classList.toggle('is-current', on);
        rows[i].classList.toggle('is-playing', on && !!st.playing);
        var pick = rows[i].querySelector('.music-pick');
        if (pick) pick.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    if (els.musicNote) els.musicNote.textContent = musicNoteText(st);
  }

  function findMusicBtn(act, id) {
    if (!els.musicList) return null;
    var btns = els.musicList.querySelectorAll('button[data-act]');
    for (var i = 0; i < btns.length; i += 1) {
      if (btns[i].getAttribute('data-act') === act && btns[i].getAttribute('data-id') === id) return btns[i];
    }
    return null;
  }

  function renderMusicList() {
    if (!els.musicList) return;
    var focusAct = null;
    var focusId = null;
    var ae = document.activeElement;
    if (ae && els.musicList.contains(ae)) {
      focusAct = ae.getAttribute('data-act');
      focusId = ae.getAttribute('data-id');
    }
    while (els.musicList.firstChild) els.musicList.removeChild(els.musicList.firstChild);

    if (!music.length) {
      var empty = document.createElement('div');
      empty.className = 'music-empty';
      var eb = document.createElement('b');
      eb.textContent = t('NO TRACKS YET', 'هنوز آهنگی نیست');
      var es = document.createElement('span');
      es.textContent = t('No tracks added yet — pick some from your phone.', 'هنوز آهنگی اضافه نکرده‌ای — از گوشی‌ات انتخاب کن.');
      empty.appendChild(eb);
      empty.appendChild(es);
      els.musicList.appendChild(empty);
    } else {
      music.forEach(function (tr, i) {
        var row = document.createElement('div');
        row.className = 'music-row';
        row.setAttribute('data-id', tr.id);

        var pick = document.createElement('button');
        pick.type = 'button';
        pick.className = 'music-pick';
        pick.setAttribute('data-act', 'pick');
        pick.setAttribute('data-id', tr.id);
        pick.setAttribute('aria-label', t('Play ', 'پخش ') + tr.name);

        var idx = document.createElement('span');
        idx.className = 'music-idx';
        idx.textContent = pad2(i + 1);

        var eq = document.createElement('span');
        eq.className = 'music-eq';
        eq.setAttribute('aria-hidden', 'true');
        for (var b = 0; b < 3; b += 1) eq.appendChild(document.createElement('i'));

        var meta = document.createElement('span');
        meta.className = 'music-meta';
        var nm = document.createElement('span');
        nm.className = 'music-name';
        nm.textContent = tr.name;
        var info = document.createElement('span');
        info.className = 'music-info';
        info.dir = lang === 'fa' ? 'rtl' : 'ltr';
        var bits = [];
        var durTxt = fmtTime(tr.dur);
        if (durTxt) bits.push(durTxt);
        var sizeTxt = fmtBytes(tr.size);
        if (sizeTxt) bits.push(sizeTxt);
        bits.push(t('LOCAL', 'محلی'));
        info.textContent = bits.join(' · ');
        meta.appendChild(nm);
        meta.appendChild(info);

        pick.appendChild(idx);
        pick.appendChild(eq);
        pick.appendChild(meta);

        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'music-del';
        del.setAttribute('data-act', 'del');
        del.setAttribute('data-id', tr.id);
        del.setAttribute('aria-label', t('Remove ', 'حذف ') + tr.name);
        del.title = t('Remove track', 'حذف آهنگ');
        del.textContent = '×';

        row.appendChild(pick);
        row.appendChild(del);
        els.musicList.appendChild(row);
      });
    }

    syncMusicPanel();

    if (focusId) {
      var target = findMusicBtn(focusAct, focusId);
      if (!target && musicRefocusIndex >= 0) {
        var picks = els.musicList.querySelectorAll('.music-pick');
        if (picks.length) target = picks[Math.min(picks.length - 1, musicRefocusIndex)];
      }
      musicRefocusIndex = -1;
      if (target) target.focus({ preventScroll: true });
      else if (els.musicAddBtn) els.musicAddBtn.focus({ preventScroll: true });
    } else {
      musicRefocusIndex = -1;
    }
  }

  function openMusicPanel() {
    if (!els.musicPanel || mode !== 'menu') return;
    musicOpen = true;
    els.musicPanel.hidden = false;
    if (els.menu) els.menu.inert = true;
    if (els.hud) els.hud.inert = true;
    clearMusicNote(false);
    renderMusicList();
    if (els.musicClose) els.musicClose.focus({ preventScroll: true });
  }

  function hideMusicPanel() {
    musicOpen = false;
    if (els.musicPanel) hide(els.musicPanel);
    clearMusicNote(false);
  }

  function closeMusicPanel() {
    if (!musicOpen) return;
    hideMusicPanel();
    if (els.menu) els.menu.inert = false;
    if (els.menuMusicBtn) els.menuMusicBtn.focus({ preventScroll: true });
  }

  function addMusicFiles(fileList) {
    if (musicBusy) return Promise.resolve(0);
    var files = [];
    for (var i = 0; i < fileList.length; i += 1) {
      if (isAudioFile(fileList[i])) files.push(fileList[i]);
    }
    if (!files.length) {
      setMusicNote(t('No audio file found — pick mp3, m4a, wav or ogg.', 'فایل صوتی پیدا نشد — mp3، m4a، wav یا ogg انتخاب کن.'), 4200);
      return Promise.resolve(0);
    }
    var room = MUSIC_MAX - music.length;
    if (room <= 0) {
      setMusicNote(t('Playlist is full — remove a few tracks first (60 max).', 'فهرست پر است — اول چند آهنگ را حذف کن (حداکثر ۶۰ آهنگ).'), 4200);
      return Promise.resolve(0);
    }
    var skipped = Math.max(0, files.length - room);
    files = files.slice(0, room);
    musicBusy = true;
    setMusicNote(t('Reading audio files…', 'در حال خواندن فایل‌های صوتی…'), 0);

    var added = [];
    var stored = 0;
    var chain = Promise.resolve();
    files.forEach(function (file) {
      chain = chain.then(function () {
        return probeDuration(file).then(function (dur) {
          var rec = {
            id: 'tr-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8),
            name: prettyTrackName(file.name),
            blob: file,
            size: file.size || 0,
            dur: dur,
            addedAt: Date.now()
          };
          return musicDBPut(rec).then(function (ok) {
            if (ok) stored += 1;
            var live = {
              id: rec.id,
              name: rec.name,
              url: URL.createObjectURL(rec.blob),
              size: rec.size,
              dur: rec.dur,
              addedAt: rec.addedAt
            };
            music.push(live);
            added.push(live);
          });
        });
      });
    });

    return chain.then(function () {
      musicBusy = false;
      if (!added.length) {
        setMusicNote(t('Couldn’t add the tracks — try again.', 'نتوانستم آهنگ‌ها را اضافه کنم — دوباره تلاش کن.'), 4200);
        return 0;
      }
      var firstIdx = -1;
      for (var k = 0; k < music.length; k += 1) {
        if (music[k].id === added[0].id) { firstIdx = k; break; }
      }
      window.OMFAudio.setMusicTracks(musicPublic());
      if (firstIdx >= 0) window.OMFAudio.selectMusicTrack(firstIdx);
      window.OMFAudio.setMusicSource(true);
      renderMusicList();
      var msg = lang === 'fa'
        ? faDigits(added.length) + ' آهنگ اضافه شد و «موسیقی من» فعال شد.'
        : added.length + (added.length === 1 ? ' track added' : ' tracks added') + ' and My Music is on.';
      if (skipped) {
        msg += lang === 'fa'
          ? ' ' + faDigits(skipped) + ' فایل بیشتر از ظرفیت بود و رد شد.'
          : ' ' + skipped + ' extra file' + (skipped === 1 ? ' was' : 's were') + ' over the limit and skipped.';
      }
      if (stored < added.length) {
        msg += lang === 'fa'
          ? ' ذخیرهٔ دائمی در این مرورگر در دسترس نیست.'
          : ' Permanent storage isn’t available in this browser.';
      }
      setMusicNote(msg, 5200);
      return added.length;
    });
  }

  function removeMusicTrack(id) {
    var idx = -1;
    for (var i = 0; i < music.length; i += 1) {
      if (music[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return;
    var removed = music.splice(idx, 1)[0];
    musicRefocusIndex = Math.min(idx, music.length - 1);
    var st = getMusicState();
    var wasCurrent = !!(st && st.track && st.track.id === id);
    window.OMFAudio.setMusicTracks(musicPublic());
    musicDBDelete(id);
    if (removed.url) {
      try { URL.revokeObjectURL(removed.url); } catch (e) { /* ignore */ }
    }
    renderMusicList();
    if (!music.length) setMusicNote(t('Playlist is empty — the game score returns.', 'فهرست خالی شد — موسیقی سینتی‌سایزر بازی برمی‌گردد.'), 4200);
    else if (wasCurrent) setMusicNote(t('Track removed — playing the next one.', 'آهنگ حذف شد — آهنگ بعدی پخش می‌شود.'), 3200);
    else setMusicNote(t('Track removed from the playlist.', 'آهنگ از فهرست حذف شد.'), 2600);
  }

  function pickMusicTrack(id) {
    var idx = -1;
    for (var i = 0; i < music.length; i += 1) {
      if (music[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return;
    if (window.OMFAudio.click) window.OMFAudio.click();
    var st = getMusicState();
    if (!st || !st.enabled) {
      window.OMFAudio.selectMusicTrack(idx);
      window.OMFAudio.setMusicSource(true);
      setMusicNote(t('My Music is on and the selected track is playing.', '«موسیقی من» فعال شد و آهنگ انتخابی پخش می‌شود.'), 3600);
    } else {
      window.OMFAudio.selectMusicTrack(idx);
      syncMusicPanel();
    }
  }

  function chooseMusicSource(useCustom) {
    var st = getMusicState();
    if (st && !!st.enabled === !!useCustom) { syncMusicPanel(); return; }
    if (window.OMFAudio.click) window.OMFAudio.click();
    window.OMFAudio.setMusicSource(!!useCustom);
    if (useCustom) {
      if (music.length) setMusicNote(t('My Music is on — your tracks play and sound effects stay.', '«موسیقی من» فعال شد — آهنگ‌های تو پخش می‌شوند و افکت‌ها سر جایشان هستند.'), 3600);
      else setMusicNote(t('My Music is on but you have no tracks yet; the game score plays for now.', '«موسیقی من» روشن است ولی آهنگی نداری؛ فعلاً موسیقی بازی پخش می‌شود.'), 4200);
    } else {
      setMusicNote(t('The game score is back.', 'موسیقی بازی برگشت.'), 2800);
    }
    syncMusicPanel();
  }

  function initMusic() {
    if (!window.OMFAudio || !window.OMFAudio.setMusicTracks) return;
    musicDBAll().then(function (recs) {
      recs.sort(function (a, b) { return (a.addedAt || 0) - (b.addedAt || 0); });
      var loaded = [];
      for (var i = 0; i < recs.length; i += 1) {
        var r = recs[i];
        if (!r || !r.id || !r.blob) continue;
        var blob = r.blob;
        var url;
        try { url = URL.createObjectURL(blob); } catch (e) { continue; }
        loaded.push({
          id: String(r.id),
          name: String(r.name || 'Track'),
          url: url,
          size: blob.size || r.size || 0,
          dur: r.dur || 0,
          addedAt: r.addedAt || 0
        });
      }
      music = loaded.slice(0, MUSIC_MAX);
      window.OMFAudio.setMusicTracks(musicPublic());
      if (musicOpen) renderMusicList();
      else syncMusicPanel();
    });
  }

  // ------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------

  function startRun() {
    window.OMFAudio.unlock();
    window.OMFAudio.click();
    ending = false;
    endingT = 0;
    storyOpen = false;
    if (els.story) hide(els.story);
    closeSettings(false);
    hideMusicPanel();
    if (els.menu) els.menu.inert = false;
    hide(els.endScreen);
    if (els.endScreen) els.endScreen.classList.remove('is-3d');
    document.body.classList.remove('end-3d');
    resetWorld();
    player.vy = JUMP;
    player.squash = 1;
    burst(player.x, player.y + 4, 12, C.violet, 170);
    mode = 'playing';
    runT = 0;
    hide(els.menu);
    hide(els.dead);
    hide(els.pause);
    document.body.dataset.mode = 'playing';
    if (els.hud) els.hud.inert = false;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    window.OMFAudio.startAmbient();
    syncHud(true);
  }

  function showMenu() {
    if (window.OMFAudio.startMenuAmbient) window.OMFAudio.startMenuAmbient();
    else window.OMFAudio.stopAmbient();
    ending = false;
    endingT = 0;
    storyOpen = false;
    closeSettings(false);
    hideMusicPanel();
    if (els.story) hide(els.story);
    hide(els.endScreen);
    if (els.endScreen) els.endScreen.classList.remove('is-3d');
    document.body.classList.remove('end-3d');
    resetWorld();
    player.vy = 0;
    mode = 'menu';
    updateMenuStats();
    updateModeUI();
    hide(els.dead);
    if (els.pause) els.pause.inert = false;
    hide(els.pause);
    show(els.menu);
    if (els.menu) els.menu.inert = false;
    document.body.dataset.mode = 'menu';
    if (els.hud) els.hud.inert = true;
    syncHud(true);
    syncClimberPicker();
    renderPortraits(true);
    els.startBtn.focus({ preventScroll: true });
  }

  function pauseRun() {
    if (mode !== 'playing') return;
    mode = 'paused';
    input.left = false;
    input.right = false;
    input.pointerId = null;
    show(els.pause);
    document.body.dataset.mode = 'paused';
    if (els.hud) els.hud.inert = true;
    if (window.OMFAudio.pauseAmbient) window.OMFAudio.pauseAmbient();
    else window.OMFAudio.stopAmbient();
    els.resumeBtn.focus({ preventScroll: true });
  }

  function resumeRun() {
    if (mode !== 'paused') return;
    hide(els.pause);
    mode = 'playing';
    document.body.dataset.mode = 'playing';
    if (els.hud) els.hud.inert = false;
    if (window.OMFAudio.resumeAmbient) window.OMFAudio.resumeAmbient();
    else window.OMFAudio.startAmbient();
  }

  function die() {
    if (mode !== 'playing') return;
    mode = 'dying';
    dyingT = 0.32;
    shake = 15;
    player.climb = null;
    player.vy = Math.min(player.vy, -260);
    player.vx *= 0.4;
    input.left = false;
    input.right = false;
    input.pointerId = null;

    runs += 1;
    newBest = floorReached > best;
    if (newBest) best = floorReached;
    if (score() > bestScore) bestScore = score();
    writeNum('utopia:omf:best', best);
    writeNum('utopia:omf:score', bestScore);
    writeNum('utopia:omf:runs', runs);

    window.OMFAudio.death();
    window.OMFAudio.stopAmbient();
    syncHud(true);
  }

  function updateDeadText() {
    els.deadFloor.textContent = pad3(floorReached);
    els.deadKicker.textContent = newBest ? t('NEW RECORD', 'رکورد تازه') : t('RUN OVER', 'پایان صعود');
    els.newBest.hidden = !newBest;
    if (newBest) {
      els.deadNote.textContent = t('New best. One floor higher now.', 'رکورد تازه. حالا یکی بالاتر.');
    } else if (best - floorReached > 0 && best - floorReached <= 8) {
      var gap = best - floorReached;
      els.deadNote.textContent = lang === 'fa'
        ? 'فقط ' + gap + ' طبقه تا بهترین رکوردت.'
        : gap + (gap === 1 ? ' floor' : ' floors') + ' to your best.';
    } else {
      els.deadNote.textContent = lang === 'fa'
        ? 'بهترین رکوردت: ' + pad3(best)
        : 'Your best: ' + pad3(best);
    }
    els.deadScore.textContent = fmt(score());
    els.deadSparks.textContent = String(sparksGot);
    els.deadEdges.textContent = String(edgeCount);
    if (els.deadStory) {
      if (gameMode === 'story') {
        els.deadStory.hidden = false;
        els.deadStory.textContent = storyDeathLine();
      } else {
        els.deadStory.hidden = true;
        els.deadStory.textContent = '';
      }
    }
  }

  function finishDeath() {
    mode = 'dead';
    updateMenuStats();
    updateDeadText();
    show(els.dead);
    document.body.dataset.mode = 'dead';
    if (els.hud) els.hud.inert = true;
    els.retryBtn.focus({ preventScroll: true });
    syncHud(true);
  }

  function storyDeathLine() {
    var zi = zoneIndexFor(floorReached);
    var z = ZONES2D[zi];
    var left = Math.max(1, STORY_FLOORS - floorReached);
    if (lang !== 'fa') {
      if (zi >= STORY_ZONES - 1) {
        return 'You stopped in “' + z.name + '” — ' + left + (left === 1 ? ' floor' : ' floors') + ' short of freedom.';
      }
      var s0 = zi * STORY_ZONE_SIZE;
      return 'You stopped in “' + z.name + '” — zone ' + (zi + 1) + ' of 5, floors ' + s0 + ' to ' + (s0 + STORY_ZONE_SIZE - 1) + '.';
    }
    if (zi >= STORY_ZONES - 1) {
      return 'در «' + z.fa + '» متوقف شدی — ' + faDigits(left) + ' طبقه تا آزادی مانده بود.';
    }
    var start = zi * STORY_ZONE_SIZE;
    var end = start + STORY_ZONE_SIZE - 1;
    return 'در «' + z.fa + '» متوقف شدی — منطقهٔ ' + faDigits(zi + 1) + ' از ۵، طبقه‌های ' +
      faDigits(start) + ' تا ' + faDigits(end) + '.';
  }

  // ------------------------------------------------------------------
  // Story overlay + freedom ending
  // ------------------------------------------------------------------

  function updateModeUI() {
    var story = gameMode === 'story';
    [els.modeStory, els.modeEndless].forEach(function (btn) {
      if (!btn) return;
      var on = btn.getAttribute('data-mode') === gameMode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    if (els.modeStory) els.modeStory.classList.toggle('is-done', storyDone);
    if (els.startFa) els.startFa.textContent = story ? 'شروع داستان' : 'شروع بی‌پایان';
    if (els.startEn) els.startEn.textContent = story ? 'START STORY' : 'START ENDLESS';
    if (els.modeNote) {
      if (story) {
        els.modeNote.textContent = storyDone
          ? t('Story complete — all five strata cleared. Climb again.', 'داستان را کامل کرده‌ای — پنج منطقه آزاد شد. دوباره صعود کن.')
          : t('5 zones × 45 floors — 225 floors to freedom.', '۵ منطقه × ۴۵ طبقه — ۲۲۵ طبقه تا آزادی.');
      } else {
        els.modeNote.textContent = t('Endless tower — a new zone every 20 floors, no ending.', 'برج بی‌پایان — هر ۲۰ طبقه یک منطقه، بدون پایان.');
      }
    }
  }

  function setGameMode(next, persist) {
    gameMode = next === 'endless' ? 'endless' : 'story';
    if (persist !== false) {
      try { localStorage.setItem('utopia:omf:mode', gameMode); } catch (e) { /* ignore */ }
    }
    updateModeUI();
    if (mode === 'menu' || mode === 'story') {
      resetWorld();
      updateMenuStats();
      syncHud(true);
    }
  }

  function buildStoryDots() {
    if (!els.storyDots || els.storyDots.children.length) return;
    for (var i = 0; i < STORY_PANELS; i += 1) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'story-dot';
      dot.setAttribute('data-panel', String(i));
      dot.setAttribute('aria-label', t('Page ', 'صفحهٔ ') + locDigits(i + 1));
      dot.addEventListener('click', function () {
        storyGo(parseInt(this.getAttribute('data-panel'), 10), true);
      });
      els.storyDots.appendChild(dot);
    }
  }

  function storyPanelEls() {
    return els.storyStage ? els.storyStage.querySelectorAll('.story-panel') : [];
  }

  function renderStory() {
    var panels = storyPanelEls();
    storyIndex = clamp(storyIndex, 0, STORY_PANELS - 1);
    for (var i = 0; i < panels.length; i += 1) {
      var on = i === storyIndex;
      panels[i].classList.toggle('is-active', on);
      panels[i].setAttribute('aria-hidden', on ? 'false' : 'true');
      panels[i].scrollTop = 0;
    }
    if (els.storyCount) els.storyCount.textContent = loc2(storyIndex + 1) + ' / ' + loc2(STORY_PANELS);
    if (els.storyDots) {
      for (var d = 0; d < els.storyDots.children.length; d += 1) {
        var dot = els.storyDots.children[d];
        dot.classList.toggle('is-active', d === storyIndex);
        dot.classList.toggle('is-done', d < storyIndex);
        dot.setAttribute('aria-label', t('Page ', 'صفحهٔ ') + locDigits(d + 1));
        if (d === storyIndex) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      }
    }
    if (els.storyBack) els.storyBack.disabled = storyIndex === 0;
    var last = storyIndex === STORY_PANELS - 1;
    if (els.storyNextFa) els.storyNextFa.textContent = last ? 'ادامه' : 'بعدی';
    if (els.storyNextEn) els.storyNextEn.textContent = last ? 'CONTINUE' : 'NEXT';
    if (els.storyNext) els.storyNext.setAttribute('aria-label', last ? t('Finish story and return to menu', 'پایان داستان و بازگشت به منو') : t('Next page', 'صفحهٔ بعد'));
  }

  function storyGo(index, fromUser) {
    if (!storyOpen) return;
    var next = clamp(index, 0, STORY_PANELS - 1);
    var changed = next !== storyIndex;
    storyIndex = next;
    renderStory();
    if (changed && fromUser && window.OMFAudio && window.OMFAudio.storyStep) {
      window.OMFAudio.storyStep(next);
    }
  }

  function showStory(from) {
    if (!els.story) return;
    buildStoryDots();
    storyOpen = true;
    storyIndex = 0;
    ending = false;
    endingT = 0;
    mode = 'story';
    document.body.dataset.mode = 'story';
    closeSettings(false);
    hideMusicPanel();
    hide(els.endScreen);
    hide(els.dead);
    hide(els.pause);
    els.story.hidden = false;
    if (els.menu) els.menu.inert = true;
    if (els.hud) els.hud.inert = true;
    renderStory();
    if (window.OMFAudio.startMenuAmbient) window.OMFAudio.startMenuAmbient();
    if (from !== 'silent') els.storyNext.focus({ preventScroll: true });
  }

  function closeStory(markSeen) {
    if (!storyOpen) return;
    storyOpen = false;
    if (markSeen !== false) {
      storySeen = true;
      writeNum('utopia:omf:storyseen', 1);
    }
    if (els.story) hide(els.story);
    if (els.menu) els.menu.inert = false;
    storyIndex = 0;
    mode = 'menu';
    document.body.dataset.mode = 'menu';
    if (window.OMFAudio.startMenuAmbient) window.OMFAudio.startMenuAmbient();
    syncHud(true);
    els.startBtn.focus({ preventScroll: true });
  }

  function storyNext() {
    if (!storyOpen) return;
    if (storyIndex < STORY_PANELS - 1) {
      storyGo(storyIndex + 1, true);
    } else {
      if (window.OMFAudio.click) window.OMFAudio.click();
      closeStory(true);
    }
  }

  function storyPrev() {
    if (!storyOpen) return;
    storyGo(storyIndex - 1, true);
  }

  function finishStory() {
    if (ending || mode === 'ending' || mode === 'end') return;
    ending = true;
    endingT = 1.35;
    mode = 'ending';
    floorReached = Math.max(floorReached, STORY_FLOORS);
    player.climb = null;
    input.left = false;
    input.right = false;
    input.pointerId = null;
    runs += 1;
    newBest = floorReached > best;
    if (newBest) best = floorReached;
    if (score() > bestScore) bestScore = score();
    writeNum('utopia:omf:best', best);
    writeNum('utopia:omf:score', bestScore);
    writeNum('utopia:omf:runs', runs);
    writeNum('utopia:omf:storydone', 1);
    storyDone = true;
    storySeen = true;
    writeNum('utopia:omf:storyseen', 1);
    if (window.OMFAudio.stopAmbient) window.OMFAudio.stopAmbient();
    if (window.OMFAudio.ending) window.OMFAudio.ending();
    document.body.dataset.mode = 'ending';
    if (els.hud) els.hud.inert = true;
    updateMenuStats();
    syncHud(true);
  }

  function showEnding() {
    if (mode !== 'ending') return;
    mode = 'end';
    ending = false;
    endingT = 0;
    document.body.dataset.mode = 'end';
    if (els.endClimber) els.endClimber.textContent = currentClimber().name;
    if (els.endFloor) els.endFloor.textContent = String(STORY_FLOORS);
    if (els.endScore) els.endScore.textContent = fmt(score());
    var end3d = !!(window.OMF3D && window.OMF3D.active);
    if (els.endScreen) els.endScreen.classList.toggle('is-3d', end3d);
    document.body.classList.toggle('end-3d', end3d);
    show(els.endScreen);
    if (els.hud) els.hud.inert = true;
    syncHud(true);
    if (els.endMenuBtn) els.endMenuBtn.focus({ preventScroll: true });
  }

  function show(el) { el.hidden = false; }
  function hide(el) { el.hidden = true; }

  function syncHud(force) {
    var f = floorReached;
    var b = best;
    var s = score();
    var sp = sparksGot;
    var cm = combo;
    var changed = force;
    if (f !== lastHud.floor) { els.floor.textContent = pad3(f); lastHud.floor = f; changed = true; }
    if (b !== lastHud.best) { els.best.textContent = pad3(b); lastHud.best = b; changed = true; }
    if (s !== lastHud.score) {
      els.score.textContent = fmt(s);
      if (els.currency) els.currency.textContent = fmt(s);
      lastHud.score = s;
      changed = true;
    }
    if (sp !== lastHud.sparks) { els.sparks.textContent = String(sp); lastHud.sparks = sp; changed = true; }
    if (cm !== lastHud.combo) {
      els.combo.hidden = cm < 2;
      els.combo.textContent = '×' + cm;
      lastHud.combo = cm;
      changed = true;
    }

    // daily challenge: climb to floor 225 — the story's way out
    var dailyGoal = STORY_FLOORS;
    var daily = clamp(f, 0, dailyGoal);
    if (daily !== lastHud.daily) {
      if (els.dailyFill) els.dailyFill.style.width = (daily / dailyGoal * 100).toFixed(2) + '%';
      if (els.dailyText) els.dailyText.textContent = lang === 'fa' ? faDigits(daily) + '/' + faDigits(dailyGoal) : daily + '/' + dailyGoal;
      lastHud.daily = daily;
    }

    // best record + percentile among all climbers
    var record = Math.max(best, f);
    if (record !== lastHud.record) {
      if (els.record) els.record.textContent = pad3(record);
      if (els.topPct) {
        var pct = Math.max(0.3, 60 / (1 + record / 45));
        els.topPct.textContent = lang === 'fa'
          ? 'جزو ' + faDigits(pct.toFixed(1)).replace('.', '٫') + '٪ برتر'
          : 'TOP ' + pct.toFixed(1) + '%';
      }
      lastHud.record = record;
    }

    // next reward: next 50-floor gate above the current floor (story's last gate is the exit)
    var reward;
    if (gameMode === 'story') {
      reward = Math.min(STORY_FLOORS, (Math.floor(f / 50) + 1) * 50);
    } else {
      reward = Math.max(50, (Math.floor(f / 50) + 1) * 50);
    }
    if (reward !== lastHud.reward || force) {
      if (els.rewardFloor) els.rewardFloor.textContent = lang === 'fa' ? 'طبقهٔ ' + faDigits(reward) : 'FLOOR ' + reward;
      if (els.rewardBox) els.rewardBox.classList.toggle('is-hot', f > 0 && reward - f <= 3);
      lastHud.reward = reward;
    }

    // right rail marker: progress toward the next reward gate (bottom → top)
    var marker;
    if (gameMode === 'story') {
      var gateStart = reward >= STORY_FLOORS ? STORY_FLOORS - 25 : reward - 50;
      var gateSpan = Math.max(1, reward - gateStart);
      marker = Math.round(clamp(1 - (f - gateStart) / gateSpan, 0, 1) * 1000) / 1000;
    } else {
      marker = Math.round((1 - (f % 50) / 50) * 1000) / 1000;
    }
    if (marker !== lastHud.marker) {
      if (els.marker) els.marker.style.top = (marker * 100).toFixed(1) + '%';
      lastHud.marker = marker;
    }

    if (changed && force) {
      els.deadScore.textContent = fmt(score());
    }
  }

  function updateMenuStats() {
    els.menuBest.textContent = pad3(best);
    els.menuRuns.textContent = String(runs).padStart(2, '0');
    els.deadScore.textContent = fmt(score());
  }

  function toggleSound() {
    muted = !muted;
    window.OMFAudio.setMuted(muted);
    updateSoundUI();
    if (!muted) {
      window.OMFAudio.unlock();
      window.OMFAudio.toggle();
      if (mode === 'playing') window.OMFAudio.startAmbient();
      else if ((mode === 'menu' || mode === 'story') && window.OMFAudio.startMenuAmbient) window.OMFAudio.startMenuAmbient();
    } else {
      window.OMFAudio.stopAmbient();
    }
  }

  function updateSoundUI() {
    [els.soundBtn].forEach(function (btn) {
      if (!btn) return;
      btn.classList.toggle('is-muted', muted);
      btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
      btn.setAttribute('aria-label', muted ? t('Sound off', 'صدا خاموش') : t('Sound on', 'صدا روشن'));
    });
    syncSettings();
  }

  // ------------------------------------------------------------------
  // Settings panel + language switching
  // ------------------------------------------------------------------

  // Renderer choice: 3D (Three.js tower) or 2D (lightweight canvas).
  // ?flat=1 forces 2D, ?flat=0 forces 3D; without a param the saved choice wins.
  function rendererFromEnv() {
    if (/[?&]flat=1(?:&|$)/.test(location.search)) return '2d';
    if (/[?&]flat=0(?:&|$)/.test(location.search)) return '3d';
    if (window.OMF3D && typeof window.OMF3D.active === 'boolean') return window.OMF3D.active ? '3d' : '2d';
    try { if (localStorage.getItem(RENDER_KEY) === '2d') return '2d'; } catch (e) { /* ignore */ }
    return '3d';
  }

  function currentRenderer() {
    if (window.OMF3D && typeof window.OMF3D.active === 'boolean') return window.OMF3D.active ? '3d' : '2d';
    return rendererFromEnv();
  }

  function setRenderer(next) {
    var target = next === '2d' ? '2d' : '3d';
    if (target === currentRenderer()) { syncSettings(); return; }
    try { localStorage.setItem(RENDER_KEY, target); } catch (e) { /* ignore */ }
    if (window.OMFAudio && window.OMFAudio.click) window.OMFAudio.click();
    var u = new URL(location.href);
    u.searchParams.set('flat', target === '2d' ? '1' : '0');
    location.replace(u.toString());
  }

  function syncSettings() {
    [[els.langFa, 'fa'], [els.langEn, 'en']].forEach(function (pair) {
      var btn = pair[0];
      if (!btn) return;
      var on = lang === pair[1];
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    var renderer = currentRenderer();
    [[els.render3d, '3d'], [els.render2d, '2d']].forEach(function (pair) {
      var btn = pair[0];
      if (!btn) return;
      var on = renderer === pair[1];
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-checked', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    if (els.setSound) {
      els.setSound.setAttribute('aria-checked', muted ? 'false' : 'true');
      els.setSound.setAttribute('aria-label', t('Sound', 'صدا'));
    }
    if (els.setSoundLabel) els.setSoundLabel.textContent = muted ? t('OFF', 'خاموش') : t('ON', 'روشن');
    var canPickMusic = mode === 'menu';
    if (els.setMusicGroup) els.setMusicGroup.hidden = !canPickMusic;
    if (els.setMusic) els.setMusic.disabled = !canPickMusic;
  }

  function openSettings() {
    if (!els.settingsPanel || settingsOpen) return;
    if (mode !== 'menu' && mode !== 'paused') return;
    if (storyOpen || musicOpen) return;
    settingsOpen = true;
    settingsReturnFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
    els.settingsPanel.hidden = false;
    if (els.menu) els.menu.inert = true;
    if (els.pause) els.pause.inert = true;
    if (els.hud) els.hud.inert = true;
    syncSettings();
    if (els.settingsClose) els.settingsClose.focus({ preventScroll: true });
  }

  function closeSettings(refocus) {
    if (!settingsOpen) return;
    settingsOpen = false;
    if (els.settingsPanel) hide(els.settingsPanel);
    if (els.menu) els.menu.inert = false;
    if (els.pause) els.pause.inert = false;
    var target = refocus === false ? null : settingsReturnFocus;
    settingsReturnFocus = null;
    if (target && target.focus && document.contains(target) && !target.hidden) {
      target.focus({ preventScroll: true });
    } else if (refocus !== false) {
      if (mode === 'paused' && els.pauseSettingsBtn) els.pauseSettingsBtn.focus({ preventScroll: true });
      else if (mode === 'menu' && els.menuSettingsBtn) els.menuSettingsBtn.focus({ preventScroll: true });
    }
  }

  function localizeDom() {
    var i;
    var nodes = document.querySelectorAll('[data-en][data-fa]');
    for (i = 0; i < nodes.length; i += 1) {
      nodes[i].textContent = lang === 'fa' ? nodes[i].getAttribute('data-fa') : nodes[i].getAttribute('data-en');
      nodes[i].setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    }
    var ar = document.querySelectorAll('[data-aria-en][data-aria-fa]');
    for (i = 0; i < ar.length; i += 1) {
      ar[i].setAttribute('aria-label', lang === 'fa' ? ar[i].getAttribute('data-aria-fa') : ar[i].getAttribute('data-aria-en'));
    }
  }

  function localizeDynamic() {
    if (musicNoteOverride) {
      musicNoteOverride = '';
      if (musicNoteTimer) {
        window.clearTimeout(musicNoteTimer);
        musicNoteTimer = 0;
      }
    }
    updateModeUI();
    syncClimberPicker();
    syncZoneHud(floorReached, false);
    if (mode === 'dead') updateDeadText();
    if (storyOpen) renderStory();
    if (musicOpen) renderMusicList();
    else syncMusicPanel();
    syncSettings();
    updateSoundUI();
    lastHud.floor = -1; lastHud.best = -1; lastHud.score = -1; lastHud.sparks = -1;
    lastHud.combo = -1; lastHud.daily = -1; lastHud.record = -1; lastHud.reward = -1; lastHud.marker = -1;
    syncHud(true);
  }

  function applyLang(next, persist) {
    lang = next === 'en' ? 'en' : 'fa';
    if (persist !== false) {
      try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    }
    var root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    root.setAttribute('data-lang', lang);
    if (document.body) document.body.dataset.lang = lang;
    localizeDom();
    localizeDynamic();
    return lang;
  }

  function update(dt) {
    clock += dt;

    if (mode === 'menu' || mode === 'story') {
      runT += dt;
      updatePlatforms(dt);
      updateParticles(dt);
      updateDust(dt);
      return;
    }

    if (mode === 'ending') {
      runT += dt;
      updatePlatforms(dt);
      updateParticles(dt);
      updateDust(dt);
      milestonePulse = Math.max(0, milestonePulse - dt);
      shake = Math.max(0, shake - dt * 16);
      player.y += 130 * dt;
      endingT -= dt;
      if (endingT <= 0) showEnding();
      return;
    }

    if (mode === 'end') {
      updateParticles(dt);
      updateDust(dt);
      return;
    }

    if (mode === 'playing' || mode === 'dying') {
      if (mode === 'playing') runT += dt;
      updatePlatforms(dt * (mode === 'dying' ? 0.35 : 1));

      if (mode === 'playing') {
        updatePlayer(dt);
        updateCamera(dt);
        updateSparks();
        updateParticles(dt);
        updateDust(dt);
        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) {
            comboTimer = 0;
            combo = 0;
          }
        }
        while (gen.y < camY + H + 320) spawnPlatform();
        prunePlatforms();
        milestonePulse = Math.max(0, milestonePulse - dt);
        shake = Math.max(0, shake - dt * 28);
        syncHud();
      } else {
        dyingT -= dt;
        player.vy -= GRAV * dt;
        player.y += player.vy * dt;
        player.x += player.vx * dt;
        player.vx *= Math.max(0, 1 - 2.5 * dt);
        player.squash *= Math.exp(-6 * dt);
        updateParticles(dt);
        updateDust(dt);
        milestonePulse = Math.max(0, milestonePulse - dt);
        shake = Math.max(0, shake - dt * 22);
        if (dyingT <= 0) finishDeath();
      }
    }
  }

  function prunePlatforms() {
    for (var i = platforms.length - 1; i >= 0; i -= 1) {
      var p = platforms[i];
      if (p.index > 0 && p.y < camY - 320) platforms.splice(i, 1);
    }
  }

  function burst(x, y, count, color, power) {
    for (var i = 0; i < count; i += 1) {
      var a = Math.random() * TAU;
      var s = (0.35 + Math.random() * 0.8) * (power || 150);
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * s,
        vy: Math.abs(Math.sin(a)) * s * 0.9 + 30,
        life: 0.3 + Math.random() * 0.45,
        maxLife: 0.75,
        size: 1.4 + Math.random() * 2.4,
        color: color,
        rot: Math.random() * TAU,
        spin: (Math.random() * 2 - 1) * 12
      });
    }
  }

  function shards(x, y, w) {
    for (var i = 0; i < 9; i += 1) {
      particles.push({
        x: x + (Math.random() - 0.5) * w,
        y: y,
        vx: (Math.random() * 2 - 1) * 150,
        vy: 40 + Math.random() * 170,
        life: 0.4 + Math.random() * 0.5,
        maxLife: 0.9,
        size: 3 + Math.random() * 5,
        color: i % 3 === 0 ? C.magenta : 'rgba(112,96,176,0.9)',
        rot: Math.random() * TAU,
        spin: (Math.random() * 2 - 1) * 10
      });
    }
  }

  function floatText(x, y, text, color, size) {
    floaters.push({ x: x, y: y, text: text, color: color, size: size || 12, life: 0.95, maxLife: 0.95 });
  }

  var vignetteGrad = null;
  var topFade = null;

  function buildGradients() {
    vignetteGrad = ctx.createRadialGradient(
      W / 2, H * 0.46, Math.min(W, H) * 0.18,
      W / 2, H * 0.52, Math.max(W, H) * 0.78
    );
    vignetteGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vignetteGrad.addColorStop(0.62, 'rgba(0,0,0,0.18)');
    vignetteGrad.addColorStop(1, 'rgba(0,0,0,0.62)');

    topFade = ctx.createLinearGradient(0, 0, 0, 146);
    topFade.addColorStop(0, 'rgba(5,4,12,0.66)');
    topFade.addColorStop(0.55, 'rgba(5,4,12,0.2)');
    topFade.addColorStop(1, 'rgba(5,4,12,0)');
  }

  function drawDust() {
    var z = currentZone();
    for (var i = 0; i < dust.length; i += 1) {
      var d = dust[i];
      ctx.globalAlpha = d.alpha * (0.65 + 0.35 * Math.sin(clock * 0.8 + d.phase));
      ctx.fillStyle = z.dust;
      ctx.fillRect(d.x, d.y, d.size, d.size);
    }
    ctx.globalAlpha = 1;
  }

  function hash01(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // 2D silhouette of the zone's authored landmark: obelisk / reactor ring / furnace / eclipse arch / crystal bloom
  function drawZoneLandmark(tint, zi) {
    var spanY = 820;
    var ly = ((camY * 0.3 + 120) % spanY + spanY) % spanY - 140;
    if (ly < -230 || ly > H + 230) return;
    var cx = W / 2 + Math.sin(camY * 0.004 + zi * 1.7) * 12;
    var body = rgba(tint.bg.drDark, 0.86);
    var line = rgba(tint.bg.colEdge, 0.5);
    var hot = rgba(tint.pt.move.edge, 0.6);
    var glow = rgba(tint.pt.solid.edge, 0.78);
    var shard2 = function (x, base, w, tipH, lean, fill) {
      ctx.save();
      ctx.translate(x, base);
      ctx.rotate(lean);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(-w, 0); ctx.lineTo(-w * 0.82, -tipH); ctx.lineTo(0, -tipH - w * 1.9); ctx.lineTo(w * 0.82, -tipH); ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();
      if (fill === body) { ctx.strokeStyle = line; ctx.stroke(); }
      ctx.restore();
    };
    ctx.save();
    ctx.translate(cx, ly);
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    if (zi === 0) {
      // rune obelisk + flanking pylons + halo rings
      ctx.strokeStyle = line; ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, -8, 96, 34, -0.22, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -4, 112, 42, 0.3, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30, 128); ctx.lineTo(-17, -104); ctx.lineTo(0, -124); ctx.lineTo(17, -104); ctx.lineTo(30, 128); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(-118, 40, 30, 124); ctx.strokeRect(-118, 40, 30, 124);
      ctx.fillRect(88, 40, 30, 124); ctx.strokeRect(88, 40, 30, 124);
      ctx.fillStyle = glow;
      for (var g0 = 0; g0 < 3; g0 += 1) ctx.fillRect(-4, 46 + g0 * 30, 8, 18);
      ctx.fillRect(-106, 58, 6, 86); ctx.fillRect(100, 58, 6, 86);
      ctx.beginPath(); ctx.moveTo(0, -170); ctx.lineTo(22, -128); ctx.lineTo(0, -86); ctx.lineTo(-22, -128); ctx.closePath(); ctx.fill();
      ctx.fillStyle = body; ctx.fillRect(-150, 164, 300, 20); ctx.fillRect(-112, 148, 224, 18);
    } else if (zi === 1) {
      // reactor torus gate
      ctx.strokeStyle = line; ctx.fillStyle = body;
      ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, 106, 0, TAU); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 88, 0, TAU); ctx.stroke();
      ctx.strokeStyle = line; ctx.beginPath(); ctx.arc(0, 0, 126, 0, TAU); ctx.stroke();
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = body; ctx.fillRect(-140, -150, 28, 290); ctx.fillRect(112, -150, 28, 290); ctx.fillRect(-156, -166, 312, 22); ctx.fillRect(-150, 140, 300, 22);
      ctx.fillStyle = glow; ctx.fillRect(-132, -116, 6, 204); ctx.fillRect(126, -116, 6, 204); ctx.fillRect(-30, -176, 60, 8);
      ctx.fillStyle = body;
      for (var c1 = 0; c1 < 8; c1 += 1) {
        var a1 = c1 * Math.PI / 4 + 0.39;
        ctx.save(); ctx.translate(Math.cos(a1) * 106, Math.sin(a1) * 106); ctx.rotate(a1); ctx.fillRect(-18, -17, 36, 34); ctx.restore();
      }
      ctx.fillRect(-150, 160, 300, 20); ctx.fillRect(-112, 146, 224, 16);
    } else if (zi === 2) {
      // blast furnace: twin towers + molten eye
      ctx.fillStyle = body; ctx.strokeStyle = line;
      ctx.beginPath(); ctx.moveTo(-118, 150); ctx.lineTo(-104, -80); ctx.lineTo(-62, -80); ctx.lineTo(-52, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(34, 150); ctx.lineTo(44, -124); ctx.lineTo(90, -124); ctx.lineTo(104, 150); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = body; ctx.fillRect(-22, -158, 44, 308);
      ctx.beginPath(); ctx.moveTo(-104, -80); ctx.lineTo(-83, -122); ctx.lineTo(-62, -80); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(44, -124); ctx.lineTo(67, -170); ctx.lineTo(90, -124); ctx.closePath(); ctx.fill();
      ctx.fillStyle = hot;
      ctx.beginPath(); ctx.moveTo(-96, -92); ctx.lineTo(-83, -150); ctx.lineTo(-70, -92); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(54, -136); ctx.lineTo(67, -196); ctx.lineTo(80, -136); ctx.closePath(); ctx.fill();
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 34, 40, 0, TAU); ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 34, 50, 0, TAU); ctx.stroke();
      ctx.lineWidth = 4; ctx.beginPath();
      ctx.moveTo(-30, -22); ctx.lineTo(-30, 86); ctx.moveTo(-10, -26); ctx.lineTo(-10, 90); ctx.moveTo(10, -26); ctx.lineTo(10, 90); ctx.moveTo(30, -22); ctx.lineTo(30, 86);
      ctx.stroke();
      ctx.fillStyle = hot; ctx.fillRect(-66, 104, 132, 22); ctx.fillRect(-90, -46, 40, 8); ctx.fillRect(52, -18, 42, 8);
      ctx.fillStyle = body; ctx.fillRect(-158, 164, 316, 20); ctx.fillRect(-118, 148, 236, 18);
    } else if (zi === 3) {
      // eclipse cathedral: gothic arch + eclipsed sun
      ctx.fillStyle = body; ctx.strokeStyle = line;
      ctx.fillRect(-122, 14, 26, 150); ctx.fillRect(96, 14, 26, 150);
      ctx.fillRect(-136, 6, 54, 16); ctx.fillRect(82, 6, 54, 16);
      ctx.lineWidth = 7; ctx.strokeStyle = glow;
      ctx.beginPath(); ctx.moveTo(-94, 14); ctx.lineTo(0, -128); ctx.lineTo(94, 14); ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = line;
      ctx.fillStyle = body; ctx.beginPath(); ctx.arc(0, 10, 62, 0, TAU); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = glow; ctx.beginPath(); ctx.arc(0, 10, 68, 0, TAU); ctx.stroke();
      ctx.lineWidth = 1.6; ctx.strokeStyle = hot; ctx.beginPath(); ctx.arc(0, 10, 84, 0, TAU); ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.moveTo(0, -122); ctx.lineTo(9, -72); ctx.lineTo(0, -60); ctx.lineTo(-9, -72); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-104, 10); ctx.lineTo(-78, 17); ctx.lineTo(-104, 24); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(104, 10); ctx.lineTo(78, 17); ctx.lineTo(104, 24); ctx.closePath(); ctx.fill();
      ctx.fillStyle = body; ctx.fillRect(-150, 164, 300, 20); ctx.fillRect(-112, 148, 224, 18);
      ctx.fillStyle = hot; ctx.fillRect(-46, 92, 7, 16); ctx.fillRect(39, 92, 7, 16);
    } else {
      // void bloom: crystal spire cluster + gyro ring
      ctx.strokeStyle = line; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -8, 108, 34, -0.2, 0, TAU); ctx.stroke();
      ctx.strokeStyle = hot; ctx.beginPath(); ctx.ellipse(0, -6, 126, 42, 0.24, 0, TAU); ctx.stroke();
      shard2(-78, 150, 18, 82, -0.34, body);
      shard2(-118, 150, 12, 52, -0.56, rgba(tint.bg.col, 0.9));
      shard2(82, 150, 19, 96, 0.32, body);
      shard2(122, 150, 13, 64, 0.58, rgba(tint.bg.col, 0.9));
      shard2(0, 156, 27, 156, 0.04, body);
      ctx.fillStyle = glow; ctx.beginPath(); ctx.moveTo(-3, 150); ctx.lineTo(-6, 36); ctx.lineTo(0, -8); ctx.lineTo(6, 36); ctx.lineTo(3, 150); ctx.closePath(); ctx.fill();
      ctx.fillStyle = body; ctx.fillRect(-134, 160, 268, 20); ctx.fillRect(-96, 144, 192, 18);
      ctx.fillStyle = hot;
      var gems = [[-86, -124], [88, -148], [26, -196]];
      for (var gi = 0; gi < gems.length; gi += 1) {
        ctx.beginPath();
        ctx.moveTo(gems[gi][0], gems[gi][1] - 13); ctx.lineTo(gems[gi][0] + 8, gems[gi][1]);
        ctx.lineTo(gems[gi][0], gems[gi][1] + 13); ctx.lineTo(gems[gi][0] - 8, gems[gi][1]);
        ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawBackground(tint) {
    var bd = tint.bg;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, tint.top);
    g.addColorStop(1, tint.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var scroll = camY * 0.14;

    // distant tower silhouettes with sparse lit slits
    ctx.save();
    for (var i = 0; i < 16; i += 1) {
      var left = i % 2 === 0;
      var f1 = hash01(i * 3.1 + 1.2);
      var f2 = hash01(i * 5.7 + 2.4);
      var f3 = hash01(i * 7.3 + 0.6);
      var cx = left ? W * (0.02 + f1 * 0.26) : W * (0.98 - f1 * 0.26);
      var tw = 36 + f2 * 62;
      var top = H * (0.02 + f3 * 0.5) - (scroll * (0.4 + f2 * 0.5)) % (H * 0.24);
      var tg = ctx.createLinearGradient(0, top, 0, H);
      tg.addColorStop(0, rgba(bd.twTop, (0.34 + f1 * 0.3).toFixed(3)));
      tg.addColorStop(0.6, rgba(bd.twMid, 0.5));
      tg.addColorStop(1, rgba(bd.twBot, 0.2));
      ctx.fillStyle = tg;
      ctx.fillRect(cx - tw / 2, top, tw, H - top + 20);
      ctx.fillStyle = rgba(bd.band, 0.05);
      for (var by = top + 34; by < H; by += 58 + f2 * 30) ctx.fillRect(cx - tw / 2, by, tw, 1.5);
      for (var r = 0; r < 18; r += 1) {
        for (var ci = 0; ci < 4; ci += 1) {
          var lit = hash01(i * 31.7 + r * 7.1 + ci * 2.3);
          if (lit > 0.11) continue;
          ctx.fillStyle = rgba(hash01(i * 13.3 + r * 3.9) < 0.62 ? bd.winA : bd.winB, (0.25 + lit * 4).toFixed(2));
          ctx.fillRect(cx - tw / 2 + 6 + ci * (tw / 4.4), top + 30 + r * H * 0.055, 2.4, 6);
        }
      }
    }
    ctx.restore();

    // the zone's landmark silhouette (obelisk / reactor gate / furnace / eclipse arch / crystal bloom)
    drawZoneLandmark(tint, zoneIndexFor(floorReached));

    // monolithic column drums receding into fog
    var drums = [
      { x: 92, w: 126, r: 0.8, seed: 2.2 },
      { x: 430, w: 142, r: 0.64, seed: 7.7 },
      { x: 236, w: 104, r: 0.5, seed: 4.4 }
    ];
    for (var d = 0; d < drums.length; d += 1) {
      var col = drums[d];
      var shift = ((camY * col.r) % 96 + 96) % 96;
      var cg = ctx.createLinearGradient(col.x - col.w / 2, 0, col.x + col.w / 2, 0);
      cg.addColorStop(0, rgba(bd.drDark, (0.82 * col.r + 0.14).toFixed(2)));
      cg.addColorStop(0.36, rgba(bd.drHi, (0.6 * col.r + 0.18).toFixed(2)));
      cg.addColorStop(0.62, rgba(bd.drMid, (0.5 * col.r + 0.16).toFixed(2)));
      cg.addColorStop(1, rgba(bd.drBot, (0.86 * col.r + 0.12).toFixed(2)));
      ctx.fillStyle = cg;
      ctx.fillRect(col.x - col.w / 2, -20, col.w, H + 40);
      for (var yy = -96 + shift; yy < H + 96; yy += 96) {
        ctx.fillStyle = rgba(bd.col, (0.38 * col.r + 0.08).toFixed(2));
        ctx.fillRect(col.x - col.w / 2 - 5, yy, col.w + 10, 15);
        ctx.fillStyle = rgba(bd.colDark, 0.85);
        ctx.fillRect(col.x - col.w / 2 - 5, yy + 15, col.w + 10, 5);
        ctx.fillStyle = rgba(bd.colEdge, (0.16 * col.r + 0.04).toFixed(2));
        ctx.fillRect(col.x - col.w / 2 - 5, yy + 15, col.w + 10, 1);
        for (var k = 0; k < 3; k += 1) {
          var ly = yy + 30 + k * 21;
          var lx = col.x - col.w / 2 + 14 + hash01(col.seed + d * 3 + k * 5.3 + yy * 0.01) * (col.w - 34);
          ctx.fillStyle = hash01(k * 4.7 + col.seed + yy * 0.02) < 0.5
            ? rgba(bd.liteA, (0.34 * col.r + 0.1).toFixed(2))
            : rgba(bd.liteB, (0.28 * col.r + 0.08).toFixed(2));
          ctx.fillRect(lx, ly, 3.2, 11 + k * 4);
        }
      }
    }

    // zone bloom in the shaft
    var rg = ctx.createRadialGradient(W / 2, H * 0.4, 20, W / 2, H * 0.46, Math.max(W, H) * 0.74);
    rg.addColorStop(0, tint.glow);
    rg.addColorStop(0.55, 'rgba(0,0,0,0)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // soft side darkening so the play field lifts off the towers
    var sg = ctx.createLinearGradient(0, 0, W, 0);
    sg.addColorStop(0, rgba(bd.drBot, 0.5));
    sg.addColorStop(0.2, rgba(bd.drBot, 0));
    sg.addColorStop(0.8, rgba(bd.drBot, 0));
    sg.addColorStop(1, rgba(bd.drBot, 0.5));
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.05 + milestonePulse * 0.07;
    ctx.fillStyle = rgba(tint.pale, 0.9);
    ctx.font = '200 ' + Math.round(Math.min(H * 0.46, 420)) + 'px "Exo 2", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '8px';
    ctx.fillText(pad3(milestoneNum), W / 2, H * 0.54 + Math.sin(clock * 0.4) * 4);
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.restore();

    drawDust();
  }

  function drawWalls(tint) {
    ctx.fillStyle = tint.wall;
    ctx.fillRect(0, 0, WALL, H);
    ctx.fillRect(W - WALL, 0, WALL, H);

    ctx.fillStyle = tint.rail;
    ctx.fillRect(WALL - 1, 0, 1, H);
    ctx.fillRect(W - WALL, 0, 1, H);

    ctx.strokeStyle = tint.hatch;
    ctx.lineWidth = 1;
    for (var y = -30; y < H + 40; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(WALL, y + 16);
      ctx.moveTo(W - WALL, y);
      ctx.lineTo(W, y + 16);
      ctx.stroke();
    }

    ctx.font = '500 8px "Exo 2", "Segoe UI", Arial, sans-serif';
    ctx.fillStyle = tint.label;
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead || p.index === 0 || p.index % 5 !== 0) continue;
      var sy = H - (p.y - camY);
      if (sy < 24 || sy > H - 16) continue;
      ctx.textAlign = 'right';
      ctx.fillText(pad3(p.index), WALL - 7, sy + 9);
      ctx.textAlign = 'left';
      ctx.fillText(pad3(p.index), W - WALL + 7, sy + 9);
    }

    ctx.save();
    ctx.translate(14, H * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = rgba(tint.pale, 0.13);
    ctx.font = '500 8px "Exo 2", "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ATOMRISE  —  KEEP CLIMBING', 0, 0);
    ctx.restore();
  }

  function drawPlatforms() {
    var zone = currentZone();
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (p.dead) continue;
      var sy = H - (p.y - camY);
      if (sy < -70 || sy > H + 90) continue;

      var skin = zone.pt[p.type] || zone.pt.solid;
      var body = skin.body;
      var edge = skin.edge;
      var glow = ZONE_PT_GLOW[p.type] || ZONE_PT_GLOW.solid;

      var prof = PLAT_PROFILES[p.shape] || PLAT_PROFILES.slab;
      var flip = p.flip === -1 ? -1 : 1;
      var hw = p.w / 2;
      var DEPTH = 30;              // px per profile depth unit
      var pts = prof.pts;

      ctx.save();
      var jx = 0;
      if (p.breaking) {
        ctx.globalAlpha = Math.max(0, 1 - p.breakT / 0.3);
        jx = Math.sin(clock * 90) * 2;
        sy += Math.cos(clock * 75) * 1.5;
      }

      var cx = p.x + jx;
      var x = cx - hw;

      function vx(k) { return cx + pts[k][0] * hw * flip; }
      function vy(k) { return sy - pts[k][1] * DEPTH; }
      function traceHull(g, ox, oy) {
        g.beginPath();
        g.moveTo(vx(0) + ox, vy(0) + oy);
        for (var k = 1; k < pts.length; k += 1) g.lineTo(vx(k) + ox, vy(k) + oy);
        g.closePath();
      }

      // coloured silhouette bloom + hard drop shadow
      ctx.save();
      traceHull(ctx, 0, 0);
      ctx.shadowColor = edge;
      ctx.shadowBlur = 12;
      ctx.fillStyle = rgba(zone.bg.drBot, 0.5);
      ctx.fill();
      ctx.restore();

      traceHull(ctx, 3, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fill();

      // hull body
      traceHull(ctx, 0, 0);
      ctx.fillStyle = body;
      ctx.fill();

      // neon-lit body gradient keeps the black hull readable against the shaft
      var maxDepth = 0;
      for (var md = 0; md < pts.length; md += 1) maxDepth = Math.max(maxDepth, -pts[md][1]);
      var hullGrad = ctx.createLinearGradient(0, sy, 0, sy + maxDepth * DEPTH);
      hullGrad.addColorStop(0, hexA(edge, 0.16));
      hullGrad.addColorStop(0.55, hexA(edge, 0.055));
      hullGrad.addColorStop(1, hexA(edge, 0.015));
      ctx.fillStyle = hullGrad;
      ctx.fill();

      // top sheen, clipped to the hull
      ctx.save();
      traceHull(ctx, 0, 0);
      ctx.clip();
      ctx.fillStyle = rgba(zone.sheen, 0.09);
      ctx.fillRect(x, sy, p.w, 6);
      ctx.restore();

      // etched neon plate + type etchings ride the top band
      var decoW = p.w * prof.decoW;
      if (prof.decoW > 0 && decoW > 66) {
        var dcx = cx + (prof.decoX || 0) * hw * flip;
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = edge;
        ctx.fillStyle = edge;
        ctx.lineWidth = 1;
        var tx = dcx - decoW / 2 + 9;
        var ty = sy + 7.4;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 2.8);
        ctx.lineTo(tx + 3, ty + 2.6);
        ctx.lineTo(tx - 3, ty + 2.6);
        ctx.closePath();
        ctx.stroke();
        var bx = dcx + decoW / 2 - 27;
        ctx.fillRect(bx, sy + 5.8, 17, 1.2);
        ctx.globalAlpha = 0.34;
        ctx.fillRect(bx, sy + 8.8, 9, 1.2);
        ctx.restore();
      }

      if (p.type === 'move') {
        var slide = Math.sin(clock * 3 + p.phase) * 4;
        ctx.fillStyle = hexA(edge, 0.72);
        ctx.fillRect(p.x - 25 + slide + jx, sy + 7.4, 9, 1.5);
        ctx.fillRect(p.x + 16 + slide + jx, sy + 7.4, 9, 1.5);
      } else if (p.type === 'vmove') {
        ctx.strokeStyle = hexA(edge, 0.75);
        ctx.lineWidth = 1.3;
        var vy2 = sy + 6.6 + Math.sin(clock * 3 + p.phase) * 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 24, vy2 + 3.6);
        ctx.lineTo(cx - 20, vy2);
        ctx.lineTo(cx - 16, vy2 + 3.6);
        ctx.moveTo(cx + 16, vy2);
        ctx.lineTo(cx + 20, vy2 + 3.6);
        ctx.lineTo(cx + 24, vy2);
        ctx.stroke();
      } else if (p.type === 'crumble') {
        ctx.strokeStyle = hexA(edge, 0.66);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + p.w * 0.28, sy + 3);
        ctx.lineTo(x + p.w * 0.34, sy + 8);
        ctx.lineTo(x + p.w * 0.27, sy + 13);
        ctx.moveTo(x + p.w * 0.7, sy + 3);
        ctx.lineTo(x + p.w * 0.63, sy + 7.5);
        ctx.stroke();
      } else if (p.type === 'start') {
        ctx.strokeStyle = rgba(zone.pale, 0.12);
        for (var hx = x + 6; hx < x + p.w - 4; hx += 9) {
          ctx.beginPath();
          ctx.moveTo(hx, sy + 4);
          ctx.lineTo(hx + 6, sy + 12);
          ctx.stroke();
        }
      }

      // faint outline
      traceHull(ctx, 0, 0);
      ctx.strokeStyle = rgba(zone.outline, 0.3);
      ctx.lineWidth = 1;
      ctx.stroke();

      // neon contour along the lower silhouette edges
      ctx.save();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.shadowColor = edge;
      ctx.shadowBlur = glow * 0.7;
      ctx.globalAlpha = 0.9;
      for (var gi = 0; gi < prof.glow.length; gi += 1) {
        var a = prof.glow[gi];
        var b = (a + 1) % pts.length;
        ctx.beginPath();
        ctx.moveTo(vx(a), vy(a));
        ctx.lineTo(vx(b), vy(b));
        ctx.stroke();
      }
      ctx.restore();

      // pink light strips at the top corners
      ctx.fillStyle = rgba(zone.strip, 0.85);
      ctx.fillRect(x - 1, sy + 1, 1.6, 8);
      ctx.fillRect(x + p.w - 0.6, sy + 1, 1.6, 8);

      // warp-around neon lip
      ctx.save();
      ctx.shadowColor = edge;
      ctx.shadowBlur = glow;
      ctx.fillStyle = edge;
      ctx.fillRect(x, sy, p.w, 3);
      ctx.restore();

      // spring coil sits above the deck, so it is never clipped by the hull
      if (p.type === 'spring') {
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        var baseY = sy - 2;
        ctx.moveTo(cx - 10, baseY);
        for (var s = 0; s < 4; s += 1) {
          ctx.lineTo(cx + (s % 2 === 0 ? 9 : -9), baseY - (s + 1) * 3);
        }
        ctx.stroke();
        ctx.fillStyle = edge;
        ctx.fillRect(cx - 11, baseY - 13, 22, 2);
      }

      // floor tag: start + every 5th slab, mirroring the 3D plates
      if (p.index === 0 || p.index % 5 === 0) {
        var tagX = cx + (prof.tagX || 0) * hw * flip;
        ctx.font = '500 7px "Exo 2", "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = rgba(zone.pale, p.type === 'start' ? 0.5 : 0.4);
        ctx.fillText(pad3(p.index), tagX, sy + 7.4);
      }

      ctx.restore();
    }
  }

  function traceShard(g, x, y, hw, hh) {
    g.beginPath();
    g.moveTo(x, y - hh);
    g.lineTo(x + hw, y);
    g.lineTo(x, y + hh);
    g.lineTo(x - hw, y);
    g.closePath();
  }

  // Point pickups: a holographic "cyber glitch" shard — quivering, snapping sideways on
  // glitch ticks, RGB-split into cyan/magenta ghosts, bracketed by a shaking lock-on reticle.
  function drawSparks() {
    for (var i = 0; i < platforms.length; i += 1) {
      var p = platforms[i];
      if (!p.hasSpark || p.sparkTaken || p.dead) continue;
      var bob = Math.sin(runT * 3 + p.phase) * 4.5;
      var baseY = H - (p.y + 43 + bob - camY);
      if (baseY < -36 || baseY > H + 36) continue;

      var amp = reduceMotion ? 0.35 : 1;
      var rt = clock * 17 + p.phase * 5.3;
      var tick = Math.floor(rt);
      var tf = rt - tick;
      var h = function (n) {
        var v = Math.sin((n + 1) * 127.1 + tick * 311.7 + p.phase * 91.3) * 43758.5453;
        return v - Math.floor(v);
      };
      var kick = h(1) > 0.7 && tf < 0.55 ? 1 : 0;
      var cx = p.x + ((h(2) - 0.5) * 2.6 + (kick ? (h(3) - 0.5) * 9 : 0)) * amp;
      var cy = baseY + ((h(4) - 0.5) * 2.2 + (kick ? (h(5) - 0.5) * 5 : 0)) * amp;
      var pulse = 1 + Math.sin(clock * 6.2 + p.phase) * 0.09;
      var hh = 7.9 * pulse;

      // broken cyan/violet halo
      var halo = ctx.createRadialGradient(cx, cy, 1, cx, cy, 27);
      halo.addColorStop(0, 'rgba(124,236,255,0.42)');
      halo.addColorStop(0.42, 'rgba(164,104,255,0.21)');
      halo.addColorStop(1, 'rgba(120,60,255,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(cx - 27, cy - 27, 54, 54);

      // glitch scan-slices sliding across the pickup
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var b = 0; b < 4; b += 1) {
        var bw = (8 + h(10 + b) * 17) * amp * (kick ? 1.25 : 0.85);
        var bx = cx + (h(20 + b) - 0.5) * 22;
        var by = cy + (h(30 + b) - 0.5) * 20;
        ctx.fillStyle = b % 2 ? 'rgba(255,84,224,0.62)' : 'rgba(92,236,255,0.62)';
        ctx.fillRect(bx - bw / 2, by, bw, 1.4);
      }
      ctx.restore();

      // shaking lock-on brackets
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((h(6) - 0.5) * 0.7 + (kick ? 0.32 * (h(9) < 0.5 ? -1 : 1) : 0));
      var br = 12 + pulse * 2 + (kick ? 2 : 0);
      var bl = 3.6;
      ctx.strokeStyle = 'rgba(126,240,255,' + (0.55 + 0.38 * h(7)).toFixed(2) + ')';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (var q = 0; q < 4; q += 1) {
        var sxq = q === 0 || q === 3 ? -1 : 1;
        var syq = q < 2 ? -1 : 1;
        ctx.moveTo(sxq * br, syq * (br - bl));
        ctx.lineTo(sxq * br, syq * br);
        ctx.lineTo(sxq * (br - bl), syq * br);
      }
      ctx.stroke();
      ctx.restore();

      // chromatic ghost shards split apart as the glitch snaps
      var split = (1.6 + h(8) * 1.9 + kick * 2.8) * amp;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#ff4fd8';
      ctx.fillStyle = 'rgba(255,79,216,0.74)';
      traceShard(ctx, -split, split * 0.45, 4.6, hh * 0.96);
      ctx.fill();
      ctx.shadowColor = '#53e6ff';
      ctx.fillStyle = 'rgba(83,230,255,0.78)';
      traceShard(ctx, split, -split * 0.45, 4.6, hh * 0.96);
      ctx.fill();
      ctx.restore();

      // solid core shard, cut into displaced cyan/magenta slices like a corrupt hologram
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.16 + Math.sin(clock * 1.7 + p.phase) * 0.12 + (h(11) - 0.5) * 0.18 * amp);
      ctx.shadowColor = 'rgba(190,228,255,0.95)';
      ctx.shadowBlur = 9;
      ctx.fillStyle = '#eefaff';
      traceShard(ctx, 0, 0, 4.7, hh);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.beginPath();
      ctx.rect(-9, -3.4 + (h(12) - 0.5) * 1.2, 18, 2.2);
      ctx.clip();
      ctx.fillStyle = '#59e8ff';
      traceShard(ctx, (2.2 + h(13) * 2.4) * (kick ? 1.5 : 1), 0, 4.7, hh);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.rect(-9, 1.2 + (h(14) - 0.5) * 1.2, 18, 2.1);
      ctx.clip();
      ctx.fillStyle = '#ff63dd';
      traceShard(ctx, -(2.3 + h(15) * 2.3) * (kick ? 1.5 : 1), 0, 4.7, hh);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      var cs = 1.5 + 0.5 * pulse;
      ctx.fillRect(-cs / 2, -cs / 2, cs, cs);
      // loose pixel debris flickering around the shard
      for (var d = 0; d < 5; d += 1) {
        if (h(70 + d) < (kick ? 0.25 : 0.48)) continue;
        ctx.fillStyle = d % 2 ? '#ff63dd' : '#59e8ff';
        var dsz = 1.2 + h(60 + d) * 1.7;
        ctx.fillRect((h(40 + d) - 0.5) * 27, (h(50 + d) - 0.5) * 25, dsz, dsz);
      }
      ctx.restore();
    }
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ------------------------------------------------------------------
  // Climber picker
  // ------------------------------------------------------------------

  var portraitT = 0;

  function buildClimberPicker() {
    if (!els.climberRow) return;
    els.climberRow.textContent = '';

    CLIMBERS.forEach(function (c, i) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pick-card';
      btn.dataset.climber = c.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-label', climberRoleText(c) + ' — ' + c.name);
      btn.style.setProperty('--accent', c.accent);

      var cv = document.createElement('canvas');
      cv.width = 132;
      cv.height = 168;
      cv.setAttribute('aria-hidden', 'true');
      btn.appendChild(cv);

      var label = document.createElement('span');
      label.textContent = c.name;
      btn.appendChild(label);

      btn.addEventListener('click', function () {
        window.OMFAudio.click();
        selectClimber(i);
      });
      els.climberRow.appendChild(btn);
    });

    els.climberRow.addEventListener('keydown', function (e) {
      var step = 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') step = 1;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') step = -1;
      if (!step) return;
      e.preventDefault();
      selectClimber(climberIndex + step);
      var next = els.climberRow.children[climberIndex];
      if (next) next.focus({ preventScroll: true });
    });

    syncClimberPicker();
  }

  function climberRoleText(c) {
    return lang === 'fa' ? c.role : (c.roleEn || c.name);
  }

  function syncClimberPicker() {
    var c = currentClimber();
    if (els.climberRow) {
      var cards = els.climberRow.children;
      for (var i = 0; i < cards.length; i += 1) {
        var on = i === climberIndex;
        cards[i].classList.toggle('is-active', on);
        cards[i].setAttribute('aria-checked', on ? 'true' : 'false');
        cards[i].setAttribute('aria-label', climberRoleText(CLIMBERS[i] || c) + ' — ' + (CLIMBERS[i] || c).name);
        cards[i].tabIndex = on ? 0 : -1;
      }
    }
    if (els.climberRole) {
      els.climberRole.textContent = climberRoleText(c);
      els.climberRole.setAttribute('dir', lang === 'fa' ? 'rtl' : 'ltr');
    }
    document.body.dataset.climber = c.id;
  }

  function selectClimber(i) {
    climberIndex = (i + CLIMBERS.length) % CLIMBERS.length;
    writeNum('utopia:omf:climber', climberIndex);
    syncClimberPicker();
    if (window.OMF3D && window.OMF3D.setClimber) window.OMF3D.setClimber();
    renderPortraits(true);
  }

  function renderPortraits(force) {
    if (!els.climberRow || mode !== 'menu') return;
    if (!force && clock - portraitT < 1 / 12) return;
    portraitT = clock;

    var cards = els.climberRow.children;
    for (var i = 0; i < cards.length; i += 1) {
      var cv = cards[i].querySelector('canvas');
      if (!cv) continue;
      var g = cv.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.save();
      g.translate(cv.width * 0.55, cv.height * 0.88);
      var sc = cv.width / 46;
      g.scale(sc, sc);
      drawClimberFigure(g, CLIMBERS[i], {
        t: clock + i * 0.83,
        vx: Math.sin(clock * 0.7 + i * 1.9) * 90,
        vy: 360 + Math.sin(clock * 1.4 + i * 1.3) * 160,
        squash: 0,
        mode: 'portrait'
      });
      g.restore();
    }
  }

  // ------------------------------------------------------------------
  // Player drawing
  // ------------------------------------------------------------------

  function figSeg(g, x1, y1, x2, y2, w, color) {
    g.strokeStyle = color;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
  }

  function figRound(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function hexA(hex, a) {
    var h = String(hex || '#b794ff').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) return 'rgba(183,148,255,' + a.toFixed(3) + ')';
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }

  // Hooded glider — used for the 2D fallback, flat mode and picker portraits.
  // Origin (0,0) = feet; up is negative Y; the figure is ~46 units tall.
  function drawClimberFigure(g, c, pose) {
    var t = pose.t || 0;
    var mode = pose.mode || 'playing';
    var portrait = mode === 'portrait';
    var idle = mode === 'menu';
    var dying = mode === 'dying' || mode === 'dead';
    var speed = clamp(Math.abs(pose.vx || 0) / MAX_VX, 0, 1);
    var vy = pose.vy || 0;
    var climb = portrait ? 0.55 : idle ? 0 : clamp(vy / 720, 0, 1);
    var fall = (portrait || idle) ? 0 : clamp(-vy / 720, 0, 1);
    var land = clamp(pose.squash || 0, 0, 1);
    var glide = portrait ? 1 : 0;
    var dir = (pose.vx || 0) > 12 ? 1 : (pose.vx || 0) < -12 ? -1 : 1;
    var ph = t * (7.2 + speed * 4.0 + climb * 2.0);
    var breathe = idle ? Math.sin(t * 2.1) * 0.55 : 0;
    var bob = portrait ? Math.sin(t * 1.7) * 0.8 : 0;
    var bulk = c.bulk || 1;
    var pulse = 0.82 + 0.18 * Math.sin(t * 3.2);

    var HIP = -18.4 + land * 2.0 + breathe + bob;
    var SHO = -31.9 + land * 1.3 + breathe + bob;
    var HEAD = -38.9 + land * 1.0 + breathe + bob;
    var HEM = HIP + 11.6;
    var drape = -dir * (1.0 * speed + 1.9 * glide + 0.6 * climb);

    // ---- violet halo behind the wraith
    if (portrait) {
      var bed = g.createRadialGradient(0, -24, 2, 0, -24, 31);
      bed.addColorStop(0, 'rgba(126,88,255,0.22)');
      bed.addColorStop(0.55, 'rgba(84,54,190,0.09)');
      bed.addColorStop(1, 'rgba(60,36,150,0)');
      g.fillStyle = bed;
      g.fillRect(-34, -58, 68, 68);
    }
    var haloR = 25 + Math.sin(t * 2.4) * 1.2;
    var halo = g.createRadialGradient(dir * 0.4, -33 + bob, 1.5, dir * 0.4, -33 + bob, haloR);
    halo.addColorStop(0, hexA(c.accent, 0.4 + 0.06 * pulse));
    halo.addColorStop(0.42, hexA(c.accent, 0.16));
    halo.addColorStop(1, hexA(c.accent, 0));
    g.fillStyle = halo;
    g.fillRect(-33, -61, 66, 63);

    if (portrait) {
      g.save();
      g.fillStyle = hexA(c.trim, 0.55);
      g.shadowColor = c.accent;
      g.shadowBlur = 6;
      for (var di = 0; di < 3; di += 1) {
        var da = t * (0.5 + di * 0.14) + di * 2.1 + 0.6;
        var dx = Math.cos(da) * (13 + di * 2) + 2;
        var dy = -31 + Math.sin(da * 1.3 + di) * 12;
        var ds = 0.95 + di * 0.25 + Math.sin(t * 2.4 + di) * 0.2;
        g.save();
        g.translate(dx, dy);
        g.rotate(Math.PI / 4);
        g.fillRect(-ds, -ds, ds * 2, ds * 2);
        g.restore();
      }
      g.restore();
    }

    // ---- courier pack
    if (c.pack) {
      g.save();
      g.translate(-dir * 6.6 * bulk, (SHO + HIP) * 0.5 + 1.2);
      g.fillStyle = c.coatDark;
      figRound(g, -3.6, -6.4, 7.2, 12.4, 2.4);
      g.fill();
      g.strokeStyle = hexA(c.trim, 0.32);
      g.lineWidth = 0.7;
      g.stroke();
      g.fillStyle = hexA(c.trim, 0.5);
      g.fillRect(-3.2, -3.6, 6.4, 1.0);
      g.restore();
    }

    // ---- ragged cape ribbons streaming behind
    var baseLen = (portrait ? 12.2 : 13.6) + speed * 3.1 + climb * 1.0;
    for (var ri = 0; ri < 6; ri += 1) {
      var rf = ri / 5;
      var sx = -dir * (3.2 + rf * 1.1) * bulk;
      var sy = SHO + 1.0 + rf * 15.6;
      var len = baseLen * (0.92 + 0.1 * Math.sin(t * 1.6 + ri * 1.3)) + ri * 0.75;
      var wave = Math.sin(t * (4.6 + speed * 2.2) - ri * 0.95) * (1.05 + 0.55 * speed + 0.45 * glide) * (0.45 + rf * 0.75);
      var lift = fall * 2.4 * (1 - rf) - climb * 0.9 * rf;
      var ex = sx - dir * len;
      var ey = sy + 1.9 + rf * 1.6 + wave + lift - glide * rf * 1.2;
      var mx = sx - dir * len * (0.48 + 0.08 * Math.sin(t * 2.2 + ri));
      var my = sy + (ey - sy) * 0.32 - 0.9 - wave * 0.35;
      var w0 = 2.55 - rf * 0.45;
      var wMid = 1.85 - rf * 0.35;
      var wTip = 0.35;

      g.beginPath();
      g.moveTo(sx, sy - w0);
      g.quadraticCurveTo(mx, my - wMid, ex, ey - wTip);
      g.quadraticCurveTo(mx + dir * 0.8, my + wMid * 0.9, sx, sy + w0);
      g.closePath();
      g.fillStyle = (ri % 2 === 0) ? c.scarf : c.coatDark;
      g.fill();
      if (ri % 2 === 0) {
        g.strokeStyle = hexA(c.trim, 0.34);
        g.lineWidth = 0.55;
        g.beginPath();
        g.moveTo(sx, sy - w0);
        g.quadraticCurveTo(mx, my - wMid, ex, ey - wTip);
        g.stroke();
      }
    }

    // ---- arms
    function armPose(side) {
      var shx = side * 5.9 * bulk;
      var shy = SHO + 2.4;
      var ex;
      var ey;
      var hx;
      var hy;
      var reach = Math.max(0, Math.sin(ph + (side < 0 ? Math.PI : 0)));
      if (portrait) {
        ex = side * 11.2 * bulk;
        ey = SHO + 4.2 + side * 0.8 + Math.sin(t * 2.2 + side) * 0.35;
        hx = side * 14.6 * bulk;
        hy = SHO + 6.6 - side * 0.9 + Math.sin(t * 2.5 + side * 1.4 + 1) * 0.55;
      } else if (dying) {
        ex = side * 10.4 * bulk;
        ey = SHO - 1.4 + Math.sin(t * 17 + side) * 1.6;
        hx = side * 14.4 * bulk;
        hy = SHO - 5.2 + Math.cos(t * 15 + side) * 2.0;
      } else if (idle) {
        ex = side * 8.0 * bulk;
        ey = SHO + 7.2;
        hx = side * 7.4 * bulk;
        hy = SHO + 12.6 + Math.sin(t * 2.1 + side) * 0.35;
      } else if (fall > 0.12) {
        ex = side * (9.2 + 2.4 * fall) * bulk;
        ey = SHO + 1.6 - 3.4 * fall + Math.sin(t * 13 + side * 2) * 0.6 * fall;
        hx = side * (11.8 + 3.4 * fall) * bulk;
        hy = SHO + 2.4 - 8.2 * fall + Math.cos(t * 12 + side) * 0.8 * fall;
      } else {
        var up = Math.max(0.25, climb);
        ex = side * (8.6 + reach * 1.4) * bulk;
        ey = SHO + 5.0 - (1.2 + reach * 3.6) * up;
        hx = side * (10.8 + reach * 1.9) * bulk;
        hy = SHO + 7.8 - (1.8 + reach * 9.6) * up + Math.sin(ph + side) * 0.4 * (1 - climb);
      }
      return { sx: shx, sy: shy, ex: ex, ey: ey, hx: hx, hy: hy };
    }

    function drawArm(side, back) {
      var a = armPose(side);
      figSeg(g, a.sx, a.sy, a.ex, a.ey, 3.9 * bulk, back ? c.coatDark : c.coat);
      g.fillStyle = back ? c.coatDark : c.coat;
      g.beginPath();
      g.arc(a.ex, a.ey, 1.9 * bulk, 0, TAU);
      g.fill();
      figSeg(g, a.ex, a.ey, a.hx, a.hy, 3.2 * bulk, c.coatDark);

      var cdx = a.hx - a.ex;
      var cdy = a.hy - a.ey;
      var cd = Math.sqrt(cdx * cdx + cdy * cdy) || 1;
      var ux = cdx / cd;
      var uy = cdy / cd;
      g.strokeStyle = hexA(c.trim, back ? 0.42 : 0.68);
      g.lineWidth = 1.1;
      g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(a.ex + ux * (cd - 2.2) - uy * 1.9, a.ey + uy * (cd - 2.2) + ux * 1.9);
      g.lineTo(a.ex + ux * (cd - 2.2) + uy * 1.9, a.ey + uy * (cd - 2.2) - ux * 1.9);
      g.stroke();
      g.lineCap = 'round';

      var wx = a.hx + ux * 1.5;
      var wy = a.hy + uy * 1.5;
      g.fillStyle = back ? c.skinDark : c.skin;
      g.beginPath();
      g.arc(wx, wy, 2.05, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.2)';
      g.beginPath();
      g.arc(wx - 0.6, wy - 0.7, 0.8, 0, TAU);
      g.fill();
    }

    // ---- legs
    function legPose(side) {
      var phase = side < 0 ? Math.PI : 0;
      var s = Math.sin(ph + phase);
      var hipX = side * 2.7;
      var kx = side * 3.6;
      var ky = HIP + 8.6;
      var ax = side * 3.9;
      var ay = -1.7;
      if (portrait) {
        var tuck = side > 0 ? 1 : 0.35;
        kx = side * (4.4 + tuck * 1.2);
        ky = HIP + 7.4 - tuck * 1.4 + Math.sin(t * 1.9 + side) * 0.4;
        ax = side * (4.0 + (1 - tuck) * 3.4) + tuck * 0.8;
        ay = -2.2 - tuck * 2.6 + Math.sin(t * 1.7 + side * 1.3) * 0.5;
      } else if (idle) {
        kx = side * 3.5;
        ky = HIP + 8.6;
        ax = side * 3.7;
        ay = -1.6;
      } else if (dying) {
        kx = side * (4.2 + Math.sin(t * 15 + side) * 1.4);
        ky = HIP + 7.4;
        ax = side * (4.6 + Math.cos(t * 13 + side) * 1.6);
        ay = -3.6 + Math.sin(t * 12 + side) * 1.4;
      } else if (fall > 0.12) {
        kx = side * (4.6 + 2.0 * fall);
        ky = HIP + 8.2 - 1.4 * fall;
        ax = side * (5.0 + 3.2 * fall);
        ay = -2.4 - 2.2 * fall;
      } else {
        var lift = Math.max(0, s);
        kx = side * (3.6 + (1.0 + lift * 0.9) * climb);
        ky = HIP + 8.6 - (2.2 + lift * 3.6) * climb;
        ax = side * (3.9 + (0.6 + lift * 0.7) * climb);
        ay = -1.7 - (3.6 + lift * 6.4) * climb + (1 - climb) * Math.sin(ph + phase + 0.6) * 1.1 * speed;
      }
      return { hx: hipX, hy: HIP, kx: kx, ky: ky, ax: ax, ay: ay };
    }

    function drawLeg(side, back) {
      var l = legPose(side);
      var pants = back ? c.pantsDark : c.pants;
      figSeg(g, l.hx, l.hy, l.kx, l.ky, 4.7 * bulk, pants);
      figSeg(g, l.kx, l.ky, l.ax, l.ay, 3.8 * bulk, pants);
      g.fillStyle = pants;
      g.beginPath();
      g.arc(l.kx, l.ky, 2.15, 0, TAU);
      g.fill();

      g.save();
      g.translate(l.ax, l.ay);
      g.scale(side, 1);
      g.rotate(0.1 + clamp((l.ax - l.kx) * side * 0.045, -0.5, 0.5) + (fall > 0.25 ? -0.35 : 0));
      g.fillStyle = c.boots;
      g.beginPath();
      g.moveTo(-2.7, -1.5);
      g.lineTo(2.5, -1.5);
      g.quadraticCurveTo(4.6, -1.0, 4.8, 1.5);
      g.lineTo(-2.7, 1.5);
      g.closePath();
      g.fill();
      g.fillStyle = back ? hexA(c.trim, 0.25) : hexA(c.trim, 0.62);
      g.fillRect(-2.3, 0.8, 6.4, 0.8);
      g.restore();

      if (!back) {
        g.fillStyle = hexA(c.trim, 0.34);
        g.fillRect(l.kx - 1.7, l.ky - 1.7, 3.4, 0.9);
      }
    }

    var farSide = -dir;
    drawArm(farSide, true);
    drawLeg(farSide, true);
    drawLeg(dir, false);

    // ---- flowing tattered cloak body
    var hemW = 8.9 * bulk + (1 - climb) * 0.4 - climb * 0.7 + glide * 0.7 + fall * 0.5;
    var hemShape = [
      [-1, -1.2], [-0.76, 0.5], [-0.5, -1.25], [-0.24, 0.2], [0.03, -1.05],
      [0.3, 0.35], [0.56, -1.3], [0.8, 0.0], [1, -0.75]
    ];
    var hem = [];
    for (var hi = 0; hi < hemShape.length; hi += 1) {
      var hf = hemShape[hi][0];
      var hk = hi / (hemShape.length - 1);
      var sw = Math.sin(t * 3.8 - hi * 0.66 + 0.7) * (0.5 + 0.65 * speed + 0.6 * glide + 0.3 * climb);
      hem.push({
        x: hf * hemW + drape * (0.55 + 0.45 * hf) + sw * (0.45 + 0.55 * hk),
        y: HEM + hemShape[hi][1] + sw * 0.25 + fall * 0.4 * hk
      });
    }

    g.save();
    g.beginPath();
    g.moveTo(-5.3 * bulk, SHO + 0.4);
    g.quadraticCurveTo(-7.3 * bulk, SHO + 8.4, hem[0].x, hem[0].y);
    for (var hl = 1; hl < hem.length; hl += 1) g.lineTo(hem[hl].x, hem[hl].y);
    g.quadraticCurveTo(7.3 * bulk, SHO + 8.4, 5.3 * bulk, SHO + 0.4);
    g.quadraticCurveTo(2.4, SHO - 2.2, 0, SHO - 1.9);
    g.quadraticCurveTo(-2.4, SHO - 2.2, -5.3 * bulk, SHO + 0.4);
    g.closePath();

    var cg = g.createLinearGradient(0, SHO, 0, HEM + 1);
    cg.addColorStop(0, c.coat);
    cg.addColorStop(0.55, c.coat);
    cg.addColorStop(1, c.coatDark);
    g.shadowColor = hexA(c.accent, 0.5);
    g.shadowBlur = 10;
    g.fillStyle = cg;
    g.fill();
    g.shadowBlur = 0;

    // inner shadow folds clipped to the cloak
    g.save();
    g.clip();
    g.strokeStyle = 'rgba(5,4,12,0.42)';
    g.lineWidth = 1.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-2.3, SHO + 6.5);
    g.quadraticCurveTo(-3.8 + drape * 0.3, HIP, -4.8 + drape * 0.8, HEM + 1);
    g.moveTo(2.6, SHO + 7.4);
    g.quadraticCurveTo(3.4 + drape * 0.35, HIP + 2, 3.8 + drape * 0.85, HEM + 1);
    g.moveTo(0.3, SHO + 8.0);
    g.quadraticCurveTo(-0.2 + drape * 0.4, HIP + 1, 0.4 + drape * 0.9, HEM + 1);
    g.stroke();
    g.strokeStyle = hexA(c.trim, 0.2);
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(4.8 * bulk, SHO + 1.6);
    g.quadraticCurveTo(6.6 * bulk, SHO + 8.4, hem[hem.length - 2].x, hem[hem.length - 2].y - 1.4);
    g.stroke();
    g.restore();
    g.restore();

    // engineer harness trim
    if (c.id === 'engineer') {
      g.fillStyle = hexA(c.trim, 0.74);
      g.fillRect(-4.6, HIP - 5.6, 9.2, 1.1);
      g.fillRect(-4.9, HIP - 3.2, 9.8, 1.1);
      g.fillStyle = c.accent;
      g.fillRect(-1.3, HIP - 5.9, 2.6, 1.7);
    }

    // watchman lantern glow at the hip
    if (c.lamp) {
      var lgx = dir * 4.4 * bulk;
      var lgy = HIP - 1.2;
      var lg = g.createRadialGradient(lgx, lgy, 0.2, lgx, lgy, 7.5);
      lg.addColorStop(0, hexA(c.accent, 0.55));
      lg.addColorStop(0.5, hexA(c.accent, 0.13));
      lg.addColorStop(1, hexA(c.accent, 0));
      g.fillStyle = lg;
      g.beginPath();
      g.arc(lgx, lgy, 7.5, 0, TAU);
      g.fill();
      g.fillStyle = '#fff3fb';
      g.beginPath();
      g.arc(lgx, lgy, 1.25, 0, TAU);
      g.fill();
    }

    // ---- front cape ribbons wrapping the hip
    for (var fi = 0; fi < 2; fi += 1) {
      var fsx = -dir * (5.6 + fi * 0.6) * bulk;
      var fsy = HIP + 0.8 + fi * 3.2;
      var flen = (portrait ? 9.5 : 10.5 + speed * 2.4) + fi * 1.3;
      var fwave = Math.sin(t * 5.2 + fi * 1.4 + 0.8) * (1.0 + 0.6 * speed + 0.5 * glide);
      var fex = fsx - dir * flen;
      var fey = fsy + 2.2 + fi * 1.3 + fwave;
      g.beginPath();
      g.moveTo(fsx, fsy - 2.0);
      g.quadraticCurveTo(fsx - dir * flen * 0.5, fsy - 1.6, fex, fey - 0.3);
      g.quadraticCurveTo(fsx - dir * flen * 0.55, fsy + 1.4, fsx, fsy + 2.0);
      g.closePath();
      g.fillStyle = fi === 0 ? c.scarf : c.coatDark;
      g.fill();
      g.strokeStyle = hexA(c.trim, 0.28);
      g.lineWidth = 0.55;
      g.beginPath();
      g.moveTo(fsx, fsy - 2.0);
      g.quadraticCurveTo(fsx - dir * flen * 0.5, fsy - 1.6, fex, fey - 0.3);
      g.stroke();
    }

    // near arm in front of the cloak
    drawArm(dir, false);

    // ---- glowing diamond sigil
    g.save();
    g.translate(0, SHO + 8.5);
    g.rotate(Math.PI / 4);
    var sr = 3.55 * (0.94 + 0.08 * pulse);
    g.shadowColor = c.accent;
    g.shadowBlur = 10 + 4 * pulse;
    g.fillStyle = 'rgba(18,11,42,0.8)';
    g.fillRect(-sr, -sr, sr * 2, sr * 2);
    g.strokeStyle = hexA(c.trim, 0.95);
    g.lineWidth = 1.15;
    g.strokeRect(-sr, -sr, sr * 2, sr * 2);
    g.shadowBlur = 8;
    g.fillStyle = c.accent;
    var ir = 1.55;
    g.fillRect(-ir, -ir, ir * 2, ir * 2);
    g.shadowBlur = 0;
    g.fillStyle = '#ffffff';
    g.fillRect(-0.6, -0.6, 1.2, 1.2);
    g.restore();

    // ---- shoulder mantle / collar
    g.beginPath();
    g.moveTo(-7.1 * bulk, SHO + 2.4);
    g.quadraticCurveTo(-4.2 * bulk, SHO - 2.2, 0, SHO - 3.0 + Math.sin(t * 2.2) * 0.1);
    g.quadraticCurveTo(4.2 * bulk, SHO - 2.2, 7.1 * bulk, SHO + 2.4);
    g.quadraticCurveTo(4.2 * bulk, SHO + 4.0, 2.2 * bulk, SHO + 2.0);
    g.lineTo(0, SHO + 3.5);
    g.lineTo(-2.2 * bulk, SHO + 2.0);
    g.quadraticCurveTo(-4.2 * bulk, SHO + 4.0, -7.1 * bulk, SHO + 2.4);
    g.closePath();
    g.fillStyle = c.coatDark;
    g.fill();
    g.strokeStyle = hexA(c.trim, 0.36);
    g.lineWidth = 0.75;
    g.stroke();

    // ---- hood
    g.save();
    g.translate(dir * 0.55, HEAD);

    // swept hood peak behind the crown
    g.beginPath();
    g.moveTo(-dir * 2.6, -1.2);
    g.quadraticCurveTo(-dir * 6.0, -4.6, -dir * 4.4, -7.4 + Math.sin(t * 2.2) * 0.25);
    g.quadraticCurveTo(-dir * 2.2, -5.8, -dir * 0.2, -6.3);
    g.closePath();
    g.fillStyle = c.hatDark;
    g.fill();

    // hood silhouette
    g.beginPath();
    g.moveTo(0, 6.9);
    g.quadraticCurveTo(-6.1, 6.0, -5.9, 0.4);
    g.quadraticCurveTo(-5.7, -4.2, -dir * 1.8 - 0.4, -6.6);
    g.quadraticCurveTo(dir * 1.2 + 0.6, -7.0, 5.5, -2.9);
    g.quadraticCurveTo(6.6, 0.0, 5.5, 3.0);
    g.quadraticCurveTo(4.2, 6.2, 0, 6.9);
    g.closePath();
    var hg = g.createLinearGradient(-4, -6, 3, 6);
    hg.addColorStop(0, c.hatColor);
    hg.addColorStop(1, c.hatDark);
    g.shadowColor = hexA(c.accent, 0.45);
    g.shadowBlur = 8;
    g.fillStyle = hg;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = hexA(c.trim, 0.24);
    g.lineWidth = 0.65;
    g.stroke();

    // crease along the hood crown
    g.strokeStyle = hexA(c.coatDark, 0.6);
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(-dir * 0.9, -6.0);
    g.quadraticCurveTo(-3.6, -2.2, -3.9, 1.6);
    g.stroke();

    // shadowed face void — no face, only two thin glowing eyes
    g.beginPath();
    g.ellipse(dir * 0.7, 1.1, 3.55, 3.9, dir * 0.08, 0, TAU);
    var fg = g.createRadialGradient(dir * 0.7, 0.6, 0.3, dir * 0.7, 1.1, 4.4);
    fg.addColorStop(0, '#090716');
    fg.addColorStop(0.72, '#05040b');
    fg.addColorStop(1, hexA(c.coatDark, 0.9));
    g.fillStyle = fg;
    g.fill();

    if (c.goggles) {
      g.strokeStyle = hexA(c.trim, 0.5);
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(dir * 0.7 - 3.3, 0.9);
      g.lineTo(dir * 0.7 + 3.3, 0.9);
      g.stroke();
    }

    g.save();
    g.shadowColor = c.accent;
    g.shadowBlur = 8;
    for (var e = -1; e <= 1; e += 2) {
      var blink = dying ? 0.5 + 0.5 * Math.abs(Math.sin(t * 18 + e)) : 1;
      g.save();
      g.translate(dir * 0.7 + e * 1.55, 1.4);
      g.rotate(e * 0.32);
      g.fillStyle = c.accent;
      g.beginPath();
      g.ellipse(0, 0, 1.12, 0.46 * blink, 0, 0, TAU);
      g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.ellipse(0, 0, 0.42, 0.2 * blink, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.restore();

    // hood rim shadow at the neck
    g.strokeStyle = 'rgba(5,4,12,0.55)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-4.4, 5.2);
    g.quadraticCurveTo(0, 7.6, 4.4, 5.0);
    g.stroke();

    // variant crests on the hood
    if (c.hat === 'cap') {
      g.fillStyle = c.hatColor;
      g.beginPath();
      g.ellipse(dir * 2.8, -5.1, 4.4, 1.55, dir * 0.24, 0, TAU);
      g.fill();
      g.fillStyle = c.trim;
      g.beginPath();
      g.arc(dir * 1.2, -5.8, 0.7, 0, TAU);
      g.fill();
    } else if (c.hat === 'helmet') {
      g.strokeStyle = hexA(c.trim, 0.55);
      g.lineWidth = 1.15;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(0, -1.6, 5.9, Math.PI * 1.08, Math.PI * 1.86);
      g.stroke();
    } else if (c.hat === 'beanie') {
      g.save();
      g.shadowColor = c.accent;
      g.shadowBlur = 7;
      g.fillStyle = c.trim;
      g.beginPath();
      g.arc(-dir * 1.2, -7.0 + Math.sin(t * 2.2) * 0.2, 1.25, 0, TAU);
      g.fill();
      g.restore();
    }

    g.restore(); // hood
  }

  // 2D figure is authored ~46px tall; scale to match the shortened 3D climber on screen.
  var FIG_SCALE = 1.70;

  // 2D fallback for the ledge traversal: back view, hands planted on the slab lip,
  // body rising from hang to crouch to stand. (3D mode uses the authored GLB clips.)
  function drawClimb2D(climb) {
    var p = climb.p;
    var u = Math.min(1, climb.t / climb.dur);
    var L = climbDropAt(climb.type, u, climb.drop0);
    var q = currentClimber();
    var feetDrop = L > 86 ? 51 + 27.2 * clamp((L - 86) / 47, 0, 1) : 51 * smooth(L / 86);
    var x = climb.fromX + (p.x + climb.offX - climb.fromX) * smooth(Math.min(1, u / 0.16));
    ctx.save();
    ctx.translate(x, H - (p.y - camY) + feetDrop);
    ctx.scale(FIG_SCALE, FIG_SCALE);
    drawClimbFigure2D(ctx, q, climb, u, L, feetDrop);
    ctx.restore();
  }

  function drawClimbFigure2D(g, c, climb, u, L, feetDrop) {
    var t = clock;
    var bulk = c.bulk || 1;
    var standK = climb.arrived ? smooth(clamp((u - climb.arrive) / Math.max(0.06, 1 - climb.arrive), 0, 1)) : 0;
    var onTop = L <= 50;
    var topK = onTop ? 1 : clamp((70 - L) / 20, 0, 1);
    var crouch = onTop ? (1 - standK) : 1;
    var tuck = 0;
    if (!onTop) {
      tuck = climb.type === 'mantle'
        ? smooth(clamp((u - 0.16) / 0.30, 0, 1))
        : smooth(clamp((u - 0.12) / 0.30, 0, 1));
    }
    var hook = onTop ? 0 : clamp((86 - L) / 36, 0, 1);
    var HIP = -18.4 - crouch * 2.2 * topK - (onTop ? 0 : 1.0 * topK);
    var SHO = -31.9 - crouch * 1.4 * topK;
    var HEAD = -38.9 - crouch * 1.1 * topK;
    var HEM = HIP + 11.6;
    var lipY = -feetDrop / FIG_SCALE;
    var grip = clamp((L - 40) / 14, 0, 1);
    var pulse = 0.82 + 0.18 * Math.sin(t * 3.2);
    var wob = Math.sin(t * 9) * (1 - topK) * 0.8;

    function mix(a, b, k) { return a + (b - a) * k; }

    // ---- violet halo behind the climber
    var halo = g.createRadialGradient(0, SHO - 2, 1.5, 0, SHO - 2, 28);
    halo.addColorStop(0, hexA(c.accent, 0.36 + 0.05 * pulse));
    halo.addColorStop(0.45, hexA(c.accent, 0.14));
    halo.addColorStop(1, hexA(c.accent, 0));
    g.fillStyle = halo;
    g.fillRect(-32, -62, 64, 66);

    // ---- legs (back view)
    function legPose(side) {
      var kx = side * 3.6;
      var ky = HIP + 8.6 - tuck * 4.4;
      var ax = side * 3.9;
      var ay = -1.8 - tuck * 9.0 + wob;
      if (hook > 0) {
        if (side > 0) {
          kx = mix(kx, side * 4.9, hook);
          ky = mix(ky, HIP + 1.4, hook);
          ax = mix(ax, 3.3, hook);
          ay = mix(ay, lipY + 2.4, hook);
        } else {
          ky = mix(ky, HIP + 7.8, hook);
          ay = mix(ay, -3.2, hook);
        }
      }
      if (topK > 0) {
        var tkx = side * (3.4 + crouch * 1.5);
        var tky = HIP + 8.4 - crouch * 2.4;
        var tax = side * (3.6 + crouch * 0.4);
        var tay = -1.7;
        kx = mix(kx, tkx, topK); ky = mix(ky, tky, topK);
        ax = mix(ax, tax, topK); ay = mix(ay, tay, topK);
      }
      return { hx: side * 2.7, hy: HIP, kx: kx, ky: ky, ax: ax, ay: ay };
    }

    function drawLeg(side) {
      var l = legPose(side);
      figSeg(g, l.hx, l.hy, l.kx, l.ky, 4.8 * bulk, c.pantsDark);
      figSeg(g, l.kx, l.ky, l.ax, l.ay, 3.9 * bulk, c.pants);
      g.fillStyle = c.pants;
      g.beginPath(); g.arc(l.kx, l.ky, 2.1, 0, TAU); g.fill();
      g.save();
      g.translate(l.ax, l.ay);
      g.scale(side, 1);
      g.fillStyle = c.boots;
      figRound(g, -2.6, -2.2, 5.2, 4.6, 1.6);
      g.fill();
      g.fillStyle = hexA(c.trim, 0.34);
      g.fillRect(-2.2, -2.4, 4.4, 0.9);
      g.restore();
    }

    // ---- arms (two-bone IK to the lip while gripping, balance pose once over the top)
    function armPose(side) {
      var sx = side * 6.0 * bulk;
      var sy = SHO + 2.6;
      var fx = side * 11.4 * bulk;
      var fy = SHO + 6.4 + Math.sin(t * 6 + side) * 0.7;
      var fex = side * 9.8 * bulk;
      var fey = SHO + 7.6;
      if (grip <= 0.001) return { sx: sx, sy: sy, ex: fex, ey: fey, hx: fx, hy: fy };
      var hx = side * 4.5 * bulk;
      var hy = Math.min(lipY + 0.5, sy - 1.6);
      var l1 = 9.4, l2 = 10.4;
      var dx = hx - sx, dy = hy - sy;
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var dc = clamp(d, Math.abs(l1 - l2) + 0.4, l1 + l2 - 0.25);
      var ux = dx / d, uy = dy / d;
      var gx = sx + ux * dc, gy = sy + uy * dc;
      var a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
      var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
      var mx = sx + ux * a, my = sy + uy * a;
      var e1x = mx - uy * h, e1y = my + ux * h;
      var e2x = mx + uy * h, e2y = my - ux * h;
      var ex = Math.abs(e1x) > Math.abs(e2x) ? e1x : e2x;
      var ey = Math.abs(e1x) > Math.abs(e2x) ? e1y : e2y;
      return {
        sx: sx, sy: sy,
        ex: mix(fex, ex, grip), ey: mix(fey, ey, grip),
        hx: mix(fx, gx, grip), hy: mix(fy, gy, grip)
      };
    }

    function drawArm(side) {
      var a = armPose(side);
      figSeg(g, a.sx, a.sy, a.ex, a.ey, 3.8 * bulk, c.coat);
      g.fillStyle = c.coat;
      g.beginPath(); g.arc(a.ex, a.ey, 1.85 * bulk, 0, TAU); g.fill();
      figSeg(g, a.ex, a.ey, a.hx, a.hy, 3.1 * bulk, c.coatDark);
      // glowing cuff
      var cdx = a.hx - a.ex, cdy = a.hy - a.ey;
      var cd = Math.sqrt(cdx * cdx + cdy * cdy) || 1;
      g.strokeStyle = hexA(c.trim, 0.6);
      g.lineWidth = 1.05;
      g.beginPath();
      g.moveTo(a.hx - (cdx / cd) * 2.0 - (cdy / cd) * 1.6, a.hy - (cdy / cd) * 2.0 + (cdx / cd) * 1.6);
      g.lineTo(a.hx - (cdx / cd) * 2.0 + (cdy / cd) * 1.6, a.hy - (cdy / cd) * 2.0 - (cdx / cd) * 1.6);
      g.stroke();
    }

    // arms behind the cloak, drawn first (hands redrawn on top at the end)
    drawArm(-1);
    drawArm(1);
    drawLeg(-1);
    drawLeg(1);

    // ---- ragged cloak body seen from behind
    var hemW = 8.6 * bulk + 0.5 * topK;
    var hem = [];
    var hemShape = [[-1, -1.2], [-0.74, 0.6], [-0.5, -1.2], [-0.22, 0.3], [0.04, -1.1],
      [0.3, 0.4], [0.56, -1.3], [0.8, 0.1], [1, -0.7]];
    for (var hi = 0; hi < hemShape.length; hi += 1) {
      var hf = hemShape[hi][0];
      var hk = hi / (hemShape.length - 1);
      var sw = Math.sin(t * 4.2 - hi * 0.62 + 0.5) * (0.55 + 0.35 * (1 - topK));
      hem.push({
        x: hf * hemW * (0.86 + 0.14 * hk) + sw * 0.6,
        y: HEM + hemShape[hi][1] + sw * 0.35
      });
    }
    g.save();
    g.beginPath();
    g.moveTo(-5.7 * bulk, SHO + 0.4);
    g.quadraticCurveTo(-7.9 * bulk, SHO + 8.6, hem[0].x, hem[0].y);
    for (var hl = 1; hl < hem.length; hl += 1) g.lineTo(hem[hl].x, hem[hl].y);
    g.quadraticCurveTo(7.9 * bulk, SHO + 8.6, 5.7 * bulk, SHO + 0.4);
    g.quadraticCurveTo(2.6, SHO - 2.4, 0, SHO - 2.0);
    g.quadraticCurveTo(-2.6, SHO - 2.4, -5.7 * bulk, SHO + 0.4);
    g.closePath();
    var cg = g.createLinearGradient(0, SHO, 0, HEM + 1);
    cg.addColorStop(0, c.coat);
    cg.addColorStop(0.5, c.coatDark);
    cg.addColorStop(1, c.coatDark);
    g.shadowColor = hexA(c.accent, 0.5);
    g.shadowBlur = 10;
    g.fillStyle = cg;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = hexA(c.trim, 0.22);
    g.lineWidth = 0.7;
    g.stroke();

    // ---- cape ribbons draped down the back, fluttering as he climbs
    var ribN = 5;
    for (var ri = 0; ri < ribN; ri += 1) {
      var rf = ri / (ribN - 1);
      var rsx = (rf - 0.5) * 9.6 * bulk;
      var rsy = SHO + 2.2 + Math.abs(rf - 0.5) * 1.6;
      var rlen = (13.0 + Math.sin(t * 1.7 + ri * 1.4) * 1.3) * (0.86 + 0.2 * (1 - topK)) + (1 - Math.abs(rf - 0.5) * 2) * 2.2;
      var rwv = Math.sin(t * (4.8 + (1 - topK) * 2.4) - ri * 1.05) * (1.0 + 0.7 * (1 - topK));
      var rex = rsx + Math.sin(t * 2.1 + ri * 0.9) * 1.2 + (ri === 2 ? -0.6 * (1 - topK) : 0);
      var rey = rsy + rlen + rwv * 0.5;
      var rmx = rsx + (rex - rsx) * 0.5 - rwv * 0.9;
      var rmy = rsy + rlen * 0.5;
      var rw0 = 2.15 - Math.abs(rf - 0.5) * 0.7;
      g.beginPath();
      g.moveTo(rsx - rw0, rsy);
      g.quadraticCurveTo(rmx - rw0 * 0.8, rmy, rex, rey + 1.2);
      g.lineTo(rex + 0.5, rey - 1.6);
      g.quadraticCurveTo(rmx + rw0 * 0.8, rmy, rsx + rw0, rsy);
      g.closePath();
      g.fillStyle = (ri % 2 === 0) ? c.scarf : c.coatDark;
      g.fill();
      if (ri % 2 === 0) {
        g.strokeStyle = hexA(c.trim, 0.34);
        g.lineWidth = 0.55;
        g.stroke();
      }
    }

    // ---- back sigil: glowing diamond in a ring (same as the front, marks the wraith)
    g.save();
    g.translate(0, SHO + 8.4);
    g.rotate(Math.PI / 4);
    var sr = 3.5 * (0.94 + 0.08 * pulse);
    g.shadowColor = c.accent;
    g.shadowBlur = 10 + 4 * pulse;
    g.fillStyle = 'rgba(18,11,42,0.82)';
    g.fillRect(-sr, -sr, sr * 2, sr * 2);
    g.strokeStyle = hexA(c.trim, 0.95);
    g.lineWidth = 1.15;
    g.strokeRect(-sr, -sr, sr * 2, sr * 2);
    g.shadowBlur = 8;
    g.fillStyle = c.accent;
    g.fillRect(-1.5, -1.5, 3.0, 3.0);
    g.shadowBlur = 0;
    g.fillStyle = '#ffffff';
    g.fillRect(-0.55, -0.55, 1.1, 1.1);
    g.restore();

    // ---- shoulder mantle / cowl
    g.beginPath();
    g.moveTo(-7.4 * bulk, SHO + 2.4);
    g.quadraticCurveTo(-4.4 * bulk, SHO - 2.4, 0, SHO - 3.2 + Math.sin(t * 2.2) * 0.1);
    g.quadraticCurveTo(4.4 * bulk, SHO - 2.4, 7.4 * bulk, SHO + 2.4);
    g.quadraticCurveTo(4.4 * bulk, SHO + 4.2, 2.2 * bulk, SHO + 2.2);
    g.lineTo(0, SHO + 3.8);
    g.lineTo(-2.2 * bulk, SHO + 2.2);
    g.quadraticCurveTo(-4.4 * bulk, SHO + 4.2, -7.4 * bulk, SHO + 2.4);
    g.closePath();
    g.fillStyle = c.coatDark;
    g.fill();
    g.strokeStyle = hexA(c.trim, 0.34);
    g.lineWidth = 0.75;
    g.stroke();

    // ---- hood from behind (no face: swept peak, crown crease, trim rim)
    g.save();
    g.translate(wob * 0.6, HEAD);
    g.beginPath();
    g.moveTo(0, 6.9);
    g.quadraticCurveTo(-6.2, 6.0, -6.0, 0.4);
    g.quadraticCurveTo(-5.7, -4.4, -0.8, -6.7);
    g.quadraticCurveTo(1.4, -7.2, 5.6, -2.9);
    g.quadraticCurveTo(6.7, 0.0, 5.6, 3.0);
    g.quadraticCurveTo(4.2, 6.2, 0, 6.9);
    g.closePath();
    var hg = g.createLinearGradient(-4, -6, 3, 6);
    hg.addColorStop(0, c.hatColor);
    hg.addColorStop(1, c.hatDark);
    g.shadowColor = hexA(c.accent, 0.45);
    g.shadowBlur = 8;
    g.fillStyle = hg;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = hexA(c.trim, 0.26);
    g.lineWidth = 0.65;
    g.stroke();
    // swept hood peak pointing back toward the viewer
    g.beginPath();
    g.moveTo(-2.6, -2.2);
    g.quadraticCurveTo(0.4, -8.6 + Math.sin(t * 2.4) * 0.3, 3.2, -4.6);
    g.quadraticCurveTo(0.8, -3.6, -2.6, -2.2);
    g.closePath();
    g.fillStyle = c.hatDark;
    g.fill();
    g.strokeStyle = hexA(c.trim, 0.3);
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(-3.4, -1.8);
    g.quadraticCurveTo(-1.0, -5.6, 2.4, -4.9);
    g.stroke();
    // crown crease
    g.strokeStyle = hexA(c.coatDark, 0.7);
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(0.4, -5.4);
    g.quadraticCurveTo(-2.8, -1.8, -2.6, 3.4);
    g.stroke();
    g.restore();

    // ---- hands gripping the lip (pink, drawn over the slab edge)
    for (var s = -1; s <= 1; s += 2) {
      var a = armPose(s);
      if (grip < 0.25) continue;
      g.globalAlpha = grip;
      g.fillStyle = c.skin;
      g.beginPath(); g.arc(a.hx, a.hy, 2.1, 0, TAU); g.fill();
      g.fillStyle = c.skinDark;
      g.beginPath(); g.arc(a.hx, a.hy - 1.3, 1.45, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.28)';
      g.beginPath(); g.arc(a.hx - 0.6, a.hy + 0.5, 0.75, 0, TAU); g.fill();
      g.globalAlpha = 1;
    }
  }

  function drawPlayer() {
    if (player.climb) { drawClimb2D(player.climb); return; }
    var sy = H - (player.y - camY);
    if (sy < -160 || sy > H + 160) return;

    var sq = player.squash;
    var stretch = mode === 'menu' ? 0 : clamp(player.vy / 2400, -0.18, 0.18);
    var sx = 1 + 0.24 * sq - stretch * 0.32;
    var syc = 1 - 0.27 * sq + stretch;
    var bob = mode === 'menu' ? Math.sin(clock * 2.2) * 2 : 0;
    var c = currentClimber();

    if (mode === 'playing' && Math.abs(player.vx) > 235) {
      ctx.save();
      ctx.globalAlpha = 0.07;
      ctx.fillStyle = c.accent;
      for (var i = 1; i <= 3; i += 1) {
        ctx.fillRect(
          player.x - player.vx * 0.012 * i - 5,
          sy - 46 + i * 15,
          12 + Math.abs(player.vx) * 0.012 * i,
          2.5
        );
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(player.x, sy + bob);
    ctx.rotate(player.tilt + (mode === 'dying' ? Math.sin(clock * 15) * 0.2 : 0));
    ctx.scale(sx * FIG_SCALE, syc * FIG_SCALE);
    if (mode === 'dying') ctx.globalAlpha = Math.max(0.25, dyingT / 0.32);

    drawClimberFigure(ctx, c, {
      t: clock,
      vx: player.vx,
      vy: player.vy,
      squash: player.squash,
      mode: mode
    });
    ctx.restore();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i += 1) {
      var p = particles[i];
      var sy = H - (p.y - camY);
      if (sy < -30 || sy > H + 30) continue;
      var a = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, sy);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloaters() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var i = 0; i < floaters.length; i += 1) {
      var f = floaters[i];
      var sy = H - (f.y - camY);
      var a = clamp(f.life / f.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.font = '500 ' + f.size + 'px "Exo 2", "Segoe UI", Arial, sans-serif';
      ctx.fillText(f.text, f.x, sy);
    }
    ctx.globalAlpha = 1;
  }

  function drawDeathBand() {
    var y = H - 13;
    ctx.fillStyle = 'rgba(232,121,249,0.08)';
    ctx.fillRect(0, y, W, 13);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y, W, 13);
    ctx.clip();
    ctx.strokeStyle = 'rgba(232,121,249,0.5)';
    ctx.lineWidth = 2;
    var off = (clock * 26) % 18;
    for (var x = -24 + off; x < W + 24; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, y + 13);
      ctx.lineTo(x + 10, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(244,206,255,0.42)';
    ctx.fillRect(0, y, W, 1.5);
  }

  function drawVignette() {
    if (!vignetteGrad) buildGradients();
    ctx.fillStyle = vignetteGrad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, W, 146);
  }

  function drawDeathFlash() {
    if (mode !== 'dying') return;
    var a = clamp(dyingT / 0.32, 0, 1) * 0.28;
    ctx.fillStyle = 'rgba(86,34,190,' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }

  function drawOverlay() {
    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawDust();
    drawParticles();
    drawFloaters();
    drawDeathBand();
    ctx.restore();

    drawVignette();
    drawDeathFlash();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    var amp = reduceMotion ? 0 : shake;
    shakeX = amp ? (Math.random() * 2 - 1) * amp : 0;
    shakeY = amp ? (Math.random() * 2 - 1) * amp : 0;

    if (window.OMF3D && window.OMF3D.active) {
      drawOverlay();
      return;
    }

    var tint = currentTint();
    drawBackground(tint);

    ctx.save();
    ctx.translate(shakeX, shakeY);
    drawWalls(tint);
    drawPlatforms();
    drawSparks();
    drawParticles();
    drawFloaters();
    drawDeathBand();
    drawPlayer();
    ctx.restore();

    drawVignette();
    drawDeathFlash();
  }

  var acc = 0;
  var last = performance.now();

  function frame(now) {
    var dt = (now - last) / 1000;
    last = now;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(dt, 0.05);

    if (mode === 'playing' || mode === 'dying' || mode === 'menu' || mode === 'story' || mode === 'ending' || mode === 'end') {
      var scale = mode === 'dying' ? 0.4 : 1;
      acc += dt * scale;
      var guard = 0;
      while (acc >= STEP && guard < 12) {
        update(STEP);
        acc -= STEP;
        guard += 1;
      }
      if (guard >= 12) acc = 0;
    } else {
      acc = 0;
    }

    if (mode === 'menu') renderPortraits(false);
    if (window.OMF3D && window.OMF3D.active) window.OMF3D.render(dt);
    render();
    window.requestAnimationFrame(frame);
  }

  // ------------------------------------------------------------------
  // Boot
  // ------------------------------------------------------------------

  function resize() {
    var rect = tower.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    H = Math.round(W * rect.height / rect.width);
    H = clamp(H, 620, 1400);
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    view.width = Math.round(W * dpr);
    view.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seedDust();
    buildGradients();
    if (window.OMF3D && window.OMF3D.resize) window.OMF3D.resize();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () {
    window.setTimeout(resize, 120);
  });

  function bind() {
    // AudioContext needs a user gesture: the first tap/key wakes audio and starts the menu blur mix.
    function wakeAudio() {
      if (window.OMFAudio && window.OMFAudio.wake) window.OMFAudio.wake();
    }
    document.addEventListener('pointerdown', wakeAudio, true);
    document.addEventListener('keydown', wakeAudio, true);
    document.addEventListener('click', wakeAudio, true);

    els.startBtn.addEventListener('click', startRun);
    els.retryBtn.addEventListener('click', startRun);
    els.resumeBtn.addEventListener('click', resumeRun);
    els.soundBtn.addEventListener('click', toggleSound);
    els.pauseBtn.addEventListener('click', pauseRun);
    $('pause-restart-btn').addEventListener('click', startRun);
    $('pause-menu-btn').addEventListener('click', showMenu);
    $('dead-menu-btn').addEventListener('click', showMenu);
    if (els.menuSettingsBtn) {
      els.menuSettingsBtn.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        openSettings();
      });
    }
    if (els.pauseSettingsBtn) {
      els.pauseSettingsBtn.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        openSettings();
      });
    }
    if (els.settingsClose) {
      els.settingsClose.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        closeSettings();
      });
    }
    if (els.setSound) {
      els.setSound.addEventListener('click', function () {
        toggleSound();
      });
    }
    if (els.setMusic) {
      els.setMusic.addEventListener('click', function () {
        if (mode !== 'menu') return;
        if (window.OMFAudio.click) window.OMFAudio.click();
        closeSettings(false);
        openMusicPanel();
      });
    }
    if (els.langPick) {
      els.langPick.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.mode-btn') : null;
        if (!btn || !els.langPick.contains(btn)) return;
        var code = btn.getAttribute('data-lang-pick');
        if (code !== 'fa' && code !== 'en') return;
        if (code === lang) { syncSettings(); return; }
        if (window.OMFAudio.click) window.OMFAudio.click();
        applyLang(code, true);
      });
    }
    if (els.renderPick) {
      els.renderPick.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.mode-btn') : null;
        if (!btn || !els.renderPick.contains(btn)) return;
        var mode2 = btn.getAttribute('data-render-pick');
        if (mode2 !== '3d' && mode2 !== '2d') return;
        setRenderer(mode2);
      });
    }
    if (els.endMenuBtn) els.endMenuBtn.addEventListener('click', showMenu);
    if (els.endAgainBtn) els.endAgainBtn.addEventListener('click', startRun);

    function chooseMode(next) {
      setGameMode(next, true);
      if (window.OMFAudio.click) window.OMFAudio.click();
    }
    if (els.modeStory) els.modeStory.addEventListener('click', function () { chooseMode('story'); });
    if (els.modeEndless) els.modeEndless.addEventListener('click', function () { chooseMode('endless'); });
    if (els.modePick) {
      els.modePick.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Home' || k === 'End') {
          e.preventDefault();
          var next = gameMode === 'story' ? 'endless' : 'story';
          if (k === 'Home') next = 'story';
          else if (k === 'End') next = 'endless';
          chooseMode(next);
          var target = next === 'story' ? els.modeStory : els.modeEndless;
          if (target) target.focus();
        }
      });
    }
    if (els.menuStoryBtn) {
      els.menuStoryBtn.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        showStory('replay');
      });
    }
    if (els.storyNext) els.storyNext.addEventListener('click', storyNext);
    if (els.storyBack) els.storyBack.addEventListener('click', storyPrev);
    if (els.storySkip) {
      els.storySkip.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        closeStory(true);
      });
    }

    if (els.menuMusicBtn) {
      els.menuMusicBtn.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        openMusicPanel();
      });
    }
    if (els.musicClose) {
      els.musicClose.addEventListener('click', function () {
        if (window.OMFAudio.click) window.OMFAudio.click();
        closeMusicPanel();
      });
    }
    if (els.musicSrc) {
      els.musicSrc.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.mode-btn') : null;
        if (!btn || !els.musicSrc.contains(btn)) return;
        chooseMusicSource(btn.getAttribute('data-src') === 'custom');
      });
      els.musicSrc.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp' && k !== 'ArrowDown' && k !== 'Home' && k !== 'End') return;
        e.preventDefault();
        var st = getMusicState();
        var cur = !!(st && st.enabled);
        var useCustom = k === 'Home' ? false : k === 'End' ? true : !cur;
        chooseMusicSource(useCustom);
        var target = useCustom ? els.musicSrcCustom : els.musicSrcGame;
        if (target) target.focus();
      });
    }
    if (els.musicVol) {
      els.musicVol.addEventListener('input', function () {
        var v = parseInt(els.musicVol.value, 10);
        if (!isFinite(v)) return;
        v = clamp(v, 0, 100);
        window.OMFAudio.setMusicVolume(v / 100);
        if (els.musicVolOut) els.musicVolOut.textContent = volText(Math.round(v));
      });
    }
    if (els.musicList) {
      els.musicList.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('button[data-act]') : null;
        if (!btn || !els.musicList.contains(btn)) return;
        var act = btn.getAttribute('data-act');
        var id = btn.getAttribute('data-id');
        if (act === 'pick') pickMusicTrack(id);
        else if (act === 'del') {
          if (window.OMFAudio.click) window.OMFAudio.click();
          removeMusicTrack(id);
        }
      });
    }
    if (els.musicAddBtn) {
      els.musicAddBtn.addEventListener('click', function () {
        if (musicBusy) return;
        if (window.OMFAudio.click) window.OMFAudio.click();
        if (els.musicFile) {
          try { els.musicFile.value = ''; } catch (err) { /* ignore */ }
          els.musicFile.click();
        }
      });
    }
    if (els.musicFile) {
      els.musicFile.addEventListener('change', function () {
        var files = els.musicFile.files;
        if (!files || !files.length) return;
        addMusicFiles(files).then(function () {
          try { els.musicFile.value = ''; } catch (err) { /* ignore */ }
          syncMusicPanel();
        });
      });
    }
    window.addEventListener('omfmusic', function () {
      if (musicOpen) syncMusicPanel();
    });

    document.addEventListener('keydown', function (e) {
      var k = e.key;
      var active = document.activeElement;
      if (k === 'm' || k === 'M') {
        toggleSound();
        return;
      }
      if (settingsOpen) {
        if (k === 'Escape') {
          e.preventDefault();
          if (window.OMFAudio.click) window.OMFAudio.click();
          closeSettings();
        } else if (els.langPick && active && els.langPick.contains(active) &&
          (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Home' || k === 'End')) {
          e.preventDefault();
          var nextLang;
          if (k === 'Home' || k === 'ArrowLeft' || k === 'ArrowUp') nextLang = 'en';
          else nextLang = 'fa';
          if (nextLang !== lang) {
            if (window.OMFAudio.click) window.OMFAudio.click();
            applyLang(nextLang, true);
          }
          var langBtn = nextLang === 'en' ? els.langEn : els.langFa;
          if (langBtn) langBtn.focus({ preventScroll: true });
        } else if (els.renderPick && active && els.renderPick.contains(active) &&
          (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Home' || k === 'End')) {
          e.preventDefault();
          var nextRender = (k === 'Home' || k === 'ArrowLeft' || k === 'ArrowUp') ? '3d' : '2d';
          if (nextRender === currentRenderer()) {
            var sameBtn = nextRender === '3d' ? els.render3d : els.render2d;
            if (sameBtn) sameBtn.focus({ preventScroll: true });
          } else {
            setRenderer(nextRender);
          }
        }
        return;
      }
      if (musicOpen) {
        if (k === 'Escape') {
          e.preventDefault();
          if (window.OMFAudio.click) window.OMFAudio.click();
          closeMusicPanel();
        }
        return;
      }
      if (mode === 'story') {
        if (k === 'Escape') {
          e.preventDefault();
          closeStory(true);
        } else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') {
          e.preventDefault();
          storyNext();
        } else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') {
          e.preventDefault();
          storyPrev();
        } else if (k === ' ' || k === 'Enter') {
          if (active && active.tagName === 'BUTTON') return;
          e.preventDefault();
          storyNext();
        }
        return;
      }
      if (mode === 'ending') return;
      if (mode === 'end') {
        if (k === 'Escape') {
          e.preventDefault();
          showMenu();
        } else if ((k === ' ' || k === 'Enter') && !(active && active.tagName === 'BUTTON')) {
          e.preventDefault();
          showMenu();
        }
        return;
      }
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { input.left = true; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { input.right = true; e.preventDefault(); }
      else if (k === 'Escape' || k === 'p' || k === 'P') {
        if (mode === 'playing') pauseRun();
        else if (mode === 'paused') resumeRun();
      } else if (k === ' ' || k === 'Enter') {
        if (active && active.tagName === 'BUTTON') return;
        e.preventDefault();
        if (mode === 'menu' || mode === 'dead') startRun();
        else if (mode === 'paused') resumeRun();
      }
    });

    document.addEventListener('keyup', function (e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    });

    tower.addEventListener('pointerdown', function (e) {
      if (mode !== 'playing') return;
      if (e.target.closest('button')) return;
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width * W;
      input.pointerId = e.pointerId;
      input.left = x < W / 2;
      input.right = x >= W / 2;
      try { tower.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      e.preventDefault();
    });

    tower.addEventListener('pointermove', function (e) {
      if (e.pointerId !== input.pointerId || mode !== 'playing') return;
      var rect = canvas.getBoundingClientRect();
      var x = (e.clientX - rect.left) / rect.width * W;
      input.left = x < W / 2;
      input.right = x >= W / 2;
    });

    function releasePointer(e) {
      if (e.pointerId !== input.pointerId) return;
      input.pointerId = null;
      input.left = false;
      input.right = false;
    }
    tower.addEventListener('pointerup', releasePointer);
    tower.addEventListener('pointercancel', releasePointer);
    tower.addEventListener('lostpointercapture', releasePointer);
    tower.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('blur', function () {
      input.left = false;
      input.right = false;
      if (mode === 'playing') pauseRun();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && mode === 'playing') pauseRun();
    });
  }

  window.__omfWorld = {
    get W() { return W; },
    get H() { return H; },
    get lang() { return lang; },
    get settingsOpen() { return settingsOpen; },
    get renderer() { return currentRenderer(); },
    get platforms() { return platforms; },
    get player() { return player; },
    get camY() { return camY; },
    get mode() { return mode; },
    get gameMode() { return gameMode; },
    get storyMode() { return gameMode === 'story'; },
    get zoneSize() { return zoneSize(); },
    get storyFloors() { return STORY_FLOORS; },
    get floorReached() { return floorReached; },
    get zone() {
      var zi = zoneIndexFor(floorReached);
      var z = ZONES2D[zi];
      var count = gameMode === 'story' ? Math.floor(floorReached / STORY_ZONE_SIZE) : Math.floor(floorReached / ZONE_SIZE);
      return { index: zi, count: count, id: z.id, name: z.name, fa: z.fa };
    },
    get milestoneNum() { return milestoneNum; },
    get milestonePulse() { return milestonePulse; },
    get runT() { return runT; },
    get clock() { return clock; },
    get shake() { return shake; },
    get shakeX() { return shakeX; },
    get shakeY() { return shakeY; },
    get dyingT() { return dyingT; },
    get combo() { return combo; },
    get sparksGot() { return sparksGot; },
    get climber() { return currentClimber(); },
    get climberIndex() { return climberIndex; },
    get climbers() { return CLIMBERS; },
    get climbInfo() {
      return { defs: CLIMB_DEFS, L: CLIMB_L, grabReach: GRAB_REACH, margin: GRAB_MARGIN, hangDrop: HANG_DROP };
    },
    score: score
  };

  window.__omf = {
    start: startRun,
    menu: showMenu,
    die: die,
    toggleSound: toggleSound,
    selectClimber: selectClimber,
    autopilot: function (on) { debug.autopilot = !!on; },
    setMode: function (next) { setGameMode(next, true); return gameMode; },
    setLang: function (next) {
      applyLang(next, true);
      return lang;
    },
    openSettings: openSettings,
    closeSettings: closeSettings,
    setRenderer: setRenderer,
    showStory: function () { showStory('replay'); },
    nextStory: storyNext,
    prevStory: storyPrev,
    closeStory: function () { closeStory(true); },
    endStory: finishStory,
    state: function () {
      return {
        mode: mode, gameMode: gameMode, story: gameMode === 'story', ending: ending,
        storySeen: storySeen, storyDone: storyDone, storyOpen: storyOpen, storyPanel: storyIndex,
        floor: floorReached, best: best, score: score(), sparks: sparksGot, combo: combo,
        zone: currentZone().id, zoneIndex: zoneIndexFor(floorReached),
        zoneCount: Math.floor(floorReached / zoneSize()), zoneSize: zoneSize(),
        zoneTag: zoneTagFor(floorReached), storyFloors: STORY_FLOORS,
        climber: currentClimber().id, climberIndex: climberIndex,
        camY: camY, H: H, x: Math.round(player.x), y: Math.round(player.y),
        vx: Math.round(player.vx), vy: Math.round(player.vy),
        climb: player.climb ? {
          type: player.climb.type, u: Math.round(Math.min(1, player.climb.t / player.climb.dur) * 1000) / 1000,
          floor: player.climb.p.index, arrived: player.climb.arrived, offX: Math.round(player.climb.offX)
        } : null,
        input: { left: input.left, right: input.right },
        pCount: platforms.length, partCount: particles.length,
        near: platforms.filter(function (p) {
          return !p.dead && p.y > player.y - 20 && p.y < player.y + 320;
        }).map(function (p) {
          return { i: p.index, x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), t: p.type, br: p.breaking };
        }),
        musicOpen: musicOpen,
        settingsOpen: settingsOpen,
        lang: lang,
        renderer: currentRenderer(),
        musicSource: (function () { var ms = getMusicState(); return ms && ms.enabled ? 'custom' : 'game'; })(),
        musicTracks: music.length,
        musicTrack: (function () { var ms = getMusicState(); return ms && ms.track ? ms.track.name : null; })(),
        musicPlaying: (function () { var ms = getMusicState(); return !!(ms && ms.playing); })()
      };
    },
    simulate: function (seconds) {
      var n = Math.floor(seconds / STEP);
      for (var i = 0; i < n; i += 1) {
        if (mode === 'playing') {
          if (debug.autopilot) autopilot();
          update(STEP);
        } else if (mode === 'dying') {
          update(STEP);
        } else break;
      }
      return this.state();
    },
    warp: function (targetFloor) {
      resetWorld();
      while (gen.index < targetFloor + 3) spawnPlatform();
      var target = platforms[0];
      for (var i = 0; i < platforms.length; i += 1) {
        if (platforms[i].index <= targetFloor) target = platforms[i];
      }
      if (!target) return this.state();
      floorReached = target.index;
      milestoneNum = Math.floor(floorReached / 10) * 10;
      syncZoneHud(floorReached, true);
      player.x = target.x;
      player.y = target.y;
      player.vy = JUMP;
      camY = Math.max(0, player.y - H * 0.58);
      closeSettings(false);
      hideMusicPanel();
      if (els.menu) els.menu.inert = false;
      hide(els.menu);
      hide(els.dead);
      hide(els.pause);
      mode = 'playing';
      document.body.dataset.mode = 'playing';
      if (els.hud) els.hud.inert = false;
      syncHud(true);
      if (gameMode === 'story' && floorReached >= STORY_FLOORS) finishStory();
      return this.state();
    }
  };

  function boot() {
    applyLang(lang, false);
    bind();
    resize();
    resetWorld();
    updateMenuStats();
    buildClimberPicker();
    showMenu();
    initMusic();
    var autoStart = /[?&]autostart=1/.test(location.search);
    if (!storySeen && !autoStart) showStory('first');
    if (autoStart) startRun();
    if (/[?&]bot=1/.test(location.search)) debug.autopilot = true;
    window.requestAnimationFrame(frame);
  }

  boot();
})();
